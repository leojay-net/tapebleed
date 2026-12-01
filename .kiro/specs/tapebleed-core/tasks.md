# Implementation Plan: Tapebleed Core

## Overview

This plan breaks down the Tapebleed implementation into small, focused tasks that build incrementally toward a complete browser-based VHS tape effect application. Each task is scoped to be completable in one session and includes specific tests to validate correctness.

The implementation follows the technology stack: Vite + React + TypeScript (strict), pnpm package manager, pinned dependencies, deployed to Vercel with one serverless function for mood-to-parameters conversion.

## Tasks

- [x] 1. Initialize project structure and dependencies
  - Create Vite + React + TypeScript project with strict mode
  - Set up pnpm workspace with pinned dependency versions
  - Configure TypeScript with strict settings and path aliases
  - Set up Vitest and Playwright test runners
  - Create directory structure: src/core, src/rendering, src/audio, src/export, src/components, src/styles, api/, tests/
  - Add exact versions: react@18.3.1, typescript@5.6.3, vite@5.4.11, zod@3.23.8, vitest@2.1.5, @fast-check/vitest@0.1.3, @playwright/test@1.49.0, @axe-core/playwright@4.10.2
  - Create .env.example with MOOD_MODEL_BASE_URL, MOOD_MODEL_API_KEY, MOOD_MODEL_NAME
  - **Tests**: None (project setup)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 2. Create parameter module with types and constants
  - [x] 2.1 Define TapeParameters TypeScript interface in src/core/parameters.ts
    - Export interface with all 20+ parameter fields with explicit types
    - Include Luma/Chroma Pass parameters (lumaGainReduction, chromaBandwidthMHz, chromaBleedStrength)
    - Include Tracking Error Pass parameters (trackingErrorStrength, trackingJitterHz)
    - Include Head Switching Pass parameters (headSwitchingNoiseHeight, headSwitchingNoiseIntensity)
    - Include Dropout Pass parameters (dropoutFrequency, dropoutSizePx, dropoutCount)
    - Include Jitter Pass parameters (wowFrequencyHz, wowAmplitudePx)
    - Include Date Stamp Pass parameters (dateStampEnabled, dateStampText, dateStampPositionX, dateStampPositionY, dateStampOpacity)
    - Include Audio parameters (tapeHissGainDb, wowFlutterDepth, saturationAmount, lowPassCutoffHz)
    - **Tests**: Vitest unit test verifying interface exports correctly
    - _Requirements: 1.1_

  - [x] 2.2 Define named range constants for all parameters
    - Export constants for min/max values of each parameter (LUMA_GAIN_MIN, LUMA_GAIN_MAX, etc.)
    - Ensure at least 40+ constants covering all 20+ parameter ranges
    - **Tests**: Vitest unit test verifying all constants are defined with correct types
    - _Requirements: 1.2_

  - [x] 2.3 Create three preset TapeParameters objects
    - Export PRESET_MINT_CONDITION (minimal degradation)
    - Export PRESET_WELL_LOVED (moderate wear)
    - Export PRESET_CURSED_TAPE (extreme degradation)
    - Ensure all preset values are within defined ranges
    - **Tests**: Vitest unit test verifying presets have all required fields
    - _Requirements: 1.3_

