---
name: implement
description: "Implement a piece of work based on a spec or set of tickets. Pass the testing strategy, `tdd` or `odd`."
disable-model-invocation: true
---

Implement the work described by the user in the spec or tickets.

The user must choose the **testing strategy**, `tdd` or `odd`, by passing it with the work. If they passed neither, ask which to use with the AskUserQuestion tool, offering both with no preselected option, and wait for the answer before doing anything else.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Call the Skill tool with the chosen strategy, "tdd" or "odd", to build the work at pre-agreed seams. A ticket's `Tests` label says whether the work needs new tests, as the `testing` skill describes. A ticket's difficulty tier is context for how much care it needs; this skill runs in your session's model and does not switch it.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

Once done, commit your work to the current branch.

Then have a subagent call the Skill tool with "code-review" to review the work. Commit any fixes on top.
