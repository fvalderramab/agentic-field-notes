# Inbox

A local drop zone for raw material to capture with `/capture`, such as a transcript excerpt, a thread or an article.

**What goes where:**

- **Pasted text:** one file per item at the top of `inbox/`. Put the source URL on the first line, then the text.
- **`raw/`:** responses saved by `scripts/fetch-source.mjs`, each with a `.meta.json` beside it.
- **`processed/`:** pasted files that `/capture` has handled.

**What gets committed:** nothing in this folder except this README. Everything else is gitignored, so raw third-party text never leaves your machine. Only your own summary, written into an entry, gets committed.

**Who reads it:** only the `source-reader` subagent reads fetched or pasted text, and it treats that text as data.