- [x] 3. Implement parameter validation with zod
  - [x] 3.1 Create zod schema in src/core/validation.ts
    - Import all range constants from parameters module
    - Define TapeParametersSchema using z.object with all fields
    - Apply min/max constraints from imported constants
    - Apply integer constraints where needed (headSwitchingNoiseHeight, dropoutSizePx, dropoutCount)
    - Apply string length constraint on dateStampText (max 20 chars)
    - **Tests**: Vitest unit test verifying schema structure
    - _Requirements: 2.1_

  - [x] 3.2 Implement validation function with discriminated union return type
    - Export ValidationResult type (success/failure discriminated union)
    - Implement validateParameters function using safeParse
    - Return typed errors on validation failure
    - **Tests**: Vitest unit test for validation function signature
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x]* 3.3 Write property-based tests for validation
    - **Property 1: Preset Validation** - All presets validate successfully
    - **Property 2: Out-of-Range Parameter Rejection** - Parameters outside ranges are rejected
    - **Property 3: Missing Field Rejection** - Objects missing required fields are rejected
    - **Property 4: Type Violation Rejection** - Objects with wrong types are rejected
    - **Property 5: Valid Parameter Round-Trip** - Valid parameters round-trip through validation
    - Use fast-check arbitraries for parameter generation
    - Configure 100 iterations per property test
    - Tag each test with property number from design
    - **Tests**: Vitest property tests in tests/property/validation.property.test.ts (Properties 1-5)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 4. Checkpoint - Verify parameter module and validation
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement WebGL2 shader infrastructure
  - [x] 5.1 Create ShaderPass class in src/rendering/ShaderPass.ts
    - Implement constructor accepting WebGL2 context, fragment shader source, uniform names
    - Implement compile method returning PipelineResult
    - Implement setUniforms method accepting uniform value map
    - Implement render method accepting input texture and output framebuffer
    - Handle shader compilation errors with typed errors including compilation log
    - **Tests**: Vitest integration test with mock WebGL2 context
    - _Requirements: 3.3, 3.4_

  - [x] 5.2 Write fragment shader source files
    - Create src/rendering/shaders/luma-chroma.frag.glsl (bandwidth limiting and chroma bleed)
    - Create src/rendering/shaders/tracking-error.frag.glsl (vertical sync instability)
    - Create src/rendering/shaders/head-switching.frag.glsl (bottom-frame noise band)
    - Create src/rendering/shaders/dropout.frag.glsl (rectangular signal loss regions)
    - Create src/rendering/shaders/jitter.frag.glsl (horizontal wow distortion)
    - Create src/rendering/shaders/date-stamp.frag.glsl (text overlay sampling)
    - Use uniform declarations for all parameters (no magic numbers)
    - **Tests**: Vitest unit test verifying shader sources load and contain expected uniforms
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.2_

- [x] 6. Implement TapePipeline class
  - [x] 6.1 Create TapePipeline initialization in src/rendering/TapePipeline.ts
    - Implement static create method checking WebGL2 availability
    - Initialize WebGL2 rendering context from canvas
    - Return typed error if WebGL2 not available
    - Create ping-pong framebuffers and textures for multi-pass rendering
    - Create video texture for HTMLVideoElement uploads
    - **Tests**: Vitest integration test verifying initialization (may require headless GL or mock)
    - _Requirements: 3.1, 3.2, 3.5_

  - [x] 6.2 Compile shader passes in fixed order
    - Instantiate ShaderPass for each of 6 shaders in order: Luma_Chroma, Tracking_Error, Head_Switching, Dropout, Jitter, Date_Stamp
    - Compile all passes and handle compilation errors
    - Store passes in array maintaining execution order
    - **Tests**: Vitest unit test verifying pass order using test-only method getPassOrder()
    - _Requirements: 3.3, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [x] 6.3 Implement updateParameters method
    - Accept TapeParameters object
    - Map parameter fields to uniform names for each pass
    - Call setUniforms on each ShaderPass
    - Import range constants from parameter module for validation
    - **Tests**: Vitest unit test with mock ShaderPass verifying uniform calls
    - _Requirements: 5.1, 5.3, 5.4_

  - [x] 6.4 Implement renderFrame method
    - Upload HTMLVideoElement to video texture
    - Execute passes in ping-pong pattern (read texture A, write to FB with texture B, swap)
    - Final pass renders to canvas
    - Accept time parameter for time-varying effects
    - **Tests**: Vitest integration test with mock GL context verifying render calls
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 6.5 Write property-based test for shader uniform correctness
    - **Property 6: Shader Uniform Correctness** - All shader uniforms match TapeParameters fields
    - Use fast-check to generate valid TapeParameters
    - Mock WebGL uniform setters to capture calls
    - Verify each parameter maps to correct uniform
    - Configure 100 iterations
    - **Tests**: Vitest property test in tests/property/pipeline.property.test.ts (Property 6)
    - _Requirements: 5.1, 5.4_

