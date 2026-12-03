# Wailing Tree UI — Requirements (EARS form)

## Glossary
- **Roster**: ordered list of Member objects (id, name, phone, canCall, note?)
- **Card**: wallet-sized print unit showing one member's calling instructions
- **k**: fan-out — max calls per caller (2–6)
- **Root**: coordinator who starts the call-out
- **Drill**: a simulated call-out run against the built tree

---

## RO-1  Roster Editor

**RO-1.1** WHEN the app first loads, the system SHALL display an empty roster table with columns: Name, Phone, Can Call, Note, and a delete-row action.

**RO-1.2** WHILE the roster table is displayed, the system SHALL allow the user to add a new blank row via an "Add member" button.

**RO-1.3** WHEN the user edits any cell in the table, the system SHALL update the in-memory roster immediately without requiring an explicit save.

**RO-1.4** WHEN the user pastes text into the CSV paste area, the system SHALL parse it as RFC 4180 CSV with headers id, name, phone, canCall, note (note optional) and replace the current roster, displaying a parse error if parsing fails.

**RO-1.5** WHEN the user clicks "Load demo roster", the system SHALL fetch public/demo-rosters/scout-troop.json and replace the current roster.

**RO-1.6** WHEN the user clicks "Save", the system SHALL persist the current roster to localStorage under the key `wailing-tree-roster`.

**RO-1.7** WHEN the app loads and localStorage contains a saved roster, the system SHALL restore that roster automatically.

**RO-1.8** WHEN the user clicks "Export JSON", the system SHALL trigger a file download of the current roster as a JSON file.

**RO-1.9** WHEN the user activates the "Import JSON" file picker and selects a file, the system SHALL parse the file as a Roster JSON array and replace the current roster, displaying a parse error if parsing fails.

**RO-1.10** WHEN the roster is empty or contains a parse/validation error, the system SHALL display a clear inline error message rather than a blank state.

---

## TR-1  Tree View

**TR-1.1** WHEN the user navigates to Tree View with a valid roster, the system SHALL render an SVG call tree with the root node at the bottom and branches growing upward, using bone-white lines on a near-black background.

**TR-1.2** WHEN the user navigates to Tree View, the system SHALL display a k selector (integer slider or stepper, range 2–6) and a root selector (dropdown of canCall members).

**TR-1.3** WHEN k or root changes, the system SHALL rebuild the tree and re-render the SVG without page navigation.

**TR-1.4** WHEN the roster is too small or misconfigured to build a valid tree, the system SHALL show a warning list describing each error; the SVG SHALL NOT render.

**TR-1.5** WHEN the tree is rendered, each node SHALL display the member's name. Leaf nodes and intermediate callers SHALL be visually distinguishable.

**TR-1.6** WHEN the tree is rendered, the system SHALL display the computed depth and the number of people each caller is responsible for reaching.

---

## DV-1  Drill View

**DV-1.1** WHEN the user navigates to Drill View with a valid tree, the system SHALL display a seed input (integer), a no-answer probability slider (0–100 %), a call duration selector (minutes), and a "Run drill" button.

**DV-1.2** WHEN the user clicks "Run drill", the system SHALL run one drill using the given seed and parameters and animate the wail along branches in call order.

**DV-1.3** DURING animation, nodes and branches SHALL be coloured: amber for reached by primary caller, teal for reached via backup, grey for missed, dimmed for not yet reached.

**DV-1.4** WHEN `prefers-reduced-motion` is active, the system SHALL substitute animation with step-through mode: a "Next wave" button advances one call-wave at a time.

**DV-1.5** WHEN the drill completes (or the final step is reached), the system SHALL display a summary: total time to reach everyone (or note if not everyone was reached), and a list of missed members.

**DV-1.6** WHEN no members are missed, the system SHALL display a positive confirmation ("All members reached").

---

## PV-1  Print View

**PV-1.1** WHEN the user navigates to Print View with a valid tree, the system SHALL render one wallet-sized card per member.

**PV-1.2** Each card SHALL display: the member's own name and phone, the name and phone of whoever calls them (or "Root — starts the call-out" for the root), the names and phones of everyone they must call in order, what to do if someone does not answer (backup's name and phone), and the loop-back instruction (call the root to confirm delivery).

**PV-1.3** WHEN the user activates the browser print function, the system SHALL apply a print stylesheet that renders cards black on white with no background colour, no Halloween styling, and a visible cut line between cards.

**PV-1.4** The print cards SHALL NOT display any decorative image, background, or colour other than black text on white.

**PV-1.5** WHEN the roster is invalid or the tree cannot be built, the system SHALL show an error and SHALL NOT render any cards.

---

## GA-1  Global / Accessibility

**GA-1.1** The system SHALL meet WCAG AA contrast requirements for all text in the application UI.

**GA-1.2** Every interactive control SHALL be operable by keyboard and SHALL have a visible focus ring.

**GA-1.3** The system SHALL have no runtime network calls, no backend, no accounts, and no API keys.

**GA-1.4** All roster data SHALL stay in the browser (localStorage and file export/import only).
