---
name: implement
description: "Implement a piece of work based on a spec or set of tickets."
disable-model-invocation: true
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Call the Skill tool with "tdd" to build the work at pre-agreed seams, in its **build mode**: `direct` if the user passed `no-tdd`, otherwise the build mode the ticket declares. A ticket that declares `direct` is never built test-first. With no build mode declared, classify the work as the `tdd` skill describes. A ticket's difficulty tier is context for how much care it needs; this skill runs in your session's model and does not switch it.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

Once done, commit your work to the current branch.

Then have a subagent call the Skill tool with "code-review" to review the work. Commit any fixes on top.
