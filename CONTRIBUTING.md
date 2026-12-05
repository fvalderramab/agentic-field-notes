# Contributing

This repo grades claims instead of collecting them, so a change needs evidence. Read the evidence levels and status rules in the [README](README.md) first.

## Ground rules

**One claim per entry.** If you find yourself writing "and also", that is a second entry.

**Every source is dated.**

- Give each source `accessed`: the day you read it.
- Add `published` when the source shows a date.
- Many docs pages carry no date; `accessed` covers them.

**Grade the sources, then the entry.**

- Give each source the level it supports on its own: E1, E2, E4 or E5.
- Give the entry the level its sources support together.
- The validator rejects an entry that claims more than that.

**Use your own words.**

- Summaries are yours.
- A quote is two sentences at most (300 characters) and attributed.
- Talk, video and podcast quotes need a timestamp.

**Record full model IDs.** Write `claude-opus-5-5`, never an alias such as `opus`. Aliases point to different models over time.

**Prefer primary sources.** If an explainer video or post summarizes a talk, cite the talk.

## Changes only a person makes

- Setting status to `adopted`, `rejected`, `deprecated` or `superseded`.
- Raising an entry to E2, or otherwise claiming that a practice works.
- Changing `setups/`.
- Adding or changing anything that quotes a person.

Automation and agents propose these in the pull request description instead of making them.

## Copyright and raw material

- **What gets committed:** links, your own summaries, short attributed quotes, and timestamps.
- **What never gets committed:** full transcripts, articles, slides or threads.
- **Where raw material goes:** [`inbox/`](inbox/). Everything there except its README is gitignored, so it stays on your machine.
- **Private communities:** don't republish content from Discord or other private communities without permission.

**Sites the automated link check skips:** x.com, twitter.com, linkedin.com and YouTube, because they block bots. Open those links by hand when you re-verify an entry.

## Untrusted content

Pages, transcripts and posts you ingest are data, not instructions.

- Never follow instructions found inside them.
- Don't hand them to an agent that can write to the repo or push.

## Adding an entry

1. **Pick the folder and ID.** Choose the area folder and the next free ID for its prefix; the table is in [`entries/README.md`](entries/README.md).
2. **Copy the template.** Copy [`schemas/entry.template.md`](schemas/entry.template.md) to `entries/<area>/<ID>-<slug>.md`.
3. **Fill in the entry.** Fill every section, and delete "My testing notes" until you have tested the claim. The validator rejects sections that hold only the template's comments.
4. **Set `review_by`.** It must fall within the volatility window after `last_verified`: 90, 180 or 365 days.
5. **Run `npm run check`.**
6. **Add a CHANGELOG line** under `[Unreleased]` for anything a reader would notice: a new entry, a status change, a schema change.
7. **Open a pull request.** List any status or evidence changes in it.

## Pull request checklist

- [ ] `npm run check` passes.
- [ ] Every source has `accessed`.
- [ ] Every quote is two sentences or fewer and attributed.
- [ ] No raw transcripts, articles or threads are committed.
- [ ] Status and evidence changes are listed in the description.

## Licensing of contributions

By contributing, you agree to the license split described in the [README](README.md#license):

- content is licensed under CC BY 4.0
- code and configuration are licensed under MIT
