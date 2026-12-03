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
