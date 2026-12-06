# CLAUDE.md

@AGENTS.md

## Claude Code in this repo

- **Capturing a source:** run `/capture <url | inbox/file>` for any URL or inbox file. It fetches with `scripts/fetch-source.mjs`. Then the `source-reader` subagent, the only reader of fetched text, extracts the claims, and `dedupe-checker` compares them with existing entries.
- **Hooks** (`.claude/settings.json`):
  - entries and manifests are validated after each edit
  - only the `source-reader` subagent may read files in `inbox/`
  - promoting an entry's status or raising it to E2 asks the user first
  - Stop runs `npm run check` when files changed
- **Permissions:** `git push` always asks. Force pushes, merges, and adding or managing labels are denied.