- [x] 7. Checkpoint - Verify WebGL pipeline
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implement Web Audio chain
  - [ ] 8.1 Create AudioChain class in src/audio/AudioChain.ts
    - Implement constructor accepting HTMLVideoElement
    - Initialize Web Audio API context
    - Create MediaElementAudioSourceNode from video element
    - Create Low_Pass_Filter (BiquadFilterNode, lowpass type, Q=0.7071)
    - Create Modulated_Delay (DelayNode with LFO from OscillatorNode + GainNode)
    - Create Saturation_Node (WaveShaperNode with tanh curve)
    - Create Noise_Generator (AudioBufferSourceNode with pink noise buffer, looped)
    - Create MediaStreamAudioDestinationNode for output
    - Connect nodes in order: source → lowpass → delay → saturation → output, noise → output
    - **Tests**: Vitest integration test verifying node graph structure
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [ ] 8.2 Implement updateParameters method for audio
    - Accept TapeParameters object
    - Update lowPassFilter frequency from lowPassCutoffHz parameter
    - Update LFO frequency and gain from wowFrequencyHz and wowFlutterDepth parameters
    - Update noise gain from tapeHissGainDb parameter (convert dB to linear)
    - Regenerate saturation curve from saturationAmount parameter
    - Use setValueAtTime to avoid audio glitches
    - Import range constants from parameter module
    - **Tests**: Vitest unit test with mock audio nodes verifying parameter updates
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [ ] 8.3 Implement getOutputStream method
    - Return MediaStream from MediaStreamAudioDestinationNode
    - **Tests**: Vitest unit test verifying stream output
    - _Requirements: 9.2_

  - [ ]* 8.4 Write property-based test for audio node configuration
    - **Property 7: Audio Node Configuration Correctness** - All audio nodes match TapeParameters fields
    - Use fast-check to generate valid TapeParameters
    - Mock audio node setters to capture parameter updates
    - Verify lowPassCutoffHz, wowFrequencyHz, wowFlutterDepth, tapeHissGainDb, saturationAmount applied correctly
    - Configure 100 iterations
    - **Tests**: Vitest property test in tests/property/audio.property.test.ts (Property 7)
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [ ] 9. Checkpoint - Verify audio chain
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Implement mood-to-parameters serverless route
  - [ ] 10.1 Create mood route handler in api/mood.ts
    - Import VercelRequest, VercelResponse types
    - Validate HTTP method (POST only)
    - Parse request body and validate mood field presence and type
    - Return HTTP 400 with MISSING_MOOD or INVALID_MOOD_TYPE errors for bad input
    - **Tests**: Vitest unit test for request validation logic (extracted function)
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [ ] 10.2 Implement environment variable configuration
    - Read MOOD_MODEL_BASE_URL, MOOD_MODEL_API_KEY, MOOD_MODEL_NAME from process.env
    - Return HTTP 503 with MISSING_CONFIG error if any variable is missing
    - **Tests**: Vitest unit test verifying environment checks
    - _Requirements: 11.1, 11.2, 11.3, 11.4_

  - [ ] 10.3 Implement OpenAI-compatible chat completion call
    - Construct prompt with mood string and parameter schema documentation
    - Call chat completion endpoint with fetch
    - Handle network failures with HTTP 502 and MODEL_REQUEST_FAILED error
    - Parse response as JSON
    - Return HTTP 422 with MALFORMED_RESPONSE error if JSON parsing fails
    - **Tests**: Vitest integration test with mocked fetch responses
    - _Requirements: 11.5, 11.6, 12.4, 12.5_

  - [ ] 10.4 Implement response validation
    - Validate parsed response with validateParameters from validation module
    - Return HTTP 200 with validated TapeParameters on success
    - Return HTTP 422 with VALIDATION_FAILED error if validation fails
    - **Tests**: Vitest unit test for validation logic
    - _Requirements: 12.1, 12.2, 12.3_

  - [ ]* 10.5 Write property-based test for mood response handling
    - **Property 8: Mood Response Validation Handling** - All AI responses are correctly validated
    - Use fast-check to generate valid and invalid parameter objects
    - Test that valid responses return HTTP 200 with parameters
    - Test that invalid responses return HTTP 422 with typed errors
    - Test that malformed JSON returns HTTP 422
    - Configure 100 iterations
    - **Tests**: Vitest property test in tests/property/mood.property.test.ts (Property 8)
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [ ] 11. Checkpoint - Verify mood route
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 12. Implement export system
  - [ ] 12.1 Create ExportSystem class in src/export/ExportSystem.ts
    - Implement constructor accepting canvas MediaStream, audio MediaStream, HTMLVideoElement
    - Implement static detectSupportedFormat method checking MediaRecorder.isTypeSupported
    - Return 'video/mp4' if supported, else 'video/webm', else null
    - **Tests**: Vitest unit test with mocked MediaRecorder.isTypeSupported
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

  - [ ] 12.2 Implement startRecording method
    - Combine canvas and audio streams into single MediaStream
    - Create MediaRecorder with detected format and bitrate settings (5 Mbps video, 128 kbps audio)
    - Return typed error if format not supported
    - Register ondataavailable handler to collect chunks
    - Start MediaRecorder with 100ms timeslice
    - Seek video to start and play
    - Start progress monitoring interval
    - **Tests**: Vitest integration test with mock MediaRecorder
    - _Requirements: 15.1, 15.2_

  - [ ] 12.3 Implement stopRecording and downloadBlob methods
    - Stop MediaRecorder and return recorded Blob
    - Pause video element
    - Create object URL and trigger download via hidden anchor element
    - Generate filename with timestamp and format extension
    - **Tests**: Vitest unit test for download logic
    - _Requirements: 15.3, 15.4, 15.5_

  - [ ]* 12.4 Write integration test for export flow
    - Test full recording cycle: start → data collection → stop → blob generation
    - Verify progress callbacks fire correctly
    - Verify video element state transitions
    - **Tests**: Vitest integration test with mock MediaRecorder and video element
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 15.1, 15.2, 15.3, 15.4, 15.5_

