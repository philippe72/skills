---
name: tdd
description: Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.
---

# Test-Driven Development

TDD is the red → green loop: write a failing test, then only the code that passes it.

Call the Skill tool with "testing" first. It holds what a good test is, where tests go, the anti-patterns, and whether the change needs new tests. All of it applies on every cycle: consult it before and during the loop, not after.

If the change needs no new tests, there is no loop: build it and check it as `testing` says.

## Rules of the loop

- **Seams first.** Confirm the seams under test before the first test, as `testing` says.
- **Red before green.** Write the failing test first, then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle. Each cycle is a **tracer bullet** that responds to what the last one taught you.
- **No horizontal slicing.** Never write all the tests first and then all the code. Bulk tests verify _imagined_ behavior: you test the _shape_ of things rather than user-facing behavior, the tests go insensitive to real changes, and you commit to a test structure before understanding the implementation.
- **Refactoring is not part of the loop.** It belongs to the review stage (see the `code-review` skill), not the red → green implementation cycle.
