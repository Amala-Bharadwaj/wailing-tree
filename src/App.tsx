import { useState, useEffect } from 'react'
import type { Roster } from './core/model.js'
import { parseJson, serializeJson } from './core/roster.js'
import RosterEditor from './ui/RosterEditor.js'
import TreeView from './ui/TreeView.js'
import DrillView from './ui/DrillView.js'
import PrintView from './print/PrintView.js'
import './index.css'

type Tab = 'roster' | 'tree' | 'drill' | 'print'

const STORAGE_KEY = 'wailing-tree-roster'

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('roster')
  const [roster, setRoster] = useState<Roster>([])

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const result = parseJson(saved)
      if (result.ok) setRoster(result.value)
    }
  }, [])

  function handleRosterChange(newRoster: Roster) {
    setRoster(newRoster)
    localStorage.setItem(STORAGE_KEY, serializeJson(newRoster))
  }

  return (
    <div>
      <header className="tabs">
        <span style={{ display: 'flex', alignItems: 'center', marginRight: '1rem', fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.05em' }}>
          🌳 Wailing Tree
        </span>
        {(['roster', 'tree', 'drill', 'print'] as Tab[]).map(tab => (
          <button
            key={tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => setActiveTab(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </header>
      <main className="container">
        {activeTab === 'roster' && (
          <RosterEditor roster={roster} onChange={handleRosterChange} />
        )}
        {activeTab === 'tree' && (
          <TreeView roster={roster} />
        )}
        {activeTab === 'drill' && (
          <DrillView roster={roster} />
        )}
        {activeTab === 'print' && (
          <PrintView roster={roster} />
        )}
      </main>
    </div>
  )
}
