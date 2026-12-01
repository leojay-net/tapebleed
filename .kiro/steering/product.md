---
inclusion: always
---

# Product: Tapebleed

Tapebleed resurrects old VHS footage. Its main mode restores a digitised tape (colour, noise, dropouts, bottom static band, sharpness, upscaling). Its second mode, Age, does the reverse: you drop in a modern clip, describe a mood ("a 1993 home video found in a haunted house"), and Tapebleed turns it into footage that looks and sounds like it was recorded on a worn VHS cassette: tracking errors, chroma bleed, head-switching noise at the bottom of the frame, tape dropouts, a camcorder date stamp, warbling audio.

Kiroween category: **Resurrection** (a dead technology brought back with modern tools). Secondary fit: Costume Contest (the interface itself is a haunted VCR).

## What makes it more than a filter

- **The effects are modelled on real tape behaviour,** not a generic noise overlay. Each artifact is a named stage with documented physical cause (luma/chroma bandwidth limits, head-switching, dropout from oxide shedding, tape stretch causing wow and flutter).
- **A mood prompt drives the parameters.** A language model turns the mood into a validated parameter set (tape generation, wear, tracking stability, colour bleed, date stamp text, audio warble). The model only chooses numbers inside documented ranges; the deterministic engine renders.
- **It runs in the browser, in real time,** on WebGL2 shaders, so the preview plays at full frame rate and the file never leaves the device. Export records the processed canvas and audio.

## Users and the demo story

Creators making horror shorts, music videos and found-footage scenes, who today buy plugin packs or spend hours in an editor. The demo: drop a phone clip of a hallway, type a mood, watch it become a cursed tape, scrub the "tape wear" knob, export.

## Non-goals

No accounts, no server-side video storage, no editing timeline.
