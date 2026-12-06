---
id: HKS-0004
title: "Have a reviewer in a fresh context check the change before you do"
summary: "Before human review, have a reviewer that didn't write the code, such as /code-review, a read-only subagent or another session, check the change against the spec, reporting only gaps that affect correctness."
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
    quote: "A fresh reviewer does help, because it hasn't seen your reasoning, which is a different thing from delegating."
  - url: https://ai.engineer/talks/vlfCjWuv4es-rethinking-claude-code-best-practices
    type: talk
    level: E1
    title: "Rethinking Claude Code Best Practices"
    author: "Lydia Hallie"
    affiliation: Anthropic
    accessed: 2026-12-06
    timestamp: "14:38"
  - url: https://ai.engineer/talks/-QFHIoCo-Ko-ai-coding-workflow
    type: talk
    level: E4
    title: "Full Walkthrough: Workflow for AI Coding"
    author: "Matt Pocock"
    accessed: 2026-12-06
    timestamp: "1:05:35"
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [review, code-review, subagents, verification]
related: [HKS-0001, HKS-0003, CTX-0003]
---

## Claim

Before a person reviews a change, have it reviewed by something that didn't write it. That can be `/code-review`, which runs in a fresh subagent, a read-only reviewer subagent, or a second session. A reviewer that hasn't seen the author's reasoning catches what the author talked itself past. Point it at the spec and ask only for gaps that affect correctness.

## Why it matters

- **Slices:** this is the step in the playbook's slice template between "checks pass" and "open the pull request". It's cheap, and it leaves less for the person to find.
- **The pilot:** its planned no-fabrication eval has the same shape. Python checks that each claim cites real profile facts, and a reviewer in a fresh context checks that the meaning holds.

## How to apply

- Run `/code-review` on the diff before opening the pull request. Or start a reviewer subagent whose `tools:` list is read-only, so the limit is enforced.
- Give the reviewer the spec, or the slice's checks, and the project's standards. Ask for correctness gaps against the spec, and say "skip style".
- Read the review, fix what matters, and only then ask a person.

## Evidence

- **Best practices** (Anthropic docs, accessed 2026-12-06):
  - A reviewer that didn't see the code being written gives an independent check: `/code-review`, a read-only reviewer subagent, or a second session.
  - Handing the same task to a subagent doesn't improve the answer by itself. What helps is a reviewer that hasn't seen the author's reasoning.
  - In the terminal, `/code-review` reviews the diff in a fresh subagent.
  - An open-ended "find problems" review followed by fixing every finding causes over-engineering, so review against the spec instead.
- **Lydia Hallie, "Rethinking Claude Code Best Practices"** (Anthropic, accessed 2026-12-06). Around 14:38 she says that on her team every pull request is reviewed first by Claude from a session other than the one that wrote it, and a separate set of agents double-checks each reported bug. This is her team's practice, paraphrased from the auto-captioned transcript.
- **Matt Pocock, "Full Walkthrough: Workflow for AI Coding"** (AI Engineer workshop, around April 2026, accessed 2026-12-06):
  - Around 1:05:35 he has the agent review its own code before he does QA, because tokens are cheap and models review well.
  - The review should run in a fresh context. A review at the end of the implementing session happens when that context is crowded (CTX-0003).
  - He gives the reviewer the coding standards directly, and uses a stronger model for review than for implementation. He names only "Sonnet" and "Opus", with no versions.

  This is one practitioner's workflow, without data.

## Caveats

- **A reviewer asked for problems always finds some.** Without a spec to review against, it pushes toward extra abstraction and tests for impossible cases.
- **Review doesn't replace checks.** A reviewer can't run the code, so the pass/fail checks (HKS-0001) and CI (HKS-0003) still decide whether the change works.

## History

- 2026-12-06: captured from "Best practices for Claude Code", "Rethinking Claude Code Best Practices" and "Full Walkthrough: Workflow for AI Coding" (unverified, E1).
