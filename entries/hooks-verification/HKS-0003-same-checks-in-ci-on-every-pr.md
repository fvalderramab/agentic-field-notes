---
id: HKS-0003
title: "Run the same checks in CI on every pull request"
summary: "End each session's work in a pull request whose CI runs the project's checks: CI applies however the session was set up, while prompts and hooks can be skipped or fail open."
status: unverified
evidence: E1
claim_type: practice
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://ai.engineer/talks/vlfCjWuv4es-rethinking-claude-code-best-practices
    type: talk
    level: E1
    title: "Rethinking Claude Code Best Practices"
    author: "Lydia Hallie"
    affiliation: Anthropic
    accessed: 2026-12-06
    timestamp: "13:58"
  - url: https://code.claude.com/docs/en/best-practices
    type: docs
    level: E1
    title: "Best practices for Claude Code"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "Before you leave a cloud scheduled task running, protect `main` with a GitHub branch rule the task can't bypass."
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [ci, pull-requests, verification, gates, branch-protection]
related: [HKS-0001, HKS-0002]
---

## Claim

Every session's work should end in a pull request, and CI should run the same checks on each one, whatever the session's setup was and whatever Claude did along the way. Once several sessions run, CI is the safeguard that matters most, because it's the one check a session can't skip.

## Why it matters

Local gates are real but bypassable:

- A Stop hook fails open when it breaks (HKS-0002).
- `claude --bare` skips hooks.
- A prompt is never a guarantee.

CI on the pull request, required by branch protection on `main`, catches all of these. This justifies the baseline's `ci` item. It's also the gate that L2 and L3 runs will rely on (ROADMAP, unattended research).

## How to apply

1. Run the same `scripts/check` in CI that the Stop hook runs locally, so a pull request passes or fails for the same reasons.
2. Protect `main` on GitHub: require a pull request, and require the check to pass. Apply the rule to administrators too.
3. Sessions open pull requests and never push to `main`. Scale review with risk: a docs change can merge on green checks, a product change gets a reviewer.

## Evidence

- **Lydia Hallie, "Rethinking Claude Code Best Practices"** (Anthropic, accessed 2026-12-06):
  - Around 13:58, she calls CI the most important thing to have in place once many sessions run. Every session ends in a pull request, and CI runs the same checks on each one, no matter how it was set up.
  - She adds that with CI autofix on, Claude sees a failing check and goes back to fix it.
  - Her team has every pull request reviewed first by Claude from a different session.
  - Human review scales with risk.

  These are her team's practices, offered without data. This entry paraphrases the auto-captioned transcript.
- **Best practices** (Anthropic docs, accessed 2026-12-06):
  - `claude -p --bare` skips hooks, skills and CLAUDE.md, and hooks passed with `--settings` don't run under `--bare`.
  - Before leaving a cloud scheduled task running, protect `main` with a branch rule the task can't bypass.
  - An unattended run needs a person to approve the result at the end.

## Caveats

- **CI repeats the local check's run time.** Keep `scripts/check` fast enough to run on every pull request.
- **Merging automatically when checks pass** suits only low-risk changes. This repo's human gate adds a label requirement for changes a person must approve.
- **CI checks only what the checks test** (HKS-0001).

## History

- 2026-12-06: captured from "Rethinking Claude Code Best Practices" and "Best practices for Claude Code" (unverified, E1).
