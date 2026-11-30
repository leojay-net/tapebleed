# Requirements Document

## Introduction

Tapebleed is a browser-based application that transforms modern video clips into authentic VHS tape footage through physically-modelled visual and audio degradation. The system applies real-time WebGL2 shader effects and Web Audio processing to simulate the characteristics of worn VHS cassettes, including tracking errors, chroma bleed, head-switching noise, tape dropouts, wow and flutter, hiss, and saturation. A mood-driven parameter system allows users to describe the desired aesthetic, which is translated into validated parameter sets via an AI endpoint. The processed video and audio can be exported for use in creative projects.

## Glossary

- **Tapebleed_App**: The complete browser-based application including UI, rendering engine, audio processor, and export system
- **Parameter_Module**: TypeScript module that defines TapeParameters type and all valid parameter ranges as named constants
- **Tape_Pipeline**: WebGL2 rendering pipeline that applies shader effects in a fixed order
- **Audio_Chain**: Web Audio API graph that processes audio with tape-like degradation
- **Mood_Route**: Serverless endpoint at POST /api/mood that converts mood descriptions to validated TapeParameters
- **Export_System**: Component that captures processed video and audio streams and records them to a file
- **UI_Component**: React component implementing the haunted VCR interface
- **Parameter_Validator**: Zod schema that validates parameter objects against defined ranges
- **Shader_Pass**: Single WebGL2 fragment shader that processes one tape effect stage
- **Preset**: Named collection of TapeParameters representing a specific tape aesthetic
- **Mood_Model**: OpenAI-compatible chat completion endpoint configured via environment variables
- **Luma_Chroma_Pass**: Shader pass that simulates VHS bandwidth limits and colour bleed
- **Tracking_Error_Pass**: Shader pass that simulates tape tracking instability
- **Head_Switching_Pass**: Shader pass that adds noise at the bottom of the frame from head switching
- **Dropout_Pass**: Shader pass that simulates oxide shedding causing image dropouts
- **Jitter_Pass**: Shader pass that applies wow-driven horizontal distortion
- **Date_Stamp_Pass**: Shader pass that overlays camcorder date stamp
- **Low_Pass_Filter**: Audio node that limits frequency bandwidth to tape range
- **Modulated_Delay**: Audio node that applies time-varying delay for wow and flutter simulation
- **Noise_Generator**: Audio node that produces filtered noise for tape hiss
- **Saturation_Node**: Audio node that applies non-linear distortion
- **Media_Recorder**: Browser MediaRecorder API instance that encodes video and audio streams
- **Video_Element**: HTMLVideoElement containing the source video uploaded by the user
- **Canvas_Stream**: MediaStream captured from the WebGL canvas via captureStream()
- **Processed_Audio_Stream**: MediaStream containing the output of the Audio_Chain

## Requirements

### Requirement 1: Parameter Module with Ranges and Types

**User Story:** As a developer, I want a typed parameter module with named ranges, so that all components reference consistent parameter definitions and boundaries.

#### Acceptance Criteria

1. THE Parameter_Module SHALL export a TapeParameters TypeScript type with explicit types for all tape effect parameters
2. THE Parameter_Module SHALL define named constants for minimum and maximum values of every parameter range
3. THE Parameter_Module SHALL define at least three Presets as valid TapeParameters objects
4. WHEN any component needs parameter ranges, THE component SHALL import the ranges from the Parameter_Module
5. WHEN any component needs the TapeParameters type, THE component SHALL import the type from the Parameter_Module

### Requirement 2: Parameter Schema Validation

**User Story:** As a developer, I want parameter validation with zod, so that invalid parameters are rejected at system boundaries.

#### Acceptance Criteria

1. THE Parameter_Validator SHALL define a zod schema that validates all TapeParameters fields against their named ranges
2. WHEN a parameter value is outside its defined range, THE Parameter_Validator SHALL reject the validation with a typed error
3. WHEN a parameter field is missing, THE Parameter_Validator SHALL reject the validation with a typed error
4. WHEN a parameter value has incorrect type, THE Parameter_Validator SHALL reject the validation with a typed error
5. WHEN all parameters are valid, THE Parameter_Validator SHALL return the validated TapeParameters object

### Requirement 3: WebGL2 Tape Pipeline Initialization

**User Story:** As a user, I want real-time video processing, so that I can preview tape effects at full frame rate.

