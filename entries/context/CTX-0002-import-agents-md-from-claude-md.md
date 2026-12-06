---
id: CTX-0002
title: "Keep AGENTS.md canonical and import it from CLAUDE.md"
summary: "Claude Code reads AGENTS.md on its own only when no CLAUDE.md exists, so a project that has a CLAUDE.md should import AGENTS.md with an @AGENTS.md line, which never loads it twice."
status: unverified
evidence: E1
claim_type: feature-fact
applies_to:
  - tool: claude-code
    versions: ">=2.1.277"
sources:
  - url: https://code.claude.com/docs/en/memory
    type: docs
    level: E1
    title: "How Claude remembers your project"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "Keeping the import never makes Claude read `AGENTS.md` twice, whichever Project instructions value you use."
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-03-06
volatility: high
tags: [claude-md, agents-md, imports, instructions]
related: [CTX-0001]
---

## Claim

Since v2.1.277, Claude Code reads `AGENTS.md` as project instructions on its own, but by default only when there is no `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` in the working directory or above it. A `CLAUDE.md` whose first line is `@AGENTS.md` loads it in every case, and the docs say the import never makes Claude read it twice.

## Why it matters

AGENTS.md is the file other coding agents read, so keeping it canonical means one set of instructions for every tool. Relying on Claude Code reading it natively is fragile, because adding any `CLAUDE.md` or `CLAUDE.local.md` silently stops it. That includes a personal `CLAUDE.local.md` that's never committed. The import works whatever files exist and whatever the user's settings say. This justifies the shape of the baseline's `instructions` item: `AGENTS.md` holds the instructions, and `CLAUDE.md` imports it and adds only Claude-specific lines.

## How to apply

```markdown
@AGENTS.md

## Claude Code in this repo

- Claude-specific notes only, such as hooks and skills.
```

- Put the import on its own line and don't wrap it in backticks: code spans and fenced blocks aren't imported.
- Confirm it loaded with `/context all`, under "Memory files".
- Don't write "read AGENTS.md" in words instead of importing it: Claude sees the file only if it decides to open it.
- If a SessionStart hook prints AGENTS.md, remove it, because it adds a second copy.

## Evidence

- **Claude Code memory docs** (Anthropic, accessed 2026-12-06):
  - AGENTS.md is read natively from v2.1.277, by default only when no CLAUDE.md variant is on the path.
  - Adding a `CLAUDE.local.md` stops that native read.
  - Keeping an `@AGENTS.md` import never double-loads the file.
  - The docs recommend the import whenever the project also has a CLAUDE.md, or sessions can't read AGENTS.md directly.
  - A symlink from CLAUDE.md to AGENTS.md is an alternative with limits: Edit and Write refuse to write through it, and on Windows Git may check it out as a one-line text file.
  - Some sessions read CLAUDE.md only: versions before v2.1.277, sessions with the built-in plugin disabled, and, before v2.1.281, some Bedrock or telemetry-disabled sessions.

  These are official statements; the page shows no date.

## Caveats

- Imports organize but don't save context: the imported file loads with the one that imports it.
- The "Project instructions" setting, which can make Claude read both files natively, is honored only in user, `--settings` or managed settings. A repository can't commit it, which is another reason to import.
- `InstructionsLoaded` hooks fire for an imported AGENTS.md, but not for one read natively.
- This repo uses the same pattern: `CLAUDE.md` starts with `@AGENTS.md`.

## History

- 2026-12-06: captured from "How Claude remembers your project" (unverified, E1).
