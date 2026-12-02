export type ChannelTriple = readonly [number, number, number];

export interface ColorCorrection {
  channelBlackPoint: ChannelTriple;
  channelWhitePoint: ChannelTriple;
}

export const NEUTRAL_COLOR_CORRECTION: ColorCorrection = {
  channelBlackPoint: [0, 0, 0],
  channelWhitePoint: [1, 1, 1],
};

const CHANNEL_COUNT = 3;
const CHANNELS_PER_PIXEL = 4;
const MAXIMUM_CHANNEL_VALUE = 255;
const HISTOGRAM_BIN_COUNT = 256;
const SHADOW_FRACTION = 0.05;
const HIGHLIGHT_FRACTION = 0.04;
const MAXIMUM_BLACK_POINT = 0.3;
const MINIMUM_WHITE_POINT = 0.55;
const MINIMUM_LEVEL_SPAN = 0.2;
const LUMA_RED_WEIGHT = 0.299;
const LUMA_GREEN_WEIGHT = 0.587;
const LUMA_BLUE_WEIGHT = 0.114;

// The brightest pixels of a scene (white shirts, lights, signs) and its darkest should be neutral.
// Whatever tint they carry is the tape's colour cast, so each channel is pulled until both ends are neutral.
export function computeColorCorrection(pixelData: Uint8ClampedArray, usablePixelCount: number): ColorCorrection {
  const pixelCount = Math.min(usablePixelCount, Math.floor(pixelData.length / CHANNELS_PER_PIXEL));
  if (pixelCount === 0) {
    return NEUTRAL_COLOR_CORRECTION;
  }

  const lumaHistogram = new Uint32Array(HISTOGRAM_BIN_COUNT);
  for (let pixelIndex = 0; pixelIndex < pixelCount; pixelIndex += 1) {
    const lumaBin = lumaOf(pixelData, pixelIndex * CHANNELS_PER_PIXEL);
    lumaHistogram[lumaBin] = (lumaHistogram[lumaBin] ?? 0) + 1;
  }
  const shadowLumaLimit = lumaPercentile(lumaHistogram, pixelCount * SHADOW_FRACTION);
  const highlightLumaLimit = lumaPercentile(lumaHistogram, pixelCount * (1 - HIGHLIGHT_FRACTION));

  const shadowSums = [0, 0, 0];
  const highlightSums = [0, 0, 0];
  let shadowCount = 0;
  let highlightCount = 0;
  for (let pixelIndex = 0; pixelIndex < pixelCount; pixelIndex += 1) {
    const offset = pixelIndex * CHANNELS_PER_PIXEL;
    const luma = lumaOf(pixelData, offset);
    if (luma <= shadowLumaLimit) {
      addChannels(shadowSums, pixelData, offset);
      shadowCount += 1;
    }
    if (luma >= highlightLumaLimit) {
      addChannels(highlightSums, pixelData, offset);
      highlightCount += 1;
    }
  }

  const blackPoints = shadowSums.map((sum) => Math.min(MAXIMUM_BLACK_POINT, sum / Math.max(1, shadowCount) / MAXIMUM_CHANNEL_VALUE));
  const whitePoints = highlightSums.map((sum, channelIndex) =>
    Math.max(MINIMUM_WHITE_POINT, (blackPoints[channelIndex] ?? 0) + MINIMUM_LEVEL_SPAN, sum / Math.max(1, highlightCount) / MAXIMUM_CHANNEL_VALUE)
  );

  return {
    channelBlackPoint: [blackPoints[0] ?? 0, blackPoints[1] ?? 0, blackPoints[2] ?? 0],
    channelWhitePoint: [whitePoints[0] ?? 1, whitePoints[1] ?? 1, whitePoints[2] ?? 1],
  };
}

export function blendCorrection(correction: ColorCorrection, strength: number): ColorCorrection {
  return {
    channelBlackPoint: mixTriple(NEUTRAL_COLOR_CORRECTION.channelBlackPoint, correction.channelBlackPoint, strength),
    channelWhitePoint: mixTriple(NEUTRAL_COLOR_CORRECTION.channelWhitePoint, correction.channelWhitePoint, strength),
  };
}

export function smoothCorrection(
  previous: ColorCorrection,
  next: ColorCorrection,
  smoothingFactor: number
): ColorCorrection {
  return {
    channelBlackPoint: mixTriple(previous.channelBlackPoint, next.channelBlackPoint, smoothingFactor),
    channelWhitePoint: mixTriple(previous.channelWhitePoint, next.channelWhitePoint, smoothingFactor),
  };
}

function lumaOf(pixelData: Uint8ClampedArray, offset: number): number {
  const luma =
    LUMA_RED_WEIGHT * (pixelData[offset] ?? 0) +
    LUMA_GREEN_WEIGHT * (pixelData[offset + 1] ?? 0) +
    LUMA_BLUE_WEIGHT * (pixelData[offset + 2] ?? 0);
  return Math.min(HISTOGRAM_BIN_COUNT - 1, Math.round(luma));
}

function lumaPercentile(histogram: Uint32Array, targetCount: number): number {
  let runningCount = 0;
  for (let binIndex = 0; binIndex < histogram.length; binIndex += 1) {
    runningCount += histogram[binIndex] ?? 0;
    if (runningCount >= targetCount) {
      return binIndex;
    }
  }
  return HISTOGRAM_BIN_COUNT - 1;
}

function addChannels(sums: number[], pixelData: Uint8ClampedArray, offset: number): void {
  for (let channelIndex = 0; channelIndex < CHANNEL_COUNT; channelIndex += 1) {
    sums[channelIndex] = (sums[channelIndex] ?? 0) + (pixelData[offset + channelIndex] ?? 0);
  }
}

function mixTriple(start: ChannelTriple, end: ChannelTriple, amount: number): ChannelTriple {
  return [
    start[0] + (end[0] - start[0]) * amount,
    start[1] + (end[1] - start[1]) * amount,
    start[2] + (end[2] - start[2]) * amount,
  ];
}
