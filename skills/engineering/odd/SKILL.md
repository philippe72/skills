---
name: odd
description: Outcome driven development (ODD). Use when the user wants to build features or fix bugs in whatever order suits the work, and finish with tests that prove every acceptance criterion, or says "odd" or "outcome driven".
---

# Outcome Driven Development

ODD leaves the building to you. Write code, write tests along the way, or both, in whatever order the work calls for. What ODD asks for is the outcome: when the implementation is finished, the behaviors it delivers are proven by tests.

Call the Skill tool with "testing" first. It holds what a good test is, where tests go, the anti-patterns, and whether the change needs new tests. All of it applies to every test you write here. If the change needs no new tests, build it and check it as `testing` says.

## Done means

Before you stop:

- **Every behavior has a test.** Walk the ticket's acceptance criteria and the spec's testing decisions one by one. Each has a test at a pre-agreed seam that observes it. Write the missing ones.
- **The edge cases that matter have tests.** Boundaries, empty or invalid input, failure paths: pick the ones this behavior could plausibly get wrong, and leave the rest.
- **Expected values come from the requirement.** Take them from the spec, a worked example, or a known-good literal, never from what the code returns.

When a test fails, let the spec decide which side is wrong. Never change an expected value to match the code unless the spec says the code is right.
