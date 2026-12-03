# Requirements: Call-Tree Core

Requirements are written in EARS (Easy Approach to Requirements Syntax).

---

## 1. Member and Roster model

**REQ-1.1** The system shall represent each person as a `Member` with fields: `id` (non-empty string), `name` (non-empty string), `phone` (non-empty string), `canCall` (boolean), and optional `note` (string).

**REQ-1.2** The system shall represent a `Roster` as an ordered list of `Member` objects.

**REQ-1.3** When a roster contains two members with the same `id`, the system shall return a typed `DuplicateIdError`.

**REQ-1.4** When a roster contains a member with an empty `id`, `name`, or `phone`, the system shall return a typed `InvalidMemberError`.

---

## 2. Roster parsing and serialization

**REQ-2.1** The system shall parse a CSV string into a `Roster`, treating the first row as a header containing at minimum the columns `id`, `name`, `phone`, `canCall`. An optional `note` column is permitted.

**REQ-2.2** When a CSV row is missing a required column value or the `canCall` value is not parseable as a boolean, the system shall return a typed `ParseError` identifying the row number and field.

**REQ-2.3** The system shall serialize a `Roster` to a CSV string such that `parse(serialize(roster))` returns a roster equal to the original, including names that contain commas, double-quotes, or non-ASCII characters.

**REQ-2.4** The system shall parse a JSON string into a `Roster`, validating that every element is a valid `Member`.

**REQ-2.5** When a JSON string is not valid JSON or any element fails validation, the system shall return a typed `ParseError`.

**REQ-2.6** The system shall serialize a `Roster` to a JSON string such that `parse(serialize(roster))` returns a roster equal to the original.

---

## 3. Tree building

**REQ-3.1** When given a valid `Roster`, a fan-out `k` in the range 2–6 (inclusive), and a `rootId` that identifies a member with `canCall = true`, `buildTree` shall return a `CallTree` satisfying all invariants.

**REQ-3.2** Every member of the roster shall appear in the resulting tree exactly once.

**REQ-3.3** No node in the tree shall have more than `k` children.

**REQ-3.4** Members with `canCall = false` shall be leaves (zero children).

**REQ-3.5** When every member has `canCall = true`, the depth of the tree shall be the minimum `d` such that `1 + k + k² + … + kᵈ ≥ n`, where `n` is the roster size.

**REQ-3.6** When `rootId` does not exist in the roster, or the identified member has `canCall = false`, `buildTree` shall return a typed `InvalidRootError`.

**REQ-3.7** When `k` is outside the range 2–6, `buildTree` shall return a typed `InvalidFanoutError`.

**REQ-3.8** Given the same roster, `k`, and `rootId`, `buildTree` shall always return the same tree (deterministic).

---

## 4. Backup assignment

**REQ-4.1** `assignBackups` shall assign to every caller (a node with at least one child) a `backup` member such that:
  - the backup has `canCall = true`,
  - the backup is not the caller itself,
  - the backup is not a descendant of the caller in the tree.

**REQ-4.2** When a valid backup cannot be found for any caller (e.g., there is only one member with `canCall = true`), `assignBackups` shall return a typed `NoBackupAvailableError` identifying which caller could not be assigned.

**REQ-4.3** Leaves (non-callers and callers with no children) shall not be assigned a backup.

---

## 5. Single-failure reachability

**REQ-5.1** `reachWithBackups(tree, absentId)` shall return the set of member ids still reached when the member identified by `absentId` does not answer, applying backup callers for the absent member's children.

**REQ-5.2** When `absentId` is not the root, every member other than `absentId` shall appear in the reached set (single-failure tolerance).

**REQ-5.3** When `absentId` is a leaf, the reached set shall equal all members minus `absentId`.

**REQ-5.4** When `absentId` does not exist in the tree, `reachWithBackups` shall return a typed `MemberNotFoundError`.

---

## Acceptance criteria (from call-tree-domain.md invariants)

**AC-INV-1** Every member appears in the tree exactly once. *(covers REQ-3.2)*

**AC-INV-2** No caller has more than `k` people to call. *(covers REQ-3.3)*

**AC-INV-3** Members with `canCall = false` are always leaves. *(covers REQ-3.4)*

**AC-INV-4** With every member eligible to call, depth equals the minimum `d` with `1 + k + … + kᵈ ≥ n`. *(covers REQ-3.5)*

**AC-INV-5** Every caller with at least one person to call has a valid backup (canCall = true, not the caller, not in the caller's subtree). *(covers REQ-4.1)*

**AC-INV-6** Single-failure tolerance: removing any one non-root member still reaches everyone else. *(covers REQ-5.2)*

**AC-INV-7** The same roster, `k`, and root always produce the same tree. *(covers REQ-3.8)*

**AC-INV-8** `parse(serialize(roster))` equals the original roster for CSV and JSON, including commas, quotes, and non-ASCII names. *(covers REQ-2.3, REQ-2.6)*

**AC-INV-9** In a drill with no-answer probability 0, everyone is reached and total time equals depth × per-call time. *(out of scope for core spec; covered by drill module)*
