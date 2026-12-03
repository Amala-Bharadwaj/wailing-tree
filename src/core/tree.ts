import type { Roster, CallTree, TreeNode, Result } from './model.js'
import { ok, err } from './model.js'

/**
 * Builds a call tree for the given roster, fan-out k, and root member id.
 *
 * The algorithm uses BFS level-fill to guarantee minimum depth:
 * callers fill interior nodes level by level before non-callers are
 * distributed as leaves.
 */
export function buildTree(roster: Roster, k: number, rootId: string): Result<CallTree> {
  if (k < 2 || k > 6 || !Number.isInteger(k)) {
    return err({ kind: 'InvalidFanoutError', k })
  }

  const rootMember = roster.find(m => m.id === rootId)
  if (!rootMember) return err({ kind: 'InvalidRootError', rootId })
  if (!rootMember.canCall) return err({ kind: 'InvalidRootError', rootId })

  // Split remaining members: sort by id for determinism
  const others = roster.filter(m => m.id !== rootId)
  const callers    = others.filter(m => m.canCall).sort((a, b) => a.id < b.id ? -1 : 1)
  const nonCallers = others.filter(m => !m.canCall).sort((a, b) => a.id < b.id ? -1 : 1)

  const root: TreeNode = { memberId: rootId, children: [] }
  const index = new Map<string, TreeNode>()
  index.set(rootId, root)

  // BFS queue: nodes that can still accept children
  const queue: TreeNode[] = [root]
  const callerQueue = [...callers]

  // Phase 1: place callers into interior nodes via BFS
  while (callerQueue.length > 0 && queue.length > 0) {
    const parent = queue[0]
    if (parent.children.length >= k) {
      queue.shift()
      continue
    }
    const caller = callerQueue.shift()!
    const node: TreeNode = { memberId: caller.id, children: [] }
    parent.children.push(node)
    index.set(caller.id, node)
    queue.push(node)
    if (parent.children.length >= k) queue.shift()
  }

  // Phase 2: place non-callers as leaves, distributed across all nodes with capacity
  // Build a flattened list of all nodes that still have capacity (BFS order)
  const allNodes = collectBfs(root)
  let slotIdx = 0
  for (const nonCaller of nonCallers) {
    // Find next node with capacity
    while (slotIdx < allNodes.length && allNodes[slotIdx].children.length >= k) {
      slotIdx++
    }
    if (slotIdx >= allNodes.length) {
      // Capacity exceeded: more non-callers than available slots
      return err({
        kind: 'InsufficientCapacityError',
        needed: roster.length,
        available: 1 + callers.length + (allNodes.length * k), // simplification
      })
    }
    const leaf: TreeNode = { memberId: nonCaller.id, children: [] }
    allNodes[slotIdx].children.push(leaf)
    index.set(nonCaller.id, leaf)
    if (allNodes[slotIdx].children.length >= k) slotIdx++
  }

  return ok({ root, index })
}

/** Returns all nodes in BFS order. */
export function collectBfs(root: TreeNode): TreeNode[] {
  const result: TreeNode[] = []
  const queue: TreeNode[] = [root]
  while (queue.length > 0) {
    const node = queue.shift()!
    result.push(node)
    for (const child of node.children) queue.push(child)
  }
  return result
}

/** Returns all descendant member ids (not including the node itself). */
export function subtreeIds(node: TreeNode): Set<string> {
  const ids = new Set<string>()
  const stack = [...node.children]
  while (stack.length > 0) {
    const n = stack.pop()!
    ids.add(n.memberId)
    for (const c of n.children) stack.push(c)
  }
  return ids
}

/** Computes tree depth (0 = only root). */
export function treeDepth(node: TreeNode): number {
  if (node.children.length === 0) return 0
  return 1 + Math.max(...node.children.map(treeDepth))
}