#### Acceptance Criteria

1. THE Tape_Pipeline SHALL initialize a WebGL2 rendering context
2. WHEN WebGL2 is not available, THE Tape_Pipeline SHALL return a typed error indicating WebGL2 is required
3. THE Tape_Pipeline SHALL compile six Shader_Passes in the fixed order: Luma_Chroma_Pass, Tracking_Error_Pass, Head_Switching_Pass, Dropout_Pass, Jitter_Pass, Date_Stamp_Pass
4. WHEN a Shader_Pass fails to compile, THE Tape_Pipeline SHALL return a typed error with the compilation log
5. THE Tape_Pipeline SHALL accept a Video_Element as the source texture

### Requirement 4: Shader Pass Execution Order

**User Story:** As a user, I want consistent tape effects, so that the visual degradation matches real VHS tape behavior.

#### Acceptance Criteria

1. THE Tape_Pipeline SHALL execute the Luma_Chroma_Pass first to limit bandwidth and bleed colours
2. THE Tape_Pipeline SHALL execute the Tracking_Error_Pass second to apply tracking instability
3. THE Tape_Pipeline SHALL execute the Head_Switching_Pass third to add bottom-frame noise
4. THE Tape_Pipeline SHALL execute the Dropout_Pass fourth to simulate oxide shedding
5. THE Tape_Pipeline SHALL execute the Jitter_Pass fifth to apply wow-driven horizontal distortion
6. THE Tape_Pipeline SHALL execute the Date_Stamp_Pass sixth to overlay the date stamp
7. THE Tape_Pipeline SHALL pass the output of each Shader_Pass as the input to the next Shader_Pass

### Requirement 5: Shader Pass Parameters

**User Story:** As a user, I want adjustable tape effects, so that I can control the intensity and character of degradation.

#### Acceptance Criteria

1. WHEN rendering a frame, THE Tape_Pipeline SHALL pass parameter values to each Shader_Pass as uniforms
2. THE Tape_Pipeline SHALL NOT include magic numbers in shader source code
3. THE Tape_Pipeline SHALL import all parameter ranges from the Parameter_Module
4. WHEN a parameter value changes, THE Tape_Pipeline SHALL update the corresponding uniform before the next frame

### Requirement 6: Frame-by-Frame Video Upload

**User Story:** As a user, I want to process my uploaded video, so that the tape effects are applied to my source footage.

#### Acceptance Criteria

1. WHEN a frame is ready, THE Tape_Pipeline SHALL upload the Video_Element as a texture to the GPU
2. THE Tape_Pipeline SHALL execute all Shader_Passes for the current frame
3. THE Tape_Pipeline SHALL render the final pass output to the canvas
4. THE Tape_Pipeline SHALL synchronize texture upload with the Video_Element playback position

### Requirement 7: Web Audio Chain Initialization

**User Story:** As a user, I want tape-like audio degradation, so that the audio matches the visual aesthetic.

#### Acceptance Criteria

1. THE Audio_Chain SHALL initialize a Web Audio API context
2. THE Audio_Chain SHALL create a Low_Pass_Filter node with cutoff frequency at tape bandwidth limit
3. THE Audio_Chain SHALL create a Modulated_Delay node for wow and flutter simulation
4. THE Audio_Chain SHALL create a Noise_Generator node for tape hiss
5. THE Audio_Chain SHALL create a Saturation_Node for non-linear distortion
6. THE Audio_Chain SHALL connect nodes in the order: source → Low_Pass_Filter → Modulated_Delay → Saturation_Node → Noise_Generator → destination

### Requirement 8: Audio Chain Parameters

**User Story:** As a user, I want adjustable audio degradation, so that I can control wow, flutter, hiss and saturation levels.

#### Acceptance Criteria

1. WHEN a TapeParameters object is provided, THE Audio_Chain SHALL apply the wow parameter to modulate the delay time
2. WHEN a TapeParameters object is provided, THE Audio_Chain SHALL apply the flutter parameter to modulate the delay rate
3. WHEN a TapeParameters object is provided, THE Audio_Chain SHALL apply the hiss parameter to control the Noise_Generator gain
4. WHEN a TapeParameters object is provided, THE Audio_Chain SHALL apply the saturation parameter to control the Saturation_Node curve
5. THE Audio_Chain SHALL import all parameter ranges from the Parameter_Module

