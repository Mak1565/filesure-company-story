# Data foundation implementation report

## Delivered

- Initialized a local Git repository and a React, TypeScript, Vite and Tailwind application.
- Added runtime validation for every observed filing form, strict date and FY parsing, INR conversion, source-row traceability and quarantine for invalid records.
- Added deterministic duplicate, ID conflict, revision, missing-year, magnitude, chronology and coverage findings.
- Added financial amounts, margins, consecutive-year comparisons, signed profit changes, transitions, latest snapshots and year-by-year narrative derivation.
- Added a minimal React shell with loading, error and empty states. Final charts and visual design are reserved for the frontend stage.
- Added source regression tests, synthetic unit tests and browser smoke tests.

## Verification

| Check | Result |
| --- | --- |
| Source SHA-256 | Matches the documented hash `ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c` |
| Independent Python audit | Passed |
| Vitest | 67 passed, 0 failed |
| TypeScript | Passed |
| Production build | Passed |
| Playwright | 3 passed, 0 failed |

The audit confirmed 19 source rows, 18 unique IDs and eight primary financial periods. The application preserves the missing FY 2020-21, the two raw references for S1081 and the superseded S1166 account. S1171 is primary for FY 2021-22. The reported FY 2023-24 amounts remain INR 8.91 lakh and INR 0.77 lakh, with comparisons involving that year withheld.

## Architecture and decisions

The data layer validates and normalizes source records before financial functions consume selected periods. Presentation receives domain results and does not resolve source conflicts. Evidence retains raw rows, original dates, normalized amounts and selection status. The separate Python audit remains independent of the TypeScript implementation.

The magnitude detector flags an isolated positive revenue figure at least tenfold above or below both consecutive neighbors. This is a review signal and can flag legitimate changes. The loan check identifies matching lender and amount with inconsistent dates while leaving identity unresolved.

## Challenges and corrections

- The Python launcher pointed to a missing executable. Repairing the Python installation allowed the unchanged independent audit to run successfully.
- Playwright initially lacked its Chromium executable. Installing the browser enabled the smoke tests to pass.
- An identifiable invalid latest account could otherwise disappear during validation. The pipeline now retains its FY as invalid and prevents an older snapshot from being substituted. Regression tests cover this case.

## Remaining limitations

- The true magnitude of the flagged year and the relationship between the two loan records remain unresolved.
- The official assignment page could not be accessed through the web tool during this work. The supplied approved documents governed implementation.
- No final chart, full story interface, deployment, remote repository or submission was created.

## Frontend handoff

Use `financialStory`, `latestSnapshot`, `data.events`, `data.records` and `data.issues` from the data foundation. Display suspect values with visible warnings, leave missing chart periods empty, and use unavailable comparison reasons. Include accessible financial tables and source evidence. The current shell provides a local verification entry point through `npm run dev`.
