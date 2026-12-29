# Hosted Gemini verification

29 December 2026 · `feature/versioned-filings` · `23b94cdf068923bf1607d28b9786befe70fe7d9f`

**Approved for restricted preview testing. Keep public AI disabled.**
The [isolated preview](https://filesure-company-story-m4mx4uask-mak-8175.vercel.app)
redeployed successfully. An anonymous assistant request returned 302. An
authorized GET reported enabled. All six variables were hidden and scoped to
this preview branch. Neither the publisher nor the database administrator was
configured on Vercel. Production remained on its previous deployment and
remote main stayed at `5617d03`.

## Genuine inference and synchronized data

Four successful questions used the deployed Gemini endpoint. Each successful
answer requires at least one validated read tool and a subsequent explanation
selection. No model mock or alternative provider runs on the preview. Exact
provider request and token counts were not collected.

| Revision | Observed result |
| --- | --- |
| 3 | Latest metrics returned revenue INR 1,124.6 lakh, reported profit INR 102.3 lakh and 9.1% margin with S1266. |
| 3 | DQ-07 returned the flagged INR 8.91 and 0.77 lakh amounts, withheld adjacent growth, and cited S1204, S1239 and S1266. |
| 4 → 5 | The first harness interpreted a successful publisher exit code as failure. Its cleanup restored the original. Both publications were retained. |
| 5 → 6 | Chromium picked up the temporary revision without reload. The panel showed revenue INR 1,250 lakh and cited TEST6001. The deployed answer included INR 125 lakh profit and 10% margin. |
| 6 → 7 | The database and preview API returned the original bytes again. A stale request returned 409. A fresh Gemini answer returned S1266 and the original amounts and margin. An unchanged conditional GET returned 304. |

The synthetic revised filings in 4 and 6 are test history only. Local publishing
checked the expected revision before writing. The reader verified the exact
test bytes before restoration. Revision 7 matches the original SHA-256
`ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`.

Chromium used the built client with a temporary authenticated CLI relay for
live protected API calls. Its clock advanced through polling intervals.
The served JS matched the local bundle byte for byte. The relay lost its
browser pipe while returning the final assistant status after fetching revision
7. The last browser assertion sequence has no recorded completion. Restoration
was independently confirmed by the reader, API and live answer. Local browser
tests cover clearing old answers on revision change.

## Limits and regressions

- Three reservations from one client in a fixed minute were followed by HTTP
  429. The stale request counted. No model calls were needed for stale requests.
- In a hosted transaction the restricted meter rejected a requested cap of
  21. With three slots already used, 17 distinct client reservations succeeded
  at cap 20 and four more were rejected. The test rolled back all temporary
  reservations. The preview and live questions share the same UTC allowance.
- TypeScript, production bundle build, independent source audit, 153 Vitest
  tests and 31 Playwright tests passed. The served JS scan found no provider
  key markers, database URLs or server credential names. Provider exhaustion
  was tested with mocked 429 responses. Google quotas were not deliberately
  exhausted.

## Release decision

[Google's terms](https://ai.google.dev/gemini-api/terms) restrict use to
professional or business purposes and prohibit clients directed to or likely
to be accessed by minors. Serving users in the EEA, UK or Switzerland requires
paid services. Unpaid submissions can be reviewed and used to improve products.
Only eligible adult testers in [supported regions](https://ai.google.dev/gemini-api/docs/available-regions)
outside those territories should access this protected preview. Keep questions
free of sensitive, confidential and personal data.

An unrestricted public site cannot establish these conditions. Production
activation is blocked in code and should stay blocked. The static assessment
can remain public without Gemini. No billing activation, credits, upgrades
or paid fallback were used. The operator confirmed the dedicated unbilled
project at setup. Billing status cannot be verified from the key alone.
[Free pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite)
and [project limits](https://ai.google.dev/gemini-api/docs/rate-limits) can
change. The 20-question ceiling does not guarantee 20 completed answers.
