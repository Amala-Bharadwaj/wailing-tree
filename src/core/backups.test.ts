import { describe, it, expect } from 'vitest'
import { buildTree } from './tree.js'
import { assignBackups } from './backups.js'
import type { Member, Roster } from './model.js'

function mkMember(id: string, canCall = true): Member {
  return { id, name: id, phone: `555-01${id.padStart(2, '0')}`, canCall }
}

describe('assignBackups', () => {
  it('assigns a valid backup to every caller (all-caller roster)', () => {
    // Use an all-caller roster to guarantee enough candidates for backups
    const roster: Roster = ['r', 'a', 'b', 'c', 'd', 'e'].map(id => mkMember(id, true))
    const treeResult = buildTree(roster, 2, 'r')
    expect(treeResult.ok).toBe(true)
    if (!treeResult.ok) return

    const backupResult = assignBackups(treeResult.value, roster)
    expect(backupResult.ok).toBe(true)
    if (!backupResult.ok) return

    const { root } = backupResult.value
    // Root does NOT have a backup (root failure is unrecoverable)
    expect(root.backup).toBeUndefined()
    
    // Non-root callers DO have backups
    const nonRootCallers = [...backupResult.value.index.values()].filter(
      n => n.children.length > 0 && n.memberId !== 'r'
    )
    for (const node of nonRootCallers) {
      expect(node.backup).toBeDefined()
      const backupMember = roster.find(m => m.id === node.backup)
      expect(backupMember?.canCall).toBe(true)
      expect(node.backup).not.toBe(node.memberId)
    }
  })

  it('backup is not inside the caller\'s subtree', () => {
    const roster: Roster = ['r', 'a', 'b', 'c', 'd', 'e', 'f', 'g'].map(id => mkMember(id, true))
    const treeResult = buildTree(roster, 2, 'r')
    expect(treeResult.ok).toBe(true)
    if (!treeResult.ok) return

    const { root, index } = treeResult.value

    const backupResult = assignBackups(treeResult.value, roster)
    expect(backupResult.ok).toBe(true)
    if (!backupResult.ok) return

    // For each caller node, verify backup is not in its subtree
    const checkNode = (node: typeof root) => {
      if (node.children.length > 0 && node.backup) {
        // Collect subtree ids
        const sub = new Set<string>()
        const stack = [...node.children]
        while (stack.length > 0) {
          const n = stack.pop()!
          sub.add(n.memberId)
          for (const c of n.children) stack.push(c)
        }
        expect(sub.has(node.backup)).toBe(false)
        expect(node.backup).not.toBe(node.memberId)
      }
      for (const child of node.children) checkNode(child)
    }

    checkNode(backupResult.value.root)
    void index // suppress unused warning
  })

  it('succeeds even when only one caller exists (the root)', () => {
    // Only the root can call; the root doesn't need a backup (root failure is unrecoverable)
    const roster: Roster = [
      mkMember('r', true),
      mkMember('a', false),
      mkMember('b', false),
    ]
    const treeResult = buildTree(roster, 2, 'r')
    expect(treeResult.ok).toBe(true)
    if (!treeResult.ok) return

    const backupResult = assignBackups(treeResult.value, roster)
    expect(backupResult.ok).toBe(true)
    if (!backupResult.ok) return

    // Root has no backup, and no non-root caller exists, so the tree is valid
    expect(backupResult.value.root.backup).toBeUndefined()
  })

  it('does not mutate the input tree', () => {
    const roster: Roster = ['r', 'a', 'b'].map(id => mkMember(id, true))
    const treeResult = buildTree(roster, 2, 'r')
    expect(treeResult.ok).toBe(true)
    if (!treeResult.ok) return

    const originalBackup = treeResult.value.root.backup
    assignBackups(treeResult.value, roster)
    expect(treeResult.value.root.backup).toBe(originalBackup)
  })
})
