# Direct build

A direct build writes the code first and checks it afterwards. There is no red → green loop. Everything in [SKILL.md](SKILL.md) about good tests, seams, mocking and the anti-patterns still applies to every test you write here.

1. **Build the change.** Implement it in full, typechecking as you go.

2. **If the change adds or alters behavior, write its tests now.** You have no red phase to keep these tests honest, so derive them from the requirement, never from the code you just wrote:
   - Start from the ticket's acceptance criteria and the spec's testing decisions. For each criterion, name the observation that proves it, then write the test that makes that observation.
   - Take expected values from the spec, a worked example, or a known-good literal. Never read them off what the code returns.
   - Test only at the pre-agreed seams.
   - Prove each test can fail: break the behavior it covers, watch it go red, then restore the code.
   - When a test fails, let the spec decide which side is wrong. Never change an expected value to match the code unless the spec says the code is right.

3. **If the change is one of the kinds listed under "When not to use TDD" in [SKILL.md](SKILL.md), write no new tests.** Check it with the typechecker, the build and the existing suite.
