# The ledger

The ledger is the run's state: every ticket's status and every wrap-up step's, written down as it changes. It lets an interrupted run resume where it stopped, and tools (a progress pane, a status line) read it to show the run.

## Where it lives

`.scratch/implement-spec/<spec-slug>.json`, relative to the directory you run in (the main checkout, never an implementer's worktree). `<spec-slug>` is the spec's identifier made filename-safe: `acme-app-91` for `acme/app#91`, the feature slug for a local markdown spec.

When you create the directory, also write `.scratch/implement-spec/.gitignore` containing the single line `*`, so no ledger is ever committed or merged.

## Who writes it

Only you, the orchestrator. Never ask a subagent to write it. Write the whole file each time, at the moment a status changes, not in batches afterwards.

## Format

```json
{
  "version": 1,
  "spec": { "id": "acme/app#91", "title": "Smart layer filestore support" },
  "integrationBranch": "spec-91-smart-layer",
  "pr": "acme/app#120",
  "tickets": [
    { "id": "#92", "title": "Metadata row checks", "blockedBy": [], "status": "merged" },
    { "id": "#93", "title": "Layer reader", "blockedBy": ["#92"], "status": "implementing" }
  ],
  "wrapUp": { "review": "pending", "fix": "pending", "finish": "pending", "cleanup": "pending" }
}
```

- `spec.id` and each ticket's `id` are written the way the tracker refers to them (`#92`, `acme/app#92`, `01`). `blockedBy` uses the same ids.
- `tickets` holds every ticket of the spec, with the blocking edges the tracker declares, taken once in step 1. Add a ticket discovered later the same way.
- `pr` is present only once a draft PR exists.

## When each status changes

| Field | Value | When |
| --- | --- | --- |
| ticket `status` | `pending` | written in step 1 |
| | `implementing` | you start the ticket's implementer |
| | `implemented` | its implementer reports done |
| | `merging` | you start its merger |
| | `merged` | the merge has landed on the integration branch |
| `wrapUp.review` | `running`, then `done` | `code-review` starts; its reports are in |
| `wrapUp.fix` | `running`, `merging`, `done` | the fix implementer starts; it reports done; its merge has landed |
| | `skipped` | the review raised nothing to fix |
| `wrapUp.finish` | `done` | the PR is marked ready, or every ticket is resolved on the tracker |
| `wrapUp.cleanup` | `running`, then `done` | you start removing worktrees; none is left |

An implementer that fails or is stopped puts its ticket back to `pending` until you start another.

## Resuming

If the ledger already exists when you start, a previous run was interrupted. Check it against the integration branch (which ticket branches are merged) and the tracker, correct what disagrees, and carry on from the frontier it gives. Don't start over.
