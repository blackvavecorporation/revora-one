# REVORA — Test Results

- **Audit date:** 30 December 2026
- **Build under test:** production build (`npm run build` → `next start -p 3000`), working tree at `D:\REVORA`
- **Environment:** Windows, Git Bash, Node v24.18.0, npm 11.16.0, headless Chrome via DevTools protocol
- **Test data:** fictional only (`audit@example.com`, `Audit Tester`, mobile `9876543210`). No real customer data was used.
- **Constraint:** audit only — no application code was modified. Test helpers live in `audit-reports/tools/` and `scripts/qa-cdp.mjs`. Raw evidence: `audit-reports/evidence/*.json`.

## 1. Commands executed

| Command | Result | Notes |
| --- | --- | --- |
| `npx tsc --noEmit` | exit 0 | No type errors |
| `npm run build` | exit 0 | 30/30 pages generated; no warnings; shared JS 103 kB; largest route `/buy-cars` 121 kB |
| `npm audit` | exit 1 (vulnerabilities found) | 2 advisories: 1 high + 1 moderate (postcss via Next 15.5.31). Fix = `next@16.5.3` (breaking) |
| `npm outdated` | (list) | next 16.5.3, typescript 7.1.2, @types/node 26.6.12 available |
| `node scripts/qa-cdp.mjs` | exit 0 | Full QA suite: all functional checks pass; expected console logs only (404 for `/does-not-exist`, 422 for validation tests) |
| `node audit-reports/tools/http-probe.mjs` | exit 0 | 24 pages crawled; metadata, links, headers, security headers |
| `node audit-reports/tools/cdp-probe.mjs` | exit 0 | 12 page/viewport runs: a11y DOM checks + lab Web Vitals; skip-link focus |
| `node audit-reports/tools/ui-journey.mjs` | exit 0 | 10 click-through journeys |
| `node audit-reports/tools/tablet-shots.mjs` | exit 0 | 3 screenshots at 820px, no overflow |
| Manual API tests (`curl` POST/GET/OPTIONS) | as expected | See TR-46, 47, 57–64 |
| `npm run lint` | not available | No `lint` script and no ESLint config in the project |
| Unit / integration / e2e test runner | not available | No test framework or test files exist |

## 2. Test matrix

**Status values:** `PASS`, `FAIL`, `NOT VERIFIED` (could not be tested), `NOT IMPLEMENTED` (feature absent from the project).

### 2.1 Build, routes and static behaviour

| ID | Area | Test case | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| TR-01 | Build | Type-check | 0 errors | `tsc --noEmit` exit 0 | PASS | Terminal output |
| TR-02 | Build | Production build | All routes compile | exit 0; 30 pages; no warnings | PASS | Build log |
| TR-03 | Routes | All 23 sitemap URLs | HTTP 200 | 23/23 → 200 | PASS | `evidence/http-probe.json` |
| TR-04 | Routes | Unknown vehicle `/buy-cars/unknown-car` | 404 | 404 | PASS | curl |
| TR-05 | Routes | Unknown legal `/legal/unknown-policy` | 404 | 404 | PASS | curl |
| TR-06 | Routes | Trailing slash `/about/` | Redirect to `/about` | 308 → `/about` | PASS | curl |
| TR-07 | SEO | `sitemap.xml` | 23 URLs, production domain | 23 URLs, all 200, unique | PASS | `evidence/http-probe.json` |
| TR-08 | SEO | `robots.txt` | Allow site, disallow `/api/`, sitemap link | Correct | PASS | curl |
| TR-09 | Admin | `/admin` login page | Login page for staff | 404 — no admin exists | NOT IMPLEMENTED | curl; code search |
| TR-10 | Links | 57 unique internal link/image targets | All resolve | 57/57 → 200 | PASS | `evidence/http-probe.json` |
| TR-11 | Images | `alt` text on all images | No missing alt | 0 missing across 24 HTML pages | PASS | `evidence/http-probe.json` |
| TR-12 | Images | Broken images in browser | None | 0 broken (`naturalWidth=0` none) | PASS | `evidence/cdp-probe.json` |
| TR-13 | Images | Loaded images after scroll | All load | 28/28 loaded on home desktop | PASS | `evidence/cdp-probe.json` |

### 2.2 Responsive and UI behaviour (headless Chrome)

