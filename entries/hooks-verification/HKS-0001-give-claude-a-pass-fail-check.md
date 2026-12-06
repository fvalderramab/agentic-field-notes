---
id: HKS-0001
title: "Give Claude a pass/fail check it can run, and treat passing it as done"
summary: "Define done as a check Claude can run that comes back pass or fail, such as tests, a build or a linter, so it can close the loop without you watching."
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
    quote: "Give Claude something it can run that comes back pass or fail. Once it has that, it can keep going on its own and you don't have to watch."
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [verification, checks, definition-of-done]
related: [HKS-0002]
---

## Claim

Claude works best when "done" is a check it can run that comes back pass or fail: tests, a build's exit code, a linter, a diff against a fixture, or a screenshot compared with a mockup. With that, it can keep going until the check passes, without you watching.

## Why it matters

Without a check, "done" is whatever Claude believes, and you have to verify every result by hand. With one, the same command gates work at every autonomy level, from a supervised session to an unattended run that ends in a pull request. This justifies the baseline's `check-gate` item and the playbook's rule that every slice has pass/fail checks.

## How to apply

- Put one command that runs every deterministic check in AGENTS.md, so Claude finds it in every session. The docs call this the single most useful line in the file.
- Choose how strictly it's enforced. From loosest to strictest:
  1. an instruction in the prompt (Claude decides)
  2. `/goal <condition>` (a separate model judges after each turn)
  3. a Stop hook that runs the check and blocks the stop until it passes (the harness enforces; see the hooks docs)
  4. review by someone who didn't write the code
- Ask for evidence, not a claim: the command Claude ran and its output, or a screenshot. For a session nobody watched, that's all you have.

## Evidence

- **Claude Code best-practices docs** (Anthropic, accessed 2026-12-06):
  - The page names a missing check as one of four common causes of failed sessions.
  - It lists the kinds of check above and the four levels of strictness.
  - It describes a Stop hook as the harness-enforced level: exit code 2 blocks the stop, and stderr goes back to Claude as the reason.
  - It warns that "all tests pass" on its own tells you little, and that reading the output is faster than rerunning the check.

  This is official guidance, with no data.

## Caveats

- A check only proves what it tests. A passing suite with gaps still lets wrong work through, so add an independent review for changes that matter.
- Judgment calls such as wording or design have no pass/fail check. For those, use a rubric checked by a reviewer in a fresh context, or review by a person.
- Fixing every finding from an open-ended review leads to over-engineering. Review against the spec instead, and report only gaps that affect correctness.

## History

- 2026-12-06: captured from "Best practices for Claude Code" (unverified, E1).
