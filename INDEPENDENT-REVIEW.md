# Independent FileSure review

## 1. Executive summary

**Recommendation — minor revisions required.** The local production build accurately represents the supplied fictional filings and meets the core financial storytelling requirements. No critical or high-severity defect was confirmed in the supplied dataset. The remaining corrections concern the generality of anomaly detection, loss wording in synthetic cases, and the evidence shown for the magnitude finding. Public deployment and assessment submission were outside this review and remain unverified.

## 2. Verified strengths

- Source copies are byte-identical to the documented SHA-256. Eight primary Accounts periods reconcile to the original records.
- Validation, normalization, selection, financial calculations and React presentation are separated. Raw rows remain available for inspection.
- The missing FY is a gap, losses retain their sign, the revised account is selected, and the flagged year retains its reported values. Adjacent comparisons are withheld.
- The overview and annual descriptions are derived from data. The production UI provides keyboard-accessible disclosures, a financial table, visible warnings and responsive navigation.
- All reported verification counts were reproduced. Browser checks also succeeded in Firefox and WebKit at representative widths.

## 3. Findings and corrections

No Critical or High findings were confirmed. The following severity ratings reflect the actual scope and impact.

### Medium — anomaly detection misses endpoint and multi-year anomalies

**Location:** `src/data/ingest.ts:164–176`, `src/lib/financials.ts:46–63`.

The detector requires two positive, immediately adjacent revenue observations and an isolated tenfold discontinuity. A suspect latest year, a run of suspect years, a year next to a gap, or a nonpositive amount cannot trigger this rule. The supplied FY 2023–24 is correctly flagged. This is a generalization limitation, with potential to publish misleading growth when similarly suspect new data arrives.

Reproduce using `node .visual-check/probe.mjs`. The `latest-low` fixture has revenue 638 then 8.91 lakh and emits no issue, allowing a −98.60% narrative. `two-low` also emits no issue for 638, 8.91, 9 and 1124.6. `gap-low` leaves the adjacent low figure unflagged. These are synthetic review signals, not proven errors.

**Correction:** Add a conservative review signal for extreme one-sided changes, including endpoints, and distinguish a sustained change from an isolated anomaly. Treat signals as uncertain and document false positives. Add fixtures for gaps, endpoints, sustained changes and legitimate step changes. Keep the approved source values unchanged.

### Medium — historical-high narrative can describe a loss as profit

**Location:** `src/lib/financials.ts:93–102`, `147–162`, `215–216`.

The ranking predicate accepts negative and zero profit. With revenue 10 then 20 lakh and profit −5 then −1 lakh, `node .visual-check/loss-probe.mjs` returns the milestone “Highest reported revenue and profit” and “Revenue of INR 20 lakh and profit of INR -1 lakh are the highest among unflagged accounts.” The overview also calls this the highest revenue and profit. The arithmetic ranking is valid, but the wording obscures that the company is still loss-making. This does not occur in the supplied dataset.

**Correction:** Use loss-aware language when the ranked profit is nonpositive, for example “highest revenue and narrowest reported loss,” where supported. Handle zero separately. Add a regression for all-loss and break-even histories.

### Low — magnitude finding omits the comparison records from its evidence panel

**Location:** `src/data/ingest.ts:175`, `src/features/company-story/Quality.tsx:45–49,83–87,139–140`.

The DQ-07 explanation says revenue differs from both adjacent years, but its source evidence includes only S1239. To verify the claim, open Data quality → Unusual reported magnitude → Source evidence. The user must navigate elsewhere to inspect S1204 and S1266. DQ-04 already supplies adjacent context.

**Correction:** Include the two neighboring Accounts records in the DQ-07 evidence display, clearly distinguishing the flagged record from comparison context. The displayed values and source data need no correction.

### Low — monetary precision is bounded only by finite floating-point range

**Location:** `src/data/schema.ts:4,68–70`, `src/lib/financials.ts:11–15`.