### Requirement 9: Audio Stream Processing

**User Story:** As a user, I want synchronized audio degradation, so that audio effects match video playback.

#### Acceptance Criteria

1. WHEN a Video_Element is playing, THE Audio_Chain SHALL route the Video_Element audio through all processing nodes
2. THE Audio_Chain SHALL output a Processed_Audio_Stream
3. THE Audio_Chain SHALL maintain synchronization between audio processing and video playback within 20 milliseconds

### Requirement 10: Mood Route Endpoint

**User Story:** As a user, I want to describe the tape aesthetic with natural language, so that I don't need to manually adjust every parameter.

#### Acceptance Criteria

1. THE Mood_Route SHALL accept POST requests at /api/mood
2. WHEN a POST request is received, THE Mood_Route SHALL accept a JSON body with a mood field containing a string
3. WHEN the mood field is missing, THE Mood_Route SHALL return HTTP 400 with a typed error
4. WHEN the mood field is not a string, THE Mood_Route SHALL return HTTP 400 with a typed error

### Requirement 11: Mood Model Integration

**User Story:** As a developer, I want configurable AI endpoint integration, so that the mood feature works with any OpenAI-compatible API.

#### Acceptance Criteria

1. THE Mood_Route SHALL read the MOOD_MODEL_BASE_URL environment variable
2. THE Mood_Route SHALL read the MOOD_MODEL_API_KEY environment variable
3. THE Mood_Route SHALL read the MOOD_MODEL_NAME environment variable
4. WHEN any required environment variable is missing, THE Mood_Route SHALL return HTTP 503 with a typed error indicating the mood feature is unavailable
5. WHEN calling the Mood_Model, THE Mood_Route SHALL send the mood string as a chat completion prompt
6. WHEN the Mood_Model returns a response, THE Mood_Route SHALL parse the response as JSON

### Requirement 12: Mood Response Validation

**User Story:** As a user, I want reliable mood-to-parameter conversion, so that invalid AI responses don't break the application.

#### Acceptance Criteria

1. WHEN the Mood_Model response is received, THE Mood_Route SHALL validate the response with the Parameter_Validator
2. WHEN validation succeeds, THE Mood_Route SHALL return HTTP 200 with the validated TapeParameters object
3. WHEN validation fails, THE Mood_Route SHALL return HTTP 422 with a typed error indicating the AI response was out of range
4. WHEN the Mood_Model response is not valid JSON, THE Mood_Route SHALL return HTTP 422 with a typed error indicating malformed response
5. WHEN the Mood_Model request fails, THE Mood_Route SHALL return HTTP 502 with a typed error

### Requirement 13: Mood Route Fallback

**User Story:** As a user, I want the app to work without AI configuration, so that I can use presets even if the mood feature is unavailable.

#### Acceptance Criteria

1. WHEN the MOOD_MODEL_API_KEY environment variable is not set, THE Tapebleed_App SHALL continue to function with Presets
2. WHEN the MOOD_MODEL_API_KEY environment variable is not set, THE UI_Component SHALL disable the mood input field
3. WHEN the MOOD_MODEL_API_KEY environment variable is not set, THE UI_Component SHALL display a message indicating the mood feature is unavailable

### Requirement 14: Export System Initialization

**User Story:** As a user, I want to export my processed video, so that I can use it in my creative projects.

#### Acceptance Criteria

1. THE Export_System SHALL create a Canvas_Stream from the Tape_Pipeline canvas via captureStream()
2. THE Export_System SHALL combine the Canvas_Stream with the Processed_Audio_Stream
3. WHEN the browser supports MP4 encoding, THE Export_System SHALL create a Media_Recorder with MP4 format
4. WHEN the browser does not support MP4 encoding, THE Export_System SHALL create a Media_Recorder with WebM format
5. WHEN Media_Recorder creation fails, THE Export_System SHALL return a typed error

### Requirement 15: Export Recording

**User Story:** As a user, I want to record the processed video and audio, so that I can save the tape effect to a file.

#### Acceptance Criteria

1. WHEN export is started, THE Export_System SHALL start the Media_Recorder
2. WHEN export is started, THE Export_System SHALL play the Video_Element from the beginning
3. WHEN the Video_Element reaches the end, THE Export_System SHALL stop the Media_Recorder
4. WHEN the Media_Recorder stops, THE Export_System SHALL emit the recorded data as a Blob
5. WHEN the Media_Recorder stops, THE Export_System SHALL trigger a file download with a descriptive filename containing the format extension

