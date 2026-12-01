export interface ColorCorrection {
  channelGain: readonly [number, number, number];
  blackPoint: number;
  whitePoint: number;
}

export const NEUTRAL_COLOR_CORRECTION: ColorCorrection = {
  channelGain: [1, 1, 1],
  blackPoint: 0,
  whitePoint: 1,
};

const CHANNELS_PER_PIXEL = 4;
const MAXIMUM_CHANNEL_VALUE = 255;
const HISTOGRAM_BIN_COUNT = 256;
const BLACK_PERCENTILE = 0.015;
const WHITE_PERCENTILE = 0.99;
const MINIMUM_CHANNEL_GAIN = 0.55;
const MAXIMUM_CHANNEL_GAIN = 1.8;
const MAXIMUM_BLACK_POINT = 0.15;
const MINIMUM_WHITE_POINT = 0.7;
const LUMA_RED_WEIGHT = 0.299;
const LUMA_GREEN_WEIGHT = 0.587;
const LUMA_BLUE_WEIGHT = 0.114;
const MINIMUM_CHANNEL_MEAN = 1;

export function computeColorCorrection(pixelData: Uint8ClampedArray, usablePixelCount: number): ColorCorrection {
  const pixelCount = Math.min(usablePixelCount, Math.floor(pixelData.length / CHANNELS_PER_PIXEL));
  if (pixelCount === 0) {
    return NEUTRAL_COLOR_CORRECTION;
  }

  let redSum = 0;
  let greenSum = 0;
  let blueSum = 0;
  const lumaHistogram = new Uint32Array(HISTOGRAM_BIN_COUNT);

  for (let pixelIndex = 0; pixelIndex < pixelCount; pixelIndex += 1) {
    const offset = pixelIndex * CHANNELS_PER_PIXEL;
    const red = pixelData[offset] ?? 0;
    const green = pixelData[offset + 1] ?? 0;
    const blue = pixelData[offset + 2] ?? 0;
    redSum += red;
    greenSum += green;
    blueSum += blue;
    const luma = LUMA_RED_WEIGHT * red + LUMA_GREEN_WEIGHT * green + LUMA_BLUE_WEIGHT * blue;
    const histogramBin = Math.min(HISTOGRAM_BIN_COUNT - 1, Math.round(luma));
    lumaHistogram[histogramBin] = (lumaHistogram[histogramBin] ?? 0) + 1;
  }

  const redMean = Math.max(MINIMUM_CHANNEL_MEAN, redSum / pixelCount);
  const greenMean = Math.max(MINIMUM_CHANNEL_MEAN, greenSum / pixelCount);
  const blueMean = Math.max(MINIMUM_CHANNEL_MEAN, blueSum / pixelCount);
  const grayTarget = (redMean + greenMean + blueMean) / 3;

  const blackPoint = Math.min(MAXIMUM_BLACK_POINT, percentileLuma(lumaHistogram, pixelCount, BLACK_PERCENTILE));
  const whitePoint = Math.max(MINIMUM_WHITE_POINT, percentileLuma(lumaHistogram, pixelCount, WHITE_PERCENTILE));

  return {
    channelGain: [
      clampGain(grayTarget / redMean),
      clampGain(grayTarget / greenMean),
      clampGain(grayTarget / blueMean),
    ],
    blackPoint,
    whitePoint,
  };
}

export function blendCorrection(correction: ColorCorrection, strength: number): ColorCorrection {
  return {
    channelGain: [
      mix(1, correction.channelGain[0], strength),
      mix(1, correction.channelGain[1], strength),
      mix(1, correction.channelGain[2], strength),
    ],
    blackPoint: mix(0, correction.blackPoint, strength),
    whitePoint: mix(1, correction.whitePoint, strength),
  };
}

export function smoothCorrection(
  previous: ColorCorrection,
  next: ColorCorrection,
  smoothingFactor: number
): ColorCorrection {
  return {
    channelGain: [
      mix(previous.channelGain[0], next.channelGain[0], smoothingFactor),
      mix(previous.channelGain[1], next.channelGain[1], smoothingFactor),
      mix(previous.channelGain[2], next.channelGain[2], smoothingFactor),
    ],
    blackPoint: mix(previous.blackPoint, next.blackPoint, smoothingFactor),
    whitePoint: mix(previous.whitePoint, next.whitePoint, smoothingFactor),
  };
}

function percentileLuma(histogram: Uint32Array, pixelCount: number, percentile: number): number {
  const targetCount = pixelCount * percentile;
  let runningCount = 0;
  for (let binIndex = 0; binIndex < histogram.length; binIndex += 1) {
    runningCount += histogram[binIndex] ?? 0;
    if (runningCount >= targetCount) {
      return binIndex / MAXIMUM_CHANNEL_VALUE;
    }
  }
  return 1;
}

function clampGain(gain: number): number {
  return Math.min(MAXIMUM_CHANNEL_GAIN, Math.max(MINIMUM_CHANNEL_GAIN, gain));
}

function mix(start: number, end: number, amount: number): number {
  return start + (end - start) * amount;
}
