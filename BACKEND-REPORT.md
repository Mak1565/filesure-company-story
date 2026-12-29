# Versioned filings backend

The local branch `feature/versioned-filings` starts at `5617d03`, the verified
static assessment on `main`. The optional backend runs only in an isolated
Supabase project and protected Vercel preview. The public production site
remains static. See [hosted verification](./HOSTED-VERIFICATION.md) for results.

## What changes for a visitor

The public page needs no login. Its status line identifies the revision and
UTC publication time. A visible page checks for changes 60 seconds after the
last request finishes. Returning to the tab or coming back online also triggers
a check. Only one check runs at a time. Each fetch has an eight-second timeout.

| Situation | What the visitor sees |
| --- | --- |
| First request | Loading status |
| New, validated revision | Updated metrics, charts, journey, findings and source together |
| No change | Existing data and open disclosures stay in place |
| First request fails | Explicitly labelled original assessment data from `/data/filings.json` |
| Refresh fails | Last verified revision remains visible with a warning and automatic retry |
| Both sources fail | Error and retry button, with continued checks while visible |

The current snapshot lives in tab memory. A reload during an outage may show
the original baseline. The source link for a published revision uses the exact
displayed JSON in a browser Blob, so later publications cannot change its evidence.

## Architecture and security

1. **Publication.** A trusted operator supplies a complete UTF-8 JSON snapshot
   and the revision they reviewed to [the CLI](./scripts/publish.ts). For a
   filing revision, include earlier evidence and a new filing ID with a later
   date and the explicit `Revised` note. The existing selection rules still
   apply. Publications reject empty snapshots, rejected records, conflicting
   IDs and ambiguous account choices. Missing years and review warnings remain
   visible. No amounts are corrected.
2. **Storage.** The [migration](./supabase/migrations/20261229000100_filings.sql)
   stores one complete source per revision. Text preserves original number
   tokens, evidence order and whitespace. PostgreSQL checks the digest and
   pins revision 1 to the original SHA-256. A table lock serializes publishers,
   rejects a stale expected revision and allows ordinary reads to continue.
   Repeating the current bytes at the correct revision is a no-op.
3. **Authorization.** The private schema has no public access. Row-level
   security is enabled on the underlying table with no application policies.
   Neither login has table access. The reader can select only the latest view.
   The publisher can execute only the append function in that schema. Its
   definer rights are limited to a fixed operation with an empty search path.
   Keep the schema out of Supabase's exposed schemas. A database owner remains
   an administrator and can change the schema.
4. **Delivery.** The [Vercel Function](./api/filings.ts) uses `pg` with
   certificate verification outside loopback, at most two pool connections
   per instance, a three-second connection timeout and a four-second query
   timeout. Database errors produce a generic response. No public write
   endpoint or Supabase service key is needed.
5. **Validation.** The CLI, API and browser share
   [publication validation](./src/data/publication.ts) and the original
   [ingestion logic](./src/data/ingest.ts). The browser reuses the existing
   [financial calculations](./src/lib/financials.ts). The build checks both
   committed baseline files. The static fallback trusts the deployed
   same-origin asset and runs the original ingestion checks on it.

### Public API

`GET /api/filings` returns the exact JSON document, with revision information
in `X-Filings-Revision`, `X-Filings-Published-At`, `X-Filings-SHA256` and
`ETag`. Send the ETag in `If-None-Match` on the next request. A match returns
HTTP 304 without transferring the snapshot from PostgreSQL or to the browser.
Other methods receive 405. No publication, bad data or a database failure
returns 503. Responses use `Cache-Control: no-store`. A local Vite server
without reader configuration returns 204 for the static preview.

## Separate account setup

These steps are for a new isolated development project. The existing preview
already has the migration and baseline. Do not rerun setup on it.

1. Choose an authorized development Supabase project. Check the plan before
   provisioning anything. Run the migration once through the SQL editor as
   the database owner. It creates two roles without passwords. Existing roles
   or an existing `filesure` schema cause the transaction to fail safely.
2. Set separate randomly generated login passwords using an administrator's
   secure PostgreSQL session. With `psql`, use the interactive commands
   `\password filesure_reader` and `\password filesure_publisher`. Keep
   passwords out of SQL history, shell arguments, chat and source control.
