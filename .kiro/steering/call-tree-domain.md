---
inclusion: fileMatch
fileMatchPattern: ["src/core/**/*.ts", "src/core/**/*.tsx"]
---
# Call-tree domain rules

## Terms
- Member: a person on the roster, with a stable `id`, `name`, `phone`, `canCall` (boolean) and optional `note`.
- Root: the coordinator who starts the call-out. Always a member with `canCall = true`.
- Fan-out `k`: the maximum number of people any one caller is asked to call. Integer from 2 to 6.
- Depth: the number of call steps from the root to the furthest member.
- Backup: for each caller C, a member B who takes over C's list if C does not answer. B must have `canCall = true`, must not be C, and must not be inside C's own subtree (otherwise the backup is also cut off when C fails).
- Loop-back: the last member on each branch calls the root to confirm the message arrived.

## Invariants the implementation must keep
1. Every member appears in the tree exactly once.
2. No caller has more than `k` people to call.
3. Members with `canCall = false` are always leaves.
4. With every member eligible to call, depth is the minimum possible: the smallest d with 1 + k + k^2 + ... + k^d >= n.
5. Every caller with at least one person to call has a valid backup as defined above.
6. Single-failure tolerance: if any one member other than the root does not answer, every other member is still reached once backups are used.
7. The same roster, `k` and root always produce the same tree.
8. Parsing a serialized roster returns an equal roster (CSV and JSON), including names with commas, quotes and non-ASCII characters.
9. In a drill with a no-answer probability of 0, everyone is reached and total time equals depth times the per-call time.

## Conventions
- Pure functions only; inputs are not mutated.
- Invalid input (no eligible root, duplicate ids, k out of range) returns a typed error result, not an exception.
