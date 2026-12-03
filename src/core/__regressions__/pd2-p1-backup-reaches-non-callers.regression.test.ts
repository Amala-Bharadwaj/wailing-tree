/**
 * Regression: PD2 counterexample - initial drill.ts marked targets reached before
 * drawing whether they answered, so with p=1 non-callers reached via backup were
 * still marked reached. Fixed by drawing BEFORE marking a target reached.
 *
 * fast-check seed: 1366796113, path: "0:1:0:2:0:..." (shrunk 128 times)
 * Counterexample: 2 callers (root + 1), 4 non-callers, k=3, rootId=ids[0]
 */
import { describe, it, expect } from 'vitest'
import { buildTree } from '../tree.js'
import { assignBackups } from '../backups.js'
import { runDrill } from '../drill.js'
import { mulberry32 } from '../prng.js'
import type { Member } from '../model.js'

describe('PD2 regression – p=1 with backup callers still reaches non-callers', () => {
  it('with noAnswerProbability=1, only the root is reached (not non-callers via backup)', () => {
    const id = (n: number) => `00000000-0000-1000-8000-${String(n).padStart(12, '0')}`
    const roster: Member[] = [
      { id: id(0), name: ' ', phone: '555-0100', canCall: true },
      { id: id(1), name: ' ', phone: '555-0100', canCall: true },
      { id: id(2), name: ' ', phone: '555-0100', canCall: false },
      { id: id(3), name: ' ', phone: '555-0100', canCall: false },
      { id: id(4), name: ' ', phone: '555-0100', canCall: false },
      { id: id(5), name: ' ', phone: '555-0100', canCall: false },
    ]
    const rootId = id(0)
    const treeResult = buildTree(roster, 3, rootId)
    expect(treeResult.ok).toBe(true)
    if (!treeResult.ok) return

    const backupResult = assignBackups(treeResult.value, roster)
    expect(backupResult.ok).toBe(true)
    if (!backupResult.ok) return

    const tree = backupResult.value
    const prng = mulberry32(0)

    const result = runDrill(tree, roster, {
      callDuration: 1,
      noAnswerProbability: 1,
      backupWait: 0,
    }, prng)

    expect(result.ok).toBe(true)
    if (!result.ok) return

    const reached = result.value.members.filter(m => m.reached)
    expect(reached.length).toBe(1)
    expect(reached[0].memberId).toBe(rootId)
  })
})
