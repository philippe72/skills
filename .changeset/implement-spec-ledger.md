---
"mattpocock-skills": minor
---

`implement-spec` now keeps a ledger of the run in `.scratch/implement-spec/<spec-slug>.json`: every ticket's status and every wrap-up step's, written as each changes. The orchestrator computes the frontier from it, an interrupted run resumes from it, and the new `spec-progress` mod in `mods/` draws it as a live task graph in a Claude Code pane.
