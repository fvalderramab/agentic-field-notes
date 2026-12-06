---
id: HKS-0005
title: "Turn a repeated correction into a check, not another instruction"
summary: "When you correct an agent, encode the correction as a deterministic check, such as a lint rule, a type or a test, or change the code so the mistake can't happen, instead of adding a line to the instructions."
status: unverified
evidence: E4
claim_type: practice
applies_to:
  - tool: generic
sources:
  - url: https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine
    type: talk
    level: E4
    title: "All Code Is Slop (Except Mine)"
    author: "Lauren Tan"
    affiliation: "SpaceXSI (Grok Bot team)"
    accessed: 2026-12-06
    timestamp: "3:10"
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [corrections, lint, checks, instructions, retro]
related: [CTX-0001, HKS-0001, PRM-0001]
---

## Claim

Each time you correct an agent, turn the correction into something deterministic. That could be a lint rule whose message says how to fix the root cause, a type, a test, or a change to the API or architecture that makes the mistake impossible. Don't add another line to the rules or AGENTS.md. Instructions are the thin last layer, for judgment calls only.

## Why it matters

- **Code is memory.** Agents copy whatever is already in the codebase, workarounds and anti-patterns included, as if it were the established pattern, and each copy makes the next one more likely. An instruction asks the agent to resist that, while a check enforces it every time.
- **This repo's own lesson:** written instructions alone didn't stop the main session reading the inbox, and a hook did.
- **What it backs:** the baseline's `check-gate`, where the project's check command grows with each lesson. And the playbook's retro: a lesson becomes a check where it can, and a line in AGENTS.md only where it can't.

## How to apply

When the same correction comes up a second time, work down this list:

1. Can the code make the mistake impossible? Ban the risky API, or change a module's interface.
2. If not, can a lint rule, a type or a test catch it? Write the rule's message so it tells the agent the fix, not only the error.
3. Clean up the existing occurrences, so the agent stops copying them.
4. Only if none of these fit, add a line to AGENTS.md (CTX-0001).

## Evidence

- **Lauren Tan, "All Code Is Slop (Except Mine)"** (AI Engineer talk, SpaceXSI Grok Bot team, November 2026 or later, accessed 2026-12-06):
  - **Where to spend effort:** her "inverse pyramid", widest first: the codebase itself, static analysis (lints, types, tests, CI), runtime and formal verification, prose (rules, skills, AGENTS.md), then human review. The first two layers are deterministic (2:03–2:56).
  - **The principle:** turn every correction into a deterministic check, or remove the problem through API or architecture design (3:10, 9:10). Her team's lint messages tell the agent to fix the root cause rather than patch around it (8:52).
  - **Code is memory:** agents copy workarounds and deprecated patterns as the norm (2:57–4:37).
  - **Examples:**
    - banning React `useEffect` in product code
    - forbidding imports between Electron's main and renderer code with a dependency analyzer
    - cutting about 99% of code comments, which agents used to justify quick fixes, from 65,824 to 1,227
  - **Order:** start with a lint rule against new occurrences, clean up the old ones, then make verification strong. Only then automate the loop, because an automated loop that produces bad code produces more of it (15:21–15:46).
  - **Her numbers:** her team shipped about 11,000 pull requests in October, at a revert rate of about 0.5%. These are self-reported, with no method.

  This entry paraphrases the auto-captioned transcript.

## Caveats

- **Tension with CTX-0001:** the Claude Code docs list "anything you've had to correct twice" as something to keep in CLAUDE.md. Tan would make it a check where possible. They fit together if AGENTS.md takes only the corrections a check can't express.
- **A single practitioner, at very high volume.** Her team built its own framework and tooling, which a small project may not need. Boris Cherny is reported to make the same point in a July 2026 post. Capturing it would give this entry a second practitioner source.
- **Judgment calls don't reduce to lint rules.** Naming, design and tone stay in instructions and review.

## History

- 2026-12-06: captured from "All Code Is Slop (Except Mine)" (unverified, E4).
