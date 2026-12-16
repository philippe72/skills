---
"mattpocock-skills": minor
---

Testing is now split into three skills. `testing` holds the standards both strategies share: what a good test is, pre-agreed seams, the anti-patterns, and when a change needs no new tests. `tdd` is the red-green loop. `odd` (outcome driven development) lets the agent build in whatever order suits the work, and asks that it finish with a test for every acceptance criterion and the edge cases that matter, written from the requirement. `implement` and `implement-spec` now require you to choose `tdd` or `odd`, and ask when you pass neither. `to-tickets` labels each ticket `Tests: required` or `Tests: none (<kind>)`, and implementers follow the label.