Synthetic `precision` in `.visual-check/probe.mjs` demonstrates that 9007199254740992 and 9007199254740993 are indistinguishable as JavaScript numbers. Conversion also produces 112459999.99999999 INR for the supplied 1124.6 lakh. Display rounding is correct for the supplied figures, and no material error was found here. Very large or higher-precision amounts can silently lose precision.

**Correction:** Define supported monetary precision and magnitude at ingestion, reject values outside it, and use integer minor units or decimal arithmetic if broader financial use is intended. Avoid introducing a decimal dependency solely for this small fixture.

## 4. Independent verification

| Check | Result |
|---|---|
| SHA-256 of root and public source | Both match `ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c` |
| `python scripts/verify_data.py public/data/filings.json` | Passed |
| Independent Decimal recalculation | All eight amounts, margins and eligible YoY rates reconciled |
| `npm run typecheck` | Passed |
| `npm test` | 74 passed across 4 files |
| `npm run build` | Passed, production output served and inspected |
| `npm audit --omit=dev --json` | No known production dependency vulnerabilities reported at review time |
| `npm run test:e2e` | 19 passed in Chromium |
| Axe checks | Passed for profile and expanded mobile evidence, WCAG A/AA tags configured in tests |
| Production responsive checks | Chromium 360, 390, 768, 1024, 1440 px, no document overflow or console/page errors |
| Cross-browser smoke checks | Firefox and WebKit at 390 and 1440 px, no document overflow or console/page errors |
| Navigation | All four sections reached with headings below sticky header and correct active link in tested browsers |

The suite checks specific values, nulls, evidence and interactions. Its 74 tests include parameterized cases. The browser accessibility scan is automated and does not establish full WCAG conformance. Cross-browser checks were smoke checks, not the entire Playwright suite.

Additional Chromium probes in `.visual-check/state-probe.mjs` covered malformed JSON, all-invalid filings and zero/negative amounts at 360 px. They rendered without page errors or document overflow. The all-invalid case shows unavailable metrics and review findings.

Production screenshots and supplemental probes are in `.visual-check/review/`, `.visual-check/probe.mjs` and `.visual-check/loss-probe.mjs`. Reproduce screenshots with `node .visual-check/review.mjs` while `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4180 --strictPort` is running. Screenshots include desktop, tablet and mobile overview, financials, journey and quality sections.

## 5. Financial accuracy

Amounts below are INR lakh. Margins are reported profit divided by revenue. YoY uses consecutive years with a positive prior revenue base and excludes the flagged year and its successor.

| FY | Source | Revenue | Profit | Margin | Safe revenue YoY |
|---|---|---:|---:|---:|---:|
| 2016–17 | S1014 | 18.40 | −3.10 | −16.85% | — |
| 2017–18 | S1042 | 96.40 | 4.10 | 4.25% | 423.91% |
| 2018–19 | S1081 | 214.70 | 18.20 | 8.48% | 122.72% |
| 2019–20 | S1129 | 198.30 | −22.60 | −11.40% | −7.64% |
| 2020–21 | Missing | — | — | — | — |
| 2021–22 | S1171 | 412.90 | 29.80 | 7.22% | — |
| 2022–23 | S1204 | 638.00 | 54.00 | 8.46% | 54.52% |
| 2023–24 | S1239 | 8.91 | 0.77 | 8.64% | Withheld |
| 2024–25 | S1266 | 1,124.60 | 102.30 | 9.10% | Withheld |

S1014 is in rupees, divided by 100,000. S1204 is in crores, multiplied by 100 to obtain lakh. The source contains 19 rows, 18 IDs, 10 raw Accounts rows and eight primary periods. S1081 rows 7 and 8 normalize to the same date and retain both references. S1171 explicitly revises S1166, increasing revenue by 10.0 lakh and reducing profit by 1.7 lakh. S1166 remains superseded evidence.

### Approved quality policies

