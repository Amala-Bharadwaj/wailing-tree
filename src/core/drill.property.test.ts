import { describe, it } from 'vitest'
import * as fc from 'fast-check'
import { buildTree, treeDepth } from './tree.js'
import { assignBackups } from './backups.js'
import { runDrill, runDrills } from './drill.js'
import { mulberry32 } from './prng.js'
import type { Member } from './model.js'

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const arbMember = (id: string): fc.Arbitrary<Member> =>
  fc.record({
    id:      fc.constant(id),
    name:    fc.string({ minLength: 1, maxLength: 20 }),
    phone:   fc.stringMatching(/^555-01\d{2}$/),
    canCall: fc.boolean(),
    note:    fc.option(fc.string({ maxLength: 20 }), { nil: undefined }),
  })

/** Returns a roster of n members with unique ids, at least 2 of whom canCall. */
const arbRoster = fc.integer({ min: 2, max: 20 }).chain(n =>
  fc.array(fc.uuid(), { minLength: n, maxLength: n })
    .filter(ids => new Set(ids).size === ids.length)
    .chain(ids => fc.tuple(...ids.map(arbMember)))
    .map(members => {
      // Guarantee at least 2 callers so backups can be assigned
      const ms = members as Member[]
      ms[0] = { ...ms[0], canCall: true }
      ms[1] = { ...ms[1], canCall: true }
      return ms
    })
)

const arbK = fc.integer({ min: 2, max: 4 })

/** A valid (tree, roster) pair with backups assigned. */
const arbTreeInput = arbRoster.chain(roster => {
  const eligible = roster.filter(m => m.canCall)
  return arbK.chain(k =>
    fc.constantFrom(...eligible.map(m => m.id)).map(rootId => ({ roster, k, rootId }))
  )
}).filter(({ roster, k, rootId }) => {
  const treeResult = buildTree(roster, k, rootId)
  if (!treeResult.ok) return false
  const backupResult = assignBackups(treeResult.value, roster)
  return backupResult.ok
})

const arbSeed = fc.integer({ min: 0, max: 2 ** 31 - 1 })
const arbCallDuration = fc.integer({ min: 1, max: 10 })
const arbBackupWait = fc.integer({ min: 0, max: 10 })

// ---------------------------------------------------------------------------
// PD1 – Zero no-answer probability: everyone reached, total time = depth * callDuration
// ---------------------------------------------------------------------------

describe('PD1 – noAnswerProbability=0: everyone is reached', () => {
  it('all members reached; total time = depth * callDuration', () => {
    fc.assert(
      fc.property(arbTreeInput, arbSeed, arbCallDuration, arbBackupWait, ({ roster, k, rootId }, seed, callDuration, backupWait) => {
        const treeResult = buildTree(roster, k, rootId)
        if (!treeResult.ok) return
        const backupResult = assignBackups(treeResult.value, roster)
        if (!backupResult.ok) return

        const tree = backupResult.value
        const prng = mulberry32(seed)
        const result = runDrill(tree, roster, {
          callDuration,
          noAnswerProbability: 0,
          backupWait,
        }, prng)

        if (!result.ok) throw new Error('runDrill failed: ' + result.error.kind)

        const { members, totalTime, missed } = result.value

        // All members reached
        if (missed.length !== 0) {
          throw new Error(`Missed ${missed.length} members with p=0: ${missed.join(', ')}`)
        }

        if (!members.every(m => m.reached)) {
          throw new Error('Some members not reached with noAnswerProbability=0')
        }

        // Total time = depth * callDuration
        const depth = treeDepth(tree.root)
        const expected = depth * callDuration
        if (totalTime !== expected) {
          throw new Error(`totalTime=${totalTime}, expected depth(${depth}) * callDuration(${callDuration}) = ${expected}`)
        }
      }),
      { numRuns: 100 },
    )
  })
})

// ---------------------------------------------------------------------------
// PD2 – noAnswerProbability=1: only root is reached
// ---------------------------------------------------------------------------

describe('PD2 – noAnswerProbability=1: only root reached', () => {
  it('only the root is reached when everyone does not answer', () => {
    fc.assert(
      fc.property(arbTreeInput, arbSeed, arbCallDuration, arbBackupWait, ({ roster, k, rootId }, seed, callDuration, backupWait) => {
        const treeResult = buildTree(roster, k, rootId)
        if (!treeResult.ok) return
        const backupResult = assignBackups(treeResult.value, roster)
        if (!backupResult.ok) return

        const tree = backupResult.value
        const prng = mulberry32(seed)
        const result = runDrill(tree, roster, {
          callDuration,
          noAnswerProbability: 1,
          backupWait,
        }, prng)

        if (!result.ok) throw new Error('runDrill failed: ' + result.error.kind)

        const { members } = result.value
        const reached = members.filter(m => m.reached)

        if (reached.length !== 1) {
          throw new Error(`Expected only root reached (1), got ${reached.length} reached`)
        }
        if (reached[0].memberId !== rootId) {
          throw new Error(`Expected root ${rootId} to be reached, got ${reached[0].memberId}`)
        }
      }),
      { numRuns: 100 },
    )
  })
})

// ---------------------------------------------------------------------------
// PD3 – Determinism: same seed → same result
// ---------------------------------------------------------------------------

