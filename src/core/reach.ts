import type { CallTree, TreeNode, Roster, Result } from './model.js'
import { ok, err } from './model.js'

/**
 * Returns the set of member ids still reached when the member identified by
 * `absentId` does not answer. Backups are used for the absent member's children.
 *
 * The reached set contains all members who receive the call (or are the root
 * and initiate it). The absent member itself is NOT in the reached set.
 */
export function reachWithBackups(
  tree: CallTree,
  _roster: Roster,
  absentId: string,
): Result<Set<string>> {
  if (!tree.index.has(absentId)) {
    return err({ kind: 'MemberNotFoundError', id: absentId })
  }

  const reached = new Set<string>()
  // Stack entries: the node being called, and whether we're using it as a backup stand-in
  const stack: Array<{ node: TreeNode; asBackup: boolean }> = [
    { node: tree.root, asBackup: false },
  ]

  while (stack.length > 0) {
    const { node, asBackup } = stack.pop()!

    if (node.memberId === absentId) {
      // This member did not answer. Use their backup to call their children.
      if (node.backup) {
        const backupNode = tree.index.get(node.backup)
        if (backupNode) {
          // The backup member is considered reached (they're being called to act)
          // but we propagate calls to the absent member's children, not the
          // backup's own children (the backup's normal sub-tree is called normally)
          for (const child of node.children) {
            stack.push({ node: child, asBackup: false })
          }
        }
      }
      // absent member is not added to reached
      if (!asBackup) continue
      continue
    }

    reached.add(node.memberId)

    for (const child of node.children) {
      stack.push({ node: child, asBackup: false })
    }
  }

  return ok(reached)
}
