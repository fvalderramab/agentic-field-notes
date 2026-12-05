# Agentic Field Notes

An evidence-graded, freshness-tracked knowledge base for agentic development with Claude Code.

Every entry is one claim with:

- dated sources and an evidence level
- the tool versions it applies to
- test results from this repo, where they exist
- a date by which it must be checked again

> **Status:** the machinery is in place (schema, validator, CI). Entries come next.

## Why another Claude Code repo

Discovery is already well served:

- [awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) indexes the ecosystem.
- [claude-code-best-practice](https://github.com/shanraisshan/claude-code-best-practice) collects attributed tips.
- [claude-code-project-best-practices](https://github.com/flying-coyote/claude-code-project-best-practices) grades its sources by tier.

What is still rare is a place where each claim states three things:

- how strong its evidence is
- which versions it was checked against
- when it goes stale

Practices change with each model and release, and advice written for an older model can hold a newer one back. So freshness is part of every claim here.

This repo links to those lists instead of copying them.

## Evidence levels

| Level | Label | Meaning | Typical source |
| --- | --- | --- | --- |
| E1 | Official | First-party docs, changelog or release notes, or a first-party engineer describing shipped behavior | Claude Code docs and changelog |
| E2 | Measured | A study or preprint with a stated method, or an experiment in this repo's [`experiments/`](experiments/) | Research papers; `EXP-NNNN` results |
| E3 | Multi-practitioner | Reported independently by two or more credible practitioners | Unrelated engineers' write-ups that agree |
| E4 | Single source | One practitioner's workflow or opinion | A blog post, talk or skill repository |
| E5 | Unverified | Social post, explainer video, aggregator, or unclear provenance | Reposts, summary videos, SEO guides |

### Rules

**Each source has its own level.** It is E1, E2, E4 or E5. E3 is never a source's level; a claim earns it from two or more independent sources.

**An entry can't claim more than its sources support.** The validator checks this:

- E1 needs an E1 source.
- E2 needs an E2 source or a linked experiment from this repo.
- E3 needs two or more sources at E4 or better, by different authors.
- E4 needs one source at E4 or better.

An entry may claim less than its best source.

**Popularity never raises a level.** Stars, views and reposts are not evidence.

**Which kind of source wins depends on the question:**

- What a feature does: official docs outrank research.
- Whether a practice works: research and this repo's experiments outrank practitioner consensus.

## Status

| Status | Meaning |
| --- | --- |
| `unverified` | Captured from sources; not tested here |
| `tried` | Tested here at least once; the test record and notes are in the entry |
| `adopted` | Tested and recommended |
| `rejected` | Tested and didn't hold up |
| `deprecated` | No longer true, for example because the feature changed; kept as history |
| `superseded` | Replaced by a newer entry, which it links to |

**Only a person makes these changes:**

- setting `adopted`, `rejected`, `deprecated` or `superseded`
- raising an entry to E2

Automation and agents may draft entries, but they propose those changes in the pull request description.

**Entries are never deleted.** A deprecated entry stays as a record of what used to be true.

## Freshness

Every entry records `last_verified` and `review_by`. How far apart the two may be depends on volatility:

| Volatility | Review window | Typical claims |
| --- | --- | --- |
| `high` | 90 days | Feature facts (always `high`), version-specific tips |
| `medium` | 180 days | Workflows |
| `low` | 365 days | Concepts, research findings |

**What each entry records:**

- the tool versions it applies to (`applies_to.versions`)
- the exact Claude Code version and full model ID it was tested on (`tested_on`), never an alias such as `opus`, because aliases change meaning over time

An entry past its `review_by` date isn't an error. It gets flagged for review.

## Anatomy of an entry

**Location:** `entries/<area>/<ID>-<slug>.md`.

**Format:** YAML frontmatter, then these sections in order:

1. Claim
2. Why it matters
3. How to apply
4. Evidence
5. My testing notes (once tested)
6. Caveats
7. History

**Reference files:**

- Start from the [template](schemas/entry.template.md).
- Field rules are in [`schemas/entry.schema.json`](schemas/entry.schema.json).

Abbreviated frontmatter:

```yaml
id: CTX-0001
status: tried
evidence: E2
applies_to:
  - tool: claude-code
    versions: ">=2.1.300"
tested_on:
  - { tool: claude-code, version: "2.1.337", model: claude-opus-5-5, date: 2026-12-05, experiment: EXP-0001 }
sources:
  - { url: "https://…", type: paper, level: E2, author: "…", published: 2026-02, accessed: 2026-12-05 }
last_verified: 2026-12-05
review_by: 2027-03-05
volatility: high
```

## Layout

| Path | Contents |
| --- | --- |
| [`entries/`](entries/) | One claim per file, in eight area folders |
| [`experiments/`](experiments/) | Reproducible tests: hypothesis, setup, tasks with pass/fail checks, results |
| [`setups/`](setups/) | Tested, copyable Claude Code configurations |
| [`sources/`](sources/) | Watchlist of feeds and people, with how often to check each |
| [`digests/`](digests/) | Monthly "what changed" notes |
| [`inbox/`](inbox/) | Local drop zone for raw material; never committed |
| [`schemas/`](schemas/) | Entry schema and template |
| [`scripts/`](scripts/) | Validator |
| [`tests/`](tests/) | Validator tests and fixtures |

## Running the checks

Requires Node 22 or later. Link checks also need [lychee](https://github.com/lycheeverse/lychee); without it, `npm run check` skips them.

```sh
npm ci
npm run check    # validator, its tests, markdownlint, internal links (offline)
npm run links    # every link, online
```

To validate specific entries, pass their paths: `npm run validate -- entries/context/CTX-0001-example.md`.

**What CI runs:**

- on every pull request: validation, markdownlint and link checking (online checks cover changed files only)
- weekly: a full online link check

## License

| What | License |
| --- | --- |
| Content: entries, experiment write-ups, digests and docs | [CC BY 4.0](LICENSE) |
| Code and configuration: `scripts/`, `schemas/`, `tests/`, `setups/`, `.github/`, `.claude/`, experiments' `setup/` folders, and config files | [MIT](LICENSE-CODE) |

- **Attribution:** "fvalderramab, agentic-field-notes".
- **Quoted passages** remain their authors' and are quoted for commentary; neither license covers them.
