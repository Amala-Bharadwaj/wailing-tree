# Design: Call-Tree Core

All code lives in `src/core/`. Every exported function is a pure function. No React, no DOM, no `Date.now`, no `Math.random`. Randomness is provided by a seeded PRNG argument where needed.

---

## Data types

```ts
// Member
interface Member {
  id: string        // non-empty, unique within a roster
  name: string      // non-empty
  phone: string     // non-empty
  canCall: boolean
  note?: string
}

type Roster = Member[]

// Tree
interface TreeNode {
  memberId: string
  children: TreeNode[]
  backup?: string   // memberId of the backup caller; present iff children.length > 0
}

interface CallTree {
  root: TreeNode
  // Convenience index: memberId → TreeNode (populated after build)
  index: Map<string, TreeNode>
}

// Typed error union
type CoreError =
  | { kind: 'DuplicateIdError';        id: string }
  | { kind: 'InvalidMemberError';      id: string; field: string }
  | { kind: 'ParseError';              row: number; field: string; message: string }
  | { kind: 'InvalidRootError';        rootId: string }
  | { kind: 'InvalidFanoutError';      k: number }
  | { kind: 'NoBackupAvailableError';  callerId: string }
  | { kind: 'MemberNotFoundError';     id: string }

type Result<T> = { ok: true; value: T } | { ok: false; error: CoreError }
```

---

## Modules

| File | Exports |
|---|---|
| `src/core/model.ts` | `Member`, `Roster`, `TreeNode`, `CallTree`, `CoreError`, `Result` |
| `src/core/roster.ts` | `validateRoster`, `parseCsv`, `serializeCsv`, `parseJson`, `serializeJson` |
| `src/core/tree.ts` | `buildTree` |
| `src/core/backups.ts` | `assignBackups` |
| `src/core/reach.ts` | `reachWithBackups` |

---

## Algorithms

### `validateRoster(members: Member[]): Result<Roster>`

1. Reject any member whose `id`, `name`, or `phone` is empty → `InvalidMemberError`.
2. Reject duplicate `id` values → `DuplicateIdError`.
3. Otherwise return `{ ok: true, value: members }`.

### `parseCsv(csv: string): Result<Roster>`

1. Split on newlines; skip blank lines.
2. Parse the header row to find column indices for `id`, `name`, `phone`, `canCall`, and optional `note`.
3. If any required column is absent in the header → `ParseError { row: 0 }`.
4. For each data row, decode RFC 4180 quoting (handle `""` escapes for literal `"`).
5. Parse `canCall` as case-insensitive `true`/`false`/`1`/`0`/`yes`/`no` → `ParseError` if not parseable.
6. Validate via `validateRoster`.

### `serializeCsv(roster: Roster): string`

RFC 4180: quote any field that contains a comma, double-quote, or newline. Escape embedded double-quotes as `""`. Emit `\r\n` line endings.

### `parseJson(json: string): Result<Roster>`

1. `JSON.parse` — catch syntax errors → `ParseError { row: -1 }`.
2. Validate the top-level value is an array.
3. Validate each element for required fields and correct types → `ParseError { row: index }`.
4. Validate via `validateRoster`.

### `serializeJson(roster: Roster): string`

`JSON.stringify(roster, null, 2)`.

### `buildTree(roster: Roster, k: number, rootId: string): Result<CallTree>`

**Validation**
- `k` not in 2–6 → `InvalidFanoutError`.
- `rootId` not found, or found member has `canCall = false` → `InvalidRootError`.

**Construction (BFS level-fill)**

1. Separate members into `callers` (canCall = true, not root) and `nonCallers` (canCall = false). Sort each group by `id` to ensure determinism.
2. Create the root node.
3. Maintain a queue of nodes that still have capacity (< k children) and whose member `canCall = true`.
4. Assign callers first (depth-first fill): pull the front node from the queue, attach up to `k` callers as children, push those children onto the queue.
5. After all callers are placed, assign non-callers as leaves: distribute them round-robin across all nodes with capacity, in id-sort order, to keep the tree as balanced as possible.
6. Build the `index` map by walking the completed tree.

