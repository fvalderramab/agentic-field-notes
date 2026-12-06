# CLAUDE.md

@AGENTS.md

## Claude Code in this project

- **Stop hook:** `.claude/hooks/stop-check.sh` runs `scripts/check` before you end a turn with changes, and sends you back to fix failures, up to three times.
- **Permissions:** `.claude/settings.json` denies reading `.env` files and SSH keys, force pushes, hard resets and merging pull requests, and asks before any `git push`.
- **Setup:** this file, the hook and those settings come from the agentic-field-notes baseline, recorded in `.claude/setup.lock.json`. Change them there and pull the change with `/sync-setup`, rather than editing them here.
