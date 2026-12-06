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
  - url: https://ai.engineer/talks/-QFHIoCo-Ko-ai-coding-workflow
    type: talk
    level: E4
    title: "Full Walkthrough: Workflow for AI Coding"
    author: "Matt Pocock"
    accessed: 2026-12-06
    timestamp: "16:17"
  - url: https://github.com/mattpocock/skills/blob/c31e1691f9d22911b0819d8bf8e4624fdf190a9f/skills/productivity/grilling/SKILL.md
    type: repo
    level: E4
    title: "grilling (SKILL.md)"
    author: "Matt Pocock"
    published: 2026-12-04
    version: c31e169
    accessed: 2026-12-06
  - url: https://github.com/mattpocock/skills/blob/c31e1691f9d22911b0819d8bf8e4624fdf190a9f/skills/engineering/to-spec/SKILL.md
    type: repo
    level: E4
    title: "to-spec (SKILL.md)"
    author: "Matt Pocock"
    published: 2026-08-19
    version: c31e169
    accessed: 2026-12-06
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [alignment, spec, prd, interview, planning]
related: [HKS-0001, WFL-0003, CTX-0003]
---

## Claim

When the requirements are unclear, have Claude interview you, with multiple-choice questions, until it can write a spec. Then start a fresh session to build from that spec. Later, use the spec as the reference for review.

## Why it matters

Claude reads a request conservatively and builds the smallest thing that satisfies it, because it can't see how much you hoped for. An interview surfaces the decisions you hadn't made. The spec turns them into a written definition of done. A fresh session starts the build without the interview's back-and-forth in its context. This justifies the baseline's `align` item and the playbook's "align and write the PRD" step.

## How to apply

1. Ask Claude to interview you about the feature or project until it can write a spec. The interview should run like this:
   - Claude explores the repo first, and looks up facts itself. It asks you only for decisions.
   - Each question comes with its recommended answer, worded so that "yes" accepts it.
   - Claude maps the decisions as a tree, and asks the ones whose prerequisites are settled.
   - It stops when every branch is covered and you confirm you share an understanding.
2. Have it write the spec to a file, such as `SPEC.md`, or a PRD from a template with these sections:
   - problem
   - solution
   - user stories
   - implementation decisions
   - testing decisions
   - out of scope
   - further notes

   Leave out file paths and code snippets, which go stale fast.
3. Start a fresh session (`/clear` or a new session) that builds from the spec.
4. Review the result against the spec rather than with an open-ended "find problems" prompt.

## Evidence

- **Claude Code best-practices docs** (Anthropic, accessed 2026-12-06). For unclear requirements, the page recommends the interview, then writing `SPEC.md`, then building it in a fresh session. It gives the clean context and the written definition of done as the reasons, and recommends reviewing against the spec later. It also notes that Claude builds the smallest thing that satisfies a request unless told the scope. This is official guidance, with no data.

- **Matt Pocock, "Full Walkthrough: Workflow for AI Coding"** (AI Engineer Europe workshop, recorded around April 2026, accessed 2026-12-06). This is one practitioner's workflow, demonstrated live, without data.
  - **The interview:** he starts nearly every piece of work with a `grill-me` skill. The agent explores the repo, then interviews him one question at a time, each with a recommended answer, until they reach a shared understanding (around 16:04–17:22).
  - **Why he grills:** plan mode tended to rush to a plan instead (16:28). Alignment has to stay human-in-the-loop, and implementation can run unattended (26:58).
  - **The PRD:** he then writes it as the "destination document" (30:35), with the sections listed above. Its out-of-scope section serves as part of the definition of done (58:41).
  - **After the PRD:** he doesn't re-read it, because the grilling already aligned them. Finished PRDs left in the repo rot and mislead later agents, so he closes or deletes them.
- **Matt Pocock's `grilling` and `to-spec` skills** (mattpocock/skills at commit c31e169, accessed 2026-12-06):
  - **`grilling`** maps the interview as a design tree. In each round it asks every question whose prerequisites are settled, numbered, each with a recommended answer. It sends a subagent to look up facts rather than asking for them, and stops when the tree is covered and the user confirms. This is newer than the talk's one question at a time.
  - **`to-spec`** writes the spec from the conversation without a further interview, using the seven sections above, and keeps file paths and code snippets out.
  - **Invocation:** the user-facing wrappers, `grill-me` and `to-spec`, set `disable-model-invocation: true` (SKL-0001).

## Caveats

- **Scope differs between sources.** The docs recommend the interview for unclear requirements, while Pocock grills before nearly every piece of work.
- This is for unclear requirements. For a small, well-specified change, a specific prompt is enough. One that names the file, the symptom and what "fixed" looks like saves a round of corrections.
- A spec can be wrong. If the build shows that, update the spec before continuing, so it stays the reference.

## History

- 2026-12-06: captured from "Best practices for Claude Code" (unverified, E1).
- 2026-12-06: added Matt Pocock's talk and his `grilling` and `to-spec` skills as sources (unverified, E1).