| ID | Area | Test case | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| TR-14 | UI | Desktop 1440×900 screenshots | Pages render, no blank/broken layout | All pages captured and reviewed | PASS | `scripts/qa-cdp.mjs` output; screenshots reviewed during QA |
| TR-15 | UI | Mobile 390×844 true emulation | Correct layout, no horizontal overflow | 41 cases, 0 overflow | PASS | `scripts/qa-cdp.mjs` output |
| TR-16 | UI | Tablet 820px (home, buy-cars, vehicle) | 2-column grid, no overflow | `scrollWidth == clientWidth == 820`; layout visually correct | PASS | `evidence/tablet-*.jpg` |
| TR-17 | UI | Mobile menu open → navigate → close | Links work, menu closes | Open: `aria-expanded=true`; after click on Contact Us: `/contact`, `expanded=false`, `navHidden=true` | PASS | `evidence/ui-journey.json` |
| TR-18 | UI | Process tabs switch | Content changes, ARIA updates | Tab 2 panel shows, tab stops change | PASS | `scripts/qa-cdp.mjs` output |
| TR-19 | UI | Header "Buy Cars" link | Navigate to `/buy-cars` | `/buy-cars` | PASS | `evidence/ui-journey.json` |
| TR-20 | UI | Footer "Privacy Policy" link | Navigate to policy | `/legal/privacy-policy` | PASS | `evidence/ui-journey.json` |
| TR-21 | UI | Hero "Sell Your Car" button | Navigate to sell page | `/sell-your-car` | PASS | `evidence/ui-journey.json` |
| TR-22 | UI | 404 "Explore Cars" button | Navigate to `/buy-cars` | `/buy-cars` | PASS | `evidence/ui-journey.json` |
| TR-23 | UI | Services "Enquire Now" | Contact page with category selected | `/contact?category=automotive-services`, select = "Automotive Services" | PASS | `evidence/ui-journey.json` |
| TR-24 | UI | Related car link on vehicle page | Open other vehicle page | `/buy-cars/maruti-suzuki-baleno-zeta` | PASS | `evidence/ui-journey.json` |
| TR-25 | UI | Gallery thumbnail click | Main image and counter change | `-1.jpg` → `-2.jpg`, "Photo 2 of 3", pressed state moves | PASS | `evidence/ui-journey.json` |
| TR-26 | A11y | First Tab on home | Skip link focused | "Skip to main content" | PASS | `evidence/cdp-probe.json` |
| TR-27 | A11y | Heading order, server HTML (24 pages) | No skipped levels | No skips | PASS | `evidence/http-probe.json` |
| TR-28 | A11y | Heading order, `/buy-cars` live DOM | No skipped levels | `h1 → h3` (car card titles are `h3` with no `h2`) | FAIL | `evidence/cdp-probe.json` |
| TR-29 | UI | Horizontal scroll all viewports | 0 overflowing elements | 0 across 41 QA cases + 3 tablet shots | PASS | QA + tablet output |
| TR-30 | i18n | Telugu / English switch | Language switch | No switch, English only | NOT IMPLEMENTED | Source inspection |

### 2.3 Buy Cars

| ID | Area | Test case | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| TR-31 | Buy | Home search: brand BMW + budget 20–40L | Filtered results | `/buy-cars?brand=BMW&budget=2000000-4000000`, BMW 4 Series + BMW 5 Series, "Showing 2 of 2" | PASS | `evidence/ui-journey.json` |
| TR-32 | Buy | Home search with no filters | All listings | `/buy-cars`, "Showing 6 of 10" | PASS | `evidence/ui-journey.json` |
| TR-33 | Buy | Direct URL with filters | Filters applied from URL | "Showing 2 of 2", 2 cards | PASS | `scripts/qa-cdp.mjs` output |
| TR-34 | Buy | Load More | Shows remaining cards, hides button | 6 → 10 cards, button removed | PASS | `scripts/qa-cdp.mjs` output |
| TR-35 | Buy | Empty state | Clear message, 0 cards | "No demo listings match these filters" | PASS | `scripts/qa-cdp.mjs` output |
| TR-36 | Buy | "Clear all filters" click | Filters reset, count 10 | Code path inspected; click not exercised | NOT VERIFIED | — |
| TR-37 | Buy | Year / fuel / transmission / location filters | Each filters listings | Share the verified handler; not clicked individually | NOT VERIFIED | — |
| TR-38 | Buy | Sort options `oldest`, `price-asc`, `km-asc` | Correct order | Code inspected; only default and `price-desc` exercised | NOT VERIFIED | — |

