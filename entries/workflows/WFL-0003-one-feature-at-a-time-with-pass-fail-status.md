---
id: WFL-0003
title: "Work on one feature at a time, each with its own pass/fail status"
summary: "Break the work into a list of features, each with end-to-end steps and a pass/fail status, and have Claude take one at a time and mark it passing only after testing it."
status: unverified
evidence: E1
claim_type: practice
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://www.anthropic.com/research/effective-harnesses-for-long-running-agents
    type: blog
    level: E1
    title: "Effective harnesses for long-running agents"
    author: "Justin Young"
    affiliation: Anthropic
    published: 2025-11-26
    accessed: 2026-12-06
  - url: https://ai.engineer/talks/-QFHIoCo-Ko-ai-coding-workflow
    type: talk
    level: E4
    title: "Full Walkthrough: Workflow for AI Coding"
    author: "Matt Pocock"
    accessed: 2026-12-06
    timestamp: "42:50"
  - url: https://github.com/mattpocock/skills/blob/c31e1691f9d22911b0819d8bf8e4624fdf190a9f/skills/engineering/to-tickets/SKILL.md
    type: repo
    level: E4
    title: "to-tickets (SKILL.md)"
    author: "Matt Pocock"
    published: 2026-11-29
    version: c31e169
    accessed: 2026-12-06
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [slices, features, planning, verification, long-running]
related: [WFL-0001, WFL-0002, HKS-0001, WFL-0004]
---

## Claim

Turn the goal into a list of features, each with end-to-end steps and a pass/fail status that starts as failing. Have Claude pick the highest-priority unfinished feature, work only on it, and mark it passing only after testing it end to end. Working one feature at a time stops the agent from trying to do too much at once.

## Why it matters

This justifies the baseline's `slice` item and the playbook's slicing step: each slice is one feature with its own pass/fail checks, on one branch, in one pull request. The post names three failure modes that it prevents:

- **One-shotting:** trying to build everything, running out of context halfway, and leaving a half-built feature.
- **Premature victory:** a later session sees progress and declares the job done.
- **Untested "done":** marking a feature complete without testing it.

## How to apply

- After the PRD, list the slices. Make each one vertical: a thin path through every layer it needs (schema, API, UI, tests), demoable on its own, and small enough for one fresh context window. Write down which slices block which. Check the breakdown yourself, because agents tend to propose horizontal slices, one layer at a time. Each slice gets:
  - a one-line goal
  - the end-to-end steps that show it works, written as a user would do them
  - its checks, with a status: failing until they pass
- Write each slice's checks before its code, and see them fail first (WFL-0004).
- Work one slice per branch and pull request. Don't start the next slice until this one's checks pass.
- Only the status field changes as work proceeds. Changing a slice's checks is a decision for the person, not the agent.

## Evidence

- **Justin Young, "Effective harnesses for long-running agents"** (Anthropic, published 2025-11-26, accessed 2026-12-06):
  - The first session expanded a one-line goal into a feature list. For a clone of claude.ai it had over 200 features, each a JSON object with a category, a description, end-to-end steps and a `passes` flag starting false.
  - Later sessions were told to work on one feature at a time, which the post calls critical to curbing the agent's tendency to do too much at once.
  - Agents could change only the `passes` field, under strongly worded instructions not to edit or remove tests.
  - The team chose JSON over Markdown because the model was less likely to overwrite it.

  These are internal experiments without numbers, on the Claude Agent SDK, with a model named only as "Opus 4.5".

- **Matt Pocock, "Full Walkthrough: Workflow for AI Coding"** (AI Engineer workshop, around April 2026, accessed 2026-12-06):
  - Agents "love to code horizontally", layer by layer, so the layers aren't tested together until the end (42:50).
  - He splits the PRD into vertical slices, which he calls tracer bullets after *The Pragmatic Programmer*, so the agent gets feedback on the whole flow from the first slice (43:54).
  - In the live demo, the agent proposed a horizontal first slice even though its skill said to slice vertically, and he corrected it (45:14).
  - The issues carry blocking relationships, so independent ones can go to parallel agents.

  This is one practitioner's workflow, without data.
- **Matt Pocock's `to-tickets` skill** (mattpocock/skills at commit c31e169, accessed 2026-12-06):
  - Each ticket is a vertical slice through every layer, demoable or verifiable on its own, and sized to fit a single fresh context window.
  - Each ticket declares its blocking edges.
  - The user approves the breakdown.
  - Wide mechanical refactors are sequenced as expand, migrate and contract instead of slices.

## Caveats

- **The domain:** the post's harness was tuned for building a full-stack web app, and other domains are left as future work.
- **JSON over Markdown is unquantified.** It is a reasonable choice for a status file the agent updates. Human-facing slice descriptions can stay Markdown.
- **The post's features were tiny.** Slices in a playbook are usually larger, each a thin vertical cut through the system, as Pocock describes.
- **Wide refactors** don't fit the vertical-slice shape. Use expand, migrate and contract instead (`to-tickets`).

## History

- 2026-12-06: captured from "Effective harnesses for long-running agents" (unverified, E1).
- 2026-12-06: added Matt Pocock's talk and his `to-tickets` skill as sources (unverified, E1).
