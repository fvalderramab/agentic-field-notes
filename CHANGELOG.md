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
