# Financial assistant implementation report

**Local verification passed on `feature/versioned-filings`. Live AI remains disabled.**
There were no paid API requests, hosted database changes, new services or deployments.
The public assessment on `main` and the previously verified preview are unchanged.
The assistant extends the optional backend only. The financial definitions in
[PROJECT_SPEC.md](./PROJECT_SPEC.md) and [DATA-QUALITY.md](./DATA-QUALITY.md) still apply.

## Asking a question

**Ask filings** opens a dock beside the story on wide screens and a dismissible
dialog on narrower screens. The header shows the active revision. Suggestions,
a text field, pending feedback, rate-limit feedback and expandable source
references are available when configured. Each reference gives the filing
ID, filing date, selection status and one-based original row numbers. The
financial table, charts and original source link remain independent of AI.

Questions stand alone. The panel holds at most six answered questions in memory.
Closing it, changing snapshots or losing synchronization clears the conversation.
Static fallback explains why answers are paused. On a published snapshot with
AI disabled, the panel reports that AI is off. There is no simulated answer mode
in the deployed application.

## Architecture

[The endpoint](./api/assistant.ts) exposes a configuration check via GET and
accepts a single question and snapshot identity via POST. The
[request handler](./server/assistant/handler.ts) validates the request, reserves
capacity and loads the latest view with the existing restricted reader. It
matches revision, publication timestamp and SHA-256, then validates the actual
bytes through `validatePublication`. It rechecks the current publication after
inference. A mismatch returns 409. The browser checks the identity again and
discards late results. A database or verification failure withholds the answer.