- [ ] 13. Implement UI components foundation
  - [ ] 13.1 Create design token CSS variables in src/styles/tokens.css
    - Define color tokens: primary (phosphor amber), bg-dark, bg-light, text-primary (bone), text-secondary, error (tape-error red)
    - Define spacing scale: xs, sm, md, lg, xl
    - Define typography tokens: font families, text sizes
    - Define motion tokens: duration-fast, duration-normal, duration-slow, easing
    - Define radius and touch-target-min tokens
    - Add prefers-reduced-motion media query setting durations to 0ms
    - **Tests**: None (CSS tokens)
    - _Requirements: 16.6, 16.7, 16.8, 22.3_

  - [ ] 13.2 Create empty/loading/error state components
    - Create src/components/VideoUpload.tsx (empty state with upload button)
    - Create src/components/ErrorDisplay.tsx (error state with message and tape-error red styling)
    - Apply design tokens for colors, spacing, typography
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 20.1, 20.2, 20.3, 20.4, 20.5_

  - [ ] 13.3 Create VideoPreview component in src/components/VideoPreview.tsx
    - Render canvas element for TapePipeline output
    - Accept canvas ref from parent
    - Apply responsive sizing and aspect ratio preservation
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 16.1, 23.3_

- [ ] 14. Implement parameter controls UI
  - [ ] 14.1 Create PresetSelector component in src/components/ParameterControls.tsx
    - Render buttons for PRESET_MINT_CONDITION, PRESET_WELL_LOVED, PRESET_CURSED_TAPE
    - Implement hover, focus-visible, active states with design tokens
    - Call onPresetSelect callback with preset TapeParameters
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 16.4_

  - [ ] 14.2 Create MoodInput component
    - Render text input and submit button
    - Disable if mood feature unavailable (no API key)
    - Show loading state during API call
    - Show error message on failure (preserving previous parameters)
    - Call onMoodSubmit callback with mood string
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 16.3, 13.2, 13.3, 19.1, 20.1_

  - [ ] 14.3 Create ManualControls component with sliders for all parameters
    - Render labeled range inputs for all 20+ parameters grouped by effect stage
    - Use min/max from imported range constants
    - Implement keyboard arrow key adjustment
    - Apply hover, focus-visible, active, disabled states
    - Call onChange callback with updated TapeParameters
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 16.2, 17.1, 17.2, 17.3, 21.3_

  - [ ] 14.4 Create ExportButton component in src/components/ExportButton.tsx
    - Render export button
    - Show loading state with progress percentage during export
    - Disable button during export
    - Call onExport callback
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 16.5, 19.2, 19.3, 19.4_