3. From **Connect** in Supabase, take the shared transaction pooler's host
   and project reference. Use port 6543, percent-encode password characters,
   and omit query parameters. Use separate connection strings in the format
   `postgresql://ROLE.PROJECT_REF:ENCODED_PASSWORD@POOLER_HOST:6543/postgres`.
   The driver uses unnamed queries. Keep TLS certificate checks enabled.
   See [Supabase connection modes](https://supabase.com/docs/guides/database/connecting-to-postgres)
   and [database roles](https://supabase.com/docs/guides/database/postgres/roles).
   The [server CA module](./server/supabase-ca.ts) contains only the public
   Supabase Root 2021 CA. Node uses it for shared pooler hosts and retains
   certificate and hostname verification. Other remote hosts use Node's normal
   trust store. For rotation, obtain the new root from
   [Database Settings](https://supabase.com/docs/guides/platform/ssl-enforcement),
   independently verify the DER SHA-256 and update the public certificate
   and fingerprint test together. Recheck both restricted connections.
   Never disable verification or trust a certificate supplied by the peer.
4. Inject the following variables into the indicated server processes through
   a secret manager or a masked prompt. Use no `VITE_` prefixes. No client
   environment variables are needed.

| Variable | Role | Scope |
| --- | --- | --- |
| `FILESURE_READER_URL` | `filesure_reader` | Local Vite server or a separately authorized Vercel preview function |
| `FILESURE_PUBLISHER_URL` | `filesure_publisher` | Trusted publication command only, never Vercel or the browser |
| `FILESURE_TEST_ADMIN_URL` | Disposable local administrator | Optional PostgreSQL integration test only |

### Initialize and update

Use Node.js 24 and `npm ci`. In PowerShell 7, seed an **empty development
database** from a trusted operator session. The expected revision is zero.

```powershell
$env:FILESURE_PUBLISHER_URL = Read-Host 'Publisher connection string' -MaskInput
try { npm run filings:publish -- filings.json 0 }
finally { Remove-Item Env:FILESURE_PUBLISHER_URL }
```

In a separate server session, start the local app. The adapter uses the
same GET handler as the [Vercel Web handler](https://vercel.com/docs/functions/functions-api-reference).

```powershell
$env:FILESURE_READER_URL = Read-Host 'Reader connection string' -MaskInput
try { npm run dev }
finally { Remove-Item Env:FILESURE_READER_URL }
```

Open the URL printed by Vite. Verify revision 1 and inspect the headers with
`curl.exe -i http://localhost:5173/api/filings` if Vite uses its default port.
For later updates, review the complete snapshot for sensitive fields, keep
it outside the repository and replace the seed command inside the publisher
session with, for example, `npm run filings:publish -- ../approved.json 1`.
Use the actual current revision as the last argument. A stale write requires
reviewing and reconciling the new snapshot first. After an uncertain network
outcome, check the current revision and digest before retrying.

To restore an earlier dataset, publish its reviewed bytes as a **new**
revision. The supplied baseline is always available in `filings.json`.
Historical snapshots remain in the database. The public API serves only
the latest one.

The Vercel reader secret is scoped to Preview on `feature/versioned-filings`.
Keep the publisher off Vercel and leave production settings unchanged.

## Local verification

| Check | Observed result |
| --- | --- |
| Clean install and build | `npm ci`, TypeScript and Vite passed. npm reported zero vulnerabilities at installation |
| Vitest | 107 passed in 6 files, including the original 88 |
| Playwright | 24 passed, including the original 20 and both automated accessibility checks |
| PostgreSQL 17.12 | Verified grants, baseline enforcement, invalid and unchanged updates, stale writes, simultaneous publishers and restoration |
| Live local integration | CLI → PostgreSQL → function through Vite → Chromium, Firefox and WebKit. Conditional requests and automatic updates passed with the browser clock advanced |
| Exposure checks | Test environment values and server variable names were absent from the built client. POST returned 405. Missing configuration in the standalone handler returned 503 |
| Integrity | Both source copies matched. The build rejected a changed baseline in an isolated copy |
| Independent Python audit | Passed for 19 rows, 18 unique IDs and 8 primary financial accounts |

The baseline SHA-256 is
`ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`.
FY 2024–25 still reports INR 1,124.6 lakh revenue, INR 102.3 lakh profit
and a 9.1% displayed margin. FY 2020–21 stays missing. The unchanged FY 2023–24
amounts remain flagged and the affected comparisons are withheld.

An additional Node ESM compilation caught missing file extensions in two
type-only imports. Both were corrected. The standalone function then compiled,
loaded under Node 24 and returned the expected generic 503 without credentials.

Run the [README checks](./README.md#verification) for normal regression testing.
For `npm run test:postgres`, use a fresh, disposable local PostgreSQL cluster,
with privileges to create roles and a schema. Set `FILESURE_TEST_ADMIN_URL`
only in that test session, with host `127.0.0.1` and no URL query parameters.
The test applies the migration and removes its own schema and login roles.
Never target a forwarded port or a shared database. The separate three-browser
check used a temporary local harness and a synthetic later filing. No test
filings were published externally during those local checks. The separate
hosted preview test and restoration are recorded in the hosted report.

## Remaining limitations

- This is a single-company snapshot history, limited to 2 MiB per publication.
  Every field in the current file is public, including unknown raw fields.
  A publisher with direct database credentials is trusted. Bypassing the CLI
  bypasses its domain checks. The API rejects invalid snapshots on read.
- Polling adds a delay and one request per active tab per interval. Sustained
  load, hosted costs and provider limits remain unmeasured.
- The hosted tests cover the protected preview. They do not establish public
  access to the dynamic backend or production readiness under sustained load.
  Browser viewport checks do not cover every physical device.
