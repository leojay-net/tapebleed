<p align="center">
  <img src="assets/banner.png" alt="Tapebleed" width="100%" />
</p>

# Tapebleed

Tapebleed restores digitised VHS and camcorder footage in your browser. Drop in a video file made from an old tape and it corrects the colour cast, smooths noise, repairs dropout streaks, hides the static band along the bottom edge, realigns smeared colour, sharpens the picture and enlarges it to twice the size, while you watch. Export the cleaned video, with its sound, as a file.

Families have boxes of tapes that are wearing out. Digitising saves the footage but leaves it pink, soft, noisy and streaked. Everything here runs on your device: the video is never uploaded, which matters for family footage. The only network call is the optional mood request in Age mode.

A second mode, Age, does the opposite: it turns clean footage into a worn tape (colour bleed, a crawling tracking error, dropout streaks, head-switching noise, a camcorder date stamp, warbling audio) for filmmakers who want that look.

- Live app: https://tapebleed.vercel.app
- Kiroween category: Resurrection (a dying format given a second life with modern tools)
- Licence: MIT

## Restore mode

Three WebGL2 passes run on every frame:

| Pass | What it does |
|---|---|
| Repair | Removes dropout streaks by replacing outlier lines with the clean lines two above and below, hides the bottom static band, and applies the colour correction |
| Denoise | Edge-preserving 5 by 5 spatial smoothing plus a temporal blend with the previous frame that backs off where there is motion |
| Enhance | Realigns colour (tape records colour late), sharpens luma and tightens colour edges, adds local contrast, upscales 2x, and draws the compare split with Original and Restored labels |

Colour correction is measured from the video itself every 10 frames on a 64 by 48 sample. The brightest 4% of pixels (white shirts, lights, signs) and the darkest 5% should be neutral, so any tint they carry is treated as the tape's colour cast and each channel's black and white point is pulled to remove it. The result is smoothed over time. The measurement lives in `src/restore/colorStatistics.ts` and is unit tested. Because it assumes the brightest pixels are white, a scene whose brightest area is genuinely coloured (a pink floor, for example) is only partly corrected; the colour correction slider lets you back it off.

What it does not do: it cannot invent detail that was never recorded, and it does not correct the sideways wobble of unstable tape (time-base errors).

Audio passes through unchanged in Restore mode.

## Age mode

Six shader passes modelled on real tape behaviour: 240-line scanlines and softened luma, rightward colour smear, a tracking-error band that crawls up the picture, head-switching noise, white dropout streaks, per-line jitter and a date stamp. Audio goes through a Web Audio chain with a low-pass filter, wow and flutter, saturation and hiss. A mood description can set all the values: `POST /api/mood` (`api/mood.ts`) asks an OpenAI-compatible chat endpoint for a JSON settings object and validates it against the same schema as the manual controls, so the model can only choose numbers inside the allowed ranges. The route limits mood text to 200 characters, caps the model output, and allows 10 requests per client per minute. Without the three `MOOD_MODEL_*` variables it returns `MISSING_CONFIG` and the app shows the mood box as unavailable; the public demo runs without them.

Export records the processed canvas and audio with `MediaRecorder` (MP4 where supported, otherwise WebM).

## Run it

Requires Node 24 and pnpm.

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

To enable the mood feature, copy `.env.example` to `.env` and set `MOOD_MODEL_BASE_URL`, `MOOD_MODEL_API_KEY` and `MOOD_MODEL_NAME`. On Vercel, set the same three variables in the project settings.

## Verify

```bash
pnpm test:unit    # 111 unit, property and integration tests (Vitest, fast-check)
pnpm test:e2e     # 12 browser tests (Playwright, Chrome, axe accessibility)
pnpm build
```

The browser tests load a real video clip (`tests/fixtures/sample.mp4`), check the canvas renders processed frames, run the axe accessibility scan at 360px and 1280px, exercise both modes, and export a video and check the download.

## Project layout

```
api/mood.ts              mood route
server/rateLimiter.ts    per-client request limiter
src/restore/             restore settings and colour statistics
src/core/                age-mode parameters, presets, validation
src/rendering/           shader passes and both pipelines
src/audio/               Web Audio tape chain
src/export/              MediaRecorder export
src/components/          interface
.kiro/specs/             requirements, design and task list
.kiro/steering/          product, technology and standards guidance
```

## Known limits

- Mood-to-settings needs a configured model endpoint; the public demo runs without one, so use the presets and sliders there.
- Export plays the clip through in real time, so a 60-second clip takes 60 seconds to export.
- The app needs WebGL2 and `MediaRecorder`. If WebGL2 is missing it shows a "Pipeline initialization failed" error state; if `MediaRecorder` is missing, export shows "Export not supported".

## Demo video and test footage

`demo/` holds the scripts that produced the demo: `pitch.txt` (narration), `single-take.py` and `align-take.py` (voice-over and timing), `record.mjs` (records the live app with Playwright) and `prepare-export.mjs` (exports the finished tape from the live app).

The demo and the restore tests use 12 seconds of "Greater Pittsburgh International Airport 1988" from Wikimedia Commons, a real 1988 camcorder tape, licensed CC BY 3.0 (https://commons.wikimedia.org/wiki/File:Greater_Pittsburgh_International_Airport_1988.webm). Credit: the uploader's YouTube channel WHHFDT, as listed on the Commons page.
