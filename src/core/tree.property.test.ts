import { describe, it } from 'vitest'
import * as fc from 'fast-check'
import { buildTree, collectBfs, treeDepth } from './tree.js'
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

/** Valid roster with 1–80 members having unique ids. */
const arbRoster = fc.integer({ min: 1, max: 80 }).chain(n =>
  fc.array(fc.uuid(), { minLength: n, maxLength: n })
    .filter(ids => new Set(ids).size === ids.length)
    .chain(ids => fc.tuple(...ids.map(arbMember)))
    .map(members => members as Member[])
)

const arbK = fc.integer({ min: 2, max: 6 })

/** Produces { roster, k, rootId } where rootId is an eligible caller. */
const arbInput = arbRoster.chain(roster => {
  const eligible = roster.filter(m => m.canCall)
  if (eligible.length === 0) {
    // Force first member to canCall=true
    const forced = [{ ...roster[0], canCall: true }, ...roster.slice(1)]
    return arbK.map(k => ({ roster: forced, k, rootId: forced[0].id }))
  }
  return arbK.chain(k =>
    fc.constantFrom(...eligible.map(m => m.id)).map(rootId => ({ roster, k, rootId }))
  )
})

/** All-caller roster: every member has canCall=true */
const arbAllCallerInput = fc.integer({ min: 1, max: 80 }).chain(n =>
  fc.array(fc.uuid(), { minLength: n, maxLength: n })
    .filter(ids => new Set(ids).size === ids.length)
    .chain(ids =>
      fc.tuple(...ids.map(id =>
        fc.record({
          id:      fc.constant(id),
          name:    fc.string({ minLength: 1, maxLength: 40 }),
          phone:   fc.stringMatching(/^555-01\d{2}$/),
          canCall: fc.constant(true as const),
          note:    fc.option(fc.string({ maxLength: 80 }), { nil: undefined }),
        })
      )).map(members => members as Member[])
    )
    .chain(roster =>
      arbK.map(k => ({ roster, k, rootId: roster[0].id }))
    )
)

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function minDepth(n: number, k: number): number {
  if (n <= 1) return 0
  let d = 0
  let total = 1
  while (total < n) {
    d++
    total += Math.pow(k, d)
  }
  return d
}

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------

describe('P1 – Membership completeness', () => {
  it('every member appears exactly once in the tree', () => {
    fc.assert(
      fc.property(arbInput, ({ roster, k, rootId }) => {
        const result = buildTree(roster, k, rootId)
        // InsufficientCapacityError is a valid rejection; skip those inputs
        if (!result.ok && result.error.kind === 'InsufficientCapacityError') return
        if (!result.ok) throw new Error('buildTree failed: ' + result.error.kind)

        const { index } = result.value
        const rosterIds = new Set(roster.map(m => m.id))
        const treeIds   = new Set(index.keys())

        if (rosterIds.size !== treeIds.size) {
          throw new Error(`Size mismatch: roster=${rosterIds.size}, tree=${treeIds.size}`)
        }

        for (const id of rosterIds) {
          if (!treeIds.has(id)) throw new Error(`Missing member ${id} in tree`)
        }
      }),
      { numRuns: 300 },
    )
  })
})

describe('P2 – Fan-out bound', () => {
  it('no node has more than k children', () => {
    fc.assert(
      fc.property(arbInput, ({ roster, k, rootId }) => {
        const result = buildTree(roster, k, rootId)
        if (!result.ok && result.error.kind === 'InsufficientCapacityError') return
        if (!result.ok) throw new Error('buildTree failed: ' + result.error.kind)

        for (const node of collectBfs(result.value.root)) {
          if (node.children.length > k) {
            throw new Error(`Node ${node.memberId} has ${node.children.length} children > k=${k}`)
          }
        }
      }),
      { numRuns: 300 },
    )
  })
})

describe('P3 – Non-callers are leaves', () => {
  it('every non-caller node has zero children', () => {
    fc.assert(
      fc.property(arbInput, ({ roster, k, rootId }) => {
        const result = buildTree(roster, k, rootId)
        if (!result.ok && result.error.kind === 'InsufficientCapacityError') return
        if (!result.ok) throw new Error('buildTree failed: ' + result.error.kind)

        const memberMap = new Map(roster.map(m => [m.id, m]))
        for (const node of collectBfs(result.value.root)) {
          const member = memberMap.get(node.memberId)!
          if (!member.canCall && node.children.length > 0) {
            throw new Error(`Non-caller ${node.memberId} has children`)
          }
        }
      }),
      { numRuns: 300 },
    )
  })
})

describe('P4 – Minimum depth (all-caller roster)', () => {
  it('depth equals minDepth(n, k) when every member can call', () => {
    fc.assert(
      fc.property(arbAllCallerInput, ({ roster, k, rootId }) => {
        const result = buildTree(roster, k, rootId)
        if (!result.ok) throw new Error('buildTree failed: ' + result.error.kind)

        const actual   = treeDepth(result.value.root)
        const expected = minDepth(roster.length, k)

        if (actual !== expected) {
          throw new Error(
            `n=${roster.length}, k=${k}: expected depth ${expected}, got ${actual}`
          )
        }
      }),
      { numRuns: 300 },
    )
  })
})

describe('P7 – Determinism', () => {
  it('buildTree called twice on same inputs returns equal trees', () => {
    fc.assert(
      fc.property(arbInput, ({ roster, k, rootId }) => {
        const r1 = buildTree(roster, k, rootId)
        const r2 = buildTree(roster, k, rootId)

        if (!r1.ok && r1.error.kind === 'InsufficientCapacityError') return
        if (!r1.ok || !r2.ok) {
          if (r1.ok !== r2.ok) throw new Error('Inconsistent ok status')
          return
        }

        const ids1 = JSON.stringify(serializeTree(r1.value.root))
        const ids2 = JSON.stringify(serializeTree(r2.value.root))
        if (ids1 !== ids2) {
          throw new Error(`Non-deterministic output:\n${ids1}\n${ids2}`)
        }
      }),
      { numRuns: 200 },
    )
  })
})

function serializeTree(node: { memberId: string; children: typeof node[] }): unknown {
  return { id: node.memberId, children: node.children.map(serializeTree) }
}
