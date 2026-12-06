# Changelog

All notable changes to this repository, including entry status changes, are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- **Repository skeleton:** eight entry area folders, plus `experiments/`, `setups/`, `sources/`, `digests/` and `inbox/`.
- **Evidence and status rules in the README:**
  - evidence levels E1–E5, with a level on each source
  - the status lifecycle
  - review windows by volatility
- **Entry tooling:**
  - the entry schema (`schemas/entry.schema.json`) and template
  - the validator (`scripts/validate.mjs`) and its tests
- **CI:**
  - entry validation, markdownlint and lychee link checks on pull requests
  - a weekly full link check
  - Dependabot for GitHub Actions and npm
- **Licenses:** CC BY 4.0 for content and MIT for code.
- **Goal and roadmap:** `ROADMAP.md` with the new goal (a setup, a new-project playbook, and `/bootstrap` with `/sync-setup`, all backed by entries), the definition of v1, milestones M2–M7, the pilot project, and the unattended research track.
- **Agent instructions:** `AGENTS.md` (product map, rules, commands, definition of done) and `CLAUDE.md`, which imports it.
- **Setup and playbook structure:**
  - `setups/` with the canonical autonomy levels (`setups/autonomy/README.md`) and the rule for project-type overlays
  - `playbooks/`
- **Traceability:** a manifest schema (`schemas/manifest.schema.json`) for setups and playbooks, and validator checks that every item cites existing entries, none retired, and that `requires` and `uses` resolve.
- **Capture machinery:**
  - the `/capture` skill
  - the `source-reader` and `dedupe-checker` subagents
  - `scripts/fetch-source.mjs`, which saves raw sources to the gitignored `inbox/raw/`
- **Human gate:**
  - `scripts/gate.mjs` and `.github/workflows/gate.yml`: a pull request with gated changes passes only when the repository owner applies the `human-approved` label after its latest commits
  - Claude Code hooks: entry promotions ask first, edited entries and manifests are validated, only the `source-reader` subagent reads `inbox/`, Stop runs `npm run check`
  - deny rules for force pushes, merges and labels

- **Guide:** `GUIDE.md`, with checklists for capturing a source (including ways to get a video's words) and for reviewing and approving a pull request, and an outline of the rest.
- **First entries**, all E1 from the Claude Code docs, captured for baseline v0:
  - CTX-0001: instruction files hold only what Claude can't find in the repo
  - CTX-0002: keep AGENTS.md canonical and import it from CLAUDE.md
  - HKS-0001: give Claude a pass/fail check it can run
  - HKS-0002: a Stop hook that exits 2 keeps Claude working, but a broken one doesn't block
  - PRM-0001: deny rules hold in every mode, but match tool calls, not intent
  - SKL-0001: put workflows you start yourself in a skill with `disable-model-invocation`
  - WFL-0001: have Claude interview you into a spec, then build it in a fresh session
- **More entries**, from Lydia Hallie's talk, Anthropic's harness post, the auto-mode docs and GitHub's docs, all E1:
  - AUT-0001: auto mode is a classifier behind your permission rules, and it may push to main
  - HKS-0003: run the same checks in CI on every pull request
  - PRM-0002: choose what to deny by whether you could undo it
  - PRM-0003: keep secrets and personal data out of git, because pushed data can't be fully removed
  - WFL-0002: keep a progress file and commit each step, so a fresh session can pick up
  - WFL-0003: work on one feature at a time, each with its own pass/fail status
  - CTX-0001 gains Hallie's talk and an E2 study (Gloaguen et al.), and PRM-0001 now limits the sandbox to shell commands
- **Practitioner entries**, from Matt Pocock's talk and skills, Lauren Tan's talk, and Barry Zhang and Mahesh Murag's talk on skills:
  - CTX-0003: start each task in a fresh context, and keep the state in files
  - HKS-0004: have a reviewer in a fresh context check the change before you do
  - HKS-0005: turn a repeated correction into a check, not another instruction (E4)
  - SKL-0002: give one general agent skills instead of building specialized agents
  - WFL-0004: have Claude write the failing test first, then the code (E4)
  - WFL-0001 and WFL-0003 gain Pocock's interview, PRD sections and vertical slices
- **Baseline v0** (`setups/baseline/`): six items, each citing its entries and explained in plain language in the setup's README:
  - `instructions`: AGENTS.md plus a CLAUDE.md that imports it
  - `check-gate`: one `scripts/check`, enforced by a tested `sh` Stop hook that exits 2 and gives up after three tries
  - `ci`: a workflow running `scripts/check` on every pull request
  - `guardrails`: deny and ask rules chosen by whether an action can be undone
  - `private-data`: a gitignored `private/` folder, and a check that fails if git tracks it or a `.env` file
  - `progress`: commit and write "Where I stopped" before a session ends
- **Manifest checks for files, settings and explanations:**
  - Setup items can ship `files`, each `managed` or `seeded` and optionally `executable`, from the setup's `files/` folder.
  - Setup items can carry a `settings` fragment: permission rules and command hooks.
  - The validator checks that target paths are safe and unique, never `.git/`, the settings files or the lockfile. Every listed file must exist, every file in `files/` must be listed, and executable bits must match.
  - Permission rules and hooks must not contradict or repeat each other across setups.
  - A hook's script must be shipped by its setup or one it requires.
  - A matcher on an event that ignores matchers, such as Stop, is caught.
  - Every setup item and playbook step needs a README section with four parts: *What it does*, *Why*, *How I use it*, *When not to*.
  - Editing a manifest's README or one of its files re-validates the manifest.
  - A label followed by a list counts as that part of the explanation.
- **This repo's settings** exclude the template CLAUDE.md and AGENTS.md files under `setups/` with `claudeMdExcludes`, so Claude Code doesn't load a project's template as instructions here.
- **Tips:** `TIPS.md`, with tips grouped by situation, each linked to its entry and evidence level.
- **Milestone tracking:** `milestones/M3.md` splits M3 into chunks, one pull request each, and records the baseline v0 plan, the manifest and `/bootstrap` designs, the pilot's alignment topics, and where each chunk stopped.

### Changed

- **Product first:** README, CONTRIBUTING and the pull request template present the setup and playbook as the product and entries as its evidence; `playbooks/` is MIT-licensed like `setups/`.
- **Area rename:** `entries/automation-ci/` is now `entries/autonomy/` (prefix AUT unchanged), covering autonomy levels and unattended runs.
- **Deferred:** `sources/` and `digests/` wait for v1.1.
- **Validator:** shares its YAML and schema helpers with the manifest checks (`scripts/lib/`), and reports entries and manifests checked.
- **markdownlint:** a frontmatter `name` counts as a file's first heading, as `title` already did.
- **Goals:** ROADMAP.md adds two goals beside the product. The repo teaches: each setup item and playbook step will explain itself, and a TIPS.md will collect multi-source tips backed by entries. GUIDE.md holds the maintainer's checklists. M3's scope and estimate grow to match.
- **Pilot:** job sources are now pasted text, alert emails, official job-board APIs and remote-job feeds, with no scraping. It leans towards Python, uses no LLM API, keeps the real profile in a gitignored `private/` folder, and reuses an existing job-search skill's rubric.
- **Research priority:** tips that change how the maintainer works day to day count as a need. Compilations and explainers are leads to primary sources. `/capture` counts such tips as a need, and its summary suggests the TIPS.md line. It also proposes quotes from people for the maintainer to add rather than writing them, as CONTRIBUTING.md requires.
