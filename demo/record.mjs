/**
 * Record the demo picture: pitch scenes, the live app, then the finished tape.
 * Each narration paragraph is held for exactly its audio duration (demo/build/timings.json).
 * Usage: node demo/record.mjs
 */
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildPitchPage, buildFinishedPage } from './pages.mjs';

const LIVE_APP_URL = 'https://tapebleed.vercel.app';
const VIEWPORT = { width: 1440, height: 900 };
const BUILD_DIRECTORY = resolve('demo/build');
const FONT_DIRECTORY_URL = pathToFileURL(resolve('node_modules/@fontsource')).href;
const SOURCE_CLIP_PATH = resolve('demo/source-tape.mp4');
const FINISHED_TAPE_PATH = resolve('demo/build/finished-tape.webm');
const PITCH_SEGMENT_COUNT = 4;
const FINISHED_SEGMENT_INDEX = 9;
const MILLISECONDS_PER_SECOND = 1000;
const CHROME_LAUNCH_ARGUMENTS = ['--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];

const timings = JSON.parse(readFileSync(resolve(BUILD_DIRECTORY, 'timings.json'), 'utf8'));
const segmentDurationMilliseconds = (segmentIndex) => timings[segmentIndex].seconds * MILLISECONDS_PER_SECOND;

writeFileSync(resolve(BUILD_DIRECTORY, 'pitch.html'), buildPitchPage(FONT_DIRECTORY_URL));
writeFileSync(
  resolve(BUILD_DIRECTORY, 'finished.html'),
  buildFinishedPage(
    FONT_DIRECTORY_URL,
    pathToFileURL(SOURCE_CLIP_PATH).href,
    pathToFileURL(FINISHED_TAPE_PATH).href,
  ),
);

async function installAppCaption(page) {
  await page.evaluate(() => {
    const bar = document.createElement('div');
    bar.id = 'demo-caption';
    bar.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);width:1120px;padding:10px 22px;border-radius:8px;background:rgba(10,10,10,0.92);border:1px solid #2a2a2a;color:#f5f1e8;font:500 18px/1.4 Inter,sans-serif;text-align:center;z-index:2147483647;pointer-events:none';
    document.body.appendChild(bar);
  });
}

async function setCaption(page, text) {
  await page.evaluate((captionText) => {
    if (typeof window.setCaption === 'function') {
      window.setCaption(captionText);
      return;
    }
    document.getElementById('demo-caption').textContent = captionText;
  }, text);
}

async function holdSegment(page, segmentIndex, startedAtMilliseconds) {
  const elapsed = Date.now() - startedAtMilliseconds;
  await page.waitForTimeout(Math.max(0, segmentDurationMilliseconds(segmentIndex) - elapsed));
}

async function runLiveSegment(page, segmentIndex) {
  const half = segmentDurationMilliseconds(segmentIndex) / 2;
  const compareSlider = page.getByLabel('Compare with original');
  switch (segmentIndex) {
    case 4:
      await page.setInputFiles('input[type="file"]', SOURCE_CLIP_PATH);
      await compareSlider.fill('0.5');
      break;
    case 5: {
      await compareSlider.scrollIntoViewIfNeeded();
      const sweepPositions = ['0.9', '0.8', '0.7', '0.6', '0.5', '0.4', '0.3', '0.2', '0.1', '0.3', '0.5'];
      for (const position of sweepPositions) {
        await compareSlider.fill(position);
        await page.waitForTimeout(segmentDurationMilliseconds(segmentIndex) / (sweepPositions.length + 1));
      }
      break;
    }
    case 6: {
      await compareSlider.fill('0');
      const adjustments = [
        ['Colour correction', '0', '0.8'],
        ['Noise reduction', '0', '0.6'],
        ['Sharpness', '0', '0.6'],
      ];
      const stepPause = segmentDurationMilliseconds(segmentIndex) / (adjustments.length * 2 + 1);
      for (const [label, offValue, onValue] of adjustments) {
        const slider = page.getByLabel(label);
        await slider.scrollIntoViewIfNeeded();
        await slider.fill(offValue);
        await page.waitForTimeout(stepPause);
        await slider.fill(onValue);
        await page.waitForTimeout(stepPause);
      }
      break;
    }
    case 7:
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
      await page.getByRole('button', { name: 'Age' }).click();
      await page.waitForTimeout(half);
      await page.getByRole('button', { name: 'Cursed Tape' }).click();
      break;
    case 8:
      await page.getByRole('button', { name: 'Restore' }).click();
      await page.getByRole('button', { name: 'Export video' }).click();
      break;
    default:
      throw new Error(`no live action for segment ${segmentIndex}`);
  }
}

mkdirSync(BUILD_DIRECTORY, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: CHROME_LAUNCH_ARGUMENTS });
const context = await browser.newContext({ viewport: VIEWPORT, recordVideo: { dir: BUILD_DIRECTORY, size: VIEWPORT } });
const page = await context.newPage();
const recordingStartedAt = Date.now();

await page.goto(pathToFileURL(resolve(BUILD_DIRECTORY, 'pitch.html')).href);
const narrationStartedAt = Date.now();
const startOffsetSeconds = (narrationStartedAt - recordingStartedAt) / MILLISECONDS_PER_SECOND;

for (let segmentIndex = 0; segmentIndex < timings.length; segmentIndex += 1) {
  const segmentStartedAt = Date.now();
  if (segmentIndex === PITCH_SEGMENT_COUNT) {
    await page.goto(LIVE_APP_URL, { waitUntil: 'networkidle' });
    await installAppCaption(page);
  }
  if (segmentIndex === FINISHED_SEGMENT_INDEX) {
    await page.goto(pathToFileURL(resolve(BUILD_DIRECTORY, 'finished.html')).href);
    await page.evaluate(() => window.startPair());
  }
  await setCaption(page, timings[segmentIndex].text);
  if (segmentIndex < PITCH_SEGMENT_COUNT) {
    await page.evaluate((sceneIndex) => window.playScene(sceneIndex), segmentIndex);
  } else if (segmentIndex < FINISHED_SEGMENT_INDEX) {
    await runLiveSegment(page, segmentIndex);
  }
  await holdSegment(page, segmentIndex, segmentStartedAt);
}

const videoPath = await page.video().path();
await context.close();
await browser.close();
renameSync(videoPath, resolve(BUILD_DIRECTORY, 'screen.webm'));
writeFileSync(resolve(BUILD_DIRECTORY, 'screen.json'), JSON.stringify({ startOffsetSeconds }));
console.log(`recorded, narration starts at ${startOffsetSeconds.toFixed(2)}s`);
