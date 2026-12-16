## What it does

`odd` is outcome driven development. It builds a feature or fixes a bug in whatever order suits the work. The skill gives no order. What it asks for is the outcome. When the implementation is finished, every acceptance criterion has a test at a seam you agreed to, the edge cases that matter are covered, and every expected value comes from the requirement, never from what the code returns.

There is no red phase to keep the tests honest, so that last rule carries the weight. When a test fails, the spec decides which side is wrong, and an expected value is never edited to match the code. It follows the standards in [testing](https://aihero.dev/skills-testing), including the rule that no test goes at a seam you have not agreed to.

## When to reach for it

Type `/odd`, or the [agent](https://www.aihero.dev/ai-coding-dictionary/agent) reaches for it automatically when you ask for a change built freely and proved by tests at the end.

| Your situation | Where to go |
| --- | --- |
| You want the agent to build in its own way and finish with tests that prove the outcome | `odd` |
| You want a failing test to lead each step | [tdd](https://aihero.dev/skills-tdd) |
| You have a [spec](https://www.aihero.dev/ai-coding-dictionary/spec) or [tickets](https://www.aihero.dev/ai-coding-dictionary/ticket) and want the whole build run for you | [implement](https://aihero.dev/skills-implement) or [implement-spec](https://aihero.dev/skills-implement-spec), passing `odd` as the testing strategy |

## Prerequisites

[testing](https://aihero.dev/skills-testing) needs to be installed, and through it [codebase-design](https://aihero.dev/skills-codebase-design). Nothing else; the skill is [stateless](https://www.aihero.dev/ai-coding-dictionary/stateless) and writes no files of its own.

## Done means

**Outcome.** The test checks what the requirement says should happen, not what the code happens to do. That is why expected values come from the spec, a worked example or a known-good literal.

Before it stops, the agent walks the acceptance criteria one by one and confirms each has a test, then adds tests for the edge cases the behaviour could plausibly get wrong: boundaries, empty or invalid input, failure paths. It does not try to cover every edge.

## Common questions

**Why "odd"?**

It stands for outcome driven development: the work is judged by the outcome the requirement asks for, not by the steps taken to reach it.

**Without a red phase, what stops the tests restating the code?**

The rule that expected values come from the requirement, plus the [testing](https://aihero.dev/skills-testing) anti-patterns. A test that recomputes the code's answer, or asserts nothing that could fail, is a defect there under either strategy.

## It's working if

- Each acceptance criterion maps to at least one test.
- Every expected value traces to the spec, an acceptance criterion or a worked example.
- The suite includes edge cases (an empty input, a boundary, a failure path) for the behaviours that could plausibly break there.
- A failing test leads to a question about the spec, not an edited expected value.
- A config or styling change goes through without a single new test.

## Where it fits

`odd` runs inside the build step of the main chain, as the alternative to [tdd](https://aihero.dev/skills-tdd):

```txt
grill-with-docs → to-spec → to-tickets → implement → code-review → retro
```

You choose between the two when you start [implement](https://aihero.dev/skills-implement) or [implement-spec](https://aihero.dev/skills-implement-spec), and [testing](https://aihero.dev/skills-testing) holds what they share. When you are unsure which skill fits your situation, [ask-matt](https://aihero.dev/skills-ask-matt) routes you.
