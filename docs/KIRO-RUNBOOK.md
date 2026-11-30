# Kiro runbook

Tapebleed must be built with Kiro (Kiroween rule). Steering files in `.kiro/steering/` were written by hand; requirements, design, tasks and code are produced by Kiro.

## One-time setup (owner)

1. Install the Kiro CLI: `curl -fsSL https://cli.kiro.dev/install | bash`
2. Sign in: `~/.local/bin/kiro-cli login` (browser; GitHub, Google or Builder ID)
3. Check: `~/.local/bin/kiro-cli whoami`
4. Request the Kiroween free credits from the Devpost page.

## Build loop

Spec first, in spec mode, from the project root:

    kiro-cli chat --v3 --no-interactive --mode spec --trust-all-tools "Create a feature spec for Tapebleed's core: the WebGL2 tape pipeline, the Web Audio tape chain, TapeParameters with presets, and export. Follow the steering files."

Then implement task by task:

    kiro-cli chat --v3 --no-interactive --trust-all-tools "Implement the next unchecked task in .kiro/specs/<spec>/tasks.md, run the tests, and mark it done."

Hooks in `.kiro/hooks/` run the tests and type check on save.
