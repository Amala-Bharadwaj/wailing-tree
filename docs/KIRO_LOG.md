# KIRO Log

Running log of spec tasks, hooks, and what they caught. Used for the hackathon write-up.

---

## 2026-12-02T22:11 — Core implementation completed ✓

Scaffolded Vite+React+TS with Vitest and fast-check. Implemented core logic for call-tree domain: Member/Roster model, CSV/JSON parse+serialize with RFC 4180 quoting, buildTree BFS algorithm, assignBackups, and reachWithBackups for single-failure tolerance simulation.

### Property-based test failures caught

**P8 (CSV round-trip)**: Counterexample shrunk to a roster with a name containing `\n\u0000`. Initial CSV parser used `splitLines` which broke multi-line quoted fields. Fixed by implementing proper RFC 4180 state machine parser that handles embedded newlines in quoted values.

**P1 (Membership completeness)**: Counterexample: 1 root caller + 12 non-callers, k=2. With only 1 caller having capacity k=2, the tree can hold max 3 members total (root + 2 children). The BFS algorithm correctly detected this and returns `InsufficientCapacityError`. This is a valid roster constraint — not all rosters can form valid trees with invariant "no caller has more than k children." Design decision: reject rosters with insufficient calling capacity. Property tests updated to skip `InsufficientCapacityError` rosters.

**Root backup paradox**: Example tests for assignBackups initially failed with `NoBackupAvailableError` even with all-caller rosters. Root cause: the root node's subtree is everyone except the root, so no valid backup exists (backup must not be in subtree). Design decision: **the root does not need a backup** (root failure is unrecoverable — the entire call-out fails if the root doesn't initiate). Updated `assignBackups` to skip root node, updated property and example tests accordingly.

### Implementation notes

- All core modules written: model.ts, roster.ts, tree.ts, backups.ts, reach.ts
- Example tests: 37 tests for roster validation, CSV, JSON, tree building, backups, and reach logic
- Property tests: P1-P9 covering membership, fan-out, non-caller leaves, minimum depth, determinism, backup validity, single-failure tolerance, CSV+JSON round-trip
- **All 48 tests passing** (8 test files, 25.3s runtime)

---

## 2026-12-02T22:31 — Drill simulation implementation ✓

Added probabilistic call-out simulation with backups: `runDrill` (single simulation with no-answer probability, backup activation, timing) and `runDrills` (batch simulation with share-reached and p95-time statistics). Implemented mulberry32 seeded PRNG for deterministic drill outcomes.

### Property-based test failures caught

**PD2 (p=1 → only root reached)**: Counterexample: 2 callers (root + 1 caller-child), 4 non-caller grandchildren, k=3, noAnswerProbability=1. Fast-check shrunk 128 times to minimal failure. Expected: only root reached. Actual: 3 reached (root + 2 non-callers).

Root cause: initial `runDrill` implementation marked every target reached when their event was popped, then drew PRNG for their children. This meant the draw determined whether the CHILD answered (not whether the TARGET answered). With p=1, the caller-child doesn't answer, so their backup fires. The backup calls the grandchildren. When grandchildren events are popped, they're unconditionally marked reached (before drawing for _their_ children). Since grandchildren are leaves (no children), they're reached even though p=1.

Fix: moved the PRNG draw to happen BEFORE marking a member reached. The draw now determines if the target answers _this call_. If yes → target is reached and target calls their children. If no → target is not reached, their backup (if any) calls their children. The root is special-cased: root is always reached at minute 0 (never subject to PRNG; root initiates the call-out).

Pinned regression test: `src/core/__regressions__/pd2-p1-backup-reaches-non-callers.regression.test.ts`.

### Implementation notes

- Core modules added: `prng.ts` (mulberry32), `drill.ts` (runDrill, runDrills)
- Extended `CoreError` with `InvalidParamsError` for drill param validation
- Example tests (7): p=0 (everyone reached), p=1 (only root), root always at t=0, backup activation observable, params validation
- Property tests (5): PD1 (p=0 → all reached, totalTime = depth × callDuration), PD2 (p=1 → only root), PD3 (determinism), PD4 (timing causality: child reached ≥ caller + callDuration), PD5 (monotone share: higher p → no higher average share reached)
- **All 62 tests passing** (12 test files, 18s runtime)


---

## 2026-12-02T22:38 — Wailing Tree UI implementation ✓

Wrote spec files (requirements.md EARS, design.md, tasks.md) under `.kiro/specs/wailing-ui/`. Created demo roster `public/demo-rosters/scout-troop.json` (24 members, 20 canCall, 4 cannot, 555-01xx phones, fictional scout-troop names). Built all four screens and scaffolding.

### Files created

- `src/index.css` — global palette (near-black bg, bone-white fg, amber accent, teal cold-accent, grey missed), layout, focus rings, table, tabs, print cards
- `src/App.tsx` — 4-tab shell (Roster / Tree / Drill / Print), roster state in localStorage
- `src/main.tsx` — entry point
- `src/ui/RosterEditor.tsx` — editable table, inline CSV paste (`parseCsv`), "Load demo roster" via fetch, save to localStorage, export JSON blob, import JSON file
- `src/ui/TreeView.tsx` — SVG call-tree with BFS layout (root at base, branches up), k slider (2–6), root dropdown, warning list on invalid input, depth + stats panel
- `src/ui/DrillView.tsx` — seed input, no-answer slider, call-duration slider, animated wail (amber = reached, teal = via backup, grey = missed), step-through mode under `prefers-reduced-motion`, drill summary (total time, missed list)
- `src/print/PrintView.tsx` — one card per member: who calls you, who you call with phone numbers, backup instruction, loop-back call to root; exports `buildCard` and `extractCardPhones` for property tests
- `src/print/print.css` — card layout, `@media print` strips all colour and navigation, cuts on dashed border
- `src/print/PrintView.property.test.ts` — property PU1: exactly one card per member; every phone on a card belongs to a valid roster member

### Build errors caught by tsc

Three categories, all fixed before the log entry:

1. **Unused imports** (`useCallback`, `useEffect` in DrillView) — removed.
2. **Unused variables** (`result` parameter in `animateWaves`, `parentLayer` in `lineColour`, `tree` from useMemo destructure) — removed or prefixed `_`.
3. **TypeScript strict cast** (`{ [k: string]: unknown }` cannot be directly cast to `{ message: string }` etc.) — threaded via `unknown` first (`error as unknown as { ... }`).

### Test results

**All 64 tests passing** (14 test files, ~17s):
- 62 pre-existing core tests (unchanged)
- 1 new: `PU1 – Print card correctness` (300 runs, fast-check)



---

## 2026-12-02T22:51 — Spec audit fixes ✓

spec-auditor flagged two risks: (1) `prefers-reduced-motion` auto-animated anyway (both branches called `setVisibleWave(-1)` before checking reducedMotion), fixed by flattening to single set + early-return; (2) `runDrills` p95Time field untested, fixed by adding two example tests (p95Time computed when shareReached ≥ 0.95; p95Time null when shareReached < 0.95). All 66 tests pass.
