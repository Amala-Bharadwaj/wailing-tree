# Kiroween 2026 submission checklist

Source: the official rules at https://kiroween.devpost.com/rules (saved copy in `hackathons-dec2026/ideation/event_pages/kiroween-rules.txt`). Deadline Friday Dec 4 2026, 2:00 PM PT. No extensions, no late entries.

## Eligibility
- [ ] Built during the submission period (Oct 30 to Dec 4 2026). Any pre-existing code, other than standard frameworks, libraries and starter templates, is disclosed in the description.
- [ ] Built with Kiro (IDE, CLI, Web or Crew). Insufficient use of Kiro is grounds for disqualification at the judges' discretion.

## Repository
- [ ] Public repo on GitHub (not GitLab or Bitbucket).
- [ ] Contains all source, assets and instructions needed to run it (README with `npm install`, `npm run dev`, `npm test`, live URL).
- [ ] Open source license file (MIT) at the root, and GitHub shows it in the About section at the top of the repo page.
- [ ] `/.kiro` at the repo root with specs, hooks and steering. `.kiro` is not in `.gitignore` (the provided `.gitignore` leaves it in).
- [ ] `EXPLAIN.tmp.md` and `QUESTIONS.md` are not committed (they are gitignored).
- [ ] No real phone numbers or names anywhere in the repo or video; demo data uses 555-01xx numbers.

## Working app
- [ ] Live URL (GitHub Pages) works in a private browser window with no login. If a login were needed, credentials would go in the private testing field; this app needs none.
- [ ] Stays available and free to judges through the end of judging (Jan 29 2027).

## Demo video
- [ ] Under 3 minutes (judges need not watch past 3:00).
- [ ] Shows the app working on the device it was built for (desktop browser; a phone clip is a bonus).
- [ ] Uploaded to YouTube and public.
- [ ] No third-party trademarks, copyrighted music or other copyrighted material without permission.
- [ ] Says what problem it solves, who it is for, and why it matters, and shows the app end to end (Presentation criterion).

## Devpost form
- [ ] Category selected: Resurrection.
- [ ] Bonus prizes selected: Best Student Project (Resurrection), Social Blitz, Bonus Blog. Best Demo needs no extra step.
- [ ] Text description of features and functionality.
- [ ] Repo URL, live app URL, YouTube URL.
- [ ] Kiro write-up (below).
- [ ] English throughout.

## Kiro write-up: questions the rules ask
Answer the ones you actually did; skipping one is better than claiming it.
- [ ] Kiro IDE, CLI, Web, Crew: which did you use and how did they differ?
- [ ] Custom agents: did you create one, in which Kiro app, and what did it change? (spec-auditor in the CLI)
- [ ] Agent hooks: which workflows did you automate and how did they help? (tests on save, pinning counterexamples, build log, UI rules)
- [ ] Spec-driven development: how you structured the specs, how that compared with vibe coding (the scaffold was vibe-coded, the domain was spec-driven).
- [ ] Steering: how it improved Kiro's output, and which strategy made the biggest difference (always vs fileMatch inclusion).
- [ ] MCP: what Playwright and fetch made possible that would have been hard otherwise.
- [ ] Property-based testing: which requirements got PBT, and whether it caught anything unit tests would have missed. Report what actually happened, including "it caught nothing" if that is true.
- [ ] Kiro powers: only if you used one.

## Cheap bonus prizes
- [ ] Best Student Project: you must be a student at a recognized academic institution. Provide your LinkedIn profile, student email, year and degree, and school name. Proof of enrollment may be requested; reply quickly if it is.
- [ ] Social Blitz (5 winners, 3-month Kiro Pro+): post on any platform during the submission period, and the post must start with `#KiroweenHackathon26` before any other text. Share your favorite thing about Kiro and how it changed the way you approach development. Judged on original thoughts versus AI writing, insights about Kiro, and quality of any image or video, so write it yourself. Your social profile must match your submission details. Add the post URL to the form.
- [ ] Bonus Blog (100 winners, 2,000 Kiro credits): a public post on a third-party platform (for example dev.to or Medium) about Kiro and your project, published during the submission period, that says it was written as part of the Kiroween 2026 hackathon. Add the URL to the form. Again, your words.
- [ ] Best Ghost of Kiroween Past: only if you registered for Kiroween 2025; it is checked against their records.
- Not worth it in this time: Best Startup Project (needs a startup), Best Kiro Crew App (needs a separate Crew app repo).

## Final check (by 12:00 PM PT Dec 4)
- [ ] Open the repo, live app and video in a private window; every link works.
- [ ] Click Submit, not just Save draft. Drafts are not judged.
