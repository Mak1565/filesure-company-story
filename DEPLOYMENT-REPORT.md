# Production deployment verification

## Scope

The smoke test targeted the public [production site](https://filesure-company-story-eta.vercel.app/).
The local reference build was made from commit `585e98b300bee6e5f5870622f9275577c7bd28cd`.
No application code, design or source data was changed for this verification.

## Results

| Check | Result |
| --- | --- |
| Public access | Homepage and dataset returned HTTP 200 without authentication |
| Dataset integrity | Production SHA-256 matches the original |
| Build consistency | All 12 files in the local production build matched the corresponding public files byte for byte |
| Overview | Latest reported revenue INR 1,124.6 lakh, profit INR 102.3 lakh and margin 9.1%; narrative identifies losses, recovery and limitations |
| Charts | Separate revenue and profit charts rendered, with no-accounts labels and flagged FY 2023–24 values shown as reported |
| Financial table | Missing year, signed losses, flagged figures and withheld comparisons verified |
| Navigation and journey | Section navigation, active links and revised/superseded account evidence verified |
| Data quality | Missing accounts, possible loan chronology conflict and magnitude review disclosures opened; adjacent filing evidence and raw rows were visible |
| Responsive checks | Chromium at 360, 390, 768, 1024 and 1440 px, with no document horizontal overflow |
| Cross-browser checks | Firefox and WebKit at 390 and 1440 px passed the same interactive smoke checks |
| Console and network | No page errors, console errors, failed requests or HTTP error responses observed during the nine browser sessions |
| Existing browser tests | 16 production-compatible Chromium tests passed, including automated accessibility checks |

The four tests that replace the source with synthetic or failed responses were
excluded from the production run. They remain part of the local test suite.
Browser testing used fresh Playwright contexts with no authentication.

## Source integrity

`ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`

The public `/data/filings.json` matched the original local file. The latest
financial year remains FY 2024–25. FY 2020–21 has no accounts and FY 2023–24
remains flagged for review. Its reported revenue of INR 8.91 lakh and profit
of INR 0.77 lakh are preserved. Comparisons involving that year are withheld.

## Method and limitations

The production build was generated with `npm run build` and compared with
publicly fetched files. Existing Playwright tests were run with the public
URL as the base URL and no local web server. Additional browser sessions
checked navigation, disclosures, source evidence, viewport dimensions and
network activity across Chromium, Firefox and WebKit.

These checks use browser viewport emulation and automated accessibility
rules. Manual assistive-technology and physical-device testing remain useful.
The source does not establish the true magnitude of the flagged year or
whether the apparently matching loan filings refer to the same loan.
