# Public versioned filings verification

This is the historical dashboard-only release. See [final verification](./FINAL-VERIFICATION.md)
for the subsequent public assistant, eligibility constraints and current rollback procedure.

29 December 2026 · [Public assessment](https://filesure-company-story-eta.vercel.app/)
· Application commit `ff202b8` · Vercel production deployment `5tdxtku1g`

The public release follows the verified backend through `414abc0` and excludes
the assistant commits. The only production function is `api/filings.ts`.
The [protected demo](https://filesure-company-story-git-feature-versioned-filings-mak-8175.vercel.app/)
remains on `feature/versioned-filings`. Its [hosted assistant report](https://github.com/Mak1565/filesure-company-story/blob/8c8da24/ASSISTANT-HOSTED-VERIFICATION.md)
records live Gemini tests. After the report push the preview still required
authentication, reported AI enabled to an authorized client and read revision 7.

## Results

- Confirmed the existing Vercel Hobby plan. Reused the existing Supabase
  free project. No billing, upgrades, new services or inference were requested.
  The Supabase plan relies on the owner's free project setup.
- Production has one configured project secret, the restricted reader.
  The hosted role can select the current view. Checks denied view writes,
  revision table access, publication execution and usage schema access.
  AI secrets and meter configuration remain scoped to the protected branch.
- Anonymous GETs returned 200 for the page, filings and static backup.
  The reader, API, static backup and both repository files matched the
  original SHA-256 `ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`.
  Revision 7 remained unchanged. POST to filings returned 405. GET and POST
  to the absent assistant endpoint returned 404.
- Fresh Chromium sessions at 1440 and 360 px showed both charts and
  FY 2024–25 revenue INR 1,124.6 lakh, reported profit INR 102.3 lakh and
  margin 9.1%. No horizontal page overflow, assistant button, unexpected
  console or page errors, or automated axe WCAG 2.0/2.1 A/AA violations.
  Automated scans do not establish complete accessibility compliance.
- Advancing the browser clock 61 seconds triggered real conditional requests
  returning 304 at both sizes. Blocking the first API read only in the mobile
  browser displayed the labelled static fallback. Restoring connectivity
  recovered live revision 7 without reload. No synthetic publication was
  made to production. Changed-revision behavior was tested before release.
- Served JS and CSS matched the local build. Pattern scans found no provider
  key markers, assistant route, PostgreSQL URLs or database secret names.
  TypeScript, production build, 107 Vitest and 24 Playwright tests passed
  for the public code. Assistant tests stay on the feature branch.

## Operations and rollback

Both sites read the same publication. Treat every future revision as public.
Use separate data for experiments. Free-tier pauses or quota exhaustion may
interrupt updates. The static backup is the original assessment only.

The previous static deployment `filesure-company-story-klny4frq2-mak-8175.vercel.app`
was retained and verified Ready. Its source is pinned on GitHub as
`static-assessment-rollback` at `5617d03`. [Instant Rollback on Hobby](https://vercel.com/docs/instant-rollback)
only reaches the immediately previous deployment. Check the commit before
using it, since a documentation push may leave another dynamic build there.

To restore the original static application from Git, start with a clean tree
and verify that the release is still current. Run the following from the
repository root after approving rollback. Review the staged changes before
committing. This keeps Git history and does not change Supabase.

```sh
git switch main
git pull --ff-only origin main
git restore --source=static-assessment-rollback --staged --worktree -- .
git diff --cached --stat
git commit -m "Restore verified static assessment"
git push origin main
```

Wait for Vercel Ready. Check anonymous access, the original dataset hash,
the three metrics and absence of both API routes. The tag restores earlier
documentation too. The newer reports remain in Git history.
