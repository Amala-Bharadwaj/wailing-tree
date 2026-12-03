import { useState, useMemo } from 'react'
import type { Roster, TreeNode, CallTree, Member } from '../core/model.js'
import { buildTree } from '../core/tree.js'
import { assignBackups } from '../core/backups.js'
import './print.css'

interface Props {
  roster: Roster
}

interface CardData {
  member: Member
  calledBy: Member | null
  mustCall: Member[]
  backup: Member | null
  root: Member
}

export default function PrintView({ roster }: Props) {
  const callers = roster.filter(m => m.canCall)
  const [k, setK] = useState(3)
  const [rootId, setRootId] = useState(callers[0]?.id ?? '')

  const { error, cards } = useMemo(() => {
    if (!rootId || roster.length === 0 || callers.length === 0) {
      return { error: 'No valid roster or root selected.', tree: null, cards: [] }
    }
    const r1 = buildTree(roster, k, rootId)
    if (!r1.ok) return { error: errorMessage(r1.error), tree: null, cards: [] }
    const r2 = assignBackups(r1.value, roster)
    if (!r2.ok) return { error: errorMessage(r2.error), tree: null, cards: [] }
    const finalTree = r2.value
    const cardData = roster.map(m => buildCard(m, finalTree, roster))
    return { tree: finalTree, cards: cardData, error: null }
  }, [roster, k, rootId, callers])

  return (
    <div>
      <h2 className="screen-only">Print View</h2>
      <div className="controls screen-only">
        <div className="control-group">
          <label htmlFor="print-k">Fan-out (k): {k}</label>
          <input id="print-k" type="range" min={2} max={6} step={1} value={k} onChange={e => setK(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <label htmlFor="print-root">Root</label>
          <select id="print-root" value={rootId} onChange={e => setRootId(e.target.value)}>
            {callers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <button onClick={() => window.print()}>Print cards</button>
      </div>

      {error ? (
        <div className="warning screen-only">
          <strong>Cannot generate cards:</strong>
          <ul><li>{error}</li></ul>
        </div>
      ) : (
        <div className="cards-container">
          {cards.map(card => (
            <MemberCard key={card.member.id} card={card} />
          ))}
        </div>
      )}
    </div>
  )
}

function MemberCard({ card }: { card: CardData }) {
  const { member, calledBy, mustCall, backup, root } = card

  return (
    <div className="card">
      <div className="card-header">
        <h3>{member.name}</h3>
        <p className="phone">{member.phone}</p>
      </div>

      <div className="card-section">
        <h4>You are called by</h4>
        {calledBy ? (
          <p>{calledBy.name} - {calledBy.phone}</p>
        ) : (
          <p><strong>Root - you start the call-out</strong></p>
        )}
      </div>

      {mustCall.length > 0 && (
        <div className="card-section">
          <h4>You call</h4>
          <ol>
            {mustCall.map(m => (
              <li key={m.id}>{m.name} - {m.phone}</li>
            ))}
          </ol>
        </div>
      )}

      {mustCall.length > 0 && backup && (
        <div className="card-section">
          <h4>If someone does not answer</h4>
          <p><strong>{backup.name}</strong> ({backup.phone}) will call them.</p>
        </div>
      )}

      {mustCall.length > 0 && (
        <div className="card-section">
          <h4>After everyone is reached</h4>
          <p>Call <strong>{root.name}</strong> at {root.phone} to confirm.</p>
        </div>
      )}

      {mustCall.length === 0 && (
        <div className="card-section">
          <h4>After you are reached</h4>
          <p>Call <strong>{root.name}</strong> at {root.phone} to confirm.</p>
        </div>
      )}
    </div>
  )
}

function buildCard(member: Member, tree: CallTree, roster: Roster): CardData {
  const node = tree.index.get(member.id)!
  const parentNode = findParent(tree.root, member.id)
  const calledBy = parentNode ? roster.find(m => m.id === parentNode.memberId) ?? null : null
  const mustCall = node.children.map(c => roster.find(m => m.id === c.memberId)!).filter(Boolean)
  const backup = node.backup ? roster.find(m => m.id === node.backup) ?? null : null
  const root = roster.find(m => m.id === tree.root.memberId)!
  return { member, calledBy, mustCall, backup, root }
}

function findParent(root: TreeNode, childId: string): TreeNode | null {
  if (root.memberId === childId) return null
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
    case 'InvalidRootError': return `Selected root is invalid.`
    case 'InsufficientCapacityError': return `Not enough callers to cover all members.`
    case 'NoBackupAvailableError': return `Could not find valid backup for one or more callers.`
    default: return `Error: ${error.kind}`
  }
}

/** Extract all phone numbers that appear in the card's output. Used by property tests. */
export function extractCardPhones(card: CardData): string[] {
  const phones: string[] = []
  if (card.calledBy) phones.push(card.calledBy.phone)
  for (const m of card.mustCall) phones.push(m.phone)
  if (card.backup) phones.push(card.backup.phone)
  phones.push(card.root.phone)
  return phones
}

/** Re-export buildCard for property tests */
export { buildCard }