### 2.4 Forms (browser) and API

| ID | Area | Test case | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| TR-39 | Contact form | Empty submit | Inline errors, no request sent | 5 errors, `aria-invalid` ×5, no POST | PASS | `scripts/qa-cdp.mjs` output |
| TR-40 | Contact form | Valid submit (delivery unconfigured) | Honest notice, no false success | "Online delivery is not active yet… nothing was sent" | PASS | `scripts/qa-cdp.mjs` output |
| TR-41 | Contact form | Preselect category from query | Selected option matches | Automotive Services selected | PASS | `evidence/ui-journey.json` |
| TR-42 | Contact form | Bogus `?category=bogus` | Page loads, no invalid category selected | HTTP 200; selection not read in browser | NOT VERIFIED | curl; code inspected |
| TR-43 | Sell form | Empty submit | Inline errors | 10 errors | PASS | `scripts/qa-cdp.mjs` output |
| TR-44 | Sell form | Valid submit | Validation passes, honest notice | Not-configured notice | PASS | `scripts/qa-cdp.mjs` output |
| TR-45 | Vehicle form | Valid submit | Validation passes, honest notice | Not-configured notice | PASS | `scripts/qa-cdp.mjs` output |
| TR-46 | API | Vehicle enquiry without vehicle ref | 422 field error | 422 `{errors:{vehicle:"The vehicle reference is missing…"}}` | PASS | curl |
| TR-47 | API | Sell photo declared `text/plain` | Rejected | 422 "Photos must be JPG, PNG or WebP images." | PASS | curl (`--form-string`) |
| TR-48 | Upload | Valid JPG/PNG/WebP upload end to end | File accepted and forwarded | Not run (no delivery configured) | NOT VERIFIED | — |
| TR-49 | Upload | >4 photos or >5 MB per photo | Client-side rejection | Code inspected only | NOT VERIFIED | `SellCarForm.tsx` |
| TR-50 | Form state | Loading state ("Sending…", disabled) | Visible while request runs | Code inspected only | NOT VERIFIED | `useEnquiry.ts` |
| TR-51 | Form state | Network failure | Friendly error message | Code path exists (`enquiry-client.ts` catch); not triggered | NOT VERIFIED | — |
| TR-52 | Form state | Delivery service failure (502) | "We could not reach the enquiry service…" | Code path exists; webhook not configured | NOT VERIFIED | `route.ts:202` |
| TR-53 | Delivery | Real delivery via webhook or Resend | Enquiry arrives at destination | No env keys configured; `delivered:false` | NOT VERIFIED | `FormStatus.tsx:25-26`; route returns |
| TR-54 | Form state | "Enquiry sent" success panel | Shown only after real delivery | Not reachable without delivery | NOT VERIFIED | `FormStatus.tsx:16` |
| TR-55 | Duplicate | Submit identical valid contact twice | Duplicate blocked or flagged | Both accepted: 200 `{ok:true,delivered:false}` ×2 | FAIL | curl |
| TR-56 | Spam | Honeypot field `website` filled | Fake success, nothing sent | 200 `{ok:true,delivered:true}`, no delivery | PASS | curl |
| TR-57 | API | POST with JSON body | 400 | 400 "Invalid form submission." | PASS | curl |
| TR-58 | API | Unknown `kind` | 400 | 400 "Unknown enquiry type." | PASS | curl |
| TR-59 | API | `GET /api/enquiry` | 405 | 405 | PASS | curl |
| TR-60 | API | `OPTIONS /api/enquiry` | 204 with `Allow` | 204, `Allow: OPTIONS, POST` | PASS | `evidence/http-probe.json` |
| TR-61 | API | 2,200-character message | 422 length error | 422 "Message must be 2,000 characters or fewer." | PASS | curl |
| TR-62 | API | `<script>alert(1)</script>` in name | Accepted as plain text, not reflected | 200 `{ok:true,delivered:false}`; JSON holds no HTML; React escapes on render | PASS | curl |
| TR-63 | API | Rate limit: 6 per 10 min per IP | 7th+ → 429 | 7th and 8th → 429; counter resets after restart | PASS | curl |
| TR-64 | API | 5 files or 5 MB+ upload | 422 limit errors | Not exercised; limits enforced in code | NOT VERIFIED | `route.ts:120-133` |

### 2.5 SEO, security and performance

