import { useState, useMemo } from 'react'
import type { Roster, TreeNode, CallTree } from '../core/model.js'
import { buildTree } from '../core/tree.js'
import { assignBackups } from '../core/backups.js'
import { runDrill, treeDepth } from '../core/drill.js'
import type { DrillResult } from '../core/drill.js'
import { mulberry32 } from '../core/prng.js'

interface Props {
  roster: Roster
}

interface LayoutNode {
  id: string
  x: number
  y: number
  name: string
  layer: number
}

type NodeStatus = 'pending' | 'reached' | 'reached-backup' | 'missed'

export default function DrillView({ roster }: Props) {
  const callers = roster.filter(m => m.canCall)
  const [k, setK] = useState(3)
  const [rootId, setRootId] = useState(callers[0]?.id ?? '')
  const [seed, setSeed] = useState(42)
  const [noAnswerPct, setNoAnswerPct] = useState(20)
  const [callDuration, setCallDuration] = useState(5)
  const [drillResult, setDrillResult] = useState<DrillResult | null>(null)
  const [visibleWave, setVisibleWave] = useState<number>(-1)
  const [isComplete, setIsComplete] = useState(false)

  const reducedMotion = useMemo(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  const { tree, layout, treeError } = useMemo(() => {
    if (!rootId || roster.length === 0 || callers.length === 0) {
      return { treeError: 'No valid roster or callers.', tree: null, layout: [] }
    }
    const r1 = buildTree(roster, k, rootId)
    if (!r1.ok) return { treeError: errorMessage(r1.error), tree: null, layout: [] }
    const r2 = assignBackups(r1.value, roster)
    if (!r2.ok) return { treeError: errorMessage(r2.error), tree: null, layout: [] }
    const finalTree = r2.value
    return { tree: finalTree, layout: computeLayout(finalTree, roster), treeError: null }
  }, [roster, k, rootId, callers])

  const maxDepth = tree ? treeDepth(tree.root) : 0

  function runDrillAction() {
    if (!tree) return
    const prng = mulberry32(seed)
    const result = runDrill(tree, roster, {
      callDuration,
      noAnswerProbability: noAnswerPct / 100,
      backupWait: callDuration,
    }, prng)
    if (!result.ok) return
    setDrillResult(result.value)
    setIsComplete(false)
    if (reducedMotion) {
      setVisibleWave(-1)
    } else {
      setVisibleWave(-1)
      animateWaves(result.value, maxDepth)
    }
  }

  function animateWaves(_result: DrillResult, totalDepth: number) {
    let wave = -1
    const max = totalDepth
    function step() {
      wave++
      setVisibleWave(wave)
      if (wave < max) {
        setTimeout(step, 500)
      } else {
        setIsComplete(true)
      }
    }
    setTimeout(step, 150)
  }

  function handleNextWave() {
    const next = visibleWave + 1
    setVisibleWave(next)
    if (next >= maxDepth) setIsComplete(true)
  }

  function getNodeStatus(nodeId: string, wave: number): NodeStatus {
    if (!drillResult) return 'pending'
    const mr = drillResult.members.find(m => m.memberId === nodeId)
    if (!mr) return 'pending'
    if (!mr.reached) {
      // show as missed once animation passes its wave
      const nodeLayer = layout.find(l => l.id === nodeId)?.layer ?? 0
      if (wave >= nodeLayer) return 'missed'
      return 'pending'
    }
    // reached: check if the wave covers this layer
    const nodeLayer = layout.find(l => l.id === nodeId)?.layer ?? 0
    if (wave < nodeLayer) return 'pending'
    return mr.reachedViaBackup ? 'reached-backup' : 'reached'
  }

  const nodeColour: Record<NodeStatus, string> = {
    pending: '#333',
    reached: 'var(--accent)',
    'reached-backup': 'var(--accent-cold)',
    missed: 'var(--missed)',
  }

  const lineColour = (_parentId: string, childId: string, wave: number): string => {
    if (!drillResult) return '#333'
    const childLayer = layout.find(l => l.id === childId)?.layer ?? 0
    if (wave < childLayer) return '#333'
    const childStatus = getNodeStatus(childId, wave)
    if (childStatus === 'reached') return 'var(--accent)'
    if (childStatus === 'reached-backup') return 'var(--accent-cold)'
    if (childStatus === 'missed') return 'var(--missed)'
    return '#333'
  }

  const displayWave = reducedMotion && drillResult ? visibleWave : (isComplete ? maxDepth : visibleWave)

  return (
    <div>
      <h2>Drill Simulation</h2>
      <div className="controls">
        <div className="control-group">
          <label htmlFor="drill-k">Fan-out (k): {k}</label>
          <input id="drill-k" type="range" min={2} max={6} step={1} value={k} onChange={e => setK(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <label htmlFor="drill-root">Root</label>
          <select id="drill-root" value={rootId} onChange={e => setRootId(e.target.value)}>
            {callers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label htmlFor="drill-seed">Seed</label>
          <input id="drill-seed" type="number" value={seed} onChange={e => setSeed(Number(e.target.value))} style={{ width: '100px' }} />
        </div>
        <div className="control-group">
          <label htmlFor="drill-noanswer">No-answer: {noAnswerPct}%</label>
          <input id="drill-noanswer" type="range" min={0} max={100} step={1} value={noAnswerPct} onChange={e => setNoAnswerPct(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <label htmlFor="drill-duration">Call duration (min): {callDuration}</label>
          <input id="drill-duration" type="range" min={1} max={30} step={1} value={callDuration} onChange={e => setCallDuration(Number(e.target.value))} />
        </div>
      </div>

      {treeError ? (
        <div className="warning">
          <strong>Cannot run drill:</strong>
          <ul><li>{treeError}</li></ul>
        </div>
      ) : (
        <>
          <div className="button-group">
            <button onClick={runDrillAction}>Run drill</button>
            {reducedMotion && drillResult && !isComplete && (
              <button onClick={handleNextWave}>Next wave</button>
            )}
          </div>

          {layout.length > 0 && (
            <svg viewBox="0 0 1200 800" style={{ width: '100%', height: 'auto', border: '1px solid var(--border)', borderRadius: '4px', background: '#050505' }}>
              {layout.map(node => {
                const parentNode = findParent(tree!.root, node.id)
                if (!parentNode) return null
                const parentLayout = layout.find(l => l.id === parentNode.memberId)
                if (!parentLayout) return null
                const colour = lineColour(parentNode.memberId, node.id, displayWave)
                return (
                  <line
                    key={`line-${node.id}`}
                    x1={parentLayout.x}
                    y1={parentLayout.y}
                    x2={node.x}
                    y2={node.y}
                    stroke={colour}
                    strokeWidth={3}
                    style={{ transition: drillResult ? 'stroke 0.4s' : undefined }}
                  />
                )
              })}
              {layout.map(node => {
                const status = getNodeStatus(node.id, displayWave)
                return (
                  <g key={node.id}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={20}
                      fill={nodeColour[status]}
                      stroke="var(--fg)"
                      strokeWidth={2}
                      style={{ transition: drillResult ? 'fill 0.4s' : undefined }}
                    />
                    <text x={node.x} y={node.y - 28} textAnchor="middle" fontSize={13} fill="var(--fg)">
                      {node.name}
                    </text>
                  </g>
                )
              })}
            </svg>
          )}

          {drillResult && isComplete && (
            <div className="stat-panel" style={{ marginTop: '1rem' }}>
              <h3>Drill Results</h3>
              {drillResult.missed.length === 0 ? (
                <p className="success" style={{ display: 'inline-block', margin: 0 }}>✓ All members reached</p>
              ) : (
                <p style={{ color: 'var(--missed)' }}>{drillResult.missed.length} member(s) not reached</p>
              )}
              <p><strong>Total time:</strong> {drillResult.totalTime} minutes</p>
              {drillResult.missed.length > 0 && (
                <>
                  <strong>Missed:</strong>
                  <ul>
                    {drillResult.missed.map(id => {
                      const m = roster.find(r => r.id === id)
                      return <li key={id}>{m?.name ?? id} - {m?.phone}</li>
                    })}
                  </ul>
                </>
              )}
            </div>
          )}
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
      layer,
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
    case 'InvalidFanoutError': return `Invalid fan-out k.`
    case 'InvalidRootError': return `Selected root is invalid or cannot call.`
    case 'InsufficientCapacityError': return `Not enough callers to cover all members.`
    case 'NoBackupAvailableError': return `Could not find valid backup for one or more callers.`
    default: return `Error: ${error.kind}`
  }
}
