# FileSure — Data quality and investigation

**Status:** Stage 2 complete. Source-verified findings and all nine handling policies DQ-01 through DQ-09 approved by Headquarters on 2026-12-28; authoritative for implementation.  
**Investigation date:** 2026-12-28 (IST)  
**Source:** https://careers.filesure.in/public/data/filings.json  
**Source snapshot:** 3,164 bytes; SHA-256 `ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`  
**Reproduction:** Place the unchanged snapshot at `public/data/filings.json` and run `python3 scripts/verify_data.py public/data/filings.json`. The audit asserts the snapshot hash, counts, deduplication, revision choice, missing year, normalized amounts, and loan date conflict. It is a source-specific audit, not production code.

## 1. Dataset structure and coverage

The root object contains `note` (explicitly fictional company and figures), `company` (Tarangini Packaging Private Limited), and `filings` (array). There are 19 raw records, 18 unique IDs, 10 raw Accounts records, 9 distinct Accounts records after semantic deduplication, and 8 primary Accounts records after revision selection. There are 9 non-Accounts records: 3 Annual returns and 1 each of Incorporation, Share allotment, Loan registered, Loan repaid, Director left, Director joined. Coverage is FY 2016-17 through 2024-25 with FY 2020-21 absent. Filing dates span 2016-07-11 through 2025-10-30.

All 19 records contain these common fields:

| Field | Observed meaning and values |
|---|---|
| id | Filing identifier, string; one duplicate ID present |
| form | Filing type, string; 8 types listed above |
| filed | Filing date, string; ISO YYYY-MM-DD or DD/MM/YYYY |
| financial_year | FY string YYYY-YY on 13 records; null on 6 event filings |

Type-specific fields (all observed monetary and count fields are finite JSON numbers):

| Form | Fields |
|---|---|
| Incorporation | directors: string array; capital_inr: INR rupees |
| Accounts | unit: rupees, lakhs or crores; revenue and profit in that unit; optional note (Revised) |
| Annual return | shareholders: count |
| Share allotment | shares: count; raised_inr: INR rupees |
| Loan registered / repaid | lender: string; amount_inr: INR rupees |
| Director left / joined | name: string |

There is no currency field apart from explicit INR suffixes and INR units. All Accounts records have revenue and profit; no original numeric nulls or zeros were observed. Negative profit is valid. Do not infer balance-sheet values, total debt, legal ownership percentages, current shareholders/directors, audit status, exact profit definition, business causes or statutory filing violations from this limited dataset.

## 2. Primary financial facts

Normalize all financial amounts to INR first, then display in a consistently labelled INR lakh scale (1 lakh = 100,000 INR; 1 crore = 10,000,000 INR = 100 lakhs). Dates and FYs must remain separate.

| FY | Primary source ID | Raw unit | Revenue (INR lakh) | Profit (INR lakh) | Reported profit margin % | Revenue YoY % |
|---|---|---|---:|---:|---:|---:|
| 2016-17 | S1014 | rupees | 18.40 | -3.10 | -16.85 | — |
| 2017-18 | S1042 | lakhs | 96.40 | 4.10 | 4.25 | +423.91 |
| 2018-19 | S1081 (raw rows 7,8) | lakhs | 214.70 | 18.20 | 8.48 | +122.72 |
| 2019-20 | S1129 | lakhs | 198.30 | -22.60 | -11.40 | -7.64 |
| 2020-21 | No Accounts | — | — | — | — | — |
| 2021-22 | S1171 (revised) | lakhs | 412.90 | 29.80 | 7.22 | — |
| 2022-23 | S1204 | crores | 638.00 | 54.00 | 8.46 | +54.52 |
| 2023-24 | S1239 (flagged) | lakhs | 8.91 | 0.77 | 8.64* | -98.60* |
| 2024-25 | S1266 | lakhs | 1124.60 | 102.30 | 9.10 | +12521.77* |

*Arithmetic from as-reported values; the 2023-24 magnitude is suspect. Approved handling: FY 2023-24 and FY 2024-25 year-over-year revenue rates involving S1239 are unavailable in business-performance headlines and narratives. Show the arithmetic only within explicitly caveated data-quality evidence. Apply the same suppression to other misleading comparative growth metrics involving S1239.

No YoY rate across the 2020-21 gap. 2019-20 to 2021-22 is a two-FY comparison, not YoY: revenue rose 108.22%; profit changed by +52.40 lakh, from loss to profit. This is evidence of recovery by FY 2021-22, not evidence of improvement during the missing year.

## 3. Verified anomaly inventory and approved policies (DQ-01 through DQ-09)

