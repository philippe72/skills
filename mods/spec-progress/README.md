# spec-progress

A Claude Code mod that shows an `/implement-spec` run in a pane beside the chat. At the top: a progress bar over the tickets and the skill's wrap-up steps (code review, fixing its findings, finishing), with counts per status, per phase and per step. Below: the tickets' dependency graph in numbered phases, each ticket coloured by status.

```
 Smart layer filestore support
 acme/app#91 · spec-91-smart-layer · PR acme/app#120

 ████████░░░░░░░░░░░░░░░░ 2/7 29%
 ● done 2  ◐ in progress 1  ○ pending 1
 phase 2 of 3  ● 1  ◐ 2  ○ 3
 ○ review  ○ fix  ○ finish
 ───────────────────────────────────
 … phase 1 done (#92)
  ↓
 Phase 2  ◐ 1/2
 ╭──────╮ ╭──────────╮
 │ ● #93│ │ ◐ #94    │
 │ ← #92│ │ merging  │
 ╰──────╯ │ ← #92    │
          ╰──────────╯
  ↓
 Phase 3  ○ 0/1
 ╭───────────╮
 │ ○ #95     │
 │ ← #93,#94 │
 ╰───────────╯
```

## Where the state comes from

Only from the **ledger** that `implement-spec` keeps: `.scratch/implement-spec/<spec-slug>.json` in the session's directory, in the format of [LEDGER.md](../../skills/engineering/implement-spec/LEDGER.md). The orchestrator writes it each time a ticket or wrap-up step changes status. The mod reads it and draws it, and nothing else: no `gh`, no `git`, no guessing from subagent names. So it works the same on every issue tracker the skills support (GitHub, GitLab, local markdown), and a new session in the same folder shows the run where it stands.

| Ticket in the ledger | Pane |
| --- | --- |
| `pending` | ○ pending |
| `implementing`, `implemented`, `merging` | ◐ in progress, with `building`, `built` or `merging` under its id |
| `merged` | ● done |

The wrap-up steps (`review`, `fix`, `finish`, `cleanup`) show as written, with one allowance for a ledger that missed a step: a later step written closes the earlier ones, so a `finish` with no fix recorded shows the fix as skipped ("nothing to fix").

## Phases

A phase is a row of the graph: a ticket sits one phase below the deepest ticket blocking it, so the tickets of a phase can run side by side. A phase is ● when all its tickets are done, ◐ once any has started, ○ before.

- A finished phase is folded into one `…` line, and consecutive finished phases share one, so the graph shows what is left and shortens as the spec nears completion. The line names up to three tickets, else their count.
- `phase N of M` names the first phase not done.
- The bar counts review, fix and finish beside the tickets, so it reaches 100% only once the spec is finished. Then the summary is `✓ spec complete` and the cleanup line.

## When it refreshes

- At once, when the orchestrator writes the ledger with a tool (Write, Edit, or a shell command naming the ledger's folder).
- Otherwise within 5 seconds: the mod lists `.scratch/implement-spec/` every 5 seconds, and reads a ledger only once its modification time has changed. It costs no tokens and no network.

A ledger that does not parse, or breaks the format, leaves the pane on the last good state with the reason in red, and a toast says what is wrong.

## Usage

- `/implement-spec <spec>`, with any plugin prefix (`/mattpocock-skills:implement-spec`), opens the pane as you submit it and makes it follow the newest ledger. Until the run writes its ledger, the pane says "No ledger yet"; it fills in once the ledger appears.
- `/spec-progress` reopens the pane and reads the ledger again. It lists the other ledgers in the folder.
- `/spec-progress <spec>` picks a ledger and keeps the pane on it: its file name, or its spec as `owner/repo#91`, `app-91`, `91` or the issue's URL.

Without a pick, the pane shows the newest ledger. The mod also opens the pane by itself when a session starts with an unfinished ledger there, or when a new ledger appears. Claude Code places a pane nobody asked for only on a wide terminal (144 columns, or 110 once you have opened this pane yourself), so on a narrower one those opens wait until you run `/spec-progress` or widen the terminal.

## Install

The mod is the `spec-progress` plugin of this repo's `flip-skills` marketplace. In Claude Code:

```
/plugin marketplace add philippedirkse-tomtom/skills
/plugin install spec-progress@flip-skills
```

The ledger is written only by this repo's `implement-spec`, so install the skills from the same marketplace (`mattpocock-skills@flip-skills`) rather than from upstream, and disable the upstream copy so the two don't collide.

## Development

```
hooks/register.tsx            the hooks module: everything the mod does
types/index.d.ts              the ledger's type and the state the mod keeps
tests/pane.test.tsx           tests, run by claude plugin test
.claude-plugin/plugin.json    the plugin manifest
```

From this folder:

```
claude plugin validate .
claude plugin test .
claude --plugin-dir .         a session running the mod from this folder
```

`tsconfig.json` extends `.claude-plugin/types/tsconfig.json`, which Claude Code writes, with the API's type declarations, whenever it loads the mod from a folder it watches, such as a session started with `claude --plugin-dir .`. Once they are there, `tsc -p .` type-checks the mod. The folder is ignored by git.

An installed copy only changes once `.claude-plugin/plugin.json`'s version is raised and the copy updated (`claude plugin marketplace update flip-skills`, then `claude plugin update spec-progress@flip-skills` and `/reload-plugins`).

The mod API is early access and can change between Claude Code releases; the declarations in `.claude-plugin/types/claude-code/index.d.ts` are the reference for the version you run.
