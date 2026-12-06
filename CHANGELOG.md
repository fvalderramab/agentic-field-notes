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
- **Research priority:** tips that change how the maintainer works day to day count as a need. Compilations and explainers are leads to primary sources. `/capture` counts such tips as a need, and its summary suggests the TIPS.md line.
