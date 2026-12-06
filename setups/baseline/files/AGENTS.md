# AGENTS.md

<!-- Seeded by the agentic-field-notes baseline: this file is the project's own now. Keep only what an agent can't learn by reading the code, and stay under 200 lines (CTX-0001). -->

## Commands

- `scripts/check` runs every deterministic check. It must pass before you finish a turn and before you commit; a Stop hook and CI enforce it.

## How work runs here

- **One slice at a time.** Each slice is a file under `docs/slices/`, a branch, and one pull request. Never push to `main`.
- **When you start a session,** read the slice file's "Where I stopped", run `git log --oneline -20`, then run `scripts/check` to confirm the last session left things working.
- **Before you stop,** commit what passes with a message that says what changed, and update the slice file's "Where I stopped" and "Next step". Any session may end without warning.
- **When a correction repeats,** propose a check (a lint rule, a type, a test) rather than a new line in this file.

## Private data

- Real personal data and keys live in `private/`, which git ignores. Never commit them, copy them elsewhere in the repo, or put them in tests or fixtures. Fixtures are synthetic.
- If a secret is ever committed, say so at once: it must be rotated, not just deleted.

## Things the code doesn't tell you

<!-- Add facts here as you learn them: places where the code misleads, decisions not recorded elsewhere, corrections no check can express. Delete this comment when the first one lands. -->
