# Requirements: Drill Simulation

## Overview

The drill simulation feature lets a coordinator run a simulated call-out against a built call tree with backups assigned. It models probabilistic non-answers, backup activation, and timing. No real calls are placed. All behaviour is deterministic from a seed.

---

## Functional Requirements

### Single-drill simulation

**REQ-01** WHEN `runDrill` is called with a call tree, per-call duration, no-answer probability, backup wait time, and seed, THEN it SHALL return a `DrillResult` containing, for every member in the tree, a `MemberResult` with whether they were reached, at what minute they were reached, and whether they were reached via a backup caller.

**REQ-02** WHEN a member's caller answers (i.e., is not absent), THEN that member SHALL be marked reached at the caller's reach time plus the per-call duration.

**REQ-03** WHEN a member's caller does not answer AND the caller has a backup assigned, THEN the backup SHALL call that member's list after the backup wait time has elapsed beyond the caller's scheduled call time.

**REQ-04** WHEN a member's caller does not answer AND the caller has no backup, THEN all members in that subtree SHALL be marked unreached.

**REQ-05** WHEN the root member initiates the call-out, THEN the root SHALL be marked reached at minute 0 and SHALL NOT be subject to the no-answer probability.

**REQ-06** WHEN a member is reached via backup, THEN `reachedViaBackup` SHALL be `true` in that member's result.

**REQ-07** `runDrill` SHALL return the total elapsed time in minutes (the maximum reach time across all reached members).

**REQ-08** `runDrill` SHALL return the list of member ids that were not reached.

**REQ-09** Each call outcome (answered or not) SHALL be determined by a seeded PRNG provided as an argument, so that the same seed always produces the same result.

**REQ-10** `runDrill` SHALL be a pure function: no `Math.random`, no `Date.now`, no mutation of inputs.

---

### Batch simulation

**REQ-11** WHEN `runDrills(n, seed, ...)` is called, THEN it SHALL execute `n` independent drills using distinct per-drill seeds derived from the base seed.

**REQ-12** `runDrills` SHALL return the mean share of members reached across all `n` drills as a number in [0, 1].

**REQ-13** `runDrills` SHALL return the time in minutes by which 95 % of members were reached (across all drills), or `null` if fewer than 95 % of members were reached on average.

---

## Non-functional Requirements

**REQ-14** `runDrill` and `runDrills` SHALL accept the PRNG as a dependency so callers control randomness; `Math.random` SHALL NOT be used anywhere in the module.

**REQ-15** The simulation SHALL complete in O(n) time for a tree of n members.

**REQ-16** Input validation: if `noAnswerProbability` is outside [0, 1], or `callDuration` or `backupWait` is negative, the function SHALL return a typed `CoreError` result.
