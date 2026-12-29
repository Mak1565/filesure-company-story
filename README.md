# FileSure company intelligence

A responsive, source-backed financial story for the fictional Tarangini Packaging Private Limited. The application presents reported accounts, corporate filings and the evidence behind data-quality findings.

**[Public assessment](https://filesure-company-story-eta.vercel.app/)** — No login is required.
The public site uses the latest validated Supabase publication via a read-only
Vercel Function. Visible tabs check for updates every minute and on reconnect.
An initial outage shows the labelled original dataset. Later outages retain
the last verified snapshot. The [original deployment report](./DEPLOYMENT-REPORT.md)
documents the earlier static release.
The [backend deployment report](./PRODUCTION-VERIFICATION.md) records the
earlier dashboard-only release.

**Ask filings** — Open the [public site](https://filesure-company-story-eta.vercel.app/)
and select **Ask filings**. No Vercel account is needed. Access requires a
supported network location and confirmation of adult professional use and
privacy conditions. Try “What are the latest reported revenue, profit and margin?”
The [feature preview](https://filesure-company-story-git-feature-versioned-filings-mak-8175.vercel.app/)
still requires sign-in. See [final verification](./FINAL-VERIFICATION.md) for
release checks and rollback instructions.

See the [backend setup
report](./BACKEND-REPORT.md) for provisioning, safe publication, local testing
and limitations. The [hosted verification report](./HOSTED-VERIFICATION.md)
covers initial testing before the database became the public source.

**Optional financial assistant** — **Ask filings** uses six read-only tools and
Gemini 3.5 Flash-Lite on a dedicated unbilled project. Unconfigured installations
default to disabled. The dashboard works independently of assistant availability.
Greetings, unrelated requests and evidence limits appear as ordinary chat replies.
The shared daily ceiling is 20 questions. Provider
limits may reduce availability. See the [assistant report](./ASSISTANT-REPORT.md)
for privacy and eligibility restrictions, setup, citations and verification.

## Local development

Use Node.js 24 and npm. Python 3 is needed for the independent audit.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The default is `http://localhost:5173`.
Without database configuration, the page identifies the original assessment
data as a static fallback. To read published snapshots, supply
`FILESURE_READER_URL` to the server process before starting Vite. The browser
requires no login or database credentials.

## Verification

```sh
npm run typecheck
npm test
npm run build
python scripts/verify_data.py public/data/filings.json
npx playwright install chromium
npm run test:e2e
```

On Windows, `py -3` can replace `python` when the launcher is configured. The audit uses assertions and should run without `-O`. Browser tests build and serve the production bundle on port 4173.
Keep that port free. Browser tests isolate the local server from any configured
database. The optional `npm run test:postgres` integration check requires a
disposable local PostgreSQL cluster as described in the backend report.
It also exercises the optional quota and assistant endpoint with a mocked
model provider. Automated tests require no AI account or key.

With the development server running, capture responsive screenshots and check console errors, chart rendering and page overflow with the following command.

```sh
node scripts/visual-check.mjs
```

Screenshots are written to the ignored `.visual-check/` folder. A different server URL can be passed as the first argument.

For the cross-browser smoke check, install the additional browsers and run
the check with the development server running.

```sh
npx playwright install firefox webkit
node scripts/cross-browser-check.mjs
```

## Structure

```text
PROJECT_SPEC.md                  Approved requirements
DATA-QUALITY.md                  Source findings and handling policies
filings.json                     Original supplied source
public/data/filings.json         Byte-identical application source
verify_data.py                   Original independent audit
scripts/verify_data.py           Independent audit copy
scripts/visual-check.mjs         Responsive browser inspection
src/data/                        Validation, normalization and findings
src/data/sync.ts                 Conditional polling and fallback
api/filings.ts                   Public GET /api/filings
server/                          Database access and publication
scripts/publish.ts               Authorized snapshot publisher
supabase/migrations/             Private schema and role permissions
src/lib/                         Financial calculations and formatting
src/features/company-story/      Overview, charts, journey and evidence
src/main.tsx                     Source loading and application shell
src/style.css                    Responsive visual system
tests/unit/                      Source regressions and synthetic cases
tests/e2e/                       Browser and accessibility checks
tests/integration/               Local PostgreSQL security and revision checks
ai-chats/                        Placeholder for genuine conversation exports
vercel.json                      Vite build settings
```

## Architecture

The ingestion layer validates each form with Zod and retains original source rows. Dates and INR amounts are normalized before account selection. Equivalent same-ID rows share evidence, conflicting IDs are excluded, and explicitly revised later accounts supersede earlier filings. Missing, invalid and ambiguous years remain distinct.

Financial functions derive reported amounts, margins, consecutive-year revenue growth, signed profit changes and deterministic insights. The story's numeric `profit` is separate from `profitComparison`. Presentation consumes these results directly. Recharts renders separate revenue and profit scales, with a financial table and expandable raw evidence available as alternatives.

The supplied source hash is `ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`. FY 2020-21 is missing. FY 2023-24 is shown as reported and flagged for review. Comparisons involving that year are withheld, including the latest FY 2024-25 growth rate. No correction is assumed. Apparently matching loan records retain their dates and a chronology warning without asserting loan identity.

The magnitude detector groups positive reported revenues into levels separated by tenfold changes between available observations. It flags bounded unusual runs, isolated endpoints and the start of abrupt sustained changes for review. It also reviews negative revenue and certain zero-revenue observations in context. Missing years may separate observations used for this review signal. Growth calculations still require consecutive, unflagged accounts. The heuristic can flag genuine changes and miss gradual or complex anomalies. It never corrects values.

Monetary inputs support up to INR 1 trillion in absolute value and one paise precision after unit conversion. Conversion and profit differences use integer paise. Reported lakh values are displayed with up to seven decimal places. Ratios use floating-point arithmetic and are rounded for display. JSON ingestion rejects numeric tokens whose decimal value would change during parsing. Callers supplying JavaScript numbers directly must preserve their original precision before calling ingestion.

Input size and FY range are bounded in the data layer, and long evidence and filing lists are progressively disclosed.

## Independent review

Run the verification commands above, then open the local application. Inspect the five viewport widths used by the browser tests. Check the financial table for the missing year, signed losses and unavailable comparisons. Open the duplicate and revision evidence, the loan warning and the flagged-year finding. Compare the displayed values and raw rows with `DATA-QUALITY.md`.

See [FRONTEND-REPORT.md](./FRONTEND-REPORT.md) for frontend decisions and verification. The earlier [IMPLEMENTATION-REPORT.md](./IMPLEMENTATION-REPORT.md) records the foundation stage.

The latest storytelling and navigation changes are documented in [REFINEMENT-REPORT.md](./REFINEMENT-REPORT.md).

The independent-review corrections and final verification results are documented in [FINAL-VERIFICATION.md](./FINAL-VERIFICATION.md).

The source is published in the [GitHub repository](https://github.com/Mak1565/filesure-company-story).

## Runtime configuration

The application builds to `dist/` with `npm run build`. Run `npm run preview`
to serve that bundle with the local API adapter. Only the server reads the
database. A static-only host can display the bundled baseline, while dynamic
updates require the function in `api/filings.ts` and the migrated database.

The dashboard requires only the `FILESURE_READER_URL` server secret.
Assistant secrets are separate and must be scoped to each authorized environment.
The protected preview and production read the same publication. Any publication
is public, so use a separate database for future test revisions.
Keep the publisher credential in the trusted operator
environment. All published fields, including original evidence, are public.
