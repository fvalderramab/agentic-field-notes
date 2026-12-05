---
id: HKS-0001
title: "Fixture: tried entry backed by an experiment"
summary: "Synthetic test fixture whose E2 level comes from a linked experiment; not a real claim."
status: tried
evidence: E2
claim_type: practice
applies_to:
  - tool: claude-code
    versions: ">=2.1.99 <2.2.0"
tested_on:
  - tool: claude-code
    version: "2.1.337"
    model: claude-opus-5-5
    date: 2026-12-04
    experiment: EXP-0001
sources:
  - url: https://example.com/talks/fixture
    type: talk
    level: E4
    author: "Fixture Speaker"
    affiliation: "Fixture Org"
    published: 2026-11-11
    accessed: 2026-12-02
    quote: "A short fixture quote."
    timestamp: "3:14"
captured: 2026-12-02
last_verified: 2026-12-04
review_by: 2027-06-02
volatility: medium
tags: [fixture, hooks]
related: [EXP-0001, CTX-0001]
---

## Claim

Fixture claim text.

## Why it matters

Fixture why text.

## How to apply

Fixture how text.

## Evidence

Fixture evidence text.

## My testing notes

- Date / version / model: 2026-12-04, 2.1.337, claude-opus-5-5
- Result: fixture result.

## Caveats

Fixture caveat text.

## History

- 2026-12-02: captured.
- 2026-12-04: tried (EXP-0001).