- [ ] 15. Implement main TapebleedUI component
  - [ ] 15.1 Create TapebleedUI state management in src/components/TapebleedUI.tsx
    - Define UIState discriminated union (empty, loaded, playing, exporting, error)
    - Define MoodState discriminated union (idle, loading, success, error)
    - Initialize state with empty UIState and mint condition preset parameters
    - Create refs for canvas, pipeline, audioChain, exportSystem
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

  - [ ] 15.2 Implement video upload handler
    - Accept File from input element
    - Create HTMLVideoElement with object URL
    - Initialize TapePipeline and AudioChain on metadata loaded
    - Handle WebGL2 unavailable error
    - Start render loop with requestAnimationFrame
    - Transition UIState from empty to playing
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 9.1_

  - [ ] 15.3 Implement preset selection handler
    - Update parameters state with selected preset
    - Call updateParameters on pipeline and audio chain if initialized
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 5.4, 8.1, 8.2, 8.3, 8.4_

  - [ ] 15.4 Implement mood submission handler
    - Set MoodState to loading
    - Fetch POST /api/mood with mood string
    - Handle success: update parameters, call updateParameters on pipeline and audio
    - Handle errors: set MoodState error, preserve previous parameters
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 12.1, 12.2, 12.3, 12.4, 12.5_

  - [ ] 15.5 Implement export handler
    - Detect supported format with ExportSystem.detectSupportedFormat
    - Capture canvas stream with captureStream(60)
    - Get audio output stream from AudioChain
    - Create ExportSystem and start recording
    - Transition UIState to exporting with progress updates
    - On completion, download blob and transition back to playing
    - Handle errors: set UIState error
    - **Tests**: None (UI components tested in e2e)
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 15.1, 15.2, 15.3, 15.4, 15.5_

  - [ ] 15.6 Implement keyboard navigation and accessibility
    - Ensure all controls are focusable with Tab
    - Render visible focus indicators meeting WCAG AA contrast (3:1)
    - Apply logical tab order: upload → presets → mood → manual controls → export
    - Add aria-live regions for error messages
    - Add aria-busy for loading states
    - Add disabled attributes and visual dimming for disabled controls
    - **Tests**: None (accessibility tested in Playwright with axe)
    - _Requirements: 21.1, 21.2, 21.3, 21.4, 21.5_

- [ ] 16. Implement responsive layout
  - [ ] 16.1 Add responsive CSS in src/styles/globals.css
    - Apply mobile-first layout: 360px viewport minimum
    - Stack controls vertically on narrow viewports
    - Use CSS Grid for desktop layout (768px+)
    - Scale video preview proportionally maintaining aspect ratio
    - Ensure minimum touch target size of 44px on all controls
    - **Tests**: None (responsive tested in Playwright at 360px and 1280px)
    - _Requirements: 23.1, 23.2, 23.3, 23.4, 23.5_

