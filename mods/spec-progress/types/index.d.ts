// The ledger implement-spec writes: skills/engineering/implement-spec/LEDGER.md.
export type TicketStatus = 'pending' | 'implementing' | 'implemented' | 'merging' | 'merged'

export type LedgerTicket = {
  id: string
  title: string
  blockedBy: string[]
  status: TicketStatus
}

export type WrapUp = {
  review: 'pending' | 'running' | 'done'
  fix: 'pending' | 'running' | 'merging' | 'done' | 'skipped'
  finish: 'pending' | 'done'
  cleanup: 'pending' | 'running' | 'done'
}

export type Ledger = {
  version: 1
  spec: { id: string; title: string }
  integrationBranch: string | null
  pr: string | null
  tickets: LedgerTicket[]
  wrapUp: WrapUp
}

export type Tracked = {
  // The ledger's file name under .scratch/implement-spec/, or null for none.
  file: string | null
  // Chosen with /spec-progress <spec>: stays put when another ledger is newer.
  isPinned: boolean
  // The last ledger that parsed; kept while a later write is invalid.
  ledger: Ledger | null
  mtimeMs: number
  error: string | null
}

declare module 'claude-code' {
  interface PluginState {
    'spec-progress': { tracked: Shaped<Tracked> }
  }
}
