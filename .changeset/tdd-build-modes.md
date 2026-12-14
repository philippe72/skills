---
"mattpocock-skills": minor
---

`tdd` now has two build modes. `tdd` is the red-green loop; `direct` (in `tdd/direct.md`) builds the code first and then writes tests from the acceptance criteria and the spec, never from the code. Config, build, CI, scaffolding, pure styling, wide-refactor migrate batches and docs are always `direct`. `to-tickets` gives every ticket a build mode, and `implement` and `implement-spec` build each ticket in it, or every ticket `direct` when started with `no-tdd`.
