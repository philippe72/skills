import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const PANE = {
  plugin: 'spec-progress',
  component: 'Pane',
  requestId: 'spec-progress',
  props: {
    title: 'Spec acme/app#10',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

const DIR = '.scratch/implement-spec'

type Status = 'pending' | 'implementing' | 'implemented' | 'merging' | 'merged'
type Steps = { review?: string; fix?: string; finish?: string; cleanup?: string }

// A ledger as implement-spec writes it: #11 and #12 first, #13 on both, #14 on #13.
const ledger = (s: [Status, Status, Status, Status], wrapUp: Steps = {}, id = 'acme/app#10') =>
  JSON.stringify({
    version: 1,
    spec: { id, title: 'Offline cache' },
    integrationBranch: 'feature-10-cache',
    tickets: [
      { id: '#11', title: 'Store', blockedBy: [], status: s[0] },
      { id: '#12', title: 'Schema', blockedBy: [], status: s[1] },
      { id: '#13', title: 'API', blockedBy: ['#11', '#12'], status: s[2] },
      { id: '#14', title: 'UI', blockedBy: ['#13'], status: s[3] },
    ],
    wrapUp: { review: 'pending', fix: 'pending', finish: 'pending', cleanup: 'pending', ...wrapUp },
  })

// The session's folder, in memory: the ledgers, each with the time it was written.
function folder(on: On) {
  const files = new Map<string, { text: string; mtimeMs: number }>()
  let tick = 1_000
  // The engine hands the hooks beneath it absolute paths.
  const slashed = (path: string) => path.replace(/\\/g, '/')
  on('fs.list', (_, e) => {
    if (!slashed(e.path).endsWith(DIR) || files.size === 0) throw new Error(`ENOENT: ${e.path}`)
    return {
      value: [...files].map(([name, f]) => ({ name, kind: 'file', size: f.text.length, mtimeMs: f.mtimeMs, isLink: false })),
    }
  })
  on('fs.read', (_, e) => {
    const path = slashed(e.path)
    const f = path.includes(`${DIR}/`) ? files.get(path.slice(path.lastIndexOf('/') + 1)) : undefined
    if (!f) throw new Error(`ENOENT: ${e.path}`)
    return { value: f.text }
  })
  return { write: (name: string, text: string) => void files.set(name, { text, mtimeMs: ++tick }) }
}

function world(on: On) {
  // The panes the mod opened, by title, in order.
  const opened: string[] = []
  on('command.register', () => ({ value: { command: 'spec-progress' } }))
  on('ui.open', (_, e) => {
    opened.push(e.title ?? '')
    return { value: { isPlaced: true } }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('tool.call', () => ({ result: {} }))
  return { clock: mock.clock(on, { now: 1_700_000_000_000 }), fs: folder(on), opened }
}

// The person running /spec-progress at the prompt.
const command = ($: any, args: string) => $.command.run({ command: 'spec-progress', args })
const start = ($: any) => $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

async function pane($: any, shown: RegExp[], hidden: RegExp[] = []) {
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  for (const text of shown) expect(await ui.find({ type: 'Text', text })).toBeTruthy()
  for (const text of hidden) expect(await ui.find({ type: 'Text', text })).toBeFalsy()
  await ui.unmount()
}

test('the pane draws the ledger as a graph in phases, on both surfaces', async ($, on) => {
  const { fs } = world(on)
  fs.write('acme-app-10.json', ledger(['merged', 'merged', 'pending', 'pending']))
  await start($)

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /^Offline cache$/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /acme\/app#10 · feature-10-cache/ })).toBeTruthy()
    // 2 of 4 tickets, none of the 3 wrap-up steps.
    expect(await ui.find({ type: 'Text', text: /2\/7 29%/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /phase 2 of 3/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /○ review  ○ fix  ○ finish/ })).toBeTruthy()
    // Phase 1 (#11, #12) is done: folded into one line, its tickets not drawn.
    expect(await ui.find({ type: 'Text', text: /… phase 1 done \(#11, #12\)/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /^● #11$/ })).toBeFalsy()
    expect(await ui.find({ type: 'Text', text: /^○ #13$/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /Phase 2  ○ 0\/1/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /← #11,#12/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('a write to the ledger shows at once; a change made otherwise at the next poll', async ($, on) => {
  const { clock, fs } = world(on)
  fs.write('acme-app-10.json', ledger(['merged', 'merged', 'pending', 'pending']))
  await start($)

  // The orchestrator writes the ledger with the Write tool: read straight away.
  fs.write('acme-app-10.json', ledger(['merged', 'merged', 'merged', 'implementing']))
  await $.tool.call({ tool: 'Write', file_path: `C:\\repo\\.scratch\\implement-spec\\acme-app-10.json`, content: '' })
  await clock.settle()
  await pane($, [/in progress 1/, /3\/7 43%/, /… phases 1–2 done \(#11, #12, #13\)/, /Phase 3  ◐ 0\/1/, /^building$/])

  // Written some other way: seen within the poll.
  fs.write('acme-app-10.json', ledger(['merged', 'merged', 'merged', 'merging']))
  await pane($, [/^building$/])
  await clock.advance(5_000)
  await pane($, [/^merging$/], [/^building$/])
})

test('after the last ticket, the pane follows review, fix, finish and cleanup', async ($, on) => {
  const { clock, fs } = world(on)
  const all: [Status, Status, Status, Status] = ['merged', 'merged', 'merged', 'merged']
  const step = async (wrapUp: Steps, shown: RegExp[], hidden: RegExp[] = []) => {
    fs.write('acme-app-10.json', ledger(all, wrapUp))
    await clock.advance(5_000)
    await pane($, shown, hidden)
  }
  fs.write('acme-app-10.json', ledger(all))
  await start($)
  await pane($, [/done 4/, /4\/7 57%/, /phases done/, /… phases 1–3 done \(4 tickets\)/, /○ review  ○ fix/])

  await step({ review: 'running' }, [/◐ review/, /reviewing/, /fix review findings/])
  await step({ review: 'done' }, [/● review/, /5\/7 71%/])
  await step({ review: 'done', fix: 'running' }, [/implementer running/])
  await step({ review: 'done', fix: 'merging' }, [/merging the fix/])
  await step({ review: 'done', fix: 'done' }, [/● fix/, /6\/7 86%/])
  await step({ review: 'done', fix: 'done', finish: 'done' }, [/7\/7 100%/, /spec complete/, /remove worktrees/], [/in progress/])
  await step({ review: 'done', fix: 'done', finish: 'done', cleanup: 'done' }, [/worktrees removed/])
})

test('a finish written early closes the review and skips an untouched fix', async ($, on) => {
  const { fs } = world(on)
  fs.write('acme-app-10.json', ledger(['merged', 'merged', 'merged', 'implementing'], { finish: 'done' }))
  await start($)
  // 3 tickets done and 3 steps (review inferred, fix skipped): 6 of 7.
  await pane($, [/6\/7 86%/, /spec complete/], [/in progress/])
})

test('an invalid write keeps the last good ledger and says what is wrong', async ($, on) => {
  const { clock, fs } = world(on)
  fs.write('acme-app-10.json', ledger(['merged', 'merged', 'pending', 'pending']))
  await start($)

  fs.write('acme-app-10.json', ledger(['merged', 'merged', 'done' as Status, 'pending']))
  await clock.advance(5_000)
  await pane($, [/tickets\[2\]\.status.*must be one of/, /2\/7 29%/])

  fs.write('acme-app-10.json', '{ "version": 1, ')
  await clock.advance(5_000)
  await pane($, [/not valid JSON/, /2\/7 29%/])

  fs.write('acme-app-10.json', ledger(['merged', 'merged', 'merged', 'pending']))
  await clock.advance(5_000)
  await pane($, [/3\/7 43%/], [/must be one of|not valid JSON/])
})

test('/implement-spec opens the pane at once, which fills in when the ledger is written', async ($, on) => {
  const { clock, fs, opened } = world(on)
  await start($)
  expect(opened).toEqual([])

  // Any plugin's prefix: the person's prompt opens it, before any ledger.
  await $.prompt.submit({
    text: '/mattpocock-skills:implement-spec 10',
    command: { name: 'mattpocock-skills:implement-spec', args: '10' },
    wait: false,
    origin: { kind: 'composer' },
  })
  expect(opened).toEqual(['Spec progress'])
  await pane($, [/No ledger yet/])

  // The orchestrator writes its ledger: the pane shows it and takes its title.
  fs.write('acme-app-10.json', ledger(['pending', 'pending', 'pending', 'pending']))
  await $.tool.call({ tool: 'Write', file_path: '/repo/.scratch/implement-spec/acme-app-10.json', content: '' })
  await clock.settle()
  expect(opened.at(-1)).toBe('Spec acme/app#10')
  await pane($, [/^Offline cache$/, /0\/7 0%/], [/No ledger yet/])
})

test('the pane follows the newest ledger unless /spec-progress picked one', async ($, on) => {
  const { clock, fs } = world(on)
  await start($)
  expect((await command($, '')).text).toContain('No ledger')
  await pane($, [/No ledger yet/])

  fs.write('acme-app-10.json', ledger(['merged', 'pending', 'pending', 'pending']))
  fs.write('acme-app-20.json', ledger(['pending', 'pending', 'pending', 'pending'], {}, 'acme/app#20'))
  await clock.advance(5_000)
  await pane($, [/acme\/app#20/])

  // Picked by its number: it stays, though the other is written after.
  const ran = await command($, '10')
  expect(ran.text).toContain('acme/app#10')
  expect(ran.text).toContain('Other ledgers: acme-app-20')
  fs.write('acme-app-20.json', ledger(['merged', 'pending', 'pending', 'pending'], {}, 'acme/app#20'))
  await clock.advance(5_000)
  await pane($, [/acme\/app#10/])

  expect((await command($, 'acme/app#99')).text).toContain(
    'There are: acme-app-20, acme-app-10',
  )
})
