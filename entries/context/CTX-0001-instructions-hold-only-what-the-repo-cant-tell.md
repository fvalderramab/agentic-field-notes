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
  - url: https://ai.engineer/talks/vlfCjWuv4es-rethinking-claude-code-best-practices
    type: talk
    level: E1
    title: "Rethinking Claude Code Best Practices"
    author: "Lydia Hallie"
    affiliation: Anthropic
    accessed: 2026-12-06
    timestamp: "3:35"
  - url: https://arxiv.org/abs/2602.11988v3
    type: paper
    level: E2
    title: "Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?"
    author: "Thibaud Gloaguen, Niels Mündler-Sasahara, Mark Niklas Müller, Veselin Raychev, Martin Vechev"
    published: 2026-02-12
    version: v3
    accessed: 2026-12-06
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
- **Lydia Hallie, "Rethinking Claude Code Best Practices"** (Anthropic, accessed 2026-12-06). Around 3:11–4:02 she says that emphatic reminders written for older models can send current ones off track, causing more tool calls and worse results. A CLAUDE.md should now hold only what Claude can't see from the code. Her example is legacy code that nothing references but that still serves the mobile apps. The stack, and where to look, can go. After moving to a new model, the prompt audit checks CLAUDE.md and skills for instructions the new model no longer needs. These are first-party assertions, illustrated but not measured. This entry paraphrases the auto-captioned transcript.
- **Gloaguen et al., "Evaluating AGENTS.md"** (arXiv 2602.11988, v3 of 2026-09-29; only the abstract was read). The authors test coding agents on SWE-bench tasks with LLM-generated context files, and on issues from repos with developer-written ones. They report four results:
  - Context files did not generally improve task success, and raised inference cost by over 20% on average, across different LLMs and agents.
  - Repository overviews did not help.
  - Agents followed the instructions in the files well.
  - The authors conclude the files are useful for specifying non-standard practices.

  This is the only measured evidence here, and it agrees with the entry: keep what the agent can't infer, and drop overviews.
- **A tension between the two pages:** the memory page still lists "project layout" and "architectural decisions" among things a CLAUDE.md should contain, while the best-practices page calls describing architecture and layout outdated. Its own `/doctor` description cuts them too. This entry follows the stricter reading: keep a decision's *rationale* when the code doesn't show it, and drop descriptions of structure that the code does show.

## Caveats

- This is guidance for current models. The docs tie the "no emphasis" advice to model behavior, so it may change with future models. Re-check after a model change.
- Personal preferences belong in a gitignored `CLAUDE.local.md`, not in the shared file.
- The paper's abstract names no agents, models, sample sizes or benchmark variant, and doesn't mention Claude Code. Read the full text before treating its numbers as applying here. Raising this entry to E2 is the maintainer's call.
- A short file is still only guidance: a line like "always typecheck before you finish" works most of the time, not every time.

## History

- 2026-12-06: captured from "Best practices for Claude Code" (unverified, E1).
- 2026-12-06: added "How Claude remembers your project" as a second source (unverified, E1).
- 2026-12-06: added Lydia Hallie's talk and Gloaguen et al. (an E2 source) as sources (unverified, E1).
