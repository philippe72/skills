import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Ledger, LedgerTicket, TicketStatus, Tracked, WrapUp } from '../types'

const PANE = 'spec-progress'
// Where implement-spec keeps its ledgers, relative to the session's directory.
const DIR = '.scratch/implement-spec'
const LEDGER_PATH = /\.scratch[\\/]+implement-spec[\\/]/
// A look at the folder's listing; a ledger is read only once it has changed.
const POLL_MS = 5_000

const EMPTY: Tracked = { file: null, isPinned: false, ledger: null, mtimeMs: 0, error: null }
// Change the tag when Tracked's fields change: it declines what an earlier
// version stored, which outlives a reload.
const tracked = atom({ plugin: 'spec-progress', key: 'tracked' } as const, EMPTY, {
  shape: 'tracked-3',
})

const TICKET_STATUSES: readonly TicketStatus[] = ['pending', 'implementing', 'implemented', 'merging', 'merged']
const STEPS: { readonly [K in keyof WrapUp]: readonly WrapUp[K][] } = {
  review: ['pending', 'running', 'done'],
  fix: ['pending', 'running', 'merging', 'done', 'skipped'],
  finish: ['pending', 'done'],
  cleanup: ['pending', 'running', 'done'],
}

type Status = 'done' | 'in-progress' | 'pending'

const COLOR = { done: 'success', 'in-progress': 'warning', pending: 'inactive' } as const
const GLYPH = { done: '●', 'in-progress': '◐', pending: '○' } as const
// What an in-progress ticket is doing, under its id.
const ACTIVITY: Partial<Record<TicketStatus, string>> = {
  implementing: 'building',
  implemented: 'built',
  merging: 'merging',
}

const statusOf = (s: TicketStatus): Status =>
  s === 'merged' ? 'done' : s === 'pending' ? 'pending' : 'in-progress'

const byId = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true })

// A ticket id as the ledger may spell it: a string, or a bare number.
const asId = (v: unknown): string | null =>
  typeof v === 'string' && v.trim() !== '' ? v.trim()
  : typeof v === 'number' && Number.isFinite(v) ? String(v)
  : null

// The ledger, or the reason it is not one (LEDGER.md is the format).
function parseLedger(text: string): Ledger | string {
  let raw: any
  try {
    raw = JSON.parse(text)
  } catch (err) {
    return `not valid JSON (${(err as Error).message})`
  }
  if (raw === null || typeof raw !== 'object') return 'not a JSON object'
  if (raw.version !== 1) return '`version` must be 1'
  const specId = asId(raw.spec?.id)
  if (specId === null) return '`spec.id` must be the spec\'s identifier'
  if (!Array.isArray(raw.tickets)) return '`tickets` must be an array'

  const tickets: LedgerTicket[] = []
  for (const [i, t] of raw.tickets.entries()) {
    const id = asId(t?.id)
    if (id === null) return `\`tickets[${i}].id\` must be the ticket's identifier`
    if (!TICKET_STATUSES.includes(t.status)) {
      return `\`tickets[${i}].status\` (${id}) must be one of: ${TICKET_STATUSES.join(', ')}`
    }
    const blockers = t.blockedBy ?? []
    if (!Array.isArray(blockers)) return `\`tickets[${i}].blockedBy\` (${id}) must be an array of ticket ids`
    const blockedBy = blockers.map(asId)
    if (blockedBy.includes(null)) return `\`tickets[${i}].blockedBy\` (${id}) must hold ticket ids`
    tickets.push({
      id,
      title: typeof t.title === 'string' ? t.title : '',
      blockedBy: blockedBy as string[],
      status: t.status,
    })
  }

  const given = raw.wrapUp ?? {}
  const wrapUp = {} as Record<keyof WrapUp, string>
  for (const key of Object.keys(STEPS) as (keyof WrapUp)[]) {
    const value = given[key] ?? 'pending'
    if (!(STEPS[key] as readonly string[]).includes(value)) {
      return `\`wrapUp.${key}\` must be one of: ${STEPS[key].join(', ')}`
    }
    wrapUp[key] = value
  }

  const str = (v: unknown) => (typeof v === 'string' && v !== '' ? v : null)
  return {
    version: 1,
    spec: { id: specId, title: typeof raw.spec.title === 'string' ? raw.spec.title : '' },
    integrationBranch: str(raw.integrationBranch),
    pr: str(raw.pr),
    tickets,
    wrapUp: wrapUp as WrapUp,
  }
}

