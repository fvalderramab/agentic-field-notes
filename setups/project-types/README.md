# Project-type overlays

A project-type overlay adds what one kind of project needs on top of the baseline, such as its check command or its CI job.

**An overlay is added only when a real project needs one.** Nothing here is written ahead of need.

**Next expected:** `web`, for the portfolio site that follows the career toolkit (v1.1, see [ROADMAP.md](../../ROADMAP.md)).

Each overlay is a folder with a `setup.yaml` manifest declaring `kind: overlay` and `axis: project-type`. Its items cite entries like every other setup item; see [`../README.md`](../README.md).
