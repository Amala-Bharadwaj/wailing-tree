# Tasks: Call-Tree Core

Checkbox tasks for implementing the core logic and verifying every invariant and correctness property.

---

## 1. Data model and validation

- [x] **T1.1** Define `Member`, `Roster`, `TreeNode`, `CallTree`, `CoreError`, `Result` types in `src/core/model.ts`.
- [x] **T1.2** Implement `validateRoster(members: Member[]): Result<Roster>`.
- [x] **T1.3** Write example tests: valid roster passes, duplicate id fails, empty field fails.
- [x] **T1.4** Write property test (P1 input validation): all members in a randomly generated valid roster pass validation, roster with injected duplicate fails, roster with injected empty field fails.

---

## 2. CSV parsing and serialization

- [x] **T2.1** Implement `parseCsv(csv: string): Result<Roster>` following RFC 4180 quoting rules.
- [x] **T2.2** Implement `serializeCsv(roster: Roster): string`.
- [x] **T2.3** Write example tests: parse valid CSV with commas and quotes in names, reject missing required column, reject unparseable canCall value.
- [x] **T2.4** Write property test **P8**: `parseCsv(serializeCsv(roster)).value` deep-equals `roster` for rosters with commas, double-quotes, non-ASCII characters in `name` and `note`.

---

## 3. JSON parsing and serialization

- [x] **T3.1** Implement `parseJson(json: string): Result<Roster>`.
- [x] **T3.2** Implement `serializeJson(roster: Roster): string`.
- [x] **T3.3** Write example tests: parse valid JSON array of members, reject malformed JSON, reject missing required field.
- [x] **T3.4** Write property test **P9**: `parseJson(serializeJson(roster)).value` deep-equals `roster`.

---

## 4. Tree building

- [x] **T4.1** Implement `buildTree(roster: Roster, k: number, rootId: string): Result<CallTree>`.
- [x] **T4.2** Write example test: build a tree for a 5-member roster with k=2, verify structure.
- [x] **T4.3** Write example test: reject invalid rootId (not found, or canCall=false).
- [x] **T4.4** Write example test: reject k out of range (k=1, k=7).
- [x] **T4.5** Write property test **P1 – Membership completeness**: tree ids equal roster ids.
- [x] **T4.6** Write property test **P2 – Fan-out bound**: every node has ≤ k children.
- [x] **T4.7** Write property test **P3 – Non-callers are leaves**: nodes with canCall=false have zero children.
- [x] **T4.8** Write property test **P4 – Minimum depth (all-caller roster)**: when every member can call, depth equals ⌈log_k(n(k-1)+1)⌉ - 1.
- [x] **T4.9** Write property test **P7 – Determinism**: calling buildTree twice on same inputs returns equal trees.

---

## 5. Backup assignment

- [x] **T5.1** Implement `assignBackups(tree: CallTree, roster: Roster): Result<CallTree>`.
- [x] **T5.2** Write example test: assign backups for a small tree, verify each non-root caller has a valid backup outside its subtree.
- [x] **T5.3** Write example test: succeed when only one caller exists (the root, which does not need a backup).
- [x] **T5.4** Write property test **P5 – Backup validity**: for every non-root caller with a backup, the backup is valid (exists, canCall=true, not caller, not in subtree).

---

## 6. Reachability with backups

- [x] **T6.1** Implement `reachWithBackups(tree: CallTree, roster: Roster, absentId: string): Result<Set<string>>`.
- [x] **T6.2** Write example test: when a mid-level caller is absent, their children are reached via the backup.
- [x] **T6.3** Write example test: when a leaf is absent, all others are reached.
- [x] **T6.4** Write example test: return error when absentId not found.
- [x] **T6.5** Write property test **P6 – Single-failure tolerance**: for every non-root member, removing them still reaches everyone else.

---

## 7. Integration and regression

- [x] **T7.1** Run `npx vitest run src/core` and verify all tests pass. ✓ 50/50 passing.
- [x] **T7.2** For every property test failure encountered during development: record the shrunk counterexample as a regression test in `src/core/__regressions__/`, never delete it, and verify the fix passes the regression. ✓ Two regressions recorded: `p8-embedded-newline.regression.test.ts` and `p1-insufficient-capacity.regression.test.ts`.
- [x] **T7.3** Append a summary entry to `docs/KIRO_LOG.md` describing what was implemented and any property failures hit. ✓ See `docs/KIRO_LOG.md`.
