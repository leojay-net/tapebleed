---
inclusion: always
---

# Code and design standards

## Code

- Descriptive names everywhere (`trackingErrorStrength`, never `t` or `amt`). Loop variables named for what they iterate.
- Small functions with a single responsibility. No dense chained lambdas; name any callback longer than a property access.
- Explicit types at module boundaries. No `any`. Validate all external input (uploaded files, model responses, environment variables) at the boundary.
- Errors are typed or carry context. No empty catch blocks, no unhandled promises.
- No dead code, no commented-out code, no TODO or FIXME notes, no emoji in code or UI. Comments explain why, not what.
- Named constants in one place; no magic numbers in shaders or components (pass them as uniforms from the parameter module).
- Secrets only from environment variables. `.env.example` documents every variable.

## Design

- The interface is a haunted VCR front panel: restrained, not kitsch. One primary colour (phosphor amber), one neutral scale (near-black to bone), one status colour (tape-error red). No gradients, no glow, no glassmorphism.
- Typography: one display face, one text face, one monospace face (for the counter and date stamp), self-hosted, with a type scale and tabular numerals.
- Custom SVG logo mark and wordmark, custom SVG icons on one grid and stroke weight. No icon libraries, no emoji.
- Every control has hover, focus-visible, active, disabled, loading and error states; fully keyboard operable; WCAG AA contrast.
- Motion is purposeful (tape load, play, eject, error) and respects `prefers-reduced-motion`.
- Designed empty, loading and failure states with short, specific copy. Responsive from 360px.
- Design tokens as CSS variables for colour, spacing, radius, type and motion.
