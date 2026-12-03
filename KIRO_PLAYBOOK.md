# Wailing Tree: Kiro playbook

This is the order of work inside Kiro. The steering docs, hooks and MCP config in `.kiro/` were drafted with Claude Code; read and edit them before you start, because they are yours now and they shape everything Kiro generates. The specs and all app code must come from you working in Kiro's spec mode, so the write-up describes real Kiro use.

Deadline: Friday Dec 4, 2:00 PM PT. Target submit time: 12:00 PM PT, leaving two hours of buffer.

Docs this playbook follows (checked Dec 2 2026):
- Steering: https://kiro.dev/docs/steering/
- Hooks: https://kiro.dev/docs/hooks/ and https://kiro.dev/docs/hooks/types/
- Specs: https://kiro.dev/docs/specs/ and https://kiro.dev/docs/specs/correctness/
- MCP: https://kiro.dev/docs/mcp/configuration/
- Custom agents: https://kiro.dev/docs/custom-agents/

## Timeline (about 12 working hours)

| Session | When (PT) | Hours | Goal |
|---|---|---|---|
| A | Wed Dec 2, evening | 3 | Setup, steering review, spec 1 (call-tree-core) through tasks, core tests passing |
| B | Thu Dec 3, morning | 4 | Spec 2 (drill-simulation) and spec 3 (wailing-ui) through tasks; app runs end to end |
| C | Thu Dec 3, evening | 3 | Polish, print cards, deploy to GitHub Pages, CLI custom-agent audit, Playwright screenshots |
| D | Fri Dec 4, 8:00 AM to 12:00 PM | 2 + buffer | Video, write-up, blog and social post, submit by 12:00 PM |

If session B overruns, cut in this order: batch drill statistics, then the animated drill (keep a step-through drill), then JSON export. Never cut the print cards or the single-failure property; they are the product.

## Session A: setup and the core spec

1. Open the folder `C:\Users\amala\hackathons-dec2026\kiroween\wailing-tree` in Kiro IDE. Trust the workspace.
2. Open the Kiro panel and check the Steering section lists five files: product, tech, structure (always included), call-tree-domain and haunt-ui (included only for matching files). Read all five and change anything you disagree with. Screenshot the Steering section. (Screenshot 1)
3. Open the Agent Hooks section. Check that the four hooks load: Run core tests on save, Pin property-test counterexamples, Append to Kiro build log, Check UI against haunt-ui rules. If one shows an error, recreate it from the panel with the same name, trigger and prompt, and keep the panel's version. Screenshot the panel. (Screenshot 2)
4. Open the MCP servers section. Check that `playwright` and `fetch` connect (fetch needs `uvx`, which is installed). Screenshot. (Screenshot 3)
5. Scaffold the app in a normal chat (vibe mode is fine for scaffolding, and the contrast with spec mode is something the write-up asks about). Paste:

   > Scaffold a Vite + React + TypeScript app in this folder following tech.md and structure.md. Add Vitest and fast-check as dev dependencies, a `test` script that runs `vitest run`, empty `src/core`, `src/ui`, `src/print` folders, and a GitHub Pages deploy using a GitHub Actions workflow that builds with the correct `base` path. Do not write any domain logic yet.

6. Run `npm install`, `npm run dev`, confirm the blank page loads. Commit (your own commit message).
7. Create spec 1. Click `+` under Specs, choose Feature, and choose Requirements-First. Name it `call-tree-core`. Paste:

   > Build the pure TypeScript core of Wailing Tree in src/core, following .kiro/steering/call-tree-domain.md. Scope: (1) a Member and Roster model; (2) parse and serialize rosters as CSV and JSON, with typed errors for bad rows; (3) buildTree(roster, k, rootId) that returns a call tree where no caller has more than k people to call, members who cannot call are leaves, and depth is as small as possible; (4) assignBackups(tree) that gives every caller a backup who can call, is not the caller, and is not inside the caller's own subtree; (5) a function that lists who is still reached if one given member does not answer, using backups. Invalid input returns a typed error, never throws. Write requirements in EARS form. Every invariant in call-tree-domain.md must appear as an acceptance criterion so it can become a property.

