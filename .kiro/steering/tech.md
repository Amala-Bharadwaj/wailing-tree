---
inclusion: always
---
# Tech

- Vite + React + TypeScript (strict mode). Plain CSS with custom properties; no CSS framework.
- Tests: Vitest for example tests, fast-check for property-based tests.
- No server, no runtime network calls, no API keys. Static build deployed to GitHub Pages.
- Core logic in `src/core` is pure TypeScript: no React, no DOM, no Date.now, no Math.random. Randomness comes from a seeded PRNG passed in as an argument, so every drill and every test failure is reproducible from its seed.
- Commands: `npm run dev`, `npm run build`, `npx vitest run`, `npx vitest run src/core`.
- Prefer the simplest implementation that satisfies the spec. No speculative options or abstraction layers. Default to no code comments; real docstrings on exported functions only.