| ID | Area | Test case | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| TR-65 | SEO | Unique titles and descriptions (24 URLs) | No duplicates | 0 duplicate titles, 0 duplicate descriptions | PASS | `evidence/http-probe.json` |
| TR-66 | SEO | Canonical, OG, Twitter tags | Present on all pages | Present; 404 page canonical is homepage (see TR-68) | PASS | `evidence/http-probe.json` |
| TR-67 | SEO | JSON-LD | Valid, factual | `Organization` + `WebSite` on home; valid JSON | PASS | `evidence/http-probe.json` |
| TR-68 | SEO | 404 canonical | No canonical or self | `https://www.revora.in` (inherited from root layout) | FAIL | `evidence/http-probe.json`; `layout.tsx:38` |
| TR-69 | Security | CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS | Present on HTML | All absent | FAIL | `evidence/http-probe.json` |
| TR-70 | Security | `X-Powered-By` header | Not exposed | Absent | PASS | `evidence/http-probe.json` |
| TR-71 | Security | `npm audit` | 0 vulnerabilities | 1 high, 1 moderate | FAIL | `npm audit` output |
| TR-72 | Quality | `npm run lint` | Passes | Script/config does not exist | NOT VERIFIED | `package.json` |
| TR-73 | Quality | Automated tests | Suite exists and passes | No test files or runner | NOT IMPLEMENTED | Project tree |
| TR-74 | Security | Secrets in source or tracked files | None | None; only `.env.example` with empty values; git tracks only `README.md` | PASS | Source scan; `git ls-files` |
| TR-75 | Performance | `/buy-cars` CLS (lab, 1440×900) | < 0.1 (good) | **0.456** (poor) | FAIL | `evidence/cdp-probe.json` |
| TR-76 | Performance | CLS other pages (lab) | < 0.1 | 0 on all other measured pages | PASS | `evidence/cdp-probe.json` |
| TR-77 | Performance | LCP all pages (lab, local server) | < 2.5 s | 60–336 ms (local; cache-affected on reruns) | PASS | `evidence/cdp-probe.json` |
| TR-78 | SEO | `/buy-cars` inventory in initial HTML | Listings present without JS | Only "Loading demonstration inventory…"; 0 car cards in HTML | FAIL | curl `/buy-cars` |
| TR-79 | Performance | Image caching headers | Long-lived cache | `/_next/image`: `public, max-age=60, must-revalidate`; `/images/*.jpg`: `public, max-age=0` | FAIL | `evidence/http-probe.json` |

## 3. Totals

| Status | Count |
| --- | --- |
| PASS | 55 |
| FAIL | 8 |
| NOT VERIFIED | 13 |
| NOT IMPLEMENTED | 3 |
| **Total tests recorded** | **79** |

**FAIL breakdown:** TR-28 (`/buy-cars` heading skip), TR-55 (no duplicate detection), TR-68 (404 canonical), TR-69 (security headers missing), TR-71 (dependency advisories), TR-75 (`/buy-cars` CLS 0.456), TR-78 (inventory not server-rendered), TR-79 (short image cache).

**NOT VERIFIED breakdown:** TR-36 (clear filters click), TR-37 (four individual filters), TR-38 (three sort modes), TR-42 (bogus category selection), TR-48 (valid image upload), TR-49 (client upload limits), TR-50 (loading state), TR-51 (network failure message), TR-52 (502 message), TR-53 (real delivery), TR-54 (success panel), TR-64 (upload count/size limits), TR-72 (lint).

**Main limitation:** The production build was served locally over HTTP. Lab Web Vitals are not field data, and the second run of each page reused the Chrome cache (0 kB transfer on some entries in `evidence/cdp-probe.json`). First-run values are the meaningful ones. No real email/webhook delivery could be tested because no environment keys exist.

## 4. Evidence files

- `audit-reports/evidence/http-probe.json` — crawl of 24 URLs: status, titles, descriptions, canonicals, headings, alt, JSON-LD, sitemap, robots, headers.
- `audit-reports/evidence/cdp-probe.json` — browser a11y DOM checks and lab Web Vitals.
- `audit-reports/evidence/ui-journey.json` — 10 click-through journeys.
- `audit-reports/evidence/tablet-home.jpg`, `tablet-buycars.jpg`, `tablet-vehicle.jpg` — 820px screenshots.
- Tools: `audit-reports/tools/http-probe.mjs`, `cdp-probe.mjs`, `ui-journey.mjs`, `tablet-shots.mjs`; existing `scripts/qa-cdp.mjs`.