8. Review requirements.md. Use the Review button to comment on anything vague. Check that each of invariants 1 to 8 in call-tree-domain.md is an acceptance criterion. Approve. Screenshot one EARS requirement. (Screenshot 4)
9. Design phase. Kiro extracts correctness properties from the requirements here. Make sure the design lists these as properties (ask Kiro to add any that are missing):
   - Every member appears in the tree exactly once.
   - No caller has more than k callees.
   - Members who cannot call are leaves.
   - When everyone can call, depth equals the minimum d with 1 + k + ... + k^d >= n.
   - Every caller has a backup that can call, is not the caller, and is outside the caller's subtree.
   - Single-failure tolerance: removing any one non-root member leaves everyone else reached.
   - Same roster, k and root give the same tree.
   - parse(serialize(roster)) equals roster for CSV and JSON, including commas, quotes and non-ASCII names.
   Ask for fast-check generators that produce rosters of 1 to 80 members with a random mix of `canCall`, and k from 2 to 6. Hover a property to see its link to the requirement and task; screenshot that. (Screenshot 5)
10. Tasks phase. Property-based test tasks are optional by default; keep them all. Approve.
11. Run the tasks. Running all at once is allowed (Kiro groups independent tasks into waves), but run the first two one at a time so you can watch the hooks fire: the core test hook after each save, and the build-log and regression hooks after each task. Screenshot a task running with status. (Screenshot 6)
12. If a property test fails, do not hurry past it. Screenshot the property test failure notification and the shrunk counterexample. (Screenshot 7, only if it really happens.) Read the counterexample, decide yourself whether the code, the test or the requirement is wrong, and tell Kiro which. Check that the regression hook pinned it in `src/core/__regressions__/`.
13. End of session: `npx vitest run src/core` passes. Commit.

## Session B: drill simulation and the UI

14. Spec 2: Feature, Requirements-First, name `drill-simulation`. Paste:

   > Add a drill simulation to src/core. Given a call tree with backups, a per-call duration in minutes, a no-answer probability between 0 and 1, a backup wait time in minutes, and a seed, simulate one call-out: each call is answered or not using a seeded PRNG; when someone does not answer, their backup calls that person's list after the wait time. Return, for every member, whether they were reached, at what minute, and whether they were reached through a backup; plus total time and the list of missed members. Also add runDrills(n, seed) that returns the share of members reached and the time by which 95% were reached across n drills. Pure functions, no Math.random, no Date. Write requirements in EARS form.

   Properties to ask for in design:
   - With no-answer probability 0, everyone is reached and total time equals depth times call duration.
   - With no-answer probability 1, only the root is reached.
   - The same inputs and seed always give the same result.
   - A member's reach time is never earlier than their caller's reach time plus one call.
   - Raising the no-answer probability never raises the expected share reached across a fixed batch of seeds (check on averages, not single drills).

15. Run spec 2 tasks the same way. Commit.
16. Spec 3: Feature, Requirements-First, name `wailing-ui`. Paste:

   > Build the Wailing Tree interface in src/ui and src/print following haunt-ui.md and product.md. Screens: (1) roster editor: a table to add and edit members, paste CSV, load the fictional demo roster from public/demo-rosters/, save to localStorage, import and export JSON; (2) tree view: an SVG bare tree with the root at the base and branches for calls, k selector, root selector, and a clear warning list for invalid input; (3) drill view: run one drill with a seed and no-answer slider, animating the wail along branches in call order (amber for reached, teal for reached by backup, grey for missed), a step-through mode used automatically under prefers-reduced-motion, and a summary of minutes to reach everyone and who was missed; (4) print view: one wallet-sized card per member showing who calls them, who they call with phone numbers, what to do if someone does not answer, and the loop-back call to the root. Print output is plain black on white. Write requirements in EARS form.

   This spec is mostly UI; few requirements are worth property tests. Ask for one: the print view produces exactly one card per member, and every phone number on a card belongs to someone that card tells the holder to call.
