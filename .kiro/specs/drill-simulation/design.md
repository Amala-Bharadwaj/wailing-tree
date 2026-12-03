# Design: Drill Simulation

All code lives in `src/core/drill.ts`. All exports are pure functions. No React, no DOM, no `Date.now`, no `Math.random`.

---

## Data types

```ts
/** Outcome for one member after a drill. */
export interface MemberResult {
  memberId: string
  reached: boolean
  /** Minutes from call-out start. Undefined if not reached. */
  reachedAt?: number
  reachedViaBackup: boolean
}

/** Outcome of a single drill. */
export interface DrillResult {
  members: MemberResult[]
  /** Maximum reachedAt across reached members. 0 if only root was reached. */
  totalTime: number
  /** Ids of members not reached. */
  missed: string[]
}

/** Aggregate outcome across n drills. */
export interface BatchResult {
  /** Mean fraction of members reached, in [0, 1]. */
  shareReached: number
  /**
   * Minute by which 95 % of members were reached (p95 across all drills),
   * or null if fewer than 95 % of members were reached on average.
   */
  p95Time: number | null
}

/** Parameters for a drill. */
export interface DrillParams {
  callDuration: number    // minutes per successful call, > 0
  noAnswerProbability: number  // in [0, 1]
  backupWait: number      // extra minutes before backup acts, >= 0
}

/** A seeded PRNG: returns a number in [0, 1) each call. */
export type Prng = () => number

/** Factory: given a seed (integer), returns a Prng. */
export type PrngFactory = (seed: number) => Prng
```

The `PrngFactory` is passed as an argument to `runDrill` and `runDrills`. Tests inject a deterministic factory; the UI layer will inject an xorshift32 or mulberry32 implementation.

---

## Module structure

| File | Exports |
|---|---|
| `src/core/drill.ts` | `runDrill`, `runDrills` |
| `src/core/prng.ts` | `mulberry32` (PrngFactory implementation) |

---

## Algorithm: `runDrill`

```
runDrill(tree, roster, params, prng): Result<DrillResult>
```

**Validation**
- `params.noAnswerProbability` not in [0, 1] → `InvalidParamsError` (new CoreError kind)
- `params.callDuration <= 0` → `InvalidParamsError`
- `params.backupWait < 0` → `InvalidParamsError`

**Simulation (priority-queue BFS by scheduled time)**

Each work item is a `CallEvent`:
```
{ targetId: string; scheduledAt: number; viaBackup: boolean }
```

1. Seed the queue with `{ targetId: root.memberId, scheduledAt: 0, viaBackup: false }`.
2. Pop the event with the smallest `scheduledAt` (min-heap or sort; roster is ≤ 80 so a simple sorted array is fine).
3. If `targetId` is already in `reached`, skip (the member may have been queued twice through two routes; take the earlier).
4. Mark the member reached at `scheduledAt`, record `viaBackup`.
5. For each child of this member's tree node:
   - Draw `r = prng()`. If `r >= noAnswerProbability`, the child **answers**.
     - Push `{ targetId: child.memberId, scheduledAt: scheduledAt + callDuration, viaBackup: false }`.
   - Else the child **does not answer**.
     - If the child has a `backup`, push a backup event: for each of the child's own children, push `{ targetId: grandchild.memberId, scheduledAt: scheduledAt + callDuration + backupWait, viaBackup: true }`.
     - The non-answering child itself is not reached.
6. Continue until the queue is empty.
7. Build `MemberResult[]` from the reached map, compute `totalTime`, compute `missed`.

**Root special case**: the root is always reached at minute 0 and always makes its calls; it is never subject to the PRNG draw (it is the initiator).

**Backup member's own subtree**: a backup member's own subtree is called normally (they already appear in the tree and will be reached through their own path). The backup only additionally calls the absent caller's children list. If the backup member itself is unreached (or unreachable), those calls still happen from the backup — this is the same model as `reachWithBackups`.

---

## Algorithm: `runDrills`

```
runDrills(n, baseSeed, tree, roster, params, prngFactory): Result<BatchResult>
```

1. Validate `params` (same rules as `runDrill`).
2. For drill `i` in `[0, n)`, create `prng = prngFactory(baseSeed + i)` and call `runDrill(tree, roster, params, prng)`.
3. Collect `shareReached` per drill (reached members / total members, root included).
4. Compute mean `shareReached`.
5. For p95Time: pool all individual member reach times across all drills; find the 95th percentile. If mean share reached < 0.95, return `null`.

---

## Correctness Properties

**PD1 – Zero no-answer probability**: When `noAnswerProbability = 0`, every member is reached. `totalTime` equals `treeDepth(tree.root) * callDuration`. `missed` is empty.

**PD2 – Certainty of non-answer**: When `noAnswerProbability = 1`, only the root is reached (the root's direct children all do not answer, and backups are triggered, but the backup logic only reaches the grandchildren of non-answering callers — the non-answering callers themselves are still missed). Actually with p=1 every call attempt fails, so only the root is ever reached (root is never subject to PRNG; every child of root fails; each backup fires but the backup's targets also fail; etc.). `missed` contains all non-root members.

**PD3 – Determinism**: Two calls to `runDrill` with the same `tree`, `params`, and the same PRNG (re-seeded identically each time) return structurally equal `DrillResult` objects.

**PD4 – Timing causality**: For every reached non-root member M with caller C (or backup B), `M.reachedAt >= C.reachedAt + callDuration` (or `B.reachedAt + callDuration`).

**PD5 – Monotone share**: Across a fixed set of seeds, raising `noAnswerProbability` does not raise the average share of members reached.

---

## PRNG: `mulberry32`

A simple 32-bit PRNG that is fast and reproducible:

```ts
export function mulberry32(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0
    let t = Math.imul(s ^ s >>> 15, 1 | s)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
```

This is a well-known public-domain algorithm. Seed is treated as a uint32.

---

## Error handling

Extend `CoreError` in `model.ts`:
```ts
| { kind: 'InvalidParamsError'; field: string; message: string }
```

All public functions return `Result<T>`. No thrown exceptions cross public API boundaries.
