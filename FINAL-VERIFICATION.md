# Final verification

## Assistant release check · 29 December 2026

**Protected preview verified at `85672ca`.** The [public dashboard](https://filesure-company-story-eta.vercel.app/)
remains on `fa886b9`, tagged `before-public-assistant`. Public AI activation and
signed-out assistant verification are pending the production key.

- Hosted preview reported India, revision 7 and the exact original bytes.
  A POST without declarations returned 403. A live Gemini query returned 200,
  INR 1,124.6 lakh revenue, INR 102.3 lakh profit and 9.1% margin with S1266.
  The greeting returned the expected conversational code. Anonymous access to
  this preview still redirects to sign-in.
- 165 Vitest and 34 Playwright tests passed. The browser suite checks ordinary
  conversation, preserved questions, error states, quota notices, location
  denial and accessibility at 360 and 1440 px. Provider failures and exhausted
  quotas were simulated. The live model was tested separately.
- TypeScript, server function compilation, production build, independent Python
  audit and both SHA-256 checks passed. The disposable PostgreSQL 17 test
  passed after correcting a local process-output timeout. It covered role
  restrictions, concurrent reservations and the shared cap. No test data
  was published to the shared database.
- The [assistant report](./ASSISTANT-REPORT.md) describes privacy filtering,
  server-side location checks, self-declared eligibility and limitations.
  The assistant operates within the existing global 20-question UTC daily
  limit and three requests per client per fixed minute. No paid fallback.

The sections below record the earlier assessment review.

## Independent review findings

### 1. Endpoint and multi-year magnitude signals

The old detector required a positive observation between two immediately adjacent positive years. It missed endpoints, gaps and unusual runs.

`src/data/ingest.ts` now groups available positive revenues into levels separated by tenfold changes. Bounded unusual runs and isolated endpoints receive review flags. An abrupt sustained step flags its start for review. Negative revenue and certain zero observations also receive contextual review. Values remain unchanged and comparisons involving flagged periods remain unavailable.

The signal can flag genuine business changes, and gradual or complex anomalies can escape it. Observations across gaps provide review context only. No growth rate is calculated across a gap. Regression cases are in `tests/unit/review-regressions.test.ts` and `tests/unit/financials.test.ts`.

### 2. Loss-only narrative

The historical-high predicate allowed negative and zero profit, while the wording implied profitability. `src/lib/financials.ts` now distinguishes reported losses, zero profit and positive profit in both annual milestones and the overview. Tests cover loss-only histories, transitions, zero, missing periods and flagged records in `tests/unit/review-regressions.test.ts`.

### 3. Magnitude evidence

The DQ-07 panel previously supplied only the flagged filing. `src/features/company-story/Quality.tsx` now includes nearby available accounts. `Evidence.tsx` labels the flagged observation and comparison context separately. The Playwright test in `tests/e2e/company-story.spec.ts` verifies S1239, S1204 and S1266 are accessible together.

### 4. Monetary precision

Finite JavaScript numbers alone did not guarantee exact monetary conversion. `src/data/schema.ts` now converts decimal representations to integer paise before returning INR, with an absolute INR 1 trillion limit. Event amounts use the same validation. Profit differences use integer paise in `src/lib/financials.ts`. `src/data/jsonNumbers.ts` rejects JSON numeric tokens that would lose decimal value during parsing.

The supported precision is one paise after unit conversion. Lakh displays retain up to seven decimal places. Ratios use floating-point arithmetic and display rounding. Direct JavaScript callers must supply values that have not already been rounded. Lossy JSON tokens reject the input document; unsupported monetary values in otherwise valid records are quarantined. Boundary tests are in `tests/unit/review-regressions.test.ts`.

## Verification results

| Check | Result |
| --- | --- |
| Vitest | 88 passed across 5 files |
| Playwright | 20 passed, including automated accessibility checks |
| TypeScript | Passed |
| Production build | Passed |
| Independent Python audit | Passed |
| Source integrity | Both copies match the documented SHA-256 |
| Responsive checks | 360, 390, 768, 1024 and 1440 px passed |
| Cross-browser smoke checks | Chromium, Firefox and WebKit at 390 and 1440 px passed |

The source remains at SHA-256 `ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`. The audit confirms eight primary accounts, the missing FY 2020–21 and the unchanged flagged FY 2023–24 figures. The latest snapshot remains INR 1,124.6 lakh revenue and INR 102.3 lakh profit.

During implementation, a regression exposed overflagging of the first observation in a bounded multi-year example. The endpoint rule was narrowed and the suite rerun successfully. An initial browser run also encountered a Vite preview lock from the verification server. Stopping that server allowed the suite to run.

## Remaining limitations and readiness

The true magnitude of the flagged source year and the identity of apparently matching loans remain unknown. Automated accessibility and cross-browser smoke checks cover representative workflows. Manual screen-reader review remains useful.

The [public dashboard release](./PRODUCTION-VERIFICATION.md) followed this initial review. The assessment has not been submitted.
