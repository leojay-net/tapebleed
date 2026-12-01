<p align="center">
  <img src="assets/banner.png" alt="Tapebleed" width="100%" />
</p>

# Tapebleed

Tapebleed turns any video clip into footage that looks and sounds like a worn VHS tape. Drop in a clip, pick a preset or describe a mood ("a 1993 home video found in a haunted house"), and watch tracking errors, colour bleed, tape dropouts, head-switching noise, a camcorder date stamp and warbling audio appear in real time. Export the result as a video file.

Everything runs in your browser. The clip is never uploaded; the only network call is the optional mood-to-settings request, which carries your text and nothing else.

- Live app: https://tapebleed.vercel.app
- Kiroween category: Resurrection (a dead technology brought back with modern tools)
- Licence: MIT

## How it works

The picture goes through six WebGL2 shader passes in a fixed order, each modelled on a real tape artifact:

| Pass | What it simulates |
|---|---|
| Luma and chroma | Limited colour bandwidth: colour smears sideways, brightness loses gain |
| Tracking error | The picture drifts vertically as the tape loses sync |
| Head switching | A band of noise at the bottom edge where the video heads swap |
| Dropout | Short bursts of signal loss where oxide has shed from the tape |
| Jitter | Horizontal wobble from uneven tape speed ("wow") |
| Date stamp | The camcorder timestamp, drawn from a texture |

Audio runs through a Web Audio chain with a low-pass filter for the narrow tape bandwidth, wow and flutter from a modulated delay, saturation and tape hiss. Export records the processed canvas and audio with `MediaRecorder` (MP4 where the browser supports it, otherwise WebM).

All tuning values live in one module, `src/core/parameters.ts`, with named ranges, three presets (Mint Condition, Well Loved, Cursed Tape) and a zod schema in `src/core/validation.ts`.

### Mood to settings

`POST /api/mood` (`api/mood.ts`) sends the mood text to an OpenAI-compatible chat endpoint and asks for a JSON settings object. The reply is validated against the same schema as the manual controls, so the model can only choose numbers inside the allowed ranges; anything else is rejected with a typed error. The route limits mood text to 200 characters, caps the model output, and allows 10 requests per client per minute. Without the three `MOOD_MODEL_*` variables the route returns `MISSING_CONFIG` and the app shows the mood box as unavailable while presets and manual controls keep working.

## Run it

Requires Node 24 and pnpm.

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

To enable the mood feature, copy `.env.example` to `.env` and set `MOOD_MODEL_BASE_URL`, `MOOD_MODEL_API_KEY` and `MOOD_MODEL_NAME`. On Vercel, set the same three variables in the project settings.

## Verify

```bash
pnpm test:unit    # 101 unit, property and integration tests (Vitest, fast-check)
pnpm test:e2e     # 10 browser tests (Playwright, Chrome, axe accessibility)
pnpm build
```

The browser tests load a real video clip (`tests/fixtures/sample.mp4`), check the canvas renders processed frames, run the axe accessibility scan at 360px and 1280px, and export a video and check the download. They were also run against the live deployment on 1 December 2026 and all 10 passed.

An exported file from the Cursed Tape preset was inspected with `ffprobe`: VP8 video, Opus audio, 640 by 360.

## Project layout

```
api/mood.ts              mood route
server/rateLimiter.ts    per-client request limiter
src/core/                parameters, presets, validation
src/rendering/           shader passes and the pipeline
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

## Demo video

`demo/` holds the scripts that produced the demo: `pitch.txt` (narration), `single-take.py` and `align-take.py` (voice-over and timing), `record.mjs` (records the live app with Playwright), `prepare-export.mjs` (exports the finished tape from the live app). The source clip `source-clip.mp4` is 10 seconds of "Dali-Girls-playing-20241229.webm" from Wikimedia Commons, released under CC0.