### Requirement 16: Haunted VCR Interface Layout

**User Story:** As a user, I want a VCR-inspired interface, so that the application aesthetic matches the tape theme.

#### Acceptance Criteria

1. THE UI_Component SHALL render a video preview area displaying the Tape_Pipeline canvas
2. THE UI_Component SHALL render parameter controls for all adjustable TapeParameters
3. THE UI_Component SHALL render a mood input field and submit button
4. THE UI_Component SHALL render preset selection buttons for all defined Presets
5. THE UI_Component SHALL render an export button
6. THE UI_Component SHALL use the phosphor amber primary colour from design tokens
7. THE UI_Component SHALL use the near-black to bone neutral scale from design tokens
8. THE UI_Component SHALL use the tape-error red status colour from design tokens

### Requirement 17: Interface Control States

**User Story:** As a user, I want clear visual feedback on all controls, so that I understand the interface state.

#### Acceptance Criteria

1. THE UI_Component SHALL render hover states for all interactive controls
2. THE UI_Component SHALL render focus-visible states for all interactive controls
3. THE UI_Component SHALL render active states for all interactive controls
4. THE UI_Component SHALL render disabled states for controls that are not available
5. THE UI_Component SHALL render loading states when async operations are in progress
6. THE UI_Component SHALL render error states when operations fail

### Requirement 18: Interface Empty State

**User Story:** As a user, I want clear guidance when no video is loaded, so that I know what to do first.

#### Acceptance Criteria

1. WHEN no Video_Element is loaded, THE UI_Component SHALL render an empty state
2. THE UI_Component empty state SHALL display a message prompting the user to upload a video
3. THE UI_Component empty state SHALL render an upload button
4. THE UI_Component empty state SHALL disable all parameter controls in the empty state
5. THE UI_Component empty state SHALL disable the export button in the empty state

### Requirement 19: Interface Loading State

**User Story:** As a user, I want feedback during long operations, so that I know the application is working.

#### Acceptance Criteria

1. WHEN the Mood_Route request is in progress, THE UI_Component SHALL render a loading state on the mood submit button
2. WHEN export is in progress, THE UI_Component SHALL render a loading state on the export button
3. WHEN export is in progress, THE UI_Component SHALL disable all other controls
4. THE UI_Component SHALL display a progress indicator during export showing the Video_Element playback position

### Requirement 20: Interface Error State

**User Story:** As a user, I want clear error messages, so that I understand what went wrong and how to fix it.

#### Acceptance Criteria

1. WHEN the Mood_Route returns an error, THE UI_Component SHALL render an error state with the error message
2. WHEN video upload fails, THE UI_Component SHALL render an error state with a descriptive message
3. WHEN export fails, THE UI_Component SHALL render an error state with a descriptive message
4. WHEN WebGL2 is not available, THE UI_Component SHALL render an error state indicating the browser is not supported
5. THE UI_Component SHALL use the tape-error red colour for all error states

### Requirement 21: Keyboard Operability

**User Story:** As a user, I want full keyboard control, so that I can use the application without a mouse.

#### Acceptance Criteria

1. THE UI_Component SHALL allow focus on all interactive controls via Tab key
2. THE UI_Component SHALL allow activation of focused buttons via Enter or Space key
3. THE UI_Component SHALL allow adjustment of focused sliders via Arrow keys
4. THE UI_Component SHALL render visible focus indicators that meet WCAG AA contrast requirements
5. THE UI_Component SHALL maintain logical tab order from top to bottom, left to right

### Requirement 22: Reduced Motion Support

**User Story:** As a user with motion sensitivity, I want animations to be disabled when I request reduced motion, so that the interface is comfortable to use.

#### Acceptance Criteria

1. WHEN the user has prefers-reduced-motion enabled, THE UI_Component SHALL disable all non-essential animations
2. WHEN the user has prefers-reduced-motion enabled, THE UI_Component SHALL keep purposeful state transition animations that convey load, play, eject and error states
3. THE UI_Component SHALL apply reduced motion preferences via CSS media query

### Requirement 23: Responsive Layout