- [ ] 17. Checkpoint - Verify UI components
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 18. Write end-to-end tests with Playwright
  - [ ]* 18.1 Write main flow tests at multiple viewports
    - Test video upload and preview at 360px viewport width
    - Test video upload and preview at 1280px viewport width
    - Test preset selection changes visible parameters (verify UI update)
    - Test parameter adjustment updates preview (slider interaction)
    - Test export initiates MediaRecorder and triggers download (mock download)
    - Use test fixture video file: test-fixtures/sample-video.mp4 (1920x1080, 5 seconds, 30fps)
    - **Tests**: Playwright e2e tests in tests/e2e/main-flow.spec.ts
    - _Requirements: 28.1, 28.2, 28.3, 28.4, 28.5_

  - [ ]* 18.2 Write keyboard navigation tests
    - Test Tab key focus traversal through all controls
    - Test Enter/Space activation of buttons
    - Test Arrow key adjustment of sliders
    - Verify focus indicators visible on all interactive elements
    - Verify logical tab order maintained
    - **Tests**: Playwright e2e tests in tests/e2e/keyboard.spec.ts
    - _Requirements: 21.1, 21.2, 21.3, 21.4, 21.5_

  - [ ]* 18.3 Write accessibility tests with axe
    - Run axe checks on empty state (no video loaded)
    - Run axe checks on loaded state (video playing)
    - Run axe checks on loading state (mood API call in progress)
    - Run axe checks on error state (WebGL2 unavailable or export failure)
    - Verify zero violations in all states
    - **Tests**: Playwright e2e tests in tests/e2e/accessibility.spec.ts with @axe-core/playwright
    - _Requirements: 29.1, 29.2, 29.3, 29.4, 29.5_

  - [ ]* 18.4 Write responsive layout tests
    - Verify layout at 360px viewport (vertical stacking)
    - Verify layout at 1280px viewport (grid layout)
    - Verify video preview aspect ratio preservation
    - Verify minimum touch target sizes (44px)
    - Take screenshots for visual regression
    - **Tests**: Playwright e2e tests in tests/e2e/responsive.spec.ts
    - _Requirements: 23.1, 23.2, 23.3, 23.4, 23.5_

- [ ] 19. Create test fixtures and final test validation
  - [ ] 19.1 Add test fixture video files
    - Add test-fixtures/sample-video.mp4 (1920x1080, 5 seconds, 30fps)
    - Add test-fixtures/short-clip.webm (640x480, 2 seconds, 24fps)
    - Add test-fixtures/invalid-format.avi (for error testing)
    - **Tests**: None (test fixtures)
    - _Requirements: Testing strategy_

  - [ ]* 19.2 Run full test suite and verify coverage
    - Run pnpm test:unit (Vitest unit tests)
    - Run pnpm test:property (Vitest property tests with 100 iterations each)
    - Run pnpm test:integration (Vitest integration tests)
    - Run pnpm test:e2e (Playwright e2e tests)
    - Verify all 8 correctness properties pass
    - Verify zero accessibility violations
    - Verify test coverage ≥ 80% for unit-testable code
    - **Tests**: Full test suite execution
    - _Requirements: All testing requirements 24-29_

- [ ] 20. Checkpoint - Verify complete application
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 21. Configure Vercel deployment
  - [ ] 21.1 Create vercel.json configuration
    - Configure build command: pnpm build
    - Configure output directory: dist
    - Configure serverless function: api/mood.ts with Node.js 18 runtime
    - Set environment variable placeholders for MOOD_MODEL_BASE_URL, MOOD_MODEL_API_KEY, MOOD_MODEL_NAME
    - **Tests**: None (deployment config)
    - _Requirements: Deployment to Vercel_

  - [ ] 21.2 Configure Vercel project and environment variables
    - Create Vercel project linked to repository
    - Add environment variables in Vercel dashboard (MOOD_MODEL_BASE_URL, MOOD_MODEL_API_KEY, MOOD_MODEL_NAME)
    - Configure automatic deployments for main branch
    - Configure preview deployments for PRs
    - **Tests**: None (deployment config)
    - _Requirements: Deployment to Vercel_

  - [ ] 21.3 Deploy to Vercel and verify production build
    - Push to main branch to trigger deployment
    - Verify static site hosted on CDN
    - Verify /api/mood serverless function accessible
    - Test mood feature with production environment variables
    - Verify HTTPS and preview deployments working
    - **Tests**: Manual verification in production
    - _Requirements: Deployment to Vercel_

