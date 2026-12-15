---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code. Use 'no-tdd' to disable tdd (testphase: does the token saving outweight the potential quality loss)"
disable-model-invocation: true
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`.

The goal is the entire spec implemented on a single **integration branch**, with every ticket resolved the way the issue tracker closes work.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

Delegate all hands-on work, including debugging, to subagents, each started with a fresh context window.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

## Build mode

The user may pass `no-tdd` along with the spec. Without it the run is `tdd`, and each ticket is built in the **build mode** it declares. With `no-tdd`, every ticket is built `direct`. A ticket that declares `direct` is never built test-first, whatever the run. For a ticket that declares no build mode, its implementer classifies it as the `tdd` skill describes and reports the mode it chose.

## Ledger

Keep the run's state in a **ledger**, a JSON file under `.scratch/implement-spec/`, as [LEDGER.md](./LEDGER.md) describes. Only you write it, never a subagent, and you write it at the moment a ticket's or wrap-up step's status changes. Compute the frontier from the ledger, not from the tracker's blocked-by state, which lags until tickets close.

## Steps

1. Read the spec and tickets to understand the task graph, then write the ledger with every ticket `pending`. If a ledger for this spec already exists, resume from it instead, as LEDGER.md describes.

2. (optional) Use an **exploration subagent** to conduct any exploration required by the tickets - relevant codebase files or external documentation. Ensure the exploration subagent can save files - it should save its markdown notes in a directory outside the repo, accessible by all future subagents. This lets **implementer subagents** focus on implementation rather than exploration.

3. Create the integration branch. If the issue tracker closes work through PRs, or the user asks for one, open a draft PR after the first merge in step 5 (a branch with no commits ahead of main can't open one), marked as closing the spec and tickets.

4. Use a fresh **implementer subagent** for each ticket, each in its own worktree on its own branch. Each implementer subagent:
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - calls the Skill tool with `tdd` to build the ticket in its build mode;
   - merges the integration branch tip into its own branch before reporting done

   Mark the ticket `implementing` in the ledger when its implementer starts, and `implemented` when it reports done.

5. Once an **implementer subagent** completes, merge its work to the integration branch with a **merger subagent**. Mark the ticket `merging` when the merger starts, and `merged` once the merge has landed.

6. If this changes the **frontier** of available tickets, kick off more **implementer subagents** to work on the new tickets. This allows for maximum concurrency.

7. Once all tickets are complete, call the Skill tool with `code-review` on the integration branch. Fix all issues raised by the code review in a single fresh **implementer subagent**, building each fix in the run's build mode (`direct` for a fix of a kind the `tdd` skill lists), and merge its work like a ticket's. Record the review and the fix in the ledger's `wrapUp`.

8. If a draft PR exists, rewrite its body (keeping the closing references), comment the code review's reports on it and mark it ready for review. Otherwise, resolve each ticket the way the issue tracker closes work, and report the integration branch. Then mark `wrapUp.finish` done.

9. Clean up all **implementer subagent** worktrees, recording it in `wrapUp.cleanup`.

### Models

Cost is a concern, so depending on a subagent's task, use the following model:
  - exploration, merging: sonnet
  - review: opus
  - implementation: by the ticket's **difficulty tier**, below

An implementer's model follows from the ticket's difficulty tier:
  - `routine`: haiku if the ticket is built `direct`, otherwise sonnet
  - `standard`: sonnet
  - `hard`: opus

A ticket with no tier is `standard`. The user may name a model for implementers, which then replaces the tiers for every ticket. Use fable only when the user asks for it.

If an implementer fails or gets stuck, retry the ticket once, a tier up (`routine` to `standard`, `standard` to `hard`), before reporting it. The fix subagent in step 7 is `standard`.

Print a clear overview (before step 1) which models will be used for which tasks, each ticket's model, and the run's build mode