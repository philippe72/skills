## What it does

`testing` is the shared standard for tests. It says what a good test is, where tests go, which anti-patterns make a suite worthless, and when a change needs no new tests at all. [tdd](https://aihero.dev/skills-tdd) and [odd](https://aihero.dev/skills-odd) each add their own process on top, and both call it first.

A test only goes at a **seam** you agreed in advance, and a change needs new tests only when it adds or alters behaviour that something independent of the code specifies. Config, scaffolding, pure styling, a wide-refactor migrate batch and docs need none: a test for them could only restate the implementation.

## When to reach for it

Type `/testing`, or the [agent](https://www.aihero.dev/ai-coding-dictionary/agent) reaches for it automatically when it writes or reviews tests, decides whether a change needs tests, or labels tickets.

| Your situation | Where to go |
| --- | --- |
| You want the standards on their own: writing, reviewing or judging tests | `testing` |
| You want a build driven by a failing test first | [tdd](https://aihero.dev/skills-tdd) |
| You want a free-form build that finishes with tests proving the outcome | [odd](https://aihero.dev/skills-odd) |

## Prerequisites

[codebase-design](https://aihero.dev/skills-codebase-design) needs to be installed, which `testing` calls when the question is the shape of an interface. Nothing else; the skill is [stateless](https://www.aihero.dev/ai-coding-dictionary/stateless) and writes no files of its own.

## Tests worth keeping

**Seam.** The public boundary you observe behaviour at without reaching inside. No test goes at an unconfirmed seam.

The anti-patterns it is written to prevent:

| Anti-pattern | The tell |
| --- | --- |
| Implementation-coupled | The test breaks when you rename an internal function, though behaviour did not change. |
| Tautological | The expected value is computed the way the code computes it, so the test passes by construction. |
| Non-test | An empty test, one that runs code and asserts nothing, or one whose asserts could not fail when the behaviour breaks (a weak `toBeDefined`, an unawaited promise, an assertion on a mock). |

Mocks are for system boundaries only: external APIs, time, randomness, sometimes the filesystem or the database. Never mock your own modules.

## Which tickets need tests

[to-tickets](https://aihero.dev/skills-to-tickets) labels each ticket `Tests: required` or `Tests: none (<kind>)`, and you confirm the label in its quiz. The implementer follows it: it never builds a `required` ticket without tests, and it writes tests for a `none` ticket that turns out to deliver behaviour, saying so in its report. A ticket with no label gets the same judgement from the implementer.

## It's working if

- Every test sits at a seam you agreed to.
- Test names read as capabilities ("user can checkout with valid cart"), not as internals.
- A config or docs ticket is built with no new tests and the report says why.
- Each ticket's report says whether tests were written.

## Where it fits

`testing` is a vocabulary layer under the build step: [tdd](https://aihero.dev/skills-tdd) and [odd](https://aihero.dev/skills-odd) call it, and [to-tickets](https://aihero.dev/skills-to-tickets) uses it to label tickets. It calls [codebase-design](https://aihero.dev/skills-codebase-design) for interface shape. When you are unsure which skill fits your situation, [ask-matt](https://aihero.dev/skills-ask-matt) routes you.
