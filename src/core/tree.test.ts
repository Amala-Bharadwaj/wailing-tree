import { describe, it, expect } from 'vitest'
import { buildTree, treeDepth, collectBfs } from './tree.js'
import type { Member, Roster } from './model.js'

function mkMember(id: string, canCall = true): Member {
  return { id, name: id, phone: `555-01${id.padStart(2, '0')}`, canCall }
}

describe('buildTree', () => {
  it('builds a tree with 5 members and k=2', () => {
    const roster: Roster = ['r', 'a', 'b', 'c', 'd'].map(id => mkMember(id))
    const result = buildTree(roster, 2, 'r')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const { root, index } = result.value
    // All 5 members are in the index
    expect(index.size).toBe(5)
    // Root has children
    expect(root.children.length).toBeGreaterThan(0)
    // No node has more than 2 children
    for (const node of collectBfs(root)) {
      expect(node.children.length).toBeLessThanOrEqual(2)
    }
  })

  it('places non-callers as leaves', () => {
    const roster: Roster = [
      mkMember('r', true),
      mkMember('a', true),
      mkMember('leaf', false),
    ]
    const result = buildTree(roster, 2, 'r')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const { index } = result.value
    expect(index.get('leaf')!.children.length).toBe(0)
  })

  it('achieves minimum depth when all members can call, n=7, k=2', () => {
    // 1+2+4=7 members fits depth=2
    const roster: Roster = ['r','a','b','c','d','e','f'].map(id => mkMember(id))
    const result = buildTree(roster, 2, 'r')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(treeDepth(result.value.root)).toBe(2)
  })

  it('achieves minimum depth when all members can call, n=1', () => {
    const roster: Roster = [mkMember('r')]
    const result = buildTree(roster, 2, 'r')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(treeDepth(result.value.root)).toBe(0)
  })

  it('returns InvalidRootError when rootId not found', () => {
    const result = buildTree([mkMember('a')], 2, 'missing')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.kind).toBe('InvalidRootError')
  })

  it('returns InvalidRootError when root member cannot call', () => {
    const result = buildTree([mkMember('a', false)], 2, 'a')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.kind).toBe('InvalidRootError')
  })

  it('returns InvalidFanoutError for k=1', () => {
    const result = buildTree([mkMember('a')], 1, 'a')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.kind).toBe('InvalidFanoutError')
  })

  it('returns InvalidFanoutError for k=7', () => {
    const result = buildTree([mkMember('a')], 7, 'a')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.kind).toBe('InvalidFanoutError')
  })
})
