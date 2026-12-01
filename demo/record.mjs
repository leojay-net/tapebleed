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
const SOURCE_CLIP_PATH = resolve('demo/source-sunset.mp4');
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
  buildFinishedPage(FONT_DIRECTORY_URL, pathToFileURL(FINISHED_TAPE_PATH).href),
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
  const clickPreset = (name) => page.getByRole('button', { name }).click();
  const half = segmentDurationMilliseconds(segmentIndex) / 2;
  switch (segmentIndex) {
    case 4:
      await page.setInputFiles('input[type="file"]', SOURCE_CLIP_PATH);
      break;
    case 5:
      await clickPreset('Mint Condition');
      await page.waitForTimeout(half);
      await clickPreset('Well Loved');
      break;
    case 6:
      await clickPreset('Cursed Tape');
      break;
    case 7: {
      const slider = page.getByRole('slider', { name: 'Chroma Bleed Strength' });
      await slider.scrollIntoViewIfNeeded();
      await slider.focus();
      for (let step = 0; step < 6; step += 1) {
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(half / 6);
      }
      break;
    }
    case 8:
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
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
