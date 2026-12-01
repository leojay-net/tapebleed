import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { statSync } from 'node:fs';

const SAMPLE_VIDEO_PATH = 'tests/fixtures/sample.mp4';
const VIEWPORTS = [
  { name: 'phone', width: 360, height: 780 },
  { name: 'desktop', width: 1280, height: 800 },
] as const;
const MINIMUM_DISTINCT_PIXEL_COLORS = 20;
const EXPORT_TIMEOUT_MILLISECONDS = 30_000;
const MINIMUM_EXPORT_BYTES = 10_000;

async function loadSampleVideo(page: Page): Promise<void> {
  await page.goto('/');
  await page.setInputFiles('input[type="file"]', SAMPLE_VIDEO_PATH);
  await expect(page.getByRole('button', { name: 'Export video' })).toBeVisible();
}

async function countDistinctCanvasColors(page: Page): Promise<number> {
  const screenshot = await page.locator('canvas').screenshot();
  const encodedImage = `data:image/png;base64,${screenshot.toString('base64')}`;
  return page.evaluate(async (imageSource) => {
    const image = new Image();
    image.src = imageSource;
    await image.decode();
    const probe = document.createElement('canvas');
    probe.width = 64;
    probe.height = 36;
    const probeContext = probe.getContext('2d');
    if (!probeContext) return 0;
    probeContext.drawImage(image, 0, 0, probe.width, probe.height);
    const pixels = probeContext.getImageData(0, 0, probe.width, probe.height).data;
    const distinctColors = new Set<string>();
    for (let pixelIndex = 0; pixelIndex < pixels.length; pixelIndex += 4) {
      distinctColors.add(`${pixels[pixelIndex]},${pixels[pixelIndex + 1]},${pixels[pixelIndex + 2]}`);
    }
    return distinctColors.size;
  }, encodedImage);
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.name} viewport`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test('empty state shows the upload prompt and has no accessibility violations', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'TAPEBLEED' })).toBeVisible();
      await expect(page.getByText('Drop a video clip')).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    test('a loaded clip renders processed frames and has no accessibility violations', async ({ page }) => {
      await loadSampleVideo(page);
      await page.waitForTimeout(1000);
      expect(await countDistinctCanvasColors(page)).toBeGreaterThan(MINIMUM_DISTINCT_PIXEL_COLORS);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    test('the page never scrolls sideways', async ({ page }) => {
      await loadSampleVideo(page);
      const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflows).toBe(false);
    });
  });
}

test('restore is the default mode and its sliders change the picture settings', async ({ page }) => {
  await loadSampleVideo(page);
  await expect(page.getByRole('heading', { name: 'Restoration' })).toBeVisible();
  const sharpnessSlider = page.getByLabel('Sharpness');
  await sharpnessSlider.fill('1');
  await expect(sharpnessSlider).toHaveValue('1');
  await page.getByRole('button', { name: 'Reset to automatic' }).click();
  await expect(sharpnessSlider).toHaveValue('0.6');
});

test('switching to age mode shows the presets and switching back restores the restore controls', async ({ page }) => {
  await loadSampleVideo(page);
  await page.getByRole('button', { name: 'Age' }).click();
  await expect(page.getByRole('button', { name: 'Cursed Tape' })).toBeVisible();
  await page.getByRole('button', { name: 'Restore' }).click();
  await expect(page.getByRole('heading', { name: 'Restoration' })).toBeVisible();
});

test('choosing the cursed tape preset changes the controls', async ({ page }) => {
  await loadSampleVideo(page);
  await page.getByRole('button', { name: 'Age' }).click();
  const lumaSlider = page.getByLabel('Luma Gain Reduction');
  const before = await lumaSlider.inputValue();
  await page.getByRole('button', { name: 'Cursed Tape' }).click();
  await expect(lumaSlider).not.toHaveValue(before);
});

test('an unavailable mood service shows a clear error and keeps the app usable', async ({ page }) => {
  await page.route('**/api/mood', (route) => route.fulfill({ status: 503, body: '{}' }));
  await loadSampleVideo(page);
  await page.getByRole('button', { name: 'Age' }).click();
  await page.getByPlaceholder(/home video/i).fill('a haunted hallway');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status')).toContainText(/unavailable/i);
  await expect(page.getByRole('button', { name: 'Export video' })).toBeVisible();
});

test('a file that is not a video shows the error state with a retry', async ({ page }) => {
  await page.goto('/');
  await page.setInputFiles('input[type="file"]', {
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not a video'),
  });
  await expect(page.getByText('Failed to load video')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Drop a video clip')).toBeVisible();
});

test('exporting the clip downloads a playable video file', async ({ page }) => {
  await loadSampleVideo(page);
  const downloadPromise = page.waitForEvent('download', { timeout: EXPORT_TIMEOUT_MILLISECONDS });
  await page.getByRole('button', { name: 'Export video' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.(webm|mp4)$/);
  const savedPath = await download.path();
  expect(statSync(savedPath).size).toBeGreaterThan(MINIMUM_EXPORT_BYTES);
});
