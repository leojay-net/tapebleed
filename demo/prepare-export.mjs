/**
 * Produce the finished tape shown at the end of the demo, using the live app.
 * Usage: node demo/prepare-export.mjs OUTPUT.webm
 */
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';

const LIVE_APP_URL = 'https://tapebleed.vercel.app';
const SOURCE_CLIP_PATH = resolve('demo/source-sunset.mp4');
const EXPORT_TIMEOUT_MILLISECONDS = 60_000;
const PRESET_SETTLE_MILLISECONDS = 800;
const CHROME_LAUNCH_ARGUMENTS = ['--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];

const outputPath = process.argv[2];
if (!outputPath) {
  throw new Error('usage: node demo/prepare-export.mjs OUTPUT.webm');
}

const browser = await chromium.launch({ channel: 'chrome', args: CHROME_LAUNCH_ARGUMENTS });
const page = await (await browser.newContext({ acceptDownloads: true })).newPage();
await page.goto(LIVE_APP_URL, { waitUntil: 'networkidle' });
await page.setInputFiles('input[type="file"]', SOURCE_CLIP_PATH);
await page.getByRole('button', { name: 'Cursed Tape' }).click();
await page.waitForTimeout(PRESET_SETTLE_MILLISECONDS);
const [download] = await Promise.all([
  page.waitForEvent('download', { timeout: EXPORT_TIMEOUT_MILLISECONDS }),
  page.getByRole('button', { name: 'Export video' }).click(),
]);
await download.saveAs(resolve(outputPath));
await browser.close();
console.log(`wrote ${outputPath}`);
