import { describe, it, expect } from 'vitest'
import { buildTree } from './tree.js'
import { assignBackups } from './backups.js'
import { reachWithBackups } from './reach.js'
import type { Member, Roster } from './model.js'

function mkMember(id: string, canCall = true): Member {
  return { id, name: id, phone: `555-01${id.padStart(2, '0')}`, canCall }
}

function setup(ids: string[], k = 2) {
  // All members can call to ensure backups are assignable
  const roster: Roster = ids.map(id => mkMember(id, true))
  const treeResult = buildTree(roster, k, ids[0])
  if (!treeResult.ok) throw new Error('buildTree failed')
  const backupResult = assignBackups(treeResult.value, roster)
  if (!backupResult.ok) throw new Error('assignBackups failed: ' + backupResult.error.kind)
  return { tree: backupResult.value, roster }
}

describe('reachWithBackups', () => {
  it('reaches everyone except absent leaf', () => {
    const { tree, roster } = setup(['r', 'a', 'b', 'c', 'd'])
    // Find a leaf: a node with no children
    const leafNode = [...tree.index.values()].find(n => n.children.length === 0)!
    const result = reachWithBackups(tree, roster, leafNode.memberId)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    // All members except the absent leaf should be reached
    const allIds = roster.map(m => m.id)
    const expectedIds = allIds.filter(id => id !== leafNode.memberId)
    for (const id of expectedIds) {
      expect(result.value.has(id)).toBe(true)
    }
    expect(result.value.has(leafNode.memberId)).toBe(false)
  })

  it('reaches children of absent mid-level caller via backup', () => {
    // Build a large enough tree that a non-root interior caller exists
    const { tree, roster } = setup(['r', 'a', 'b', 'c', 'd', 'e', 'f', 'g'])

    // Find a non-root interior caller
    const callers = [...tree.index.values()].filter(
      n => n.children.length > 0 && n.memberId !== 'r'
    )
    if (callers.length === 0) return // skip if tree structure doesn't have this

    const absentCaller = callers[0]
    const result = reachWithBackups(tree, roster, absentCaller.memberId)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    // Children of absent caller should still be reached (via backup)
    for (const child of absentCaller.children) {
      expect(result.value.has(child.memberId)).toBe(true)
    }
    expect(result.value.has(absentCaller.memberId)).toBe(false)
  })

  it('returns MemberNotFoundError for unknown absentId', () => {
    const { tree, roster } = setup(['r', 'a', 'b'])
    const result = reachWithBackups(tree, roster, 'unknown')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.kind).toBe('MemberNotFoundError')
  })
})
