# Tasks: Drill Simulation

**Scope**: Implement `runDrill` and `runDrills` for simulated call-out with probabilistic non-answers and backup activation.

---

## Task list

1. **Extend `CoreError` in `model.ts`**: add `InvalidParamsError { field, message }`.
2. **Implement `mulberry32` PRNG in `src/core/prng.ts`**.
3. **Implement `runDrill` in `src/core/drill.ts`**: single-drill simulation with priority-queue BFS, params validation, return `DrillResult`.
4. **Implement `runDrills` in `src/core/drill.ts`**: batch simulation over n seeds, return `BatchResult` with mean share reached and p95 time.
5. **Write `drill.test.ts`**: example tests for zero/full no-answer probability, backup activation, root always reached, timing checks.
6. **Write `drill.property.test.ts`**: PD1 (zero p → all reached), PD2 (p=1 → only root), PD3 (determinism), PD4 (timing causality), PD5 (monotone share).
7. **Run `npx vitest run`**: if failures, fix and pin counterexamples in `__regressions__/`.
8. **Append entry to `docs/KIRO_LOG.md`**: document properties tested, any failures caught, final test count.

---

## Success criteria

- All tests pass.
- Fast-check runs with `numRuns: 100` or fewer (target: < 10 s total test time).
- Any property failure counterexamples are pinned as regression tests.
- KIRO_LOG.md entry added.
