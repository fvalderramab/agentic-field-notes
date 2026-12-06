# Roadmap

Last updated: 2026-12-05, at the start of M3.

## The goals

### 1. The product

This repo produces what I use to start and run new projects with Claude Code:

1. **A setup:** one baseline plus small overlays along two axes.
   - **Autonomy level:** L0 supervised, L1 auto mode with verification gates, L2 unattended in a sandbox or cloud session ending in a pull request, L3 scheduled or long-running. The levels are defined in [`setups/autonomy/README.md`](setups/autonomy/README.md).
   - **Project type:** an overlay is added only when a real project needs one.
2. **A new-project playbook:** alignment and a PRD, vertical slices with pass/fail checks, an autonomy level per task, review, and a `/retro` that feeds lessons back into this repo.
3. **Tooling:** `/bootstrap` applies the baseline plus chosen overlays to a new repo, and `/sync-setup` pulls later setup changes into existing projects.

The entries and experiments are the evidence behind the product, not the product. Every setup and playbook item cites the entries that justify it. Research is chosen by what the setup needs, and by the tips I use day to day (goal 2).

**Unattended work is a priority:** the aim is that I'm not the bottleneck while I'm at work or asleep. It gets researched and tested, not assumed.

**Plans:** v1 uses only features available on individual plans (Pro and above). Team- and Enterprise-only features, such as organization Code Review and self-hosted environments, are out of scope.

### 2. Learning from it

I'm learning Claude Code while I build this, so the repo has to teach as well as configure:

- **Every setup item and playbook step explains itself** in plain language: what it does, why, how I use it, and when not to. The validator checks that each item has these four parts (M3).
- **[TIPS.md](TIPS.md) collects practical tips** on using Claude Code well, kept current and drawn from several authorities rather than one person. Each tip links to the graded entries behind it and says who said it. It is written by hand in M3 and generated from entries alongside INDEX.md in M4.
- **Tips come from primary sources.** A compilation such as howborisusesclaudecode.com, or an explainer video that relays what someone said, is a lead: the statements it points to get captured and graded, and the compilation is cited only as a secondary source.

TIPS.md isn't a digest: it's a view over graded entries, so monthly digests stay in v1.1.

### 3. A guide for me

[GUIDE.md](GUIDE.md) holds a step-by-step checklist for each thing I do by hand: capturing a source, reviewing and approving a pull request, starting a project, running a retro, pulling setup updates, and handling a new Claude Code release. Each checklist is written in the milestone that builds its workflow.

## What v1 means

v1 is done when:

1. **Bootstrap and sync work.** `/bootstrap` sets up a new repo from the baseline plus chosen overlays. `/sync-setup` pulls later changes into an existing project and shows conflicts instead of overwriting local edits.
2. **The playbook runs end to end,** and `/retro` sends lessons back to this repo's inbox.
3. **Every setup and playbook item cites at least one entry,** and none of them is retired. INDEX.md shows each item's weakest evidence.
4. **The pilot has gone through the playbook,** with slices at L0–L2, and at L3 if EXP-0003 supports it.
5. **Three experiments back the autonomy-level decisions.**
6. **Staleness is flagged:** overdue entries and new Claude Code releases flag the setup items they affect.

## The pilot: a career toolkit

A separate private repo (`career-toolkit`), started in M3. It:

- keeps a master profile as the single source of truth
- ingests job postings from pasted text, job alert emails, official job-board APIs (Greenhouse, Lever, Ashby), and remote-job APIs or feeds; no scraping
- scores fit with reasons and ranks postings, because the time to save is reading them: ranking matters more than volume
- generates a tailored CV and cover letter, checked by a no-fabrication eval against the profile
- renders PDFs
- tracks applications

Applying stays manual.

**My preferences, open to challenge in the alignment step:**

