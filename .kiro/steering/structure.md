---
inclusion: always
---
# Structure

- `src/core/` pure domain logic: roster parsing and serialization, tree building, backup assignment, drill simulation, seeded PRNG.
- `src/core/*.test.ts` example tests; `src/core/*.property.test.ts` property-based tests.
- `src/core/__regressions__/` example tests pinned from shrunk property-test counterexamples. Never delete these.
- `src/ui/` React components: roster editor, tree view, drill view.
- `src/print/` printable member cards and print stylesheet.
- `public/demo-rosters/` fictional demo rosters (JSON).
- `docs/KIRO_LOG.md` running log of spec tasks, hooks and what they caught, used for the hackathon write-up.
- `docs/screens/` screenshots.
- `.kiro/` steering, specs, hooks and MCP settings. Never gitignored.
