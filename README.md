# Agentic Field Notes

A tested setup and playbook for starting and running projects with Claude Code. Every choice in it traces to graded, dated evidence.

## What's here

| Part | What it is | Status |
| --- | --- | --- |
| [Setup](setups/) | One baseline plus small overlays along two axes: [autonomy level](setups/autonomy/README.md), from L0 supervised to L3 scheduled or long-running; and project type, added only when a real project needs one | Structure ready; baseline in M3 |
| [Playbook](playbooks/) | Starting a new project: alignment and a PRD, vertical slices with pass/fail checks, an autonomy level per task, review, and a retro that feeds lessons back here | M3–M4 |
| Tooling | `/bootstrap` applies the setup to a new repo; `/sync-setup` pulls later changes into existing projects | M3–M4 |
| [Tips](TIPS.md) | Practical tips on using Claude Code well, from several authorities, each linked to the graded entry behind it | Started in M3 |
| [Guide](GUIDE.md) | Step-by-step checklists for the work I do by hand: capturing a source, reviewing and approving a pull request, and more as each workflow is built | Started in M3 |
| [Evidence](entries/) | One claim per entry, each with dated sources, an evidence level, the versions it applies to, test results from this repo, and a date by which to check it again | Machinery ready |

[ROADMAP.md](ROADMAP.md) has the plan, the definition of v1, and the open research questions, above all on unattended work.

## Why another Claude Code repo

Discovery is already well served:

- [awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) indexes the ecosystem.
- [claude-code-best-practice](https://github.com/shanraisshan/claude-code-best-practice) collects attributed tips.
- [claude-code-project-best-practices](https://github.com/flying-coyote/claude-code-project-best-practices) grades its sources by tier.

What is still rare is a setup you can apply, where each item states three things:

- how strong its evidence is
- which versions it was checked against
- when that evidence goes stale

Practices change with each model and release, and advice written for an older model can hold a newer one back. So freshness is part of every claim here.

This repo links to those lists instead of copying them.

## Traceability

Every item in a setup or playbook manifest lists the entries that justify it, and the validator enforces three rules:

- the cited entries must exist
- none of them may be rejected, deprecated or superseded
- retiring an entry fails the check until the setup items that relied on it are updated

[`setups/README.md`](setups/README.md) describes the manifests.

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

**Entries are never deleted.** A deprecated entry stays as a record of what used to be true.

## Human gate

**Only a person makes these changes:**

- setting an entry's status to `adopted`, `rejected`, `deprecated` or `superseded`
- raising an entry to E2
- deleting an entry
- any change under `setups/` or `playbooks/`

Agents and automation may draft them, and they list them in the pull request description.

**Three layers enforce this:**

1. **A hook asks first:** a Claude Code hook asks before an entry is promoted.
2. **Deny rules:** agents here can't merge, add labels or manage labels.
3. **The CI gate:** `.github/workflows/gate.yml` lists the gated changes in a pull request and passes only on the run triggered when the repository owner applies the `human-approved` label. A later push or label change needs the label applied again, so an approval always covers the latest commits.

**To make the gate binding,** protect `main` with a branch rule that:

- requires a pull request before merging
- requires the **Human gate** status check, along with the CI checks
- applies to administrators too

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
- New sources come in through `/capture`, described in [CONTRIBUTING.md](CONTRIBUTING.md).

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
| [`ROADMAP.md`](ROADMAP.md) | Goals, v1 definition, milestones, research track |
| [`TIPS.md`](TIPS.md) | Tips for using Claude Code, each linked to its entry |
| [`GUIDE.md`](GUIDE.md) | Checklists for the maintainer's manual steps |
| [`milestones/`](milestones/) | The current milestone's chunks and where each one stopped |
| [`setups/`](setups/) | The product: baseline and overlays, each with a manifest |
| [`playbooks/`](playbooks/) | Processes that use the setup, each with a manifest |
| [`entries/`](entries/) | One claim per file, in eight area folders |
| [`experiments/`](experiments/) | Reproducible tests: hypothesis, setup, tasks with pass/fail checks, results |
| [`inbox/`](inbox/) | Local drop zone for raw material; never committed |
| [`schemas/`](schemas/) | Entry and manifest schemas, and the entry template |
| [`scripts/`](scripts/) | Validator, human gate, source fetcher, hook scripts |
| [`tests/`](tests/) | Tests and fixtures |
| [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md), `.claude/` | Instructions, the `/capture` skill, subagents and hooks for agents working here |
| [`sources/`](sources/), [`digests/`](digests/) | Watchlist and monthly digests, deferred to v1.1 |

## Running the checks

Requires Node 22 or later. Link checks also need [lychee](https://github.com/lycheeverse/lychee); without it, `npm run check` skips them.

```sh
npm ci
npm run check                      # validator, its tests, markdownlint, internal links (offline)
npm run links                      # every link, online
npm run gate -- --base origin/main # human-gated changes since main
```

To validate specific entries or manifests, pass their paths: `npm run validate -- setups/baseline/setup.yaml`.

**What CI runs:**

- on every pull request: validation, markdownlint, link checking (online checks cover changed files only), and the human gate
- weekly: a full online link check

## License

| What | License |
| --- | --- |
| Content: entries, experiment write-ups, digests and docs | [CC BY 4.0](LICENSE) |
| Code and configuration: `scripts/`, `schemas/`, `tests/`, `setups/`, `playbooks/`, `.github/`, `.claude/`, experiments' `setup/` folders, and config files | [MIT](LICENSE-CODE) |

- **Attribution:** "fvalderramab, agentic-field-notes".
- **Projects you bootstrap:** everything `/bootstrap` copies comes from `setups/` and is MIT-licensed, so your projects carry no attribution duty beyond MIT's notice.
- **Quoted passages** remain their authors' and are quoted for commentary; neither license covers them.
