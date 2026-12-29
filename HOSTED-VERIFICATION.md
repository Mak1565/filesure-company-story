# Hosted backend verification

Verified on 29 December 2026 for `feature/versioned-filings`. The
[protected preview](https://filesure-company-story-git-feature-versioned-filings-mak-8175.vercel.app/)
uses a separate Supabase development database. The
[tested deployment](https://filesure-company-story-4jws1m4mw-mak-8175.vercel.app/)
ran application commit `7cd74a4`. Production remains the original static
assessment on `main` at `5617d03`.

**Final published state — revision 3.** The reader and the Vercel API
returned the same 3,164 bytes as both original files. SHA-256 was
`ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`.
The hosted migration and initial seed were already complete when work resumed.
Neither was repeated.

## Publication and restoration

| Revision | Source | Latest revenue / profit in INR lakh | Margin | Warnings |
| --- | --- | --- | --- | --- |
| 1 | Original assessment | 1,124.6 / 102.3 | 9.1% | 3 |
| 2 | Temporary synthetic test | 1,200 / 144 | 12% | 2 |
| 3 | Exact original bytes restored | 1,124.6 / 102.3 | 9.1% | 3 |

The local publisher used expected revisions 1 and 2 in sequence. Revision 2
retained the 19 supplied rows and appended two clearly identified test filings
with later dates and explicit `Revised` notes. The FY 2023–24 test account
used 720 / 68 lakh, which removed the magnitude warning for that snapshot.
These invented test values have no standing as corrected source data.
The reader and preview API verified the test digest
`70b20ad6c4f6dfe16251e8a358fff2e0e97e43313dfd4ef8729fd061a52ef985`.
Restoration required a matching test revision and exact test bytes. It
appended revision 3 without editing or deleting earlier publications.
The restricted reader can verify only the current view. No administrator
credentials were used to enumerate history.

The restored data retains the FY 2020–21 gap, possible loan chronology
conflict and unusual FY 2023–24 amounts of 8.91 / 0.77 lakh. The affected
growth comparisons remain unavailable. [Data quality](./DATA-QUALITY.md)
and [the project specification](./PROJECT_SPEC.md) define the assessment
semantics. The optional backend is confined to the feature branch.

## Verification evidence

- **Access controls.** Anonymous GET and POST reached Vercel's sign-in gate
  (302). Using the authenticated CLI to pass only that gate, GET returned
  200, a matching conditional request returned 304 with the same ETag,
  and POST, PUT, PATCH and DELETE returned 405 with `Allow: GET`. The
  database remained at revision 1 throughout the write-rejection checks.
- **Database permissions.** Neither restricted role had direct table access.
  Reader publication and deletion attempts and publisher view reads and
  direct updates failed with SQLSTATE `42501`. The denial checks used
  rollback and nonmatching predicates. Database privilege checks confirmed
  that `anon` and `authenticated` lacked schema usage and function execution.
- **Secrets and TLS.** The only project variable listed was a hidden
  `FILESURE_READER_URL` secret scoped to Preview and this branch. The
  publisher stayed in local Windows-protected storage and was passed only
  to local publication processes. Node verifies the certificate chain and
  hostname using the public Supabase root on shared poolers. The browser
  asset check found no connection URI, database variable names or certificate
  material. See [setup and CA rotation](./BACKEND-REPORT.md).
- **Browser synchronization.** A temporary Chromium test relayed deployed
  assets and API responses through the authenticated Vercel CLI. The first
  live conditional poll returned revision 2 with its expected digest, but
  the test timed out waiting to confirm the screen. The restoration guard
  immediately restored the original. The timeout's cause was not established.
- **Recovery.** To avoid another publication, the follow-up test replayed
  revision 1 and 2 bytes with test response metadata and advanced the browser
  clock for the first update. Metrics, both charts, the financial table and
  warning count updated while the table stayed open. An injected HTTP 503
  retained revision 2 with a sync warning. At 360 px a new load during the
  failure showed the labelled original fallback and static source link.
  Reconnect restored the replayed publication. The next natural conditional
  poll fetched **live revision 3** in 63 seconds and restored the figures,
  both charts, source link and three warnings without reloading. No runtime
  errors or horizontal overflow were observed in that run.
- **Local regression.** TypeScript and production build passed, Vitest passed
  107 tests, and Playwright passed 24 including two accessibility checks.
  The sandbox could not locate the existing browser. The suite passed after
  stopping its leftover test server and using the installed browser.
  The independent Python audit confirmed 19 rows, 18 unique IDs and eight
  primary accounts. Both original file hashes matched.

## Scope and limitations

The preview requires authorized Vercel access. The public static site and its
deployment settings were left unchanged. API failure was simulated in the
test client without interrupting Supabase. The initial live 1-to-2 screen
transition remains unconfirmed end to end. The reverse transition was
verified against the hosted API. These checks do not cover sustained load,
provider outages or a production database rollout.