- **Stack:** Python, run with uv. The work is I/O and text rather than compute, and I know Python; Rust would add little here.
- **No LLM API if possible:** Claude Code skills do the judgment (fit scoring, tailoring) and Python does everything deterministic. An API key, such as for DeepSeek, is used only if a slice truly needs one.
- **The real profile stays on my machine:** in a gitignored `private/` folder, with a check that fails if anything in it is ever tracked. Fixtures are synthetic.
- **Prior art:** my existing job-search skill already scores postings. The toolkit reuses its rubric, hard filters, deduplication, ranked output and safety rules, but not its LinkedIn browsing.
- **Time varies:** every slice must be safe to stop anywhere, with its state written down.

**Its first week shapes baseline v0.** The PRD decides the slices; likely first ones:

1. the profile schema and its validator
2. ingesting a pasted posting into a normalized record
3. fit scoring with reasons
4. the no-fabrication eval: every claim in generated text must trace to a profile fact

**Baseline v0 candidates**, each to be backed by entries in M3:

1. Minimal instructions: AGENTS.md is canonical and CLAUDE.md imports it. Both hold only what the code can't tell an agent.
2. One check command for every deterministic check (lint, types, tests, evals). A Stop gate runs it.
3. CI runs the same check on every pull request.
4. Guardrails chosen by reversibility: no reading secrets; no force pushes, labels or merges; pushes ask first.
5. Sensitive data: the real profile and API keys stay in a gitignored `private/` folder, and fixtures are synthetic.
6. Progress notes: before a session ends, the slice file records where it stopped and what comes next, so work can stop anywhere.
7. A PRD template and an alignment-interview skill.
8. A slice template and skill: pass/fail checks, evals for LLM output, an autonomy level, and one branch and one pull request per slice.

Each item gets its plain-language explanation (goal 2). [milestones/M3.md](milestones/M3.md) names the entries and sources planned for each.

**For the pilot's alignment step to settle:** how success is measured, the stack and its check command, whether any LLM API is needed, the profile's format, which job sources are allowed (terms of service and robots.txt), how posting text is handled as untrusted input, storage, and repo visibility. [milestones/M3.md](milestones/M3.md) has the full list. Slices that touch real personal data stay local; slices on synthetic data are the L2 candidates.

**After v1 (v1.1), on the toolkit's own timeline:**

- a personal MCP server over the toolkit, which will drive the MCP entries
- a portfolio site built from the same profile, as the second project: it brings the first `web` project-type overlay and tests `/bootstrap` and `/sync-setup` across two repos

## Milestones

M1, the skeleton, schema, validator and CI, is done.

| | Scope | Exit | Estimate |
| --- | --- | --- | --- |
| **M2** | Goal and conventions; capture machinery; `setups/` and `playbooks/` structure; manifest schema with evidence-link checks; autonomy levels defined; hooks; the CI human gate | `npm run check` passes; smoke tests pass | 11–15 h |
| **M3** | Baseline v0 and its entries; manifest `files`, modes and `settings` checks, and a check that every item explains itself; the playbook steps "align and write the PRD" and "slice with pass/fail checks and a level", with their skills; `/bootstrap` as a deterministic apply script plus a lockfile; TIPS.md; GUIDE.md with its first three checklists. Chunks and their state: [milestones/M3.md](milestones/M3.md) | The toolkit repo bootstrapped, with its PRD and first slices written | 18–22 h |
| **M4** | Toolkit slices at L0/L1; the playbook's review and retro steps, with `/retro`; retro intake in `/capture`; `/sync-setup`; INDEX.md and TIPS.md generated from entries; GUIDE checklists for the retro, pulling setup updates and promoting an entry; an L1 overlay if the pilot needs one; EXP-0001 (the completion gate); decide whether `claude plugin eval` becomes the experiment harness | Retro-driven changes reach the toolkit through `/sync-setup`; EXP-0001 has results | 12–16 h, plus pilot time |
| **M5** | L2 research and overlay: a cloud session vs. a local background session in a worktree with the sandbox, notifications, CI as the hard gate. EXP-0002 on toolkit slices with synthetic data | At least 4 toolkit slices delivered as pull requests at L2 | 12–16 h |
| **M6** | L3 research and overlay: cloud scheduled tasks, Projects, `/goal` with limits, local scheduled tasks. Dogfood on this repo first, with a weekly docs-only pull request carrying the stale report and the changelog check; then overnight toolkit slices. EXP-0003 | 5 or more nights recorded; L3 adopted or rejected, with reasons | 10–14 h, plus calendar time |
| **M7** | Freshness: `/verify-entry`, `/review-stale`, the stale-report workflow, and the Claude Code changelog check scheduled through M6's mechanism, with its GUIDE checklist. README, upstream contributions, tag v1.0.0 | The v1 criteria are met | 6–10 h |