Raw row numbers are 1-based indexes in the original `filings` array. Severity labels are internal classifications, not official assessment scores. The handling in every row is approved and binding for implementation.

| ID | Issue | Source evidence | Approved handling |
|---|---|---|---|
| DQ-01 | Mixed units (medium; resolvable) | S1014 (row 2) 1,840,000 / -310,000 rupees; S1042 and most Accounts lakhs; S1204 (row 16) 6.38 / 0.54 crores | Preserve raw amounts/units; multiply to INR; show normalized and raw representations. No silent unit assumptions. |
| DQ-02 | Mixed date formats (low; resolvable) | S1081 row 7: 29/10/2019; row 8: 2019-10-29 | Strictly parse both supported formats to the same ISO date; validate real calendar dates, reject unsupported ones. Preserve both raw date strings. |
| DQ-03 | Semantic duplicate (high; resolvable) | S1081 rows 7 and 8 have identical fields after date normalization (FY 2018-19, 214.7 and 18.2 lakh) | Represent once in primary results; retain both raw rows; report duplicate. Same ID but conflicting data must instead be flagged and not silently deduplicated. |
| DQ-04 | Missing reporting year (high; unresolved) | No FY 2020-21 Accounts, between S1129 FY 2019-20 and S1166/S1171 FY 2021-22 | Explicit gap/nulls; never zero, interpolate or bridge chart gaps as continuous values; disable YoY over a missing baseline. |
| DQ-05 | Revised Accounts (high; resolvable) | S1166 filed 2022-10-27: revenue 402.9, profit 31.5 lakh; S1171 filed 2022-12-15: revenue 412.9, profit 29.8 lakh, note Revised | Select explicitly revised later filing S1171 as primary; show original in evidence as superseded, never sum them. Revised revenue +10.0 lakh, profit -1.7 lakh versus original. For unmarked/conflicting revisions, flag ambiguity instead of arbitrarily choosing latest. |
| DQ-06 | Impossible-looking loan chronology (high; unresolved) | S1190 row 15: Sample Bank loan repaid 2019-06-30, INR 12,000,000. S1102 row 9: same lender and amount registered 2020-01-20 | Show both as recorded and visibly flag repayment before registration for apparently matching lender/amount; no loan ID proves they are the same loan. Do not alter dates, calculate net outstanding debt, infer a valid lifecycle, or claim a definite matched loan. |
| DQ-07 | Suspicious 2023-24 magnitude (high; unresolved) | S1239 row 18: 8.91 / 0.77 lakh; between 638 / 54 and 1124.6 / 102.3 lakh. As-reported revenue changes -98.60% then +12521.77% | Keep stated unit and values (8.91 / 0.77 lakh), visibly label as-reported/anomalous wherever presented, and suppress adjacent headline growth metrics and unqualified narratives. Never assume typo, crores or actual collapse. A hypothetical crore interpretation (891 / 77 lakh) is NOT verified and must not be used in primary data or default UI; omit unless specifically needed as clearly hypothetical evidence. |
| DQ-08 | Unsorted source chronology (medium; resolvable) | S1129 (2021-01-12) precedes S1130/S1131 (2020-12-02) in the array; S1190 dated 2019-06-30 appears after 2022 Accounts. | Stable chronological sort for event timeline; keep raw order/index for audit. Financial charts ordered by financial_year, not filing date. |
| DQ-09 | Sparse ancillary coverage (informational; unresolved) | Annual returns only for FY 2016-17 (2), 2017-18 (2), 2022-23 (5); other years lack returns. Six records have null FY because they are dated corporate events, not FY accounts. | Present reported observations only; never infer values for other FYs or call null FY intrinsically invalid. Distinguish gaps in available records from proven filing noncompliance. |

## 4. Corporate story: observations, not inferred causes

| Filing date | Source | Directly supported facts |
|---|---|---|
| 2016-07-11 | S1001 | Incorporation; Meera Joshi and Arvind Rao listed as directors; capital INR 100,000 (1 lakh). |
| 2017-11-26 | S1015 | Two shareholders reported for FY 2016-17. |
| 2018-11-29 | S1043 | Two shareholders reported for FY 2017-18. |
| 2019-02-15 | S1077 | 15,000 shares allotted; INR 4,500,000 (45 lakh) raised. |
| 2019-06-30 | S1190 | Loan repayment recorded, INR 12,000,000 (1.2 crore), Sample Bank; chronology conflicts with S1102. |
| 2020-01-20 | S1102 | Loan registration recorded, same lender and amount; relationship to S1190 unproven. |
| 2020-12-02 | S1130 / S1131 | Arvind Rao left; Farah Khan joined, on the same recorded date. |
| 2023-11-28 | S1205 | Five shareholders reported for FY 2022-23. |

