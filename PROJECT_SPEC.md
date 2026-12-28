# FileSure — Company Story project specification

**Status:** Stage 1 and Stage 2 complete; product direction, stack, architecture, verified data findings and DQ-01 through DQ-09 handling policies approved by Headquarters on 2026-12-28. Stage 3 authorized; implementation not started in this workspace.  
**Updated:** 2026-12-28 IST

## 1. Objective and scope

Build an original, publicly accessible, responsive company intelligence experience that explains the fictional company's filings as a coherent, evidence-backed business story for chartered accountants, lawyers and business owners. The product should answer: What happened over time, how did the company perform, and how reliable is the available information?

Official assignment URL: https://careers.filesure.in/project  
Dataset URL: https://careers.filesure.in/public/data/filings.json  
Submission deadline per Stage 1 planning: 29 December 2026, 11:59 PM IST. Recheck official page before final submission. Direct page access returned HTTP 401 during Stage 2. Dataset retrieval succeeded.

Mandatory requirements, carried forward from the verified Stage 1 planning record:
- Company history explained year-by-year; revenue and profit changes visualized.
- Investigate deliberately planted dataset problems and explain handling.
- Mobile and desktop responsive design; meaningful empty, incorrect and unusually long input states.
- Intuitive first-time experience, public deployment without authentication.
- Public GitHub repository, full unedited Markdown AI chat exports in ai-chats/, relevant share links (up to 10), and naturally narrated demonstration video (approx. 5 minutes; max 10; screen, face, voice visible). Do not use an AI-generated transcript reconstruction or scripted narration.
- Verify all links signed out before one-time submission.

Evaluation weights from Stage 1: AI steering 35%, architecture 20%, functionality 20%, presentation 15%, design 10%.

## 2. Approved technology and architecture

React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, Zod, Vitest, Playwright, GitHub and Vercel. Use shadcn/ui selectively. No backend, runtime AI API, authentication or database unless new evidence requires it. The 3,164-byte dataset supports this decision.

Single-page original financial storytelling experience; progressively disclose details. Architecture:
1. Unchanged source JSON.
2. Runtime structural and form-specific validation.
3. Deterministic normalization (dates and INR units), duplicate/revision resolution and issue detection with traceability.
4. Independently testable financial metrics and deterministic story derivation.
5. Presentation of company overview, charts, timeline, data quality and accessible evidence.
6. Graceful empty/error states; invalid individual items must not crash valid data.
7. Centralized financial formatting; preserve missing data vs zero.

Never overwrite raw source or embed unverified corrections. Domain logic must remain separate from React components. Keep implementation simple.

Provisional repository layout (adapt only if justified):
- public/data/filings.json — exact supplied source snapshot
- src/data/ — schema, validation, normalization, anomalies
- src/lib/ — financial calculations and formatting
- src/features/company-story/ and src/components/ — display
- tests/unit/ and tests/e2e/ — regression tests
- scripts/verify_data.py — independent source-specific audit
- ai-chats/ — original complete unedited exported chats
- README.md, PROJECT_SPEC.md, DATA-QUALITY.md

## 3. Approved product priorities, refined by verified data

P0: Company overview, revenue & profit visualization, year-by-year story, anomaly identification and explanation, responsive design, invalid/empty/long-input handling.
P1 (where supported): Plain-English deterministic financial insights, metric-level source traceability, accessible financial table, useful FY controls. Traceability is an architectural requirement regardless of optional display controls.
P2: Dark mode, PDF export only if core work and verification complete.
Excluded: AI chatbot, authentication, database, unrelated analytics.

Stage 2 source findings: Tarangini Packaging Private Limited; 19 raw filings, 18 unique IDs, 8 primary financial periods across 9 years (FY 2016-17–2024-25), one missing year, mixed units/date formats, semantic duplicate, explicit revision, unsorted chronology, suspicious reported FY 2023-24 and apparent loan chronology conflict. Dataset note states the company and all figures are made up. See DATA-QUALITY.md for exact evidence, numeric ground truth and provenance.

## 4. Finalized implementation requirements