The total is about 69–93 hours, up from 40–60 in the first plan, because of the pilot, the unattended research and the learning goals.

## Unattended research track

M5 and M6 answer each question with entries and experiments:

1. **Gates per surface:** which gates still run in a local session, a background session, `claude -p` (now, and once `--bare` becomes its default), a cloud session, a Projects thread, and GitHub Actions?
2. **Reaching me:** how does a run that stalls or finishes reach me? Remote Control push notifications, pull request notifications, a hook?
3. **Stalls and limits:** what stalls unattended runs (auto mode's block limits, `ask` rules, the network allowlist, usage limits)? How well do a `/goal` turn or time clause, `--max-budget-usd` and the schedule bound a run?
4. **Usage:** how much of a plan's usage does one L2 slice take, and one overnight run?
5. **WSL:** does the local route work, including the background-session supervisor under systemd, Windows sleep, and Desktop scheduled tasks in WSL folders?
6. **Local isolation:** for local L2, is a worktree plus the sandbox (with `strictAllowlist` passed through `--settings`) enough, or is a devcontainer needed?
7. **After the pull request opens:** who fixes CI failures and review comments? `/steward`, a scheduled task, or me?
8. **Safe slices:** which properties make a slice safe for L2 or L3, personal data included? The answer becomes the playbook's rule for choosing a level.

### Constraints found so far

Read in the Claude Code docs and changelog on 2026-12-05, for Claude Code 2.1.337. They aren't entries yet: each gets captured and graded when the setup item that depends on it is built.

- **Delivery:** Anthropic-hosted cloud sessions load the repo's committed `.claude/` files, but don't add plugin marketplaces the repo declares. So the setup is copied into projects as plain files rather than shipped as a plugin.
- **Gates:** cloud threads in Projects skip settings hooks and permission rules. So for L2 and L3, CI on the pull request is the gate that can't be skipped, and hooks are an extra layer.
- **Headless runs:** `--bare` is to become the default for `claude -p`, and bare mode skips hooks and CLAUDE.md.
- **Scheduled tasks:** cloud scheduled tasks run at most hourly, start in auto mode, and pause for a person after repeated blocks. Desktop scheduled tasks run only while the computer is awake.

## Moved earlier, deferred, cut

**Moved earlier:**

- `/bootstrap` and its lockfile: from a v2.5 plugin to M3
- `/sync-setup`: to M4
- a real project, which the first plan didn't have: M3
- experiments, which now test autonomy levels: M4–M6
- the Claude Code changelog check: from v1.1 to M7
- per-version evals: from v3, partly to M4

**Deferred:**

- **v1.1:** monthly digests and `/digest`; general discovery (a watchlist, `/triage`, a triager agent); YouTube and podcast tooling, since pasting into the inbox covers it; a bot that opens `/sync-setup` pull requests in projects; the toolkit's MCP server and the portfolio site
- **v2:** cross-tool coverage, a docs site, plugin packaging, a practice radar

**Cut:**

- RECOMMENDED-SETUP.md: the baseline plus INDEX.md is the recommendation.
- A quota of 15–20 seed entries: entries come from what the setup needs.
- The first plan's experiments, except the completion gate. Its CLAUDE.md-trim replication and its grill-me vs. plan mode comparison become observations in retros.
- `sources/people.md`.

**One exception to "discovery waits":** the narrow Claude Code changelog check stays in v1. The setup is pinned to behavior that changes almost daily, and a deterministic script that flags affected entries and setup items by tag is cheap.