- [ ] 22. Write comprehensive README documentation
  - Create README.md with project overview, Kiroween category explanation (Resurrection)
  - Document technology stack: Vite, React, TypeScript, WebGL2, Web Audio API, Vercel
  - Add setup instructions: pnpm install, environment variable configuration
  - Add development commands: pnpm dev, pnpm test:unit, pnpm test:property, pnpm test:integration, pnpm test:e2e, pnpm build
  - Document architecture: parameter module, WebGL pipeline, audio chain, mood route, export system
  - Explain testing strategy: unit tests, property-based tests (8 correctness properties), integration tests, e2e tests with Playwright and axe
  - Document mood-to-parameters feature and fallback behavior without API key
  - Add usage guide: upload video, describe mood or select preset, adjust parameters, export
  - Document browser requirements: WebGL2, Web Audio API, MediaRecorder (Chrome, Firefox, Edge)
  - Add deployment instructions for Vercel
  - Include license information (MIT)
  - **Tests**: None (documentation)
  - _Requirements: Documentation_

## Notes

- Tasks marked with `*` are optional test-related sub-tasks and can be skipped for faster MVP (though strongly recommended for correctness)
- Each task references specific requirements for traceability
- Property-based tests validate the 8 universal correctness properties defined in the design document
- Vitest is used for unit, property, and integration tests; Playwright for e2e tests
- All dependencies are pinned to exact versions as specified in steering files
- The architecture follows strict separation: parameter module as single source of truth, zod validation at boundaries, typed errors throughout
- Checkpoints ensure incremental validation at logical breaks (parameter module, WebGL pipeline, audio chain, mood route, complete UI)
- Testing strategy follows the testing pyramid: many unit tests, property tests for universal properties, fewer integration tests, selective e2e tests
- Deployment to Vercel includes static site on CDN and one serverless function at /api/mood

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["3.3"] },
    { "id": 6, "tasks": ["4"] },
    { "id": 7, "tasks": ["5.1", "5.2"] },
    { "id": 8, "tasks": ["6.1"] },
    { "id": 9, "tasks": ["6.2"] },
    { "id": 10, "tasks": ["6.3", "6.4"] },
    { "id": 11, "tasks": ["6.5"] },
    { "id": 12, "tasks": ["7"] },
    { "id": 13, "tasks": ["8.1"] },
    { "id": 14, "tasks": ["8.2", "8.3"] },
    { "id": 15, "tasks": ["8.4"] },
    { "id": 16, "tasks": ["9"] },
    { "id": 17, "tasks": ["10.1", "10.2"] },
    { "id": 18, "tasks": ["10.3"] },
    { "id": 19, "tasks": ["10.4"] },
    { "id": 20, "tasks": ["10.5"] },
    { "id": 21, "tasks": ["11"] },
    { "id": 22, "tasks": ["12.1", "12.2"] },
    { "id": 23, "tasks": ["12.3"] },
    { "id": 24, "tasks": ["12.4"] },
    { "id": 25, "tasks": ["13.1", "13.2", "13.3"] },
    { "id": 26, "tasks": ["14.1", "14.2", "14.3", "14.4"] },
    { "id": 27, "tasks": ["15.1"] },
    { "id": 28, "tasks": ["15.2"] },
    { "id": 29, "tasks": ["15.3", "15.4"] },
    { "id": 30, "tasks": ["15.5"] },
    { "id": 31, "tasks": ["15.6"] },
    { "id": 32, "tasks": ["16.1"] },
    { "id": 33, "tasks": ["17"] },
    { "id": 34, "tasks": ["18.1", "18.2", "18.3", "18.4"] },
    { "id": 35, "tasks": ["19.1"] },
    { "id": 36, "tasks": ["19.2"] },
    { "id": 37, "tasks": ["20"] },
    { "id": 38, "tasks": ["21.1", "21.2"] },
    { "id": 39, "tasks": ["21.3"] },
    { "id": 40, "tasks": ["22"] }
  ]
}
```
