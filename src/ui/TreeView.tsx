import { useState, useMemo } from 'react'
import type { Roster, TreeNode, CallTree } from '../core/model.js'
import { buildTree } from '../core/tree.js'
import { assignBackups } from '../core/backups.js'
import { treeDepth } from '../core/drill.js'

interface Props {
  roster: Roster
}

interface LayoutNode {
  id: string
  x: number
  y: number
  name: string
  isLeaf: boolean
}

export default function TreeView({ roster }: Props) {
  const callers = roster.filter(m => m.canCall)
  const [k, setK] = useState(3)
  const [rootId, setRootId] = useState(callers[0]?.id ?? '')

  const { tree, error, layout } = useMemo(() => {
    if (roster.length === 0) {
      return { error: 'Roster is empty. Add members to build a tree.', tree: null, layout: [] }
    }
    if (callers.length === 0) {
      return { error: 'No members can call. Mark at least one member as able to call.', tree: null, layout: [] }
    }
    if (!rootId) {
      return { error: 'Select a root caller.', tree: null, layout: [] }
    }

    const treeResult = buildTree(roster, k, rootId)
    if (!treeResult.ok) {
      return { error: errorMessage(treeResult.error), tree: null, layout: [] }
    }

    const backupsResult = assignBackups(treeResult.value, roster)
    if (!backupsResult.ok) {
      return { error: errorMessage(backupsResult.error), tree: null, layout: [] }
    }

    const finalTree = backupsResult.value
    const layoutNodes = computeLayout(finalTree, roster)
    return { tree: finalTree, error: null, layout: layoutNodes }
  }, [roster, k, rootId, callers])

  const depth = tree ? treeDepth(tree.root) : 0

  return (
    <div>
      <h2>Call Tree</h2>
      <div className="controls">
        <div className="control-group">
          <label htmlFor="k-slider">Fan-out (k): {k}</label>
          <input
            id="k-slider"
            type="range"
            min={2}
            max={6}
            step={1}
            value={k}
            onChange={e => setK(Number(e.target.value))}
          />
        </div>
        <div className="control-group">
          <label htmlFor="root-select">Root</label>
          <select id="root-select" value={rootId} onChange={e => setRootId(e.target.value)}>
            {callers.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <div className="warning">
          <strong>Cannot build tree:</strong>
          <ul>
            <li>{error}</li>
          </ul>
        </div>
      ) : (
        <>
          <div className="stat-panel">
            <h3>Tree Statistics</h3>
            <p><strong>Depth:</strong> {depth} call waves</p>
            <p><strong>Total members:</strong> {roster.length}</p>
            <p><strong>Root:</strong> {roster.find(m => m.id === rootId)?.name}</p>
          </div>
          <svg viewBox="0 0 1200 800" style={{ width: '100%', height: 'auto', border: '1px solid var(--border)', borderRadius: '4px', background: '#050505' }}>
            {layout.map((node, i) => {
              const parentNode = findParent(tree!.root, node.id)
              if (!parentNode) return null
              const parentLayout = layout.find(l => l.id === parentNode.memberId)
              if (!parentLayout) return null
              return (
                <line
                  key={`line-${i}`}
                  x1={parentLayout.x}
                  y1={parentLayout.y}
                  x2={node.x}
                  y2={node.y}
                  stroke="var(--fg)"
                  strokeWidth={2}
                  opacity={0.5}
                />
              )
            })}
            {layout.map(node => (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.isLeaf ? 16 : 20}
                  fill={node.isLeaf ? 'var(--missed)' : 'var(--accent)'}
                  stroke="var(--fg)"
                  strokeWidth={2}
                />
                <text
                  x={node.x}
                  y={node.y - 28}
                  textAnchor="middle"
                  fontSize={13}
                  fill="var(--fg)"
                >
                  {node.name}
                </text>
              </g>
            ))}
          </svg>
        </>
      )}
    </div>
  )
}

function computeLayout(tree: CallTree, roster: Roster): LayoutNode[] {
  const nodes: LayoutNode[] = []
  const depth = treeDepth(tree.root)
  const layerHeight = depth === 0 ? 0 : Math.min(150, 600 / (depth + 1))

  function traverse(node: TreeNode, layer: number, xMin: number, xMax: number) {
    const member = roster.find(m => m.id === node.memberId)!
    const x = (xMin + xMax) / 2
    const y = 750 - layer * layerHeight
    nodes.push({
      id: node.memberId,
      x,
      y,
      name: node.children.length === 0 ? member.name.split(' ')[0] : member.name,
      isLeaf: node.children.length === 0,
    })

    const childCount = node.children.length
    if (childCount === 0) return
    const total = leafCount(node)
    let cursor = xMin
    for (const child of node.children) {
      const width = ((xMax - xMin) * leafCount(child)) / total
      traverse(child, layer + 1, cursor, cursor + width)
      cursor += width
    }
  }

  traverse(tree.root, 0, 40, 1160)
  return nodes
}

function leafCount(node: TreeNode): number {
  return node.children.length === 0 ? 1 : node.children.reduce((n, c) => n + leafCount(c), 0)
}

function findParent(root: TreeNode, childId: string): TreeNode | null {
  if (root.children.some(c => c.memberId === childId)) return root
  for (const child of root.children) {
    const found = findParent(child, childId)
    if (found) return found
  }
  return null
}

function errorMessage(error: { kind: string; [k: string]: unknown }): string {
  switch (error.kind) {
    case 'InvalidFanoutError': return `Invalid fan-out k (must be 2–6).`
    case 'InvalidRootError': return `Selected root is invalid or cannot call.`
    case 'InsufficientCapacityError': {
      const e = error as unknown as { needed: number; available: number }
      return `Not enough callers to cover all members (need capacity for ${e.needed}, have ~${e.available}).`
    }
    case 'NoBackupAvailableError': return `Could not find valid backup for one or more callers.`
    default: return `Error: ${error.kind}`
  }
}