describe('PD3 – Determinism: same inputs and seed produce identical results', () => {
  it('two drills with the same seed return structurally equal DrillResult', () => {
    fc.assert(
      fc.property(
        arbTreeInput,
        arbSeed,
        arbCallDuration,
        arbBackupWait,
        fc.double({ min: 0, max: 1, noNaN: true }),
        ({ roster, k, rootId }, seed, callDuration, backupWait, noAnswerProbability) => {
          const treeResult = buildTree(roster, k, rootId)
          if (!treeResult.ok) return
          const backupResult = assignBackups(treeResult.value, roster)
          if (!backupResult.ok) return

          const tree = backupResult.value
          const params = { callDuration, noAnswerProbability, backupWait }

          const r1 = runDrill(tree, roster, params, mulberry32(seed))
          const r2 = runDrill(tree, roster, params, mulberry32(seed))

          if (!r1.ok || !r2.ok) return

          if (r1.value.totalTime !== r2.value.totalTime) {
            throw new Error('totalTime differs between identical runs')
          }
          if (r1.value.missed.sort().join(',') !== r2.value.missed.sort().join(',')) {
            throw new Error('missed differs between identical runs')
          }
          // Check per-member results
          const mapResult = (members: typeof r1.value.members) => {
            const m = new Map(members.map(m => [m.memberId, m]))
            return m
          }
          const m1 = mapResult(r1.value.members)
          const m2 = mapResult(r2.value.members)
          for (const [id, mr1] of m1) {
            const mr2 = m2.get(id)!
            if (mr1.reached !== mr2.reached || mr1.reachedAt !== mr2.reachedAt || mr1.reachedViaBackup !== mr2.reachedViaBackup) {
              throw new Error(`Member ${id} has different results between identical runs`)
            }
          }
        },
      ),
      { numRuns: 100 },
    )
  })
})

// ---------------------------------------------------------------------------
// PD4 – Timing causality: member's reach time >= caller's reach time + callDuration
// ---------------------------------------------------------------------------

describe('PD4 – Timing causality: member reached no earlier than caller + callDuration', () => {
  it('every reached non-root member is reached at or after their caller\'s time + callDuration', () => {
    fc.assert(
      fc.property(
        arbTreeInput,
        arbSeed,
        arbCallDuration,
        arbBackupWait,
        fc.double({ min: 0, max: 0.9, noNaN: true }),
        ({ roster, k, rootId }, seed, callDuration, backupWait, noAnswerProbability) => {
          const treeResult = buildTree(roster, k, rootId)
          if (!treeResult.ok) return
          const backupResult = assignBackups(treeResult.value, roster)
          if (!backupResult.ok) return

          const tree = backupResult.value
          const params = { callDuration, noAnswerProbability, backupWait }
          const result = runDrill(tree, roster, params, mulberry32(seed))
          if (!result.ok) return

          const reachMap = new Map(
            result.value.members
              .filter(m => m.reached && m.reachedAt !== undefined)
              .map(m => [m.memberId, m.reachedAt!])
          )

          // Walk the tree and verify timing for each reached child
          const checkNode = (node: typeof tree.root) => {
            const parentTime = reachMap.get(node.memberId)
            if (parentTime === undefined) return // parent not reached, skip subtree

            for (const child of node.children) {
              const childTime = reachMap.get(child.memberId)
              if (childTime === undefined) continue // child not reached (no-answer), that's fine

              const minExpected = parentTime + callDuration
              if (childTime < minExpected) {
                throw new Error(
                  `Member ${child.memberId} reached at ${childTime} but parent ${node.memberId} reached at ${parentTime}, ` +
                  `callDuration=${callDuration}, so min expected = ${minExpected}`
                )
              }
            }

            for (const child of node.children) checkNode(child)
          }

          checkNode(tree.root)
        },
      ),
      { numRuns: 100 },
    )
  })
})

// ---------------------------------------------------------------------------
// PD5 – Monotone share: raising noAnswerProbability never raises average share reached
// ---------------------------------------------------------------------------

describe('PD5 – Monotone share: higher noAnswerProbability => no higher average share reached', () => {
  it('average share reached at p=0.3 >= share reached at p=0.7, over a fixed seed batch', () => {
    fc.assert(
      fc.property(arbTreeInput, arbCallDuration, arbBackupWait, ({ roster, k, rootId }, callDuration, backupWait) => {
        const treeResult = buildTree(roster, k, rootId)
        if (!treeResult.ok) return
        const backupResult = assignBackups(treeResult.value, roster)
        if (!backupResult.ok) return

        const tree = backupResult.value
        const n = 50
        const baseSeed = 1234

        const lowResult = runDrills(n, baseSeed, tree, roster,
          { callDuration, noAnswerProbability: 0.3, backupWait }, mulberry32)
        const highResult = runDrills(n, baseSeed, tree, roster,
          { callDuration, noAnswerProbability: 0.7, backupWait }, mulberry32)

        if (!lowResult.ok || !highResult.ok) return

        const low = lowResult.value.shareReached
        const high = highResult.value.shareReached

        if (high > low + 1e-9) {
          throw new Error(
            `Higher noAnswerProbability produced higher share reached: low(p=0.3)=${low}, high(p=0.7)=${high}`
          )
        }
      }),
      { numRuns: 50 },
    )
  })
})
