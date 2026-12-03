# Wailing Tree UI — Design

## Architecture

```
src/App.tsx              — shell with tab nav (Roster, Tree, Drill, Print)
src/main.tsx             — render App into #root
src/index.css            — global CSS: palette, layout, typography
src/ui/RosterEditor.tsx  — editable table, CSV paste, load demo, save/export
src/ui/TreeView.tsx      — SVG tree viz, k/root selectors
src/ui/DrillView.tsx     — drill controls and animation
src/print/PrintView.tsx  — member cards
src/print/print.css      — @media print stylesheet
```

No global state library. State lives in App.tsx and flows down as props. Roster lives in localStorage (key: `wailing-tree-roster`). Import from `src/core` for roster parsing, tree building, drill simulation.

---

## Component API

### App.tsx
```ts
export default function App()
```
- State: `roster: Roster`, `activeTab: 'roster' | 'tree' | 'drill' | 'print'`
- On mount: load roster from localStorage
- Tab switcher: 4 buttons (`<button onClick={() => setActiveTab('roster')}>Roster</button>`)
- Render active component: `{activeTab === 'roster' && <RosterEditor ... />}`
- Pass roster down to all child screens
- Save to localStorage on every roster update

### RosterEditor.tsx
```ts
export default function RosterEditor(props: {
  roster: Roster
  onChange: (roster: Roster) => void
})
```
- Render table: `<table><thead>Name, Phone, Can Call, Note, (delete)</thead><tbody>`
- Each row is a form input row: `<input value={m.name} onChange={...} />`
- "Add member" button → push blank member with auto-generated id (UUID or timestamp)
- "Load demo" → fetch `/demo-rosters/scout-troop.json`, parse JSON, call onChange
- CSV textarea: `<textarea placeholder="Paste CSV here" onPaste={handlePaste} />`
  - On paste: `parseCsv(text)`, if ok → onChange, else show error inline
- "Save" → `localStorage.setItem('wailing-tree-roster', serializeJson(roster))`
- "Export JSON" → download blob with roster JSON
- "Import JSON" → `<input type="file" onChange={handleImport} />`, read file, parseJson, onChange

### TreeView.tsx
```ts
export default function TreeView(props: { roster: Roster })
```
- State: `k: number` (default 3), `rootId: string` (default first canCall member)
- Controls: `<input type="range" min="2" max="6" value={k} onChange={...} />` and `<select value={rootId}>{canCallMembers.map(...)}</select>`
- Build tree: `const treeResult = buildTree(roster, k, rootId)` and `assignBackups(tree, roster)`
- If !treeResult.ok → show error list, do not render SVG
- If ok → render `<svg viewBox="0 0 1200 800"><TreeSvg tree={tree.value} roster={roster} /></svg>`
- TreeSvg helper: BFS layout from bottom (root y=750) to top (depth layers y -= 150)
- Display computed depth and fan-out stats below SVG

### DrillView.tsx
```ts
export default function DrillView(props: { roster: Roster })
```
- State: `seed: number`, `noAnswerProbability: number`, `callDuration: number`, `drillResult: DrillResult | null`, `animationPhase: 'idle' | 'running' | 'complete'`
- Reuse tree-building logic from TreeView (k/root selectors)
- Drill controls: `<input type="number" value={seed} onChange={...} />`, `<input type="range" min="0" max="100" step="1" />`, `<button onClick={runDrill}>Run drill</button>`
- On run: call `runDrill(tree, roster, params, prng)`, save result, start animation
- Check `window.matchMedia('(prefers-reduced-motion: reduce)').matches`
  - If reduced motion → show "Next wave" button, advance one wave (depth layer) per click
  - Else → animate with CSS transitions or requestAnimationFrame, 300–500ms per wave
