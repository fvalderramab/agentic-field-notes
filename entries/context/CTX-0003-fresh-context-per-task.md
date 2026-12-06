---
id: CTX-0003
title: "Start each task in a fresh context, and keep the state in files"
summary: "Clear the context between unrelated tasks, and between phases such as planning, building and review, instead of carrying one long session forward; what the next task needs goes in files."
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
    quote: "`/clear` between unrelated tasks. It costs nothing, and it means the next task doesn't keep paying for the previous one's history."
  - url: https://ai.engineer/talks/-QFHIoCo-Ko-ai-coding-workflow
    type: talk
    level: E4
    title: "Full Walkthrough: Workflow for AI Coding"
    author: "Matt Pocock"
    accessed: 2026-12-06
    timestamp: "4:17"
  - url: https://www.anthropic.com/research/effective-harnesses-for-long-running-agents
    type: blog
    level: E1
    title: "Effective harnesses for long-running agents"
    author: "Justin Young"
    affiliation: Anthropic
    published: 2025-11-26
    accessed: 2026-12-06
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [context, clear, compaction, sessions]
related: [WFL-0001, WFL-0002]
---

## Claim

Start each unrelated task, and each phase of a larger one (planning, building, review), in a fresh context: run `/clear` or open a new session. Don't carry one long conversation forward with compaction. Whatever the next task needs, such as the spec, the progress note or the slice file, lives in files it can read.

## Why it matters

The playbook works one slice per fresh session, and builds from a spec in a session that didn't hold the interview (WFL-0001). Clearing is cheap only when state is written down, so this depends on progress notes and commits (WFL-0002). Every request resends the whole conversation, so a session carrying old tasks keeps paying for them.

## How to apply

- Run `/clear` between unrelated tasks, and between the interview, the build and the review.
- Before clearing, make sure the spec, the slice file and the progress note are saved and committed.
- After two failed corrections, `/clear` and write a better prompt that includes what you learned, rather than correcting a third time.
- Watch the session's token count in the status line, and send long explorations to a subagent so its output stays out of the main context.

## Evidence

- **Best practices** (Anthropic docs, accessed 2026-12-06):
  - Run `/clear` between unrelated tasks. It costs nothing, and every request resends the whole conversation.
  - After two failed corrections, clear and write a better prompt.
  - `/compact` on a long session is itself a large request.
  - The same page also calls it outdated to treat the context window as the main constraint: most current models have a 1M-token window, compaction is automatic, and running out is rare. Clearing is still recommended, for focus and cost.
- **Matt Pocock, "Full Walkthrough: Workflow for AI Coding"** (AI Engineer workshop, around April 2026, accessed 2026-12-06):
  - Around 3:12–4:27 he describes a "smart zone" early in the context and a "dumb zone" as it fills. He credits the idea to Dex Horthy, and puts the boundary at about 100K tokens whatever the window size.
  - He sizes tasks to finish inside the smart zone.
  - He prefers clearing to compacting, so every session starts from the same base state (10:36).
  - He shows the token count in his status line, and sends exploration to a subagent so the main context barely grows (17:47).

  This is one practitioner's rule of thumb, not measured.
- **Justin Young, "Effective harnesses for long-running agents"** (Anthropic, 2025-11-26, accessed 2026-12-06). Compaction didn't always pass clear enough instructions to the next session, so the harness relied on a progress file and git history instead.

## Caveats

- **The sources disagree on why.** The docs say context size is rarely the binding constraint now, and recommend clearing for focus and cost. Pocock says quality drops well before the window fills. His 100K-token figure is an unmeasured rule of thumb. Both recommend clearing between tasks.
- Clearing mid-task throws away working context. Clear at a natural boundary: a slice done, a phase done, or a failed approach abandoned.

## History

- 2026-12-06: captured from "Best practices for Claude Code", "Full Walkthrough: Workflow for AI Coding" and "Effective harnesses for long-running agents" (unverified, E1).
