Let me read the specs and scan the source files.
Now I have enough to report. Let me compile the findings.

---

## call-tree-core

| Criterion | Code? | Test? |
|---|---|---|
| **REQ-1.3 / REQ-1.4** `DuplicateIdError` / `InvalidMemberError` on bad roster | need to verify `validateRoster` returns these | no property test exercises invalid rosters |
| **REQ-5.2 AC-INV-6** Single-failure tolerance: removing any non-root still reaches everyone | `reach.ts` exists | `reach.property.test.ts` has P6, but it skips when `NoBackupAvailableError` — the gap is untested for rosters where backups exist for some but not all callers |
| **AC-INV-9** Drill with no-answer=0 reaches everyone in depth × call-time | spec marks it out-of-scope for this spec but no cross-reference to drill test exists for the timing half ("total time equals depth × per-call time") |

---

## drill-simulation

| Criterion | Code? | Test? |
|---|---|---|
| **REQ-13** `p95Time`: time by which 95% of members were reached across batch | field exists in `DrillResult` and is computed | **no test** — no example or property test asserts the value or the null condition |
| **REQ-16** `InvalidParamsError` for out-of-range inputs | implemented for all three fields | example tests cover the three bad-param cases but **no property test** covers the boundary (e.g. `noAnswerProbability` just outside [0,1]) |

---

## wailing-ui

| Criterion | Code? | Test? |
|---|---|---|
| **DV-1.4** `prefers-reduced-motion` → step-through "Next wave" button | detected and `handleNextWave` exists, but animation still fires then completes before reduced-motion path diverges (both branches call `setVisibleWave(-1)`; the auto-animate path runs regardless) | no test |
| **GA-1.1** WCAG AA contrast | no audit, no tooling | no test |
| **GA-1.2** Every control keyboard-operable with visible focus ring | `:focus` CSS exists but no `focus-visible`, no `tabIndex` audit | no test |
| **RO-1.6 / RO-1.7** Save to / restore from localStorage | implemented in `App.tsx` | no test |

---

## Three most important risks

1. **DV-1.4 reduced-motion is effectively broken.** Both the reduced-motion and normal branches call `setVisibleWave(-1)` and then the `else` path immediately invokes `animateWaves` anyway — the step-through mode never actually activates. This violates an accessibility requirement and would affect users with vestibular disorders.

2. **REQ-13 (`p95Time`) is untested.** The batch-drill return value that coordinators would use to compare tree configurations has no test at all. A regression here produces a silently wrong number.

3. **No property test for roster validation errors (REQ-1.3, REQ-1.4).** The property suite only exercises valid rosters. Duplicate IDs or empty required fields follow a code path with no fast-check coverage, so an edge case in `validateRoster` (e.g. a member whose `id` is the empty string after trimming) would not be caught by the test suite.