**User Story:** As a user on any device, I want the interface to work at my screen size, so that I can use the application on mobile or desktop.

#### Acceptance Criteria

1. THE UI_Component SHALL render a usable layout at 360 pixels viewport width
2. THE UI_Component SHALL render an optimized layout at 1280 pixels viewport width
3. THE UI_Component SHALL scale the video preview area proportionally to maintain aspect ratio
4. THE UI_Component SHALL reflow controls to vertical stacking on narrow viewports
5. THE UI_Component SHALL maintain minimum touch target size of 44 pixels on all interactive controls

### Requirement 24: Parameter Schema Tests

**User Story:** As a developer, I want automated parameter validation tests, so that schema changes don't break validation.

#### Acceptance Criteria

1. THE test suite SHALL include Vitest tests that verify the Parameter_Validator accepts all valid TapeParameters
2. THE test suite SHALL include Vitest tests that verify the Parameter_Validator rejects parameters outside defined ranges
3. THE test suite SHALL include Vitest tests that verify the Parameter_Validator rejects parameters with missing fields
4. THE test suite SHALL include Vitest tests that verify the Parameter_Validator rejects parameters with incorrect types

### Requirement 25: Mood Response Validation Tests

**User Story:** As a developer, I want automated mood response validation tests, so that invalid AI responses are caught by tests.

#### Acceptance Criteria

1. THE test suite SHALL include Vitest tests that verify valid Mood_Model responses pass validation
2. THE test suite SHALL include Vitest tests that verify out-of-range Mood_Model responses fail validation with typed errors
3. THE test suite SHALL include Vitest tests that verify malformed JSON Mood_Model responses fail validation with typed errors
4. THE test suite SHALL include Vitest tests that verify Mood_Model responses with missing fields fail validation with typed errors

### Requirement 26: Preset Range Tests

**User Story:** As a developer, I want automated preset validation tests, so that all shipped presets are guaranteed valid.

#### Acceptance Criteria

1. THE test suite SHALL include Vitest tests that verify every defined Preset passes Parameter_Validator validation
2. THE test suite SHALL include Vitest tests that verify every parameter in every Preset is within its defined range
3. THE test suite SHALL include Vitest tests that verify every Preset contains all required TapeParameters fields

### Requirement 27: Shader Pipeline Order Tests

**User Story:** As a developer, I want automated shader order tests, so that the pipeline execution order never changes accidentally.

#### Acceptance Criteria

1. THE test suite SHALL include Vitest tests that verify the Tape_Pipeline executes Luma_Chroma_Pass first
2. THE test suite SHALL include Vitest tests that verify the Tape_Pipeline executes Tracking_Error_Pass second
3. THE test suite SHALL include Vitest tests that verify the Tape_Pipeline executes Head_Switching_Pass third
4. THE test suite SHALL include Vitest tests that verify the Tape_Pipeline executes Dropout_Pass fourth
5. THE test suite SHALL include Vitest tests that verify the Tape_Pipeline executes Jitter_Pass fifth
6. THE test suite SHALL include Vitest tests that verify the Tape_Pipeline executes Date_Stamp_Pass sixth

### Requirement 28: Playwright Main Flow Tests

**User Story:** As a developer, I want automated end-to-end tests, so that the main user flow is verified on every build.

#### Acceptance Criteria

1. THE test suite SHALL include Playwright tests that verify video upload and preview at 360 pixels viewport width
2. THE test suite SHALL include Playwright tests that verify video upload and preview at 1280 pixels viewport width
3. THE test suite SHALL include Playwright tests that verify preset selection changes visible parameters
4. THE test suite SHALL include Playwright tests that verify parameter adjustment updates the preview
5. THE test suite SHALL include Playwright tests that verify export initiates Media_Recorder and triggers download

### Requirement 29: Accessibility Tests

**User Story:** As a developer, I want automated accessibility tests, so that the interface meets WCAG AA standards.

#### Acceptance Criteria

1. THE test suite SHALL include Playwright tests that run axe accessibility checks on the empty state
2. THE test suite SHALL include Playwright tests that run axe accessibility checks on the loaded state with video
3. THE test suite SHALL include Playwright tests that run axe accessibility checks on the loading state
4. THE test suite SHALL include Playwright tests that run axe accessibility checks on the error state
5. THE test suite SHALL include Playwright tests that verify all axe checks pass with no violations