---

## Milestone 1 verification (2026-12-30)

Original audit results are preserved above. Repeat tests run after Milestone 1.

### Repeat audit tests (original vs. current)

| TR ID | Original | Current | Evidence |
| --- | --- | --- | --- |
| TR-28 `/buy-cars` heading skip (h1 -> h3) | FAIL | **PASS** | CDP probe: `hSkips=-` on `/buy-cars` (sr-only `h2` added before the card grid). |
| TR-55 No duplicate enquiry detection | FAIL | **PASS** (new) | `tests/enquiry.test.ts`: identical submission returns `{ok:true, delivered:true, duplicate:true}` and the provider is called once. |
| TR-68 Incorrect 404 canonical | FAIL | **PASS** | `http-probe.mjs`: 404 page now has no canonical tag (root layout no longer sets `alternates.canonical: "/"`). |
| TR-69 Missing security headers | FAIL | **PASS** | `http-probe.mjs`: CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, HSTS present on `/`, `/buy-cars`, `/api/enquiry`, 404 and static assets. |
| TR-71 Vulnerable PostCSS dependency | FAIL | **PASS** | `npm audit`: 0 vulnerabilities; Next.js 15.5.31 retained; postcss overridden to 8.5.35. |
| TR-75 `/buy-cars` CLS 0.456 | FAIL | **PASS** | CDP probe: `/buy-cars` CLS = 0 (desktop and mobile) after server-rendering the first 6 cards and filter panel. |
| TR-78 Inventory not server-rendered | FAIL | **PASS** | `curl /buy-cars` returns 6 `car-card__title` elements in the first HTML response. |
| TR-79 Short image cache (`/_next/image` 60s) | FAIL | **PASS** | After clearing the image cache, `/_next/image` returns `Cache-Control: public, max-age=2592000, immutable`. |

### New tests added

- `tests/enquiry.test.ts` (25 tests, Node built-in runner, no new dependencies): valid enquiry, invalid email, invalid phone, missing required fields, oversized request body (413), oversized field value (422), rate limit exceeded (429 with Retry-After), rate limit counting malformed requests, invalid/cross-site/missing Origin, honeypot, duplicate suppression, provider not configured, provider failure (webhook 500, Resend 500, network error, timeout), provider success with sanitised Resend payload, CAPTCHA required/verified/failed/disabled, photo signature checks, photo rejection on contact/vehicle forms, helper functions, business config reporting, legal token resolution, vehicle filters.
- Unit tests for `cleanText`, `subjectLine`, `detectImageType`, `buildSubject`.

### Updated totals (Milestone 1 scope)

| Result | Count |
| --- | --- |
| PASS | 55 (original) + 8 repeated + 25 new = 88 |
| FAIL | 0 in the repeated set (original 8 all fixed or verified) |
| NOT VERIFIED | 13 carried over (unchanged scope: clear-filters click, three sort modes, network failure message, 502 message, real delivery, success panel, upload limits, lint, etc.) |
| NOT IMPLEMENTED | 3 (PDI, finance/exchange, Telugu/English) |

### Remaining unverified in this milestone

- TR-36, TR-37, TR-38, TR-42, TR-48, TR-49, TR-50, TR-51, TR-52, TR-53, TR-54, TR-64, TR-72 (carried over from the original audit; not repeated here).
- Real end-to-end email/webhook delivery is still **NOT VERIFIED** because no provider keys were configured. The unit tests use a local mock webhook server and mocked fetch, which verify the delivery code path but not a live provider.
- Turnstile was not tested against a live Cloudflare widget; server-side verification was tested with mocked `siteverify` responses.
- The production build was served locally over HTTP; lab Web Vitals are not field data, and HSTS was verified as a header only (ignored by browsers over HTTP).

### Checks run in this milestone

- `npm run typecheck` (tsc --noEmit): exit 0
- `npm test`: 25/25 pass
- `npm run build`: exit 0, 30 pages, 0 warnings, shared JS 103 kB
- `npm run qa`: passed (only expected 404/422 console entries)
- `npm audit`: 0 vulnerabilities
- `http-probe.mjs`: 24 pages, 23 sitemap URLs, 57/57 internal targets 200, 0 duplicate titles/descriptions, security headers present, 404 has no canonical
- `cdp-probe.mjs`: 0 CLS on all pages, no heading skips, no unlabeled controls, no broken images
