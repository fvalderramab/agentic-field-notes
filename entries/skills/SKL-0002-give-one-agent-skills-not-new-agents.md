---
id: SKL-0002
title: "Give one general agent skills instead of building specialized agents"
summary: "Package know-how as skills, folders with a SKILL.md that loads on demand plus scripts and reference files, and give them to one general agent, rather than building a separate agent for each job."
status: unverified
evidence: E1
claim_type: practice
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://ai.engineer/talks/CEvIs9y1uog-agent-skills
    type: talk
    level: E1
    title: "Don't Build Agents, Build Skills Instead"
    author: "Barry Zhang, Mahesh Murag"
    affiliation: Anthropic
    published: 2025
    accessed: 2026-12-06
    timestamp: "4:22"
  - url: https://code.claude.com/docs/en/skills
    type: docs
    level: E1
    title: "Extend Claude with skills"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "Unlike CLAUDE.md content, a skill's body loads only when it's used, so long reference material costs almost nothing until you need it."
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [skills, agents, progressive-disclosure, scripts]
related: [SKL-0001, CTX-0001]
---

## Claim

To teach the agent a new kind of work, write a skill rather than build a new agent. A skill is a folder: a SKILL.md with the core instructions, plus reference files, templates and scripts beside it. The agent sees only the skill's short description until a task needs it, then reads the rest. When Claude keeps writing the same script, save the script in the skill so later runs reuse it.

## Why it matters

This shapes the baseline's `align` and `slice` items. They are skills that the main session runs, with their templates as files beside them, not custom agents with their own prompts and tools. Because a skill's body loads only when used, procedures stay out of AGENTS.md (CTX-0001). A deterministic step, such as checking a file's format, belongs in a script the skill calls, not in prose.

## How to apply

- Keep SKILL.md short: what to do, and a guide to the folder. Put templates and long references in files beside it, and say in SKILL.md when to read each one.
- When a step should run the same way every time, make it a script in the skill folder and have SKILL.md call it.
- Use MCP servers or CLIs for connections to outside systems, and skills for the know-how of using them.

## Evidence

- **Barry Zhang and Mahesh Murag, "Don't Build Agents, Build Skills Instead"** (Anthropic, who created Agent Skills; AI Engineer Code 2025, accessed 2026-12-06):
  - The agent underneath different domains is more universal than they expected, because code is a general interface. What agents lack is domain expertise, not more scaffolding.
  - Skills are "organized collections of files" for procedural knowledge, and are deliberately just folders.
  - At runtime only each skill's metadata is shown, and the rest of SKILL.md is read when needed. This protects the context window, so hundreds of skills can be installed (around 4:22–4:48).
  - Their team saw Claude write the same styling script over and over, and had it save the script inside the skill. That made runs more consistent and efficient.
  - MCP provides the connections and skills provide the expertise.
  - They list testing, evaluating, versioning and dependencies as open problems.

  This is a first-party design argument, without measured results. The entry paraphrases the auto-captioned transcript.
- **Extend Claude with skills** (Anthropic docs, accessed 2026-12-06). A skill's body loads only when used, while descriptions sit in context. Supporting files load only when needed, and scripts are executed rather than loaded. Keep SKILL.md under 500 lines.

## Caveats

- **The talk is from 2025.** Some of its open problems now have tools: the docs describe `skill-creator` for evaluating skills, and `/skill-doctor` for their context cost.
- **Subagents still have a place.** Their uses are independent review (HKS-0004), restricted tools, and parallel work. This entry argues against an agent per domain, not against subagents.

## History

- 2026-12-06: captured from "Don't Build Agents, Build Skills Instead" and "Extend Claude with skills" (unverified, E1).