| Policy | Observed result |
|---|---|
| DQ-01 | Stated units converted, raw amounts and units retained. |
| DQ-02 | ISO and day/month/year dates strictly parsed, original strings retained. |
| DQ-03 | S1081 counted once, both rows accessible. Conflicting IDs quarantined in synthetic tests. |
| DQ-04 | FY 2020–21 is unavailable, with no zero fill or cross-gap YoY. |
| DQ-05 | S1171 selected, S1166 retained. Unmarked or non-later revisions remain ambiguous in tests. |
| DQ-06 | S1190 repayment on 30 June 2019 precedes S1102 registration on 20 January 2020. Same lender and INR 12,000,000 trigger a possible conflict. No loan identity or outstanding debt is asserted. |
| DQ-07 | S1239 remains 8.91 / 0.77 lakh with visible review labels. Adjacent comparisons are withheld. The true magnitude is unknown. |
| DQ-08 | Corporate events sort by filing date and Accounts by FY, with original row positions retained. |
| DQ-09 | Shareholder counts are shown only for reported FYs. Null FYs on dated events are accepted. No current ownership or filing violation is inferred. |

The as-reported adjacent revenue arithmetic is −98.60% and +12,521.77%. These are unreliable performance comparisons and are correctly absent from headline narratives. The application does not assume a crore correction. No unsupported causal explanation was found in the supplied story.

## 6. Architecture and UI assessment

`src/data/` validates and resolves evidence, `src/lib/` calculates metrics and narrative, and `src/features/company-story/` presents the results. Strict TypeScript and Zod support the boundary. Invalid individual filings are quarantined, ambiguous years remain unavailable, and no backend or runtime AI is needed. The rules are inspectable and suitable for a live interview. Static quality explanations are keyed to issue codes, while financial amounts and milestones are derived. The magnitude heuristic and floating-point limits warrant the targeted changes above.

Desktop uses a clear overview, coordinated separate-scale charts and side-by-side financial and corporate panels. Tablet and mobile stack the panels. The overview communicates losses, recovery, latest highs and the two financial limitations within a short reading path. Mobile chart labels are staggered, with complete values available in the table. The small review-year bars reflect the actual scale. Tested navigation left section headings visible below the sticky header. Native disclosures and chart keyboard navigation worked in the tested Chromium workflows.

## 7. FileSure evaluation criteria

| Category | Evidence and limits |
|---|---|
| AI steering — 35% | Cannot assess the complete process from the repository. Reports describe corrections, but genuine complete chat exports and share links were not available for independent verification. |
| System architecture — 20% | Strong separation of ingestion, calculations and presentation. Deterministic rules are explainable, with the generalization limitations documented above. |
| Functionality — 20% | Core story, evidence, warnings, responsive interactions and error states verified. Synthetic edge cases reveal the two medium findings. |
| Presentation — 15% | The application presents a coherent business story with traceable figures. The demonstration video was unavailable, so narration and delivery cannot be assessed. |
| Design — 10% | Consistent typography, spacing, hierarchy and responsive layout. Automated accessibility and representative browser checks passed. |

No numerical scores are assigned. Official assignment page access returned HTTP 401, so the authoritative local specification and approved policies governed this review.

## 8. Unresolved limitations

- The actual magnitude of S1239 and the relationship between the loan records cannot be established from the supplied filings.
- No full manual screen-reader audit or user comprehension study was performed. The one-minute comprehension judgment is a reviewer assessment.
- No public URL, public repository, genuine AI chat exports or demonstration video were verified. The local working tree contains untracked files and no submission was made.
- Browser smoke tests do not establish full cross-browser behavioral parity.

## 9. Prioritized deployment-readiness checklist

1. Correct the two narrative/anomaly edge cases and add focused regression tests. Keep the original dataset unchanged.
2. Add adjacent evidence to DQ-07 and document supported monetary precision.
3. Repeat type checking, unit tests, production build, Python audit and browser tests after corrections.
4. Verify a signed-out public build, public repository, genuine AI exports and share links when separately authorized. Verify the naturally narrated demo and submission requirements against the official page when accessible.
5. Obtain submission approval before any one-time submission.

**Review boundary** — No application source, original data or commits were changed. The production build and ignored test artifacts were generated for verification. No deployment or submission was performed.
