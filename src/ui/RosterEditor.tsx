import { useState, useRef } from 'react'
import type { Roster, Member } from '../core/model.js'
import { parseCsv, parseJson, serializeJson } from '../core/roster.js'

interface Props {
  roster: Roster
  onChange: (roster: Roster) => void
}

function generateId(): string {
  return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

function blankMember(): Member {
  return { id: generateId(), name: '', phone: '', canCall: true }
}

export default function RosterEditor({ roster, onChange }: Props) {
  const [csvText, setCsvText] = useState('')
  const [parseError, setParseError] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function flash(msg: string) {
    setStatusMsg(msg)
    setTimeout(() => setStatusMsg(null), 3000)
  }

  function updateMember(index: number, patch: Partial<Member>) {
    const updated = roster.map((m, i) => (i === index ? { ...m, ...patch } : m))
    onChange(updated)
  }

  function deleteMember(index: number) {
    onChange(roster.filter((_, i) => i !== index))
  }

  function addMember() {
    onChange([...roster, blankMember()])
  }

  function handleCsvApply() {
    const result = parseCsv(csvText)
    if (result.ok) {
      onChange(result.value)
      setParseError(null)
      setCsvText('')
      flash(`Loaded ${result.value.length} members from CSV.`)
    } else {
      setParseError(errorMessage(result.error))
    }
  }

  async function handleLoadDemo() {
    try {
      const res = await fetch('./demo-rosters/scout-troop.json')
      const json = await res.text()
      const result = parseJson(json)
      if (result.ok) {
        onChange(result.value)
        setParseError(null)
        flash(`Loaded ${result.value.length} demo members.`)
      } else {
        setParseError(errorMessage(result.error))
      }
    } catch (e) {
      setParseError('Could not fetch demo roster.')
    }
  }

  function handleExport() {
    const blob = new Blob([serializeJson(roster)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'roster.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImportClick() {
    fileInputRef.current?.click()
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (evt) => {
      const text = evt.target?.result
      if (typeof text !== 'string') return
      const result = parseJson(text)
      if (result.ok) {
        onChange(result.value)
        setParseError(null)
        flash(`Imported ${result.value.length} members.`)
      } else {
        setParseError(errorMessage(result.error))
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div>
      <h2>Roster</h2>
      <div className="button-group">
        <button onClick={addMember}>+ Add member</button>
        <button onClick={handleLoadDemo}>Load demo roster</button>
        <button onClick={handleImportClick}>Import JSON</button>
        <button onClick={handleExport} disabled={roster.length === 0}>Export JSON</button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          style={{ display: 'none' }}
          onChange={handleImportFile}
        />
      </div>

      {statusMsg && <div className="success">{statusMsg}</div>}
      {parseError && <div className="error">{parseError}</div>}

      {roster.length === 0 ? (
        <p style={{ color: 'var(--missed)' }}>
          No members yet. Add a member or load the demo roster to start.
        </p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Can Call</th>
              <th>Note</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {roster.map((m, i) => (
              <tr key={m.id}>
                <td>
                  <input
                    type="text"
                    value={m.name}
                    onChange={e => updateMember(i, { name: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={m.phone}
                    onChange={e => updateMember(i, { phone: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={m.canCall}
                    onChange={e => updateMember(i, { canCall: e.target.checked })}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={m.note ?? ''}
                    onChange={e => updateMember(i, { note: e.target.value || undefined })}
                    style={{ width: '100%' }}
                    placeholder="optional"
                  />
                </td>
                <td>
                  <button onClick={() => deleteMember(i)} title="Remove member">✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <details style={{ marginTop: '2rem' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Paste CSV</summary>
        <div style={{ marginTop: '0.75rem' }}>
          <p style={{ margin: '0 0 0.5rem', fontSize: '0.875rem', color: 'var(--missed)' }}>
            Headers required: id, name, phone, canCall - note is optional.
          </p>
          <textarea
            value={csvText}
            onChange={e => setCsvText(e.target.value)}
            placeholder="id,name,phone,canCall,note&#10;m1,Alex T.,555-0100,true,"
            rows={6}
          />
          <div className="button-group">
            <button onClick={handleCsvApply} disabled={!csvText.trim()}>
              Apply CSV
            </button>
            <button onClick={() => { setCsvText(''); setParseError(null) }}>
              Clear
            </button>
          </div>
        </div>
      </details>
    </div>
  )
}

function errorMessage(error: { kind: string; [k: string]: unknown }): string {
  switch (error.kind) {
    case 'ParseError': return `Parse error: ${(error as unknown as { message: string }).message}`
    case 'DuplicateIdError': return `Duplicate member id: ${(error as unknown as { id: string }).id}`
    case 'InvalidMemberError': return `Invalid member ${(error as unknown as { id: string }).id}: missing ${(error as unknown as { field: string }).field}`
    default: return `Error: ${error.kind}`
  }
}
