---
id: WFL-0001
title: "Have Claude interview you into a spec, then build it in a fresh session"
summary: "When requirements are unclear, have Claude interview you until it can write a spec, then start a fresh session that builds from the spec and uses it as the definition of done."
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
    quote: "Once `SPEC.md` exists, start a fresh session to build from it, so the build begins with a clean context and a written definition of done."
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [alignment, spec, prd, interview, planning]
related: [HKS-0001]
---

## Claim

When the requirements are unclear, have Claude interview you, with multiple-choice questions, until it can write a spec. Then start a fresh session to build from that spec. Later, use the spec as the reference for review.

## Why it matters

Claude reads a request conservatively and builds the smallest thing that satisfies it, because it can't see how much you hoped for. An interview surfaces the decisions you hadn't made. The spec turns them into a written definition of done. A fresh session starts the build without the interview's back-and-forth in its context. This justifies the baseline's `align` item and the playbook's "align and write the PRD" step.

## How to apply

1. Ask Claude to interview you about the feature or project until it can write a spec, with one question at a time and multiple-choice answers where possible.
2. Have it write the spec to a file, such as `SPEC.md`, or a PRD from a template.
3. Start a fresh session (`/clear` or a new session) that builds from the spec.
4. Review the result against the spec rather than with an open-ended "find problems" prompt.

## Evidence

- **Claude Code best-practices docs** (Anthropic, accessed 2026-12-06). For unclear requirements, the page recommends the interview, then writing `SPEC.md`, then building it in a fresh session. It gives the clean context and the written definition of done as the reasons, and recommends reviewing against the spec later. It also notes that Claude builds the smallest thing that satisfies a request unless told the scope. This is official guidance, with no data.

## Caveats

- This is for unclear requirements. For a small, well-specified change, a specific prompt is enough. One that names the file, the symptom and what "fixed" looks like saves a round of corrections.
- A spec can be wrong. If the build shows that, update the spec before continuing, so it stays the reference.

## History

- 2026-12-06: captured from "Best practices for Claude Code" (unverified, E1).
