---
id: WFL-0004
title: "Have Claude write the failing test first, then the code"
summary: "Have Claude write a test, see it fail, and only then write the code that makes it pass, because tests an agent writes after the code tend to be bent to fit it."
status: unverified
evidence: E4
claim_type: practice
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://ai.engineer/talks/-QFHIoCo-Ko-ai-coding-workflow
    type: talk
    level: E4
    title: "Full Walkthrough: Workflow for AI Coding"
    author: "Matt Pocock"
    accessed: 2026-12-06
    timestamp: "1:06:43"
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [tdd, tests, verification, slices]
related: [HKS-0001, WFL-0003]
---

## Claim

Work test-first (red, green, refactor). Claude writes one test for the next piece of behavior, runs it and sees it fail, then writes the code to make it pass. When an agent writes the whole implementation first and the tests afterwards, the tests tend to cheat: they pass because they were written to fit the code.

## Why it matters

The playbook's slices are defined by their checks (WFL-0003), and a check is only worth something if it can fail. Seeing it fail first proves that. It also gives the codebase tests that describe behavior rather than echo the implementation. This backs the slice template's rule: write the checks before the code.

## How to apply

- In each slice, Claude writes the next failing test, runs it to confirm it fails, then implements.
- Test external behavior at a module's boundary, not its internals.
- In review, read the tests first, to check that they test reasonable things, then the code.
- A `/tdd` skill can hold the loop's steps, so you don't have to repeat them in every prompt.

## Evidence

- **Matt Pocock, "Full Walkthrough: Workflow for AI Coding"** (AI Engineer workshop, around April 2026, accessed 2026-12-06):
  - Around 1:06:43 he calls TDD "absolutely essential" for getting the most out of agents. His `/tdd` skill has the agent write one failing test, confirm it fails, then make it pass.
  - Agents that write tests after the implementation tend to cheat at them, and test-first makes that harder (1:07:58).
  - In code review he reads the tests first, then the code (1:11:13).
  - In his demo, tests and type checks passed, but trying the feature by hand still hit a missing-table error, so manual QA stayed necessary.

  This is one practitioner's experience, without data.

## Caveats

- **This rests on a single practitioner's experience.** It is consistent with the harness post's practice of marking every feature "failing" until it's tested (WFL-0003), but that post didn't test TDD itself.
- **It suits behavior with a clear input and output.** For visual or exploratory work, Pocock prototypes first and writes tests once the design settles.
- **A passing test suite still misses what nobody thought to test.** Keep end-to-end checks and a person's QA.

## History

- 2026-12-06: captured from "Full Walkthrough: Workflow for AI Coding" (unverified, E4).
