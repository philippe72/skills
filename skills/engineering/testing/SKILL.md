---
name: testing
description: Not intended to be called directly, only via 'tdd' and 'odd'. Shared testing standards. Use when writing or reviewing tests, deciding whether a change needs tests, labeling tickets with whether they need tests, or when the tdd or odd skill needs the standards.
---

# Testing

The standards every test follows, whichever strategy builds it: what a good test is, where tests go, the anti-patterns, and when a change needs no new tests. The `tdd` and `odd` skills each add their own process on top.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

## What a good test is

Tests verify behavior through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "user can checkout with valid cart" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for mocking guidelines.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behavior without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** Before writing any test, write down the seams under test and confirm them with the user. No test is written at an unconfirmed seam. You can't test everything, so agreeing the seams up front is how testing effort lands on the critical paths and complex logic instead of every edge case.

Ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

When the shape of that interface is itself in question (how deep the module is, where the seam belongs, what the interface should expose), call the Skill tool with "codebase-design" for the vocabulary. It is the shared source of the module, interface, depth, seam, adapter, leverage and locality terms, and it is a reference to consult, not a session to run.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behavior hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Non-tests**: an empty test, one that runs code but has no asserts, or one whose asserts could not fail when the behavior breaks (a weak `toBeDefined`, an unawaited promise, an assertion on a mock).

## When a change needs tests

A change needs new tests when it adds or alters observable behavior that something independent of the code specifies: the spec, an acceptance criterion, a worked example. A bug fix always qualifies: its regression test reproduces the bug.

Any other change needs no new tests. Nothing independent of the code says what the result should be, so a test could only restate the implementation: the tautological anti-pattern. Check it with the typechecker, the build and the existing suite.

| Kind of change | New tests | What checks it, or when tests apply |
| --- | --- | --- |
| Config, build, CI, dependencies | Usually none | Typechecker, build, existing suite, a CI run. Tests apply when the config carries logic (a feature-flag rule, a config parser) or a dependency bump changes behavior you rely on. |
| Scaffolding, boilerplate | None | Typechecker and build. Tests arrive with the first change that gives it behavior. |
| Pure UI layout or styling | None | Looking at it, or the project's screenshot or visual-regression tests. Tests apply once the UI has behavior (validation, state changes, conditional rendering). |
| Migrate batch of a wide refactor | None | The compiler and the existing suite. If the existing tests do not cover the seam the refactor crosses, write characterization tests at that seam first. |
| Docs-only | None | Link checks, or compiling the examples, where the project has them. |

A change that delivers any new behavior needs tests, even when it also touches one of these kinds.

## Ticket labels

A ticket carries a `Tests` label, `required` or `none (<kind>)`, where the kind is a row of the table above. Whoever writes tickets assigns it by applying this section to the ticket's acceptance criteria. Whoever builds the ticket follows it:

- `required`: build the ticket with tests. If the label looks wrong, stop and tell the user. Never build a `required` ticket without tests.
- `none`: build the ticket and check it as above. If you find it delivers behavior after all, write the tests anyway and say so in your report.
- No label: apply this section to the ticket yourself and report what you decided.

Report whether you wrote tests, and why when you wrote none.