The [OpenAI adapter](./server/assistant/agent.ts) uses the
[function calling API](https://developers.openai.com/api/docs/guides/function-calling)
with the pinned GPT-5.4 mini snapshot `gpt-5.4-mini-2026-03-17`, strict schemas,
no parallel calls, no automatic retries and `store: false`. The model selects
one or two read tools and assembles a concise explanation by choosing and
ordering up to five complete statements. It may also decline. Only statements
and citations constructed by the server reach the UI. The model cannot insert
an amount, rewrite a warning or supply a citation. This deliberately limits
free-form phrasing. No vector database, extra SDK or new npm dependency is needed.

| [Tool](./server/assistant/tools.ts) | Verified content |
| --- | --- |
| `metrics` | One FY or latest, reported amounts and margin, missing-year and magnitude caveats |
| `compare` | Two FYs, approved revenue change and signed profit change or why comparisons are withheld |
| `events` | Dated corporate filings by topic and optional filing year, including loan uncertainty |
| `quality` | Warnings or a DQ code, source context for gaps and suspicious observations |
| `evidence` | Filing ID, reporting year or revised accounts, including original and superseded records |
| `history` | The existing deterministic financial overview and latest reported results |

The tools reuse [financial calculations](./src/lib/financials.ts),
[event descriptions](./src/lib/events.ts) and the existing ingestion engine.
The model receives the question, tool definitions and bounded summaries.
It does not receive the raw dataset, free-form filing notes, names from event
records, database access or previous turns. User questions may themselves
contain private information, so the panel warns against including it.
Provider retention policies still apply.

## Safeguards and cost

- The client cannot choose a provider, model, system instruction, database,
  SQL query or credential. Unknown fields and invalid shapes are rejected.
  The server requires JSON and rejects cross-site browser requests identified
  by Fetch Metadata. This is not an authentication boundary.
- The server checks tool names, argument schemas, result shape, evidence indices
  and explicit source/FY references. Untrusted text is rendered as text.
  Provider prose is discarded. Unsupported subjects and instructions to
  disclose secrets are declined. No general-purpose execution tools exist.
- One request allows 4 KiB, 400 question characters, two reads by the model,
  three model calls total, 192 completion tokens per call and 3,500 characters
  per tool summary batch. A shared 20-second abort signal covers provider calls.
  Errors omit provider messages, database details and submitted input.
- An [optional PostgreSQL function](./supabase/optional/assistant-quota.sql)
  serializes reservations across instances. It limits each client to three
  requests per fixed minute and the entire assistant to a configured 1–50
  per UTC day. The meter can execute only the reservation function in its
  schema. It cannot directly read or update counters or access filings.
  The reader and publisher cannot reserve quota. Failed requests after
  reservation still count. A meter outage prevents inference.
- On Vercel the server uses [the platform's forwarding header](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for).
  The counter stores keyed hashes instead of raw IPs. The next reservation
  in a new minute clears the prior client map. Local requests share a single
  bucket. A shared IP can exhaust a bucket and distributed clients can exhaust
  the daily allowance. Keep preview protection enabled.
- At the [published model rates](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
  of $0.75 per million uncached input tokens and $4.50 per million output
  tokens, a hypothetical question using 4,000 input and 250 output tokens
  **across all calls** costs about $0.0041. Ten such questions cost about
  $0.041. This is an illustration, not a measured charge or dollar ceiling.
  Usage varies with tool schemas and results. Maximum daily calls are three
  times the configured daily limit. Hosting costs are separate.

## Local verification

| Check | Result |
| --- | --- |
| TypeScript, production build and independent Node ESM compilation of both functions | Passed. The separate ESM check exposed an extensionless type import, corrected and retested |
| Vitest | 141 passed in seven files, including 34 new [assistant tests](./tests/unit/assistant.test.ts) |
| Playwright | 31 passed, including seven new [assistant tests](./tests/e2e/assistant.spec.ts), keyboard focus, stale answers, interruption, mobile and desktop accessibility scans |
| Extra local browser checks | Chromium at 13 widths from 320 to 1440 px, Firefox and WebKit at 390 and 1440 px. No measured page or header overflow. Inspected desktop and phone renders with test fixtures |
| Disposable PostgreSQL 17 | [Integration tests](./tests/integration/postgres.ts) passed with separate roles, ten concurrent attempts through two pools, three successful reservations, daily cap, window resets, real API handler with mocked OpenAI, 429 before further inference, existing publication and restoration tests |
| Data integrity | Both original files match SHA-256 `ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`. Python audit passed for 19 rows, 18 IDs and eight primary accounts |
| Client bundle | Scan found no provider endpoint, key names, database environment names, connection URI or certificate material |

FY 2024–25 remains INR 1,124.6 lakh revenue, INR 102.3 lakh reported profit
and 9.1% margin. FY 2020–21 remains missing. FY 2023–24 retains its reported
8.91 and 0.77 lakh values with review warnings and suppressed adjacent growth.
The possible loan chronology conflict remains unresolved.

Run the [README verification commands](./README.md#verification). The PostgreSQL
test needs an empty disposable loopback database as described in the
[backend report](./BACKEND-REPORT.md). It creates and removes its own test
schemas and roles. Never point it at the hosted database. The model is mocked
only in tests. Deterministic tests check dispatch and safeguards, not how
accurately a live model interprets natural language.

## Configuration after explicit account and spending approval

Do not activate these settings until the project owner approves live usage
and the daily allowance. Use the existing protected feature preview only.
The original migration and seed are already present there.

1. Review and apply only [assistant-quota.sql](./supabase/optional/assistant-quota.sql)
   once in the isolated development database as the owner. Keep the usage
   schema private. Set a unique random password via an interactive
   `psql` session with verified TLS using `\password filesure_meter`.
   Never paste a credential into SQL history, chat, source files or command arguments.
2. Use a dedicated OpenAI project permitted to call the pinned model. Configure
   billing alerts, review provider data handling and agree a small initial cap.
3. Supply these values only to the server through a secret manager or masked
   environment prompts. In Vercel use **Preview** restricted to
   `feature/versioned-filings`. Never use a `VITE_` prefix. Do not put the
   publisher or administrator credential on Vercel.

| Server variable | Purpose |
| --- | --- |
| `FILESURE_READER_URL` | Existing restricted reader, unchanged |
| `FILESURE_METER_URL` | Separate meter login using the shared transaction pooler on 6543, role `filesure_meter` with the project suffix, encoded password, database `postgres`, no query parameters |
| `OPENAI_API_KEY` | Dedicated project secret restricted to the required provider operation |
| `FILESURE_AI_DAILY_LIMIT` | Required integer from 1 to 50 |
| `FILESURE_AI_ENABLED` | Set to `true` last, only after approval. Missing or invalid configuration disables answers |

4. Deploy only an authorized protected branch preview. Verify GET
   `/api/assistant` returns only the enabled flag. The production environment
   is blocked in code. Verify an unauthenticated visit still reaches the
   preview access gate before exercising billable requests.
5. With the approved budget, try a latest-margin question, FY 2023–24 chart
   warning, S1166/S1171 revision, and a loan date question. Check IDs, raw
   rows and amounts against the same visible revision. Try an unsupported
   request, observe the configured limit and review actual provider usage.
   Test stale requests with an intentionally old revision in a test client
   without changing hosted filings. Review cold-start latency and error handling.
6. Disable the flag and redeploy the preview after testing. Restrict or remove
   the key and retire older enabled previews if access must stop immediately.

**Remaining limits.** Live model access, schema acceptance, routing quality,
hosted quota permissions, Vercel client headers and real costs remain unverified.
A model can choose an incomplete or irrelevant verified statement. Bounded
evidence sets can decline broad questions. The assistant does not infer causes,
forecast results, reconcile loans or supply financial advice. No approval to
expose a public paid endpoint is assumed.