17. Create a fictional demo roster of 24 people with 555-01xx numbers in `public/demo-rosters/scout-troop.json`, with four members who cannot call.
18. Run spec 3 tasks. Watch the UI hook flag contrast or motion problems; screenshot one hook finding. (Screenshot 8)
19. App runs end to end in `npm run dev`. Commit.

## Session C: polish, deploy, audit, screenshots

20. Push to a new public GitHub repo (you create it). Add an MIT license through GitHub's "Add file > Create new file > LICENSE" template so it shows in the About section. Confirm the Pages workflow deploys and the live URL works in a private window.
21. Try Kiro CLI with a custom agent. Create `.kiro/agents/spec-auditor.json` yourself (or ask Kiro to), along these lines, then check the fields against https://kiro.dev/docs/custom-agents/:

   ```json
   {
     "name": "spec-auditor",
     "description": "Read-only audit of implementation against the specs",
     "prompt": "You audit this repository. For each spec in .kiro/specs, list every acceptance criterion and say whether the code meets it, citing file and line, and whether a property or example test covers it. Report gaps only; never edit files.",
     "tools": ["read"],
     "excludedTools": ["write", "shell"],
     "resources": ["file://.kiro/steering/**/*.md"]
   }
   ```

   Start Kiro CLI in the repo and select `spec-auditor` as the session agent (the docs say the CLI can select a custom agent as the primary session agent; check `--help` or the CLI's agent command for the exact syntax). Ask it to audit all three specs. Fix real gaps through the IDE. Screenshot the audit output. (Screenshot 9) Write down for the write-up how IDE and CLI felt different.
22. Playwright MCP. In the IDE chat, paste:

   > Using the playwright MCP server, open the dev server URL, load the scout-troop demo roster, set k to 3, run a drill with seed 7 and no-answer probability 0.2, and save full-page screenshots of the roster, tree, drill result and print view into docs/screens/.

   Screenshot the MCP tool calls in chat. (Screenshot 10)
23. Fetch MCP: if fast-check or Vite questions come up, ask Kiro to fetch the current docs page through the fetch server rather than guess. Note one time this helped, if it did.
24. Final pass: run `npx vitest run`, `npm run build`, test the live URL on a phone, print one page of cards to PDF to check layout. Commit and push.

## Session D: submission materials (Fri Dec 4, done by 12:00 PM PT)

25. Record the video (under 3 minutes). Suggested beats: who it is for and the problem (20 s); build the tree from the demo roster (30 s); drill where Ana does not answer and the backup's call lights her list in teal (40 s); print cards (15 s); Kiro: steering, a spec with properties, a hook firing, the PBT failure if you had one, CLI audit (60 s). No copyrighted music. Upload to YouTube as public.
26. Write the Kiro write-up yourself, using `docs/KIRO_LOG.md` and your screenshots as evidence. Answer each question the rules list (see the checklist).
27. Social Blitz post and blog post: your words; see the checklist for the rules.
28. Fill the Devpost form, select Resurrection and Best Student Project: Resurrection, submit by 12:00 PM PT. Then open the repo in a private window and check every link.

## Notes and things I could not verify
- Hook trigger `PostFileSave` and the hook file format (`{"version": "v1", "hooks": [...]}`, actions `command` and `agent`) are copied from the hooks docs page. `PostTaskExecution` is my PascalCase reading of the "Post Task Execution" trigger on the hook types page; its exact JSON string is not shown there. If that hook errors, recreate it from the Agent Hooks panel.
- Agent-action hooks spend credits on every trigger. If credits run low, disable "Check UI against haunt-ui rules" first.
- Property-based testing is available in the IDE only, per the specs docs; do the spec work in the IDE, not the CLI.
