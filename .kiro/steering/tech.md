---
inclusion: always
---

# Technology

- **App:** Vite + React + TypeScript (strict), deployed as a static site plus one serverless function on Vercel. Pin every dependency to an exact version taken from the npm registry; commit the lockfile. Use pnpm.
- **Rendering:** WebGL2 fragment shaders, one shader pass per tape stage, composed in a fixed order. The source is an HTMLVideoElement uploaded as a texture each frame.
- **Audio:** Web Audio API graph (low-pass to tape bandwidth, wow and flutter via a modulated delay, hiss from filtered noise, saturation).
- **Export:** `canvas.captureStream()` plus the processed audio stream into `MediaRecorder` (WebM; MP4 where the browser supports it).
- **Mood to parameters:** a single serverless route `POST /api/mood` calls an OpenAI-compatible chat completion endpoint configured by environment variables (`MOOD_MODEL_BASE_URL`, `MOOD_MODEL_API_KEY`, `MOOD_MODEL_NAME`). The response must be JSON and is validated with zod against the parameter schema; out-of-range or malformed output is rejected with a typed error and the UI keeps the previous parameters. Without a configured key, the app still works with hand-tuned presets.
- **Parameters** are one typed object (`TapeParameters`) with named ranges as constants in one module. The engine, the presets, the mood route and the UI all import from it.
- **Tests:** Vitest for the parameter schema, mood-response validation, preset ranges and the shader pipeline ordering; Playwright for the main flow at 360px and 1280px with an axe accessibility check.