// A spec as a ledger's file name spells it: `acme/app#91` -> `acme-app-91`.
function slug(spec: string): string {
  const url = spec.match(/github\.com\/([\w.-]+\/[\w.-]+)\/issues\/(\d+)/)
  const plain = url ? `${url[1]}#${url[2]}` : spec
  return plain.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

const baseName = (file: string) => file.replace(/\.json$/i, '')

// A ledger file the person named: its whole name, or its last parts
// (`91` and `app-91` both name `acme-app-91.json`).
function names(file: string, wanted: string): boolean {
  const base = baseName(file).toLowerCase()
  const s = slug(wanted)
  return s !== '' && (base === s || base.endsWith(`-${s}`))
}

const isFinished = (l: Ledger) => l.wrapUp.finish === 'done' && l.wrapUp.cleanup === 'done'
const paneTitle = (l: Ledger | null) => (l ? `Spec ${l.spec.id}` : 'Spec progress')

// The ledgers there are, newest first.
async function ledgerFiles($: EngineInterface): Promise<{ name: string; mtimeMs: number }[]> {
  const entries = await $.fs.list(DIR).catch(() => [])
  return entries
    .filter(e => e.kind === 'file' && /\.json$/i.test(e.name))
    .map(e => ({ name: e.name, mtimeMs: e.mtimeMs }))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
}

// Reads the ledger the pane shows: the one picked with /spec-progress, else
// the newest. Unless `force`, a ledger is read again only once it changed.
async function refresh($: EngineInterface, force = false): Promise<void> {
  const files = await ledgerFiles($)
  const t = await read($, tracked)
  const pinned = t.isPinned && files.find(f => f.name === t.file)
  const entry = pinned || files[0]
  if (!entry) {
    if (t.file !== null || t.ledger !== null) await update($, tracked, () => EMPTY)
    return
  }
  if (!force && entry.name === t.file && entry.mtimeMs === t.mtimeMs) return

  const switched = entry.name !== t.file
  const parsed = await $.fs
    .read(`${DIR}/${entry.name}`)
    .then(parseLedger, (err: Error) => `could not be read (${err.message})`)
  const error = typeof parsed === 'string' ? `${entry.name}: ${parsed}` : null
  await update($, tracked, cur => ({
    file: entry.name,
    isPinned: !switched && cur.isPinned,
    // An invalid write keeps the last good state of the same ledger.
    ledger: typeof parsed === 'string' ? (switched ? null : cur.ledger) : parsed,
    mtimeMs: entry.mtimeMs,
    error,
  }))
  if (error !== null && error !== t.error) $.ui.toast(`spec-progress: ${error}`)
  // A new run's ledger: show it, or retitle the pane already open.
  if (switched && typeof parsed !== 'string' && !isFinished(parsed)) {
    void openUnasked($, paneTitle(parsed))
  }
}

// An open nobody asked for (a timer, a tool call, the session's start) is
// placed only on a wide terminal (144 columns, 110 once the person opened the
// pane) and otherwise waits undrawn: say so in the debug log.
async function openUnasked($: EngineInterface, title: string): Promise<void> {
  const opened = await $.ui.open({ id: PANE, title }).catch((err: Error) => ({
    isPlaced: false as const,
    reason: err.message,
  }))
  if (!opened.isPlaced) $.ui.log(`spec-progress: pane not drawn yet: ${opened.reason}`, { to: 'debug' })
}

// /spec-progress [spec]: reopens the pane, or picks the ledger it shows.
async function pick($: EngineInterface, args: string): Promise<string> {
  const files = await ledgerFiles($)
  if (files.length === 0) {
    return `No ledger in ${DIR}/ yet: /implement-spec writes one when it starts a spec.`
  }
  const wanted = args.trim()
  if (wanted !== '') {
    const match = files.find(f => names(f.name, wanted))
    if (!match) {
      return `No ledger for "${wanted}" in ${DIR}/. There are: ${files.map(f => baseName(f.name)).join(', ')}.`
    }
    await update($, tracked, () => ({ ...EMPTY, file: match.name, isPinned: true }))
  }
  await refresh($, true)
  const t = await read($, tracked)
  await $.ui.open({ id: PANE, title: paneTitle(t.ledger) })

  const shown = t.ledger ? `${t.ledger.spec.id} (${t.file})` : `${t.file}`
  const others = files.filter(f => f.name !== t.file).map(f => baseName(f.name))
  return [
    `Showing ${shown} in the spec-progress pane.`,
    others.length > 0 ? `Other ledgers: ${others.join(', ')}. Pick one with /spec-progress <spec>.` : '',
  ]
    .filter(Boolean)
    .join(' ')
}

// Tickets in rows: a ticket sits one row below the deepest ticket blocking it.
function layers(tickets: LedgerTicket[]): LedgerTicket[][] {
  const known = new Map(tickets.map(t => [t.id, t]))
  const depth = new Map<string, number>()
  const visit = (t: LedgerTicket, path: Set<string>): number => {
    const seen = depth.get(t.id)
    if (seen !== undefined) return seen
    if (path.has(t.id)) return 0 // a cycle: stop climbing
    path.add(t.id)
    let d = 0
    for (const b of t.blockedBy) {
      const blocker = known.get(b)
      if (blocker) d = Math.max(d, visit(blocker, path) + 1)
    }
    path.delete(t.id)
    depth.set(t.id, d)
    return d
  }
  const rows: LedgerTicket[][] = []
  for (const t of tickets) (rows[visit(t, new Set())] ??= []).push(t)
  return rows.filter(Boolean).map(row => row.sort((a, b) => byId(a.id, b.id)))
}

type StepView = WrapUp[keyof WrapUp]

// The wrap-up as the pane shows it: a later step written means the earlier
// ones are over, should the ledger have missed one.
function wrapUpView(w: WrapUp): WrapUp {
  const finished = w.finish === 'done'
  const review = w.fix !== 'pending' || finished ? 'done' : w.review
  const fix =
    !finished ? w.fix
    : w.fix === 'pending' ? 'skipped'
    : w.fix === 'skipped' ? 'skipped'
    : 'done'
  return { review, fix, finish: w.finish, cleanup: w.cleanup }
}

const STEP_COLOR = {
  pending: 'inactive',
  running: 'warning',
  merging: 'warning',
  done: 'success',
  skipped: 'inactive',
} as const
const STEP_GLYPH = { pending: '○', running: '◐', merging: '◐', done: '●', skipped: '–' } as const
const NOTE = {
  review: { pending: 'code review', running: 'reviewing', done: 'reviewed' },
  fix: {
    pending: 'fix review findings',
    running: 'implementer running',
    merging: 'merging the fix',
    done: 'fixed',
    skipped: 'nothing to fix',
  },
  finish: { pending: 'PR ready or tickets resolved', done: 'finished' },
  cleanup: { pending: 'remove worktrees', running: 'removing worktrees', done: 'worktrees removed' },
} as const

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'spec-progress',
      description: "Show a spec's ticket graph and implementation progress in a pane",
      argumentHint: '[spec: a ledger name, owner/repo#number, number or issue URL]',
    })
    $.clock.every(POLL_MS, () => void refresh($))
    await refresh($, true)
    const { ledger } = await read($, tracked)
    if (ledger && !isFinished(ledger)) void openUnasked($, paneTitle(ledger))

    return next(e)
  })

  on('command.run', { command: 'spec-progress' }, async ($, e) => ({ text: await pick($, e.args) }))

  // A new /implement-spec run: follow the newest ledger, which it is about to
  // write, and open the pane now. The person's prompt makes this an asked open,
  // placed at any width; the opens from the poll or a tool call are not.
  on('prompt.submit', async ($, e, next) => {
    if (e.command && /(^|:)implement-spec$/.test(e.command.name)) {
      await update($, tracked, cur => ({ ...cur, isPinned: false }))
      await refresh($, true)
      const { ledger } = await read($, tracked)
      await $.ui.open({ id: PANE, title: paneTitle(ledger) })
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  // The orchestrator writing its ledger: read it now rather than at the next poll.
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    const input = e as unknown as { file_path?: unknown; command?: unknown }
    const touched = [input.file_path, input.command].some(v => typeof v === 'string' && LEDGER_PATH.test(v))
    if (touched) void refresh($, true)

    return ran
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const t = await read($, tracked)
    const columns = e.props.bodyColumns
    const l = t.ledger

    const errorLine = t.error ? <Text color="error">{t.error}</Text> : null
    if (!l) {
      return (
        <Box flexDirection="column">
          {errorLine}
          <Text dimColor>
            No ledger yet. /implement-spec writes one in {DIR}/ when it starts a spec.
          </Text>
        </Box>
      )
    }

    const where = [l.spec.id, l.integrationBranch, l.pr && `PR ${l.pr}`].filter(Boolean).join(' · ')
    const header = (
      <Box flexDirection="column" marginBottom={1}>
        <Text bold>{l.spec.title || l.spec.id}</Text>
        <Text dimColor>{where}</Text>
        {errorLine}
      </Box>
    )
    if (l.tickets.length === 0) {
      return (
        <Box flexDirection="column">
          {header}
          <Text dimColor>The ledger lists no tickets yet.</Text>
        </Box>
      )
    }

    const status = new Map(l.tickets.map(x => [x.id, statusOf(x.status)]))
    const count = { done: 0, 'in-progress': 0, pending: 0 }
    for (const s of status.values()) count[s]++
    // Review, fix and finish count toward the bar; cleanup is a line after it.
    const steps = wrapUpView(l.wrapUp)
    const over = (s: StepView) => s === 'done' || s === 'skipped'
    const stepsDone = [steps.review, steps.fix, steps.finish].filter(over).length
    const total = l.tickets.length + 3
    const doneUnits = count.done + stepsDone
    const barWidth = Math.max(10, columns - 14)
    const filled = Math.round((doneUnits / total) * barWidth)
    const percent = Math.round((doneUnits / total) * 100)
    const complete = steps.finish === 'done'
    const rows = layers(l.tickets)

    const stepLine = <K extends keyof WrapUp>(name: K) => {
      const s = steps[name]
      return (
        <Text key={`step-${name}`}>
          <Text color={STEP_COLOR[s]} bold={s !== 'pending' && s !== 'skipped'}>
            {STEP_GLYPH[s]} {name.padEnd(8)}
          </Text>
          <Text dimColor>{(NOTE[name] as Record<string, string>)[s]}</Text>
        </Text>
      )
    }

    // A phase is a row of the graph: tickets that can run side by side.
    const phases = rows.map((row, i) => {
      const done = row.filter(x => status.get(x.id) === 'done').length
      const started = row.some(x => status.get(x.id) !== 'pending')
      const s: Status = done === row.length ? 'done' : started ? 'in-progress' : 'pending'
      return { n: i + 1, row, done, status: s }
    })
    const current = phases.find(p => p.status !== 'done')
    // The tree: each phase, with every run of finished phases folded into one line.
    type Folded = { kind: 'folded'; from: number; to: number; tickets: string[] }
    type Segment = Folded | { kind: 'phase'; phase: (typeof phases)[number] }
    const segments: Segment[] = []
    for (const p of phases) {
      const last = segments.at(-1)
      if (p.status !== 'done') segments.push({ kind: 'phase', phase: p })
      else if (last?.kind === 'folded') {
        last.to = p.n
        last.tickets.push(...p.row.map(x => x.id))
      } else segments.push({ kind: 'folded', from: p.n, to: p.n, tickets: p.row.map(x => x.id) })
    }
    const foldedText = (f: Folded) => {
      const which = f.from === f.to ? `phase ${f.from}` : `phases ${f.from}–${f.to}`
      const list = f.tickets.length <= 3 ? f.tickets.join(', ') : `${f.tickets.length} tickets`
      return `… ${which} done (${list})`
    }
    const wrapUpStarted = [steps.review, steps.fix, steps.finish].some(s => s !== 'pending')

    const summary = complete ? (
      <Box flexDirection="column">
        <Text color="success" bold>✓ spec complete</Text>
        {stepLine('cleanup')}
      </Box>
    ) : (
      <Box flexDirection="column">
        <Text>
          <Text color="success">● done {count.done}</Text>
          {'  '}
          <Text color="warning">◐ in progress {count['in-progress']}</Text>
          {'  '}
          <Text color="inactive">○ pending {count.pending}</Text>
        </Text>
        <Text>
          <Text dimColor>{current ? `phase ${current.n} of ${phases.length}` : 'phases done'}</Text>
          {phases.map(p => (
            <Text key={`ph-${p.n}`} color={COLOR[p.status]}>
              {`  ${GLYPH[p.status]} ${p.n}`}
            </Text>
          ))}
        </Text>
        {wrapUpStarted ? (
          <Box flexDirection="column">
            {stepLine('review')}
            {stepLine('fix')}
            {stepLine('finish')}
          </Box>
        ) : (
          <Text color="inactive">○ review  ○ fix  ○ finish</Text>
        )}
      </Box>
    )

    return (
      <Box flexDirection="column">
        {header}
        <Text>
          <Text color="success">{'█'.repeat(filled)}</Text>
          <Text dimColor>{'░'.repeat(barWidth - filled)}</Text>
          {` ${doneUnits}/${total} ${percent}%`}
        </Text>
        {summary}
        <Text dimColor>{'─'.repeat(Math.max(10, columns - 1))}</Text>
        {segments.map((seg, i) => (
          <Box flexDirection="column" key={seg.kind === 'phase' ? `phase-${seg.phase.n}` : `fold-${seg.from}`}>
            {i > 0 && <Text dimColor>  ↓</Text>}
            {seg.kind === 'folded' ? (
              <Text dimColor>{foldedText(seg)}</Text>
            ) : (
              <Box flexDirection="column">
                <Text color={COLOR[seg.phase.status]} bold>
                  Phase {seg.phase.n}  {GLYPH[seg.phase.status]} {seg.phase.done}/{seg.phase.row.length}
                </Text>
                <Box flexDirection="row" flexWrap="wrap" columnGap={1}>
                  {seg.phase.row.map(ticket => {
                    const s = status.get(ticket.id) ?? 'pending'
                    const activity = ACTIVITY[ticket.status]
                    const blockers = ticket.blockedBy.filter(b => status.has(b))
                    return (
                      <Box
                        key={`t-${ticket.id}`}
                        flexDirection="column"
                        borderStyle="round"
                        borderColor={COLOR[s]}
                        paddingX={1}
                      >
                        <Text color={COLOR[s]} bold={s !== 'pending'}>
                          {GLYPH[s]} {ticket.id}
                        </Text>
                        {activity && <Text color={COLOR[s]}>{activity}</Text>}
                        {blockers.length > 0 && <Text dimColor>← {blockers.join(',')}</Text>}
                      </Box>
                    )
                  })}
                </Box>
              </Box>
            )}
          </Box>
        ))}
      </Box>
    )
  })
}
