---
id: CTX-0001
title: "Instruction files hold only what Claude can't find in the repo"
summary: "Put in CLAUDE.md or AGENTS.md only what Claude can't learn by reading the code, or would otherwise rediscover every session, and keep the file short."
status: unverified
evidence: E1
claim_type: practice
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://code.claude.com/docs/en/best-practices
    type: docs
    level: E1
    title: "Best practices for Claude Code"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "Only write down what Claude can't find by reading the repo, or what it would otherwise spend time rediscovering every session."
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [claude-md, agents-md, instructions]
related: []
---

## Claim

Instruction files (CLAUDE.md, AGENTS.md) should hold only what Claude can't learn by reading the repository, or would otherwise spend time rediscovering every session. Everything else is noise that costs context and attention on every task.

## Why it matters

The file loads in every session, so each line competes for attention on every task. Descriptions of architecture and file layout repeat what Claude reads in the code. Emphatic reminders written for older models make current ones over-apply a rule. This justifies the baseline's `instructions` item.

## How to apply

Ask two questions of each line: could Claude find this by reading the code, and would it actually look? If both answers are yes, cut the line. What stays:

- the exact commands to test, typecheck and lint, including how to run a single test file
- places where the code is misleading
- decisions that aren't recorded in the repo
- anything you've had to correct twice

Start from `/init` if you like, then mostly delete. `/doctor` suggests cuts, and `/doctor prompt-audit` flags instructions written for older models, references to missing files, and contradictions. `/context all` confirms the file loaded. Put rules that must hold every time in hooks or deny rules instead, because the file is guidance Claude may judge not to apply.

## Evidence

- **Claude Code best-practices docs** (Anthropic, accessed 2026-12-06). The page gives the two-question test above and lists what belongs in the file. It calls descriptions of architecture and layout outdated advice, since Claude reads the repo itself. It also calls IMPORTANT or ALL CAPS emphasis outdated, because current models follow plain wording and over-apply emphasized rules. It names `/init`, `/doctor`, `/doctor prompt-audit` and `/context all` as the tools for keeping the file short. It states no data; this is official guidance.

## Caveats

- This is guidance for current models. The docs tie the "no emphasis" advice to model behavior, so it may change with future models. Re-check after a model change.
- Personal preferences belong in a gitignored `CLAUDE.local.md`, not in the shared file.
- A short file is still only guidance: a line like "always typecheck before you finish" works most of the time, not every time.

## History

- 2026-12-06: captured from "Best practices for Claude Code" (unverified, E1).
