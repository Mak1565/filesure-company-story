# Financial assistant implementation report

**Local checks and live Gemini tool calling passed on `feature/versioned-filings`.**
See the [initial protected demonstration](./ASSISTANT-HOSTED-VERIFICATION.md)
and [current release verification](./FINAL-VERIFICATION.md). Hosted activation
requires explicit configuration and location checks.
The assistant extends the optional backend only. The financial definitions in
[PROJECT_SPEC.md](./PROJECT_SPEC.md) and [DATA-QUALITY.md](./DATA-QUALITY.md) still apply.

## Asking a question

**Ask filings** opens a dock beside the story on wide screens and a dismissible
dialog on narrower screens. The header shows the active revision. Suggestions,
a text field, pending feedback, rate-limit feedback and expandable source
references are available when configured. Each reference gives the filing
ID, filing date, selection status and one-based original row numbers. The
financial table, charts and original source link remain independent of AI.

Questions stand alone. The panel holds at most six exchanges in memory.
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

The [Gemini adapter](./server/assistant/gemini.ts) uses native
[function calling](https://ai.google.dev/gemini-api/docs/function-calling)
on `gemini-3.5-flash-lite`. It requires a single function call per response,
returns [thought signatures](https://ai.google.dev/gemini-api/docs/thought-signatures)
and call IDs to Google within that question, and rejects malformed or parallel
calls. There are no automatic retries, redirects or backup providers.
The [agent](./server/assistant/agent.ts) lets the model select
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
The server receives the question. A [closed vocabulary](./server/assistant/conversation.ts)
converts it into fixed topic labels and references checked against the current
publication. Only those, instructions, tool definitions and bounded financial
summaries go to the model. The mapping can miss unusual phrasing or nuance.
Greetings, clear topic mismatches and known evidence limits skip inference.
The client renders these and tool declines as conversational answers with
the submitted question. They count toward the shared quota.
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
  Only the initial browser availability GET can retry once on transport
  failure. This check uses neither the model nor the shared allowance.
- An [optional PostgreSQL function](./supabase/optional/assistant-quota.sql)
  serializes reservations across instances. It limits each client to three
  requests per fixed minute and the entire assistant to a configured 1–20
  per UTC day. The meter can execute only the reservation function in its
  schema. It cannot directly read or update counters or access filings.
  The reader and publisher cannot reserve quota. Failed requests after
  reservation still count. A meter outage prevents inference.
- On Vercel the server uses [the platform's forwarding header](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for).
  The counter stores keyed hashes instead of raw IPs. The next reservation
  in a new minute clears the prior client map. Local requests share a single
  bucket. A shared IP can exhaust a bucket and distributed clients can exhaust
  the daily allowance. Keep preview protection enabled.
- Both the API and database enforce the 20-question maximum. A completed
  answer needs two or three generation requests. At full use this means
  40–60 requests, up to 60 per UTC day. Google's daily window resets at
  midnight Pacific time. Provider minute, token and daily quotas may stop
  service sooner. HTTP 429 displays a usage notice. Other provider failures
  withhold the answer. The charts and source evidence remain available.

## Free provider assessment

| Provider | Fit for the protected preview |
| --- | --- |
| [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) | Selected. Stable model with native function calling and [free standard input and output](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite). Check [project limits](https://ai.google.dev/gemini-api/docs/rate-limits) before enabling. |
| [Groq GPT-OSS 120B](https://console.groq.com/docs/model/openai/gpt-oss-120b) | Viable reasoning and tool-use alternative. [Free limits](https://console.groq.com/docs/rate-limits) list 10 requests/minute, 100/day, 8,000 tokens/minute and 200,000/day per organization. Review [retention settings](https://console.groq.com/docs/your-data) before use. |
| [OpenRouter free models](https://openrouter.ai/pricing) | Without buying credits, 20 requests/minute and 50/day fall short of the 60-call worst case. [Tool support](https://openrouter.ai/docs/guides/features/tool-calling) and [data policies](https://openrouter.ai/docs/guides/privacy/data-collection) depend on the route. |

This comparison uses published capabilities. No comparative financial benchmark
was run. Model quality here affects selecting the right filings and statements.
All money, percentages, warnings and source attribution stay deterministic.

Under [Google's terms](https://ai.google.dev/gemini-api/terms), restrict this
unpaid assessment to adult professional users in [supported regions](https://ai.google.dev/gemini-api/docs/available-regions)
outside the EEA, UK and Switzerland. The hosted handler checks
[Vercel IP geography](https://vercel.com/docs/headers/request-headers#x-vercel-ip-country)
on each request against a conservative allowlist. Missing, ambiguous and
unlisted locations are denied before quota or inference. Each POST also
requires a matching country confirmation, an adult declaration, professional
assessment or business purpose and privacy acknowledgment. These are
self-declarations, not identity or age verification. Network geolocation
can be inaccurate. Do not distribute this demo to consumers or minors.
Google may use unpaid inputs and outputs to
improve products and human reviewers may read them, even with `store: false`.
Use only public fictional filings and non-sensitive questions. Do not submit
personal, confidential or commercially sensitive data.

## Original preview verification

| Check | Result |
| --- | --- |
| TypeScript, production build and independent Node ESM compilation of both functions | Passed. The separate ESM check exposed an extensionless type import, corrected and retested |
| Vitest | 153 passed in eight files, including [assistant checks](./tests/unit/assistant.test.ts) and 12 [Gemini regressions](./tests/unit/gemini.test.ts) for native calls, signatures, validated evidence, safety blocks, quota errors and no retries |
| Playwright | 31 passed, including seven new [assistant tests](./tests/e2e/assistant.spec.ts), keyboard focus, stale answers, interruption, mobile and desktop accessibility scans |
| Disposable PostgreSQL 17 | [Integration tests](./tests/integration/postgres.ts) passed with separate roles, 20 successful reservations out of 25 concurrent attempts across two pools, minute and day resets, real API handler with mocked Gemini, 429 before further inference, publication and restoration tests |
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

## Server configuration

Use the existing free Supabase project and Vercel Hobby assessment deployment.
The filings migration and seed are already present. Skip any completed steps.
Stop if any service requires payment, billing activation, credits or an upgrade.

1. Review and apply only [assistant-quota.sql](./supabase/optional/assistant-quota.sql)
   once in the isolated development database as the owner. Keep the usage
   schema private. Set a unique random password via an interactive
   `psql` session with verified TLS using `\password filesure_meter`.
   Never paste a credential into SQL history, chat, source files or command arguments.
2. Create a dedicated project and [API key](https://ai.google.dev/gemini-api/docs/api-key)
   in [AI Studio](https://aistudio.google.com/api-keys). Verify Free status, no
   associated billing account and [active limits](https://aistudio.google.com/rate-limit).
   Complete [free verification](https://ai.google.dev/gemini-api/docs/verification)
   if prompted. Restrict the key to the Gemini API. Never link billing to this
   project. The application cannot determine billing status from the key.
3. Supply these values only to the server through a secret manager or masked
   environment prompts. In Vercel use **Preview** restricted to
   `feature/versioned-filings` and separate **Production** secrets only for
   an approved release. Never use a `VITE_` prefix. Do not put the
   publisher or administrator credential on Vercel.

| Server variable | Purpose |
| --- | --- |
| `FILESURE_READER_URL` | Existing restricted reader, unchanged |
| `FILESURE_METER_URL` | Separate meter login using the shared transaction pooler on 6543, role `filesure_meter` with the project suffix, encoded password, database `postgres`, no query parameters |
| `GEMINI_API_KEY` | Server-only key from the dedicated unbilled project |
| `FILESURE_AI_DAILY_LIMIT` | Set to `20`. Only integers from 1 to 20 are accepted |
| `FILESURE_GEMINI_UNBILLED` | Set to `true` only after confirming the project has no billing account. This is an operator attestation |
| `FILESURE_AI_ENABLED` | Set to `true` last. Missing configuration disables answers |

4. Test on the protected branch first. GET `/api/assistant` returns the enabled
   flag and detected country for eligible locations. Check that unsupported
   locations and POST requests missing eligibility receive 403. Verify the
   dashboard independently with AI blocked.
5. Within the free allowance, try a latest-margin question, FY 2023–24 chart
   warning, S1166/S1171 revision, and a loan date question. Check IDs, raw
   rows and amounts against the same visible revision. Try an unsupported
   request, observe the configured limit and review actual provider usage.
   Test stale requests with an intentionally old revision in a test client
   without changing hosted filings. Review cold-start latency and error handling.
6. To stop access, disable the flag and redeploy the affected environment.
   Revoke the key and retire older enabled builds if access must stop immediately.

**Remaining limits.** The live sample covers selected questions. Routing quality
across the full range of user phrasing remains unmeasured.
A model can choose an incomplete or irrelevant verified statement. Bounded
evidence sets can decline broad questions. The assistant does not infer causes,
forecast results, reconcile loans or supply financial advice.