This BFS fill guarantees minimum depth when all members can call (each level is filled before starting the next).

### `assignBackups(tree: CallTree, roster: Roster): Result<CallTree>`

For each node with `children.length > 0` (a caller):
1. Collect the caller's subtree (all descendant member ids).
2. Find the first member in `roster` (sorted by `id`) with `canCall = true`, whose `id` is not the caller's and not in the subtree.
3. If none found → `NoBackupAvailableError { callerId }`.
4. Assign `node.backup = candidate.id`.

Returns a new `CallTree` (inputs not mutated).

### `reachWithBackups(tree: CallTree, roster: Roster, absentId: string): Result<Set<string>>`

1. If `absentId` not in `tree.index` → `MemberNotFoundError`.
2. Simulate: start with the root on the "to call" stack.
3. When a caller node is dequeued:
   - If the node's `memberId === absentId` and the node has a `backup`: enqueue the backup node instead (the backup is responsible for the absent member's children).
   - If the node's `memberId === absentId` and no backup: the children are simply not called.
   - Otherwise: mark the member reached and enqueue children.
4. Return the reached set.

---

## Correctness Properties

These are the properties verified by property-based tests using fast-check.

**P1 – Membership completeness**: For every valid roster and every valid `(k, rootId)`, the ids in the returned tree equal exactly the ids in the roster (no duplicates, no omissions).

**P2 – Fan-out bound**: For every node in the tree, `children.length ≤ k`.

**P3 – Non-callers are leaves**: Every node whose member has `canCall = false` has `children.length === 0`.

**P4 – Minimum depth (all-caller roster)**: When every roster member has `canCall = true`, tree depth equals `⌈log_k(n(k-1)+1)⌉ - 1`, i.e., the smallest `d` with `(kᵈ⁺¹ - 1) / (k - 1) ≥ n` (geometric series).

**P5 – Backup validity**: For every caller node with a backup assigned: the backup member exists in the roster, has `canCall = true`, is not the caller, and is not in the caller's subtree.

**P6 – Single-failure tolerance**: For every valid tree with backups assigned, for every non-root member id `x`: `reachWithBackups(tree, roster, x)` returns a set containing every member id except `x`.

**P7 – Determinism**: `buildTree(roster, k, rootId)` called twice on the same inputs returns structurally equal trees.

**P8 – CSV round-trip**: `parseCsv(serializeCsv(roster)).value` deep-equals `roster` for any roster whose members may contain commas, double-quotes, and non-ASCII characters in `name` or `note`.

**P9 – JSON round-trip**: `parseJson(serializeJson(roster)).value` deep-equals `roster`.

---

## fast-check generators

```ts
// Arbitrary for a single member
const arbMember = fc.record({
  id:      fc.uuid(),
  name:    fc.string({ minLength: 1, maxLength: 40 }),
  phone:   fc.stringMatching(/^555-01\d{2}$/),
  canCall: fc.boolean(),
  note:    fc.option(fc.string({ maxLength: 80 }), { nil: undefined }),
})

// Arbitrary for a valid roster (1–80 members, unique ids)
const arbRoster = fc.array(arbMember, { minLength: 1, maxLength: 80 })
  .filter(members => new Set(members.map(m => m.id)).size === members.length)

// Arbitrary for fan-out k
const arbK = fc.integer({ min: 2, max: 6 })

// Combined arbitrary: (roster, k, rootId)
const arbInput = arbRoster.chain(roster => {
  const eligible = roster.filter(m => m.canCall)
  return eligible.length === 0
    ? fc.constant(null)
    : fc.record({
        roster: fc.constant(roster),
        k:      arbK,
        rootId: fc.constantFrom(...eligible.map(m => m.id)),
      })
}).filter(x => x !== null)
```

---

## Error handling policy

Every public function returns `Result<T>`. No function throws. Internal helper functions may use exceptions caught at the boundary of the public function.