- Colour branches and nodes: `stroke={getColour(node)}`
  - amber (#f59e0b) for reached, teal (#14b8a6) for reached via backup, grey (#6b7280) for missed
- Summary panel: `<p>Total time: {drillResult.totalTime} minutes</p>`, `<ul>{drillResult.missed.map(id => <li>{roster.find(m => m.id === id).name}</li>)}</ul>`

### PrintView.tsx
```ts
export default function PrintView(props: { roster: Roster })
```
- State: `k: number`, `rootId: string` (mirror TreeView)
- Build tree with backups
- If !ok → show error, return
- Render one card per member: `<div className="card">{roster.map(m => <MemberCard member={m} tree={tree} roster={roster} />)}</div>`
- MemberCard: 
  - Find parent (search tree for node whose children contain m.id), or "Root"
  - Find children: tree.index.get(m.id).children → list names and phones
  - Find backup: tree.index.get(m.id).backup → show "If [child] does not answer, [backup name] will call them."
  - Loop-back: "After everyone is reached, call [root name] at [root phone] to confirm."
- Print stylesheet in `src/print/print.css`: `@media print { body { background: white; color: black; } .card { page-break-after: always; border: 1px dashed #ccc; } }`

---

## Styling

src/index.css
```css
:root {
  --bg: #0a0a0a; /* near-black */
  --fg: #f5f5f5; /* bone-white */
  --accent: #f59e0b; /* lantern amber */
  --accent-cold: #14b8a6; /* ghost teal */
  --missed: #6b7280; /* grey */
  --border: #333;
}

* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  background: var(--bg);
  color: var(--fg);
}

button, input, select, textarea {
  font: inherit;
  color: var(--fg);
  background: #1a1a1a;
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 0.5rem;
}

button:hover { background: #2a2a2a; cursor: pointer; }
button:focus, input:focus, select:focus, textarea:focus {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 0.5rem; border-bottom: 1px solid var(--border); }
th { background: #1a1a1a; }

.tabs {
  display: flex;
  gap: 0.5rem;
  border-bottom: 2px solid var(--border);
  padding: 1rem;
}

.tabs button { border-radius: 0; border-bottom: 3px solid transparent; }
.tabs button.active { border-bottom-color: var(--accent); }

.card {
  background: white;
  color: black;
  padding: 1rem;
  margin: 1rem 0;
  border: 1px solid #ccc;
  max-width: 400px;
}
```

---

## Tree layout algorithm

BFS traversal: assign (x, y) to each node.
- Root: x = 600, y = 750 (bottom center)
- Each depth layer: y -= 150
- Horizontal spacing: distribute children evenly across parent's x ± (k * 50)
- Store layout in `Map<string, {x: number, y: number}>`
- Render lines from parent to each child: `<line x1={px} y1={py} x2={cx} y2={cy} stroke={colour} />`
- Render nodes as circles: `<circle cx={x} cy={y} r={20} fill={nodeFill} /><text x={x} y={y+5} text-anchor="middle">{name}</text>`

---

## Demo roster generation

24 members:
- 20 can call (canCall: true)
- 4 cannot call (canCall: false)
- Phones: 555-0100 through 555-0123
- Names: fictional scout troop (mix of common first names + last initials)
- JSON format: `[{ "id": "m1", "name": "Alex T.", "phone": "555-0100", "canCall": true }, ...]`

---

## Property test: card correctness

Test file: `src/print/PrintView.property.test.ts`

Property:
```ts
fc.assert(
  fc.property(arbitraryRoster(), (roster) => {
    // filter to valid roster + tree
    const callers = roster.filter(m => m.canCall)
    if (callers.length === 0) return true // skip
    const rootId = callers[0].id
    const treeResult = buildTree(roster, 3, rootId)
    if (!treeResult.ok) return true // skip
    const backupsResult = assignBackups(treeResult.value, roster)
    if (!backupsResult.ok) return true // skip

    const tree = backupsResult.value

    // Extract phone numbers from one "rendered" card per member
    const cards = roster.map(m => renderCardData(m, tree, roster))

    // P1: exactly one card per member
    expect(cards.length).toBe(roster.length)

    // P2: every phone on a card belongs to someone the holder is told to call
    for (const card of cards) {
      const phonesOnCard = card.phones // extract from card structure
      const allowedPhones = new Set([
        card.calledBy?.phone,  // parent
        ...card.mustCall.map(c => c.phone), // children
        card.backup?.phone,    // backup
        card.root.phone        // loop-back root
      ].filter(Boolean))
      
      for (const phone of phonesOnCard) {
        expect(allowedPhones.has(phone)).toBe(true)
      }
    }
  })
)
```

---

## Implementation order

1. Create global CSS: src/index.css
2. App shell with tab nav (App.tsx)
3. RosterEditor: table, add row, CSV paste, load demo, save, export, import
4. TreeView: build tree, render SVG with layout algorithm, k/root selectors
5. DrillView: drill controls, animation or step-through, summary
6. PrintView: card generation, print stylesheet
7. Property test for cards
8. Run vitest + build, fix errors, repeat until pass
