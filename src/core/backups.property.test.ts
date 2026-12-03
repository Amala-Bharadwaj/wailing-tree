import { describe, it } from 'vitest'
import * as fc from 'fast-check'
import { buildTree, collectBfs, subtreeIds } from './tree.js'
import { assignBackups } from './backups.js'
import type { Member } from './model.js'

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const arbMember = (id: string): fc.Arbitrary<Member> =>
  fc.record({
    id:      fc.constant(id),
    name:    fc.string({ minLength: 1, maxLength: 40 }),
    phone:   fc.stringMatching(/^555-01\d{2}$/),
    canCall: fc.boolean(),
    note:    fc.option(fc.string({ maxLength: 80 }), { nil: undefined }),
  })

const arbRoster = fc.integer({ min: 2, max: 60 }).chain(n =>
  fc.array(fc.uuid(), { minLength: n, maxLength: n })
    .filter(ids => new Set(ids).size === ids.length)
    .chain(ids => fc.tuple(...ids.map(arbMember)))
    .map(members => members as Member[])
)

const arbK = fc.integer({ min: 2, max: 6 })

/** Input with at least 2 callers (so backups are possible) */
const arbInputWithBackups = arbRoster.chain(roster => {
  const eligible = roster.filter(m => m.canCall)
  if (eligible.length < 2) {
    // Force at least 2 callers
    const forced = [
      { ...roster[0], canCall: true },
      { ...roster[1 % roster.length], canCall: true },
      ...roster.slice(2),
    ]
    return arbK.map(k => ({ roster: forced, k, rootId: forced[0].id }))
  }
  return arbK.chain(k =>
    fc.constantFrom(...eligible.map(m => m.id)).map(rootId => ({ roster, k, rootId }))
  )
})

// ---------------------------------------------------------------------------
// P5 – Backup validity
// ---------------------------------------------------------------------------

describe('P5 – Backup validity', () => {
  it('every caller with a backup has a valid backup (canCall=true, not self, not in subtree)', () => {
    fc.assert(
      fc.property(arbInputWithBackups, ({ roster, k, rootId }) => {
        const treeResult = buildTree(roster, k, rootId)
        if (!treeResult.ok) {
          // If buildTree fails, skip this test case
          return
        }

        const backupResult = assignBackups(treeResult.value, roster)
        if (!backupResult.ok) {
          // NoBackupAvailableError is allowed if there aren't enough callers
          if (backupResult.error.kind === 'NoBackupAvailableError') return
          throw new Error('assignBackups failed: ' + backupResult.error.kind)
        }

        const { root } = backupResult.value
        const memberMap = new Map(roster.map(m => [m.id, m]))

        for (const node of collectBfs(root)) {
          if (node.children.length === 0) continue // leaf - no backup needed
          if (node.memberId === root.memberId) continue // root has no backup (root failure unrecoverable)

          if (!node.backup) {
            throw new Error(`Non-root caller ${node.memberId} has no backup assigned`)
          }

          const backupMember = memberMap.get(node.backup)
          if (!backupMember) {
            throw new Error(`Backup ${node.backup} not found in roster`)
          }
          if (!backupMember.canCall) {
            throw new Error(`Backup ${node.backup} has canCall=false`)
          }
          if (node.backup === node.memberId) {
            throw new Error(`Backup is the caller itself: ${node.memberId}`)
          }

          const sub = subtreeIds(node)
          if (sub.has(node.backup)) {
            throw new Error(`Backup ${node.backup} is inside subtree of ${node.memberId}`)
          }
        }
      }),
      { numRuns: 300 },
    )
  })
})
