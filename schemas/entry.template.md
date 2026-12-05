---
# Copy to entries/<area>/<ID>-<slug>.md. Field rules: schemas/entry.schema.json; process: CONTRIBUTING.md.
id: CTX-0000                      # area prefix + next free number; the prefix must match the folder
title: "Template: state the claim in a few words"
summary: "One sentence, in your own words, that says what is true or what to do."
status: unverified                # unverified | tried. Only a human sets adopted, rejected, deprecated, superseded
evidence: E4                      # E1–E5; can't be better than the sources below support
claim_type: practice              # practice | feature-fact | concept | anti-pattern
applies_to:
  - tool: claude-code             # claude-code | claude-code-action | claude-agent-sdk | generic
    versions: ">=2.1.337"         # required unless tool is generic; e.g. ">=2.1.300 <2.2.0" or "*"
# tested_on:                      # required once status is tried, adopted or rejected
#   - tool: claude-code
#     version: "2.1.337"
#     model: claude-opus-5-5      # full model ID, never an alias such as "opus"
#     date: 2026-12-05
#     experiment: EXP-0001        # optional; an existing experiment counts toward E2
sources:
  - url: https://example.com/where-you-read-it
    type: blog                    # docs | changelog | paper | blog | talk | video | podcast | social | thread | repo
    level: E4                     # E1 official | E2 measured | E4 practitioner | E5 unverified
    title: "Title of the page, talk or paper"
    author: "Author Name"         # required for E2 and E4
    published: 2026-12            # optional: YYYY, YYYY-MM or YYYY-MM-DD
    accessed: 2026-12-05          # required: the day you read it
    quote: "At most two sentences, attributed."   # optional, 300 characters at most
captured: 2026-12-05
last_verified: 2026-12-05
review_by: 2027-06-03             # at most 90 (high), 180 (medium) or 365 (low) days after last_verified
volatility: medium                # high: feature facts, version-specific tips; medium: workflows; low: concepts, research
tags: [template]
related: []                       # entry or experiment IDs
superseded_by: null               # with status: superseded, the ID of the entry that replaces this one
deprecated_reason: null           # with status: deprecated, why this stopped being true
---

## Claim

<!-- The claim in one or two sentences: what is true, or what to do. -->

## Why it matters

<!-- What goes wrong without it, or what it buys you. -->

## How to apply

<!-- The smallest snippet, setting or steps that put it into practice. -->

## Evidence

<!-- What each source actually says, in your own words, with dates. Note conflicts between sources. -->

## My testing notes

<!-- Required once status is tried, adopted or rejected; delete this section until then.
- Date / Claude Code version / model:
- Setup:
- Result (with numbers if possible):
- Verdict:
-->

## Caveats

<!-- When not to use it; which versions, models or setups it doesn't hold for. -->

## History

<!-- One line per change, newest last, e.g. "- 2026-12-05: captured (unverified, E4)." -->
