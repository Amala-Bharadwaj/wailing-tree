import { describe, it } from 'vitest'
import * as fc from 'fast-check'
import { buildTree } from './tree.js'
import { assignBackups } from './backups.js'
import { reachWithBackups } from './reach.js'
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

/** Input with at least 2 callers so backups are possible. */
const arbInputWithBackups = arbRoster.chain(roster => {
  const eligible = roster.filter(m => m.canCall)
  if (eligible.length < 2) {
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
// P6 – Single-failure tolerance
// ---------------------------------------------------------------------------

describe('P6 – Single-failure tolerance', () => {
  it('removing any non-root member still reaches everyone else', () => {
    fc.assert(
      fc.property(arbInputWithBackups, ({ roster, k, rootId }) => {
        const treeResult = buildTree(roster, k, rootId)
        if (!treeResult.ok) return

        const backupResult = assignBackups(treeResult.value, roster)
        if (!backupResult.ok) {
          // If backups cannot be assigned, skip this test case
          if (backupResult.error.kind === 'NoBackupAvailableError') return
          throw new Error('assignBackups failed: ' + backupResult.error.kind)
        }

        const { root, index } = backupResult.value
        const allIds = new Set(roster.map(m => m.id))

        // Test removing every non-root member
        for (const absentId of allIds) {
          if (absentId === rootId) continue // root failure is out of scope

          const result = reachWithBackups(backupResult.value, roster, absentId)
          if (!result.ok) {
            throw new Error(`reachWithBackups(${absentId}) failed: ${result.error.kind}`)
          }

          const reached = result.value
          // Everyone except absentId should be reached
          const expectedIds = [...allIds].filter(id => id !== absentId)
          for (const id of expectedIds) {
            if (!reached.has(id)) {
              throw new Error(
                `When ${absentId} is absent, member ${id} was not reached.\n` +
                `Reached: ${[...reached].join(', ')}\n` +
                `Expected: ${expectedIds.join(', ')}`
              )
            }
          }

          // The absent member should NOT be in reached
          if (reached.has(absentId)) {
            throw new Error(`Absent member ${absentId} was incorrectly marked as reached`)
          }

          // Check size
          if (reached.size !== expectedIds.length) {
            throw new Error(
              `When ${absentId} absent: expected ${expectedIds.length} reached, got ${reached.size}`
            )
          }
        }

        void root
        void index
      }),
      { numRuns: 200 },
    )
  })
})
