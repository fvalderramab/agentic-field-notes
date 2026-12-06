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
  - url: https://code.claude.com/docs/en/memory
    type: docs
    level: E1
    title: "How Claude remembers your project"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence."
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [claude-md, agents-md, instructions]
related: [CTX-0002]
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

Keep each file under 200 lines, grouped under headings and bullets, with instructions concrete enough to check ("Run `npm test` before committing", not "Test your changes"). Start from `/init` if you like, then mostly delete. `/doctor` suggests cuts, and `/doctor prompt-audit` flags instructions written for older models, references to missing files, and contradictions. `/context all` confirms the file loaded. Put rules that must hold every time in hooks or deny rules instead, because the file is guidance Claude may judge not to apply.

## Evidence

- **Claude Code best-practices docs** (Anthropic, accessed 2026-12-06). The page gives the two-question test above and lists what belongs in the file. It calls descriptions of architecture and layout outdated advice, since Claude reads the repo itself. It also calls IMPORTANT or ALL CAPS emphasis outdated, because current models follow plain wording and over-apply emphasized rules. It names `/init`, `/doctor`, `/doctor prompt-audit` and `/context all` as the tools for keeping the file short. It states no data; this is official guidance.
- **Claude Code memory docs** (Anthropic, accessed 2026-12-06). The page sets a target of under 200 lines per CLAUDE.md, because longer files use more context and lower adherence. It says specific, concise and checkable instructions are followed more consistently. It treats CLAUDE.md as context rather than enforced configuration, and sends must-happen rules to hooks and settings. It documents `/doctor prompt-audit` (v2.1.283 or later). It describes `/doctor` cutting what Claude can derive from the code (directory layouts, dependency lists, architecture overviews) and keeping pitfalls, rationale and non-default conventions.
- **A tension between the two pages:** the memory page still lists "project layout" and "architectural decisions" among things a CLAUDE.md should contain, while the best-practices page calls describing architecture and layout outdated. Its own `/doctor` description cuts them too. This entry follows the stricter reading: keep a decision's *rationale* when the code doesn't show it, and drop descriptions of structure that the code does show.

## Caveats

- This is guidance for current models. The docs tie the "no emphasis" advice to model behavior, so it may change with future models. Re-check after a model change.
- Personal preferences belong in a gitignored `CLAUDE.local.md`, not in the shared file.
- A short file is still only guidance: a line like "always typecheck before you finish" works most of the time, not every time.

## History

- 2026-12-06: captured from "Best practices for Claude Code" (unverified, E1).
- 2026-12-06: added "How Claude remembers your project" as a second source (unverified, E1).
