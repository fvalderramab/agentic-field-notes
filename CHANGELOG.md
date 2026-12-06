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

### Changed

- **Product first:** README, CONTRIBUTING and the pull request template present the setup and playbook as the product and entries as its evidence; `playbooks/` is MIT-licensed like `setups/`.
- **Area rename:** `entries/automation-ci/` is now `entries/autonomy/` (prefix AUT unchanged), covering autonomy levels and unattended runs.
- **Deferred:** `sources/` and `digests/` wait for v1.1.
- **Validator:** shares its YAML and schema helpers with the manifest checks (`scripts/lib/`), and reports entries and manifests checked.
- **markdownlint:** a frontmatter `name` counts as a file's first heading, as `title` already did.