Financial reporting story (FY order): initial loss; profitability in FY 2017-18; revenue and profit gains in 2018-19; revenue decline and loss in 2019-20; missing 2020-21; restored profitability by 2021-22; growth in 2022-23; ambiguous 2023-24 values; FY 2024-25 has highest as-reported revenue and profit among supplied primary records.

Do not claim the loan, share allotment or director change caused financial outcomes. Do not describe shareholders as current if the latest available return is FY 2022-23. Keep filing date timelines distinct from financial FY narratives.

## 5. Approved metric definitions

- Revenue and profit: selected Accounts record only, normalized by stated unit. Preserve sign and explicit zero. Profit is the reported `profit` field, not labelled net or operating profit without evidence.
- Reported profit margin: profit / revenue × 100 when finite nonzero positive revenue; otherwise null, with reason.
- Revenue YoY: (current revenue − previous revenue) / previous revenue × 100 only if both are valid and FYs consecutive and prior revenue > 0. Withhold comparative rates involving S1239 from performance headlines and narratives; return unavailable with a reason. Flag and disclose arithmetic only in explicitly caveated data-quality evidence. Do not silently compute across gaps.
- Profit change: current minus prior profit, with sign and label; prefer absolute change and loss/profit transition if comparative bases are nonpositive, zero or cross sign. No misleading percentage growth for losses. Suppress misleading comparisons involving S1239 from performance narratives; any numerical comparison in data-quality evidence must be clearly labelled as-reported and suspect.
- Latest snapshot: latest coherent primary FY by FY, not by filing date; do not silently substitute missing values or a previous year for a missing latest result.
- Formatting: use INR and one clearly labelled unit; round only for display; chart data remains numeric or null. Avoid implying precision beyond raw input.
- Source trace: include source filing ID(s), raw record index(es), original date, unit, amounts, normalized amounts, issue IDs and primary/superseded status where relevant.

## 6. Validation and regression test checklist

| Test | Expected behavior |
|---|---|
| Exact fixture hash and counts | 19 raw, 18 unique, 8 primary financial periods; gap FY 2020-21 |
| INR / lakhs / crores | S1014 = 18.4/-3.1 lakh; S1204 = 638/54 lakh |
| Mixed dates | 29/10/2019 and 2019-10-29 both canonical 2019-10-29 |
| Invalid dates | Reject impossible dates, do not roll them over |
| Duplicate equivalence | S1081 once, two source indexes retained |
| Conflicting same ID | Flag conflict; no silent first/last winner |
| Revision | S1171 primary 412.9/29.8; S1166 retained; no summation |
| Ambiguous multiple Accounts | Flag unresolved rather than assume later date is correct |
| Gap | Null data, chart break and no cross-gap YoY |
| Negative profit | Render loss accurately; margin -16.85% and -11.40% for applicable records |
| Suspicious record | S1239 unchanged and visibly marked; FY23-24 and FY24-25 headline YoY unavailable with reason; caveated arithmetic may appear only in data-quality evidence |
| Loan event order | S1190 chronologically precedes S1102; show issue; no invented outstanding balance |
| Blank, malformed or unexpected data | Helpful error/empty states; individually invalid records quarantined when root valid |
| Missing numeric field, string number, unknown unit | Invalid or unavailable; do not coerce or silently default |
| Zero revenue / zero comparison base | Margin/rate unavailable, no division by zero |
| Long text / large fixtures | Safe React text rendering, usable wrapping and scrolling; avoid hard-crash |
| Non-Accounts event with null FY | Accepted when type-specific fields/date valid |
| Charts / formatting | Data-driven values, readable negative values and gap; underlying accessible table |
| Determinism | Repeated run produces the same canonical selections and findings |

## 7. Approved decision register and remaining source limitations

Headquarters explicitly approved the Stage 2 findings and all DQ-01 through DQ-09 policies on 2026-12-28. Stage 2 is complete and Stage 3 implementation is authorized. No further data-policy approval is required to start implementation. Any change to the approved policies must be escalated to Headquarters. The true unit/value for S1239 and whether the loan filings refer to the same loan cannot be resolved from the provided data. Do not claim external confirmation. The official assignment page itself returned HTTP 401 on the direct request during this stage; the Stage 1 planning record is used for assignment requirements, not as a source of financial facts.

No production application changes have been made. A repository was not present in this workspace. Copy this document and its accompanying unchanged source/audit into the shared repository before implementation. Preserve all source evidence and verify the hash again after development.