Implement these requirements according to the approved policies in DATA-QUALITY.md:
- Show latest valid primary FY 2024-25; revenue INR 1,124.6 lakh, reported profit INR 102.3 lakh. Do not display misleading growth comparisons involving flagged 2023-24. FY 2023-24 and FY 2024-25 affected year-over-year growth metrics must be unavailable in headline/UI story; as-reported arithmetic may appear solely in clearly caveated data-quality evidence.
- Show financial charts with a missing FY 2020-21 gap and signed profit/loss; highlight FY 2023-24 as as-reported and suspect without changing the source: revenue 8.91 lakh and profit 0.77 lakh. Display a visible warning wherever these values are presented; do not assume a corrected unit. Never bridge the missing FY with continuous values.
- Include financial FY story plus dated corporate filings/events. Keep filing date and financial year distinct.
- Show S1081 as one primary record with two raw source references. Use S1171 instead of S1166 for 2021-22; retain superseded evidence.
- Expose loan chronology warning without assuming matching loan identity or calculating actual outstanding debt.
- Explain anomaly treatment and unresolved limitations in plain language; provide access to the underlying financial values and filing references.
- Use only the approved calculations defined in DATA-QUALITY.md. Do not call reported profit net profit or infer missing/accounting facts.
- Provide meaningful empty/invalid/long input handling for ingestion/domain and UI; a user-controlled import UI is not required by the current specification. Prioritize robust ingestion and UI error/empty states; only add an import control if justified by the official brief or separately approved.

## 5. Acceptance gates

Financial accuracy: primary values match DATA-QUALITY.md; every material issue has evidence and treatment; no hidden zero fill, unverified correction or misleading comparisons; FYs, units and currencies correctly labelled.

Functionality: P0 deliverables complete; meaningful empty/invalid/long states; all controls work; no uncaught runtime errors on representative workflows.

Design/accessibility: first-time comprehension within 60 seconds (internal target); verify viewport widths 360, 390, 768, 1024 and 1440 px; no unintended horizontal overflow; chart labels, data table/text alternatives, keyboard focus and contrast accessible.

Engineering: TypeScript checking, production build, financial/data validation unit tests and representative Playwright tests pass; README explains setup, data flow, decisions and known limitations.

Submission: signed-out public application and public repo; all genuine, complete AI chat exports plus share links; naturally explained demo showing architecture, data decisions, actual AI steering/corrections if applicable; verify all deliverables before submitting once.

## 6. Decision ownership and cross-workspace handoff

Use PROJECT_SPEC.md and DATA-QUALITY.md as authoritative, version-controlled shared references. Preserve status distinctions: user-approved Stage 1 decisions and Stage 2 policies DQ-01 through DQ-09 are binding; verified source facts are evidence; any remaining source ambiguities are not resolved by approval of their handling. Never reinterpret or override approved policies without Headquarters approval.

Headquarters owns scope/approval; Data Investigation establishes source truth; Product Development implements approved requirements; Independent Review challenges assumptions, tests and reports defects; Headquarters authorizes fixes and submission. Any new decision that changes data semantics or scope must be written and reviewed here before subsequent workspaces depend on it.

Stage 1 complete. Stage 2 complete (findings verified, all nine handling policies explicitly approved by Headquarters). Stage 3 authorized and ready to begin in Codex; implementation not started here. Stage 4 independent review and Stage 5 submission pending.

## 7. Stage 3 Codex development handoff

Repository not present in investigation workspace. These are repository-ready handoff files; install them in the selected Codex repository before writing application code. Do not claim files have been committed remotely yet.

1. Read both authoritative documents first, preserve them at the repository root, and inspect any existing repository contents before scaffolding; do not overwrite unrelated files.
2. Copy the original filings.json byte-for-byte to public/data/filings.json. Copy verify_data.py to scripts/verify_data.py. Confirm source SHA-256 ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c and run the independent audit before implementation. Never modify the source to pass tests.
3. Implement validation, normalization, evidence-preserving duplicate and revision selection, issue detection and financial calculations first, with regression tests from DATA-QUALITY.md. Derive results from the dataset; no hard-coded chart values, timeline text or fabricated financial claims.
4. Implement the P0 company story, financial charts, dated corporate events, data-quality warnings, accessible evidence and error/empty/long-input handling. Prioritize usability and source accuracy over optional features. Use an original, responsive design rather than an imitation of an existing proprietary UI.
5. Run type-check, production build, unit and representative browser tests. Document commands, outcomes, known limitations and any deviations requiring approval. Verify source hash again.
6. Return a development handoff: implemented features, file structure, test summaries, key design/data decisions, unresolved issues, and local preview/deployment status. Preserve actual unedited AI chat exports and links using the real export mechanisms; do not reconstruct them. Do not submit the assessment until independent review and Headquarters approval.
