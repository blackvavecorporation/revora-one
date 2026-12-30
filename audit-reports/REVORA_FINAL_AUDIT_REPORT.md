# REVORA — Final Audit Report

- **Audit date:** 30 December 2026
- **Auditor role:** Senior software architect, QA, security, UI/UX and SEO review (independent, evidence-based)
- **Project:** `D:\REVORA` — REVORA pre-owned car marketplace website
- **Commit state:** repository has one commit (`05ec2b7 Initial commit`) tracking only `README.md`; all application files are **untracked** in the working tree
- **Runtime tested:** production build (`npm run build` → `next start -p 3000`), `http://localhost:3000`
- **Environment:** Windows, Git Bash, Node v24.18.0, npm 11.16.0, headless Chrome (DevTools protocol)
- **Mode:** audit only. **No application code, dependency or configuration was changed.**
- **Companion documents:**
  - `audit-reports/REVORA_FEATURE_VERIFICATION.md` (64 features)
  - `audit-reports/REVORA_SECURITY_AUDIT.md` (SEC-01…SEC-08)
  - `audit-reports/REVORA_TEST_RESULTS.md` (79 tests, TR-01…TR-79)
  - Evidence: `audit-reports/evidence/` · audit-only tools: `audit-reports/tools/`

---

## 1. Executive Summary

**The project is a well-built, polished, responsive marketing and enquiry website for REVORA, with static demonstration inventory. It is not the full business platform described in the audit brief, and it cannot take live enquiries yet.**

**Final status: ❌ NOT READY FOR PRODUCTION**

What exists and works (verified at runtime):

- 24 public pages: Home, About, Buy Cars (listing + 10 vehicle detail pages), Sell Your Car, Contact, Services, Legal index + 6 policies, custom 404.
- Clean production build (30/30 pages), 0 TypeScript errors, small bundles (103–121 kB first-load JS), responsive at 390 / 820 / 1440 px with no horizontal overflow.
- Strong SEO basics: unique titles/descriptions on all 24 URLs, 1 H1 each, complete alt text, 23-URL sitemap, robots.txt, canonical, Open Graph, `Organization` + `WebSite` structured data, 57/57 internal link/image targets return 200.
- Server-side validated enquiry API (`POST /api/enquiry`) with 400/405/422/429 handling, working rate limit (6 per 10 minutes) and honeypot; honest UI message when delivery is not configured.
- Honest, compliant copy: demo disclaimer, no false "certified/inspected/guaranteed" claims, legal-review notice, placeholder contact details clearly marked.

What is missing or blocking:

- **Enquiry delivery is not configured** — no `.env.local`; every valid submission ends with "Online delivery is not active yet… nothing was sent." Real delivery is **NOT VERIFIED**.
- **27 of 64 assessed features are not implemented**: admin panel (all 8 items), database / lead inbox, available/sold status, PDI, Finance/EMI, Exchange, callback, WhatsApp, Telugu/English switch, cookie banner, security headers, automated tests/lint.
- **Placeholders are visible to visitors**: phone, WhatsApp, email, hours, address, map, social links, legal entity details, and the production domain (`https://www.revora.in`) is an unverified default.
- **Security hardening gaps**: no security headers (SEC-02), weak rate-limit design (SEC-03), no origin check/CAPTCHA (SEC-04), 1 high dependency advisory (SEC-01).
- **Defects**: `/buy-cars` inventory is client-rendered only with lab CLS 0.456 (DEF-03); 404 canonical points to the homepage (DEF-01); heading skip on `/buy-cars` (DEF-02); no duplicate detection (DEF-08).
- **Source control**: the work is not committed (only `README.md` is tracked).

### 1.1 Score card

| Area | Score | Basis |
| --- | --- | --- |
| Functional completeness (against full brief) | 4 / 10 | 26/64 features fully verified; all business modules (admin, PDI, finance, exchange, leads) absent |
| UI/UX quality | 9 / 10 | Reviewed at 390, 820, 1440 px: consistent brand, clear hierarchy, good empty/error states; minor finding DEF-02 |
| Backend reliability | 5 / 10 | Validation, status codes, honeypot, rate limit verified; no persistence; delivery + success/502/network states unverified |
| Security | 6 / 10 | No secrets, no DB/auth surface, good validation; 1 High advisory, 3 Medium hardening findings, no Critical |
| SEO readiness | 7 / 10 | Metadata, sitemap, robots, links, alt text verified; client-rendered listing page, 404 canonical, placeholder domain |
| Performance | 7 / 10 | Small static bundles, local LCP 60–336 ms, CLS 0 except `/buy-cars` 0.456; short image cache headers; lab data only |
| Mobile responsiveness | 9 / 10 | True 390 px emulation + 820 + 1440, no overflow, menu/gallery/forms work |
| Multi-showroom readiness | 4 / 10 | Independent static deployment per showroom works (no shared DB); brand hardcoded in ~20 files; no showroom config model |
| Production readiness | 3 / 10 | Blocks: delivery not configured, placeholders, legal review, 27 missing features, security hardening |

### 1.2 Launch blockers (details in section 16)

1. Configure and **verify end-to-end enquiry delivery** (webhook or Resend), including success, loading, network-failure and 502 states.
2. Replace **placeholder contact details and domain** (`site.ts`, `NEXT_PUBLIC_SITE_URL`), or confirm what goes live.
3. Complete **legal review** and fill bracketed placeholders in the 6 legal documents.
4. Replace **demo inventory and demo/AI-generated photos** with real listings (or launch without inventory and remove demo labels).
5. Add **security headers**, harden rate limiting, add origin check/CAPTCHA.
6. Resolve or formally accept the **High dependency advisory** (postcss via Next 15).
7. Fix `/buy-cars` **server rendering / layout shift** and heading hierarchy if SEO/performance targets are required.

---

## 2. Technology Stack and Architecture

### 2.1 Stack

| Concern | Technology | Notes |
| --- | --- | --- |
| Framework | Next.js 15.5.31 (App Router) | Server Components by default; 4 client components (`Header`, `CarBrowser`, `ProcessTabs`, forms, `Gallery`) |
| Language | TypeScript 5.9.3 (`strict`) | `npx tsc --noEmit` exit 0 |
| UI library | React 19.3.1 / React DOM 19.3.1 | No UI kit, no state library |
| Styling | Plain CSS, single `src/app/globals.css` (2,845 lines) | CSS custom properties, breakpoints at 640 / 860 / 1000 / 1080 px |
| Fonts | `next/font/google` — Manrope (headings), Inter (body) | Self-hosted at build; no runtime Google request |
| Images | `next/image` with AVIF/WebP formats | 30 car images + hero/about/og = 4.3 MB in `public/images` |
| Data | Static TypeScript modules (`src/data/site.ts`, `vehicles.ts`, `legal.ts`) | No database, ORM, migrations or schema |
| Backend | One Route Handler: `src/app/api/enquiry/route.ts` (207 lines) | Node runtime; multipart form only |
| Auth / admin | **None** | No middleware, no login, no roles, no protected routes |
| Validation | Shared `src/lib/validation.ts` (187 lines) | Used by API; forms mirror rules client-side |
| Services used at runtime | Optional: generic webhook (`ENQUIRY_WEBHOOK_URL`) or Resend email API | Only when env keys are set; otherwise `delivered:false` |
| Testing tools | `scripts/qa-cdp.mjs` (manual browser QA), audit tools | No unit/e2e test framework |
| Deployment | Any Node.js host (API route + `next/image` need a server) | Not a static export |

### 2.2 Folder and file structure (40 files in `src/`, 34 in `public/`)

```text
D:\REVORA
├─ package.json, package-lock.json, tsconfig.json, next.config.ts, .env.example, .gitignore, README.md
├─ scripts/
│  ├─ fetch-unsplash.mjs            # one-off image fetch script
│  └─ qa-cdp.mjs                    # headless-Chrome QA suite
├─ public/
│  ├─ og-cover.jpg                  # (duplicate of images/og-cover.jpg)
│  └─ images/                       # hero.jpg, about-handover.jpg, og-cover.jpg, cars/ (30 files)
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx  page.tsx  globals.css  not-found.tsx  icon.svg
│  │  ├─ sitemap.ts  robots.ts
│  │  ├─ about/page.tsx  services/page.tsx  contact/page.tsx
│  │  ├─ buy-cars/page.tsx  buy-cars/[slug]/page.tsx
│  │  ├─ sell-your-car/page.tsx
│  │  ├─ legal/page.tsx  legal/[slug]/page.tsx
│  │  └─ api/enquiry/route.ts
│  ├─ components/                   # Header, Footer, Logo, PageHero, CtaBand, VehicleCard,
│  │  │                             # CarBrowser, VehicleSearchForm, Gallery, ProcessTabs,
│  │  │                             # JsonLd, Icons, forms/{ContactForm, SellCarForm,
│  │  │                             # VehicleEnquiryForm, Field, FormStatus, useEnquiry}
│  ├─ data/                         # site.ts (config/content), vehicles.ts, legal.ts
│  └─ lib/                          # seo.ts, validation.ts, enquiry-client.ts
└─ audit-reports/                   # this audit (reports, evidence, tools) — not app code
```

### 2.3 Data flow

1. **Pages** are Server Components reading static data modules; vehicle and legal detail routes use `generateStaticParams` (10 + 6 pages). Path `/contact` and `/api/enquiry` are dynamic (build shows `ƒ`).
2. **Buy Cars** is a client boundary: `CarBrowser` reads filters from `useSearchParams` (inside `<Suspense>`), filters the in-memory array, and pushes URL state. This is why the listing content is not in the initial HTML (DEF-03).
3. **Forms** (`ContactForm`, `SellCarForm`, `VehicleEnquiryForm`) share `useEnquiry` → `src/lib/enquiry-client.ts` → `POST /api/enquiry` (multipart).
4. **API** parses form data → honeypot → rate limit → `validateEnquiry` → photo checks → delivery step (webhook, else Resend, else `{ok:true, delivered:false}`) → JSON response.

### 2.4 Environment variables

| Variable | Scope | Default / current state |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public (build-time metadata) | Default `https://www.revora.in`; **not set** in any `.env*` file |
| `ENQUIRY_WEBHOOK_URL` | Server-only | Unset |
| `RESEND_API_KEY` | Server-only | Unset |
| `ENQUIRY_TO_EMAIL` | Server-only | Unset |
| `ENQUIRY_FROM_EMAIL` | Server-only | Fallback `"REVORA Website <onboarding@resend.dev>"` |

Only `.env.example` exists (empty values). No `.env`, `.env.local` or production env file is present. No secrets appear in source or bundles.

### 2.5 Dependency health

| Item | Value |
| --- | --- |
| Runtime dependencies | `next 15.5.31`, `react 19.3.1`, `react-dom 19.3.1` |
| Dev dependencies | `typescript 5.9.3`, `@types/node`, `@types/react`, `@types/react-dom` |
| `npm audit` | **2 vulnerabilities (1 high, 1 moderate)** — postcss ≤ 8.5.22 via Next 15; fix is `next@16.5.3` (breaking) — SEC-01 |
| Outdated (major) | `next` 16.5.3, `typescript` 7.1.2, `@types/node` 26.6.12 |
| Unnecessary dependencies | None found; dependency set is minimal |
| Lint | No ESLint config or `lint` script |
| Tests | No unit/integration/e2e framework |

### 2.6 Architecture findings

| ID | Severity | Area / location | Evidence | Business impact | Recommended solution |
| --- | --- | --- | --- | --- | --- |
| ARC-01 | High | Enquiry delivery (`api/enquiry/route.ts:142-143, 205`; `FormStatus.tsx:25-26`) | No env keys; API returns `{ok:true, delivered:false}`; UI shows "nothing was sent" | Zero leads can reach the business | Configure webhook or Resend + env; run full delivery test; verify success/error states |
| ARC-02 | High | Data layer (`src/data/*.ts`) | Inventory, services, legal, contact are static TS; no DB, CMS or admin | Cannot add/edit cars, mark sold, read leads without code change + redeploy | Add persistence (DB/CMS) + admin, or define a manual content-update process with clear ownership |
| ARC-03 | High | Scope vs business brief | No admin, auth, DB, PDI, finance, exchange, i18n code exists (64-feature matrix: 27 not implemented) | Brief expects a full platform; only the public website exists | Confirm scope; if full scope is required, plan the missing modules as a separate project phase |
| ARC-04 | Medium | Buy Cars listing (`CarBrowser.tsx`; `/buy-cars`) | SSR HTML contains only "Loading demonstration inventory…": 0 cards, 0 filter panel; lab CLS 0.456 (DEF-03) | Listings invisible to non-JS crawlers; layout jump on load | Render the initial grid on the server (receive `searchParams` in the page and pass initial data) or pre-render default listing; reserve layout space |
| ARC-05 | Medium | Brand/config hardcoding (`Logo.tsx:13`, `layout.tsx:24-25`, `page.tsx`, `about/page.tsx`, `services/page.tsx`, `contact/page.tsx`, `route.ts:61,78,145`, `FormStatus.tsx:17`) | "REVORA" appears in ~20 files outside `src/data/site.ts`; no tenant/showroom config object | Each showroom needs source edits, not just config (DEF-10) | Move name, domain, email subject, logo wordmark and copy tokens into one site config; keep per-showroom env + data files |
| ARC-06 | Low | Version control | `git ls-files` → only `README.md`; all app files untracked | No history, no review trail, easy to lose work | Commit the project (user approval required before any commit) |
| ARC-07 | Low | Engineering quality gates | No lint script/config; no automated tests (only a manual CDP script) | Regressions are caught only by manual runs | Add ESLint + at least route/API tests; wire into CI |
| ARC-08 | High | Content readiness (`site.ts`, `legal.ts`, `vehicles.ts`) | Placeholder phone/email/address/hours, `href:null`, empty socials, map placeholder, `[bracketed]` legal fields, legal review notice, 10 demo cars, 4 AI-generated photos | Launching as-is shows fake contact info and unapproved legal text | Fill real details, legal review sign-off, real inventory or remove demo labels |

**Consistency and duplication observations:** validation logic is centralised in `lib/validation.ts` (good); the three forms repeat the same fetch/status pattern through one hook (acceptable); CSS is one 2,845-line file with clear section comments (consistent, but heavy); 3 icon exports are unused (`IconCar`, `IconCheck`, `IconUpload` — see TD-04); `public/og-cover.jpg` duplicates `public/images/og-cover.jpg`.

---

## 3. Complete Pages and Routes Inventory

All 24 public URLs return HTTP 200 (23 sitemap URLs + 1 tested 404 URL returns 404 as designed). Every page has one H1, unique title/description, canonical, OG/Twitter tags and alt text on all images unless noted.

| # | Route | Type | Rendering | Source | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | `/` | Static | SSG | `app/page.tsx` | 200 · verified |
| 2 | `/about` | Static | SSG | `app/about/page.tsx` | 200 · verified |
| 3 | `/buy-cars` | Static client boundary | SSG shell + CSR listings | `app/buy-cars/page.tsx`, `CarBrowser.tsx` | 200 · DEF-02, DEF-03 |
| 4–13 | `/buy-cars/[slug]` × 10 | Dynamic params | SSG (10) | `app/buy-cars/[slug]/page.tsx` | 200 · verified |
| 14 | `/sell-your-car` | Static shell + client form | SSG | `app/sell-your-car/page.tsx` | 200 · verified |
| 15 | `/services` | Static | SSG | `app/services/page.tsx` | 200 · verified (6 published) |
| 16 | `/contact` | Dynamic (`ƒ`) | SSR | `app/contact/page.tsx` | 200 · verified |
| 17 | `/legal` | Static | SSG | `app/legal/page.tsx` | 200 · verified |
| 18–23 | `/legal/[slug]` × 6 | Dynamic params | SSG (6) | `app/legal/[slug]/page.tsx` | 200 · verified |
| 24 | `/does-not-exist` (any unknown path) | Not found | Dynamic | `app/not-found.tsx` | 404 · verified (DEF-01) |
| — | `/api/enquiry` | Route Handler | Dynamic | `app/api/enquiry/route.ts` | POST only; GET 405; OPTIONS 204 |
| — | `/sitemap.xml` | Metadata route | Generated | `app/sitemap.ts` | 23 URLs, all 200 |
| — | `/robots.txt` | Metadata route | Generated | `app/robots.ts` | verified |
| — | `/icon.svg` | Asset | Static | `app/icon.svg` | 200 |
| — | `/og-cover.jpg` | Asset | Static | `public/` | 200 |

Vehicle slugs (10, demo data): `maruti-suzuki-baleno-zeta`, `hyundai-i20-sportz`, `honda-wr-v-zx-cvt`, `bmw-5-series-530d`, `bmw-4-series-430i`, `lexus-es-300h`, `toyota-land-cruiser-prado`, `audi-a7-55-tfsi`, `porsche-panamera-4`, `audi-r8-v10-plus`. Legal slugs (6): `terms-and-conditions`, `privacy-policy`, `refund-cancellation-policy`, `shipping-delivery-policy`, `disclaimer`, `cookie-policy`.

**Reusable components (17 + 5 form files):** `Header`, `Footer`, `Logo`, `PageHero`, `CtaBand`, `VehicleCard`, `CarBrowser`, `VehicleSearchForm`, `Gallery`, `ProcessTabs`, `JsonLd`, `Icons`, `ContactForm`, `SellCarForm`, `VehicleEnquiryForm`, `Field`, `FormStatus`, plus hook `useEnquiry`.

**Navigation verified:** header 6 links, mobile menu (open → navigate → auto-close), footer 4 columns incl. 6 legal links, breadcrumbs on inner pages, active-link state, skip link as first Tab stop, 404 recovery button, service "Enquire Now" → contact preselect.

---

## 4. Feature-by-Feature Verification (summary)

Full matrix: **`REVORA_FEATURE_VERIFICATION.md`** (64 features, each with evidence).

| Domain | Assessed | ✅ Verified | 🟡 Partial | 🔵 UI only | ❓ Not verifiable | ❌ Not implemented |
| --- | --- | --- | --- | --- | --- | --- |
| General website (13) | 13 | 10 | 1 (a11y) | 0 | 0 | 2 (i18n, cookie banner) |
| Buy Cars (11) | 11 | 6 | 3 | 0 | 0 | 2 (sold status, test drive) |
| Sell Cars (6) | 6 | 1 | 4 | 0 | 1 | 0 |
| Enquiries (9) | 9 | 4 | 1 | 1 | 0 | 3 (callback, WhatsApp, storage) |
| PDI (4) | 4 | 1 | 0 | 0 | 0 | 3 |
| Finance (3) | 3 | 0 | 0 | 0 | 0 | 3 |
| Exchange (3) | 3 | 0 | 0 | 0 | 0 | 3 |
| Admin Panel (8) | 8 | 0 | 0 | 0 | 0 | 8 |
| Platform / SEO / multi-showroom (7) | 7 | 4 | 1 | 0 | 0 | 2 (headers, tests) |
| **Total** | **64** | **26** | **9** | **1** | **1** | **27** |

**Notable verified features:** home search → filtered Buy Cars, filters/sort/load-more/empty state, vehicle gallery, 3 forms with inline validation, contact category preselect from services, rate limit + honeypot, all SEO metadata, sitemap/robots, legal templates with review notice, 404.

**Features assessed but not built:** Admin panel (login, RBAC, inventory CRUD, sold status, leads, PDI/finance/exchange management, dashboard, access protection), PDI booking/checklist/report, Finance enquiry + EMI calculator, Exchange enquiry, Telugu/English switch, callback, WhatsApp, enquiry storage, available/sold status, test-drive booking, security headers, automated tests/lint, cookie banner.

---

## 5. Admin Panel Audit

**Result: NOT IMPLEMENTED — no admin panel, no authentication, no protected routes.**

| Requirement | Evidence | Status |
| --- | --- | --- |
| Secure login/logout | No `/admin` route (`GET /admin` → 404); no auth library, no middleware, no session code | ❌ Not implemented |
| Role-based permissions | No role/user model | ❌ Not implemented |
| Inventory create/edit/delete/update | `src/data/vehicles.ts` is a static array; no write path | ❌ Not implemented |
| Sold / available status management | No `status` field on the vehicle type or data | ❌ Not implemented |
| Lead and enquiry management | No lead storage; API forwards or discards | ❌ Not implemented |
| PDI / finance / exchange management | No such modules | ❌ Not implemented |
| Dashboard figures and analytics | No analytics, no dashboard | ❌ Not implemented |
| Unauthorised access protection | Nothing protected exists; `/admin` → 404 | ❌ Not implemented |

**Consequences:** content and inventory updates require editing TypeScript and redeploying; enquiries are not stored anywhere and cannot be reviewed in the system; the only way to read a lead is the configured email/webhook destination (currently none). If the business expects a self-service admin panel, it must be built, including authentication, roles, database and audit logging — none of which exist.

**Security note for future work:** when admin/auth is added, enforce server-side session checks on every admin route/action, hash passwords with a modern KDF, apply CSRF protection and rate limiting on login, and store leads in a database with per-showroom isolation (section 12).

---

## 6. Backend and Database Audit

### 6.1 API inventory

| Endpoint | Method | Purpose | Runtime | Auth |
| --- | --- | --- | --- | --- |
| `/api/enquiry` | `POST` | Accept Contact / Sell / Vehicle enquiry (multipart form) | Node (dynamic) | None (public, rate-limited) |
| `/api/enquiry` | `GET`, others | — | — | 405 Method Not Allowed |
| `/api/enquiry` | `OPTIONS` | CORS preflight-style response | 204, `Allow: OPTIONS, POST` | None |
| All other `/api/*` | any | No route exists | Next 404 | — |

### 6.2 Request handling flow (`src/app/api/enquiry/route.ts`)

1. Rate limit check by client IP → 429 with `Retry-After` message (lines 11–26, ~80–86).
2. Parse `multipart/form-data` via `request.formData()`; non-form request → 400 "Invalid form submission." (line 93).
3. `kind` allow-list (`contact`, `sell`, `vehicle`) → unknown → 400 "Unknown enquiry type." (line 98).
4. Honeypot: hidden field `website` non-empty → `{ok:true, delivered:true}` (line 102–104) — bot trap; no email is sent.
5. `validateEnquiry` → 422 `{ok:false, errors}` keyed by field.
6. Unexpected file fields → 400; photos (sell): ≤ 4, ≤ 5 MB each, type in `image/jpeg|png|webp` → 422.
7. Delivery:
   - `ENQUIRY_WEBHOOK_URL` set → POST multipart (summary + photos), 12 s timeout, non-OK → 502 "We could not reach the enquiry service…" (lines 142–168, 202).
   - else `RESEND_API_KEY` + `ENQUIRY_TO_EMAIL` set → Resend HTML/text email, 12 s timeout (lines 143, 185–199).
   - else → `{ok:true, delivered:false}` (verified).
   - Success → `{ok:true, delivered:true}`.
8. Responses are JSON; error messages are generic (no stack traces/paths).

### 6.3 Verified API behaviour (test evidence in `REVORA_TEST_RESULTS.md`)

| Case | Result |
| --- | --- |
| Empty/invalid fields | 422 with field errors; UI maps to inline messages; missing vehicle ref → 422 `vehicle` |
| JSON body instead of multipart | 400 |
| Unknown `kind` | 400 |
| `GET` | 405; `OPTIONS` → 204, `Allow: OPTIONS, POST` |
| Message 2,200 chars | 422 "Message must be 2,000 characters or fewer." |
| Sell photo declared `text/plain` | 422 "Photos must be JPG, PNG or WebP images." |
| Honeypot filled | 200 `{ok:true, delivered:true}` (intended trap) |
| `<script>alert(1)</script>` in name | 200; stored/forwarded as plain text; nothing reflected |
| 7th and 8th POST in 10 min | 429 "Too many requests. Please wait a few minutes and try again." |
| Identical valid contact submitted twice | 200 twice — **no duplicate detection** (DEF-08) |
| Valid submission with no env keys | 200 `{ok:true, delivered:false}`; UI: "Online delivery is not active yet… nothing was sent." |
| Real webhook/Resend delivery | **NOT VERIFIED** — unconfigured |
| 502 delivery-failure response | **NOT VERIFIED** — code path only |
| >4 photos / >5 MB | **NOT VERIFIED** — code limits only |

### 6.4 Database

- **No database exists.** No Prisma/Drizzle/Mongoose/SQL files, no schema, no migrations, no models, no relationships, no indexes, no connection strings.
- No reads or writes of persistent data. Nothing is stored on the server (submissions exist only in the request, then forwarded or discarded).
- **Consequences:** no lead history, no CRM visibility, no inventory source of truth, no showroom data separation, no analytics from first-party data. The "database audit" items (queries, indexes, relationships, access controls) are **not applicable** today.

### 6.5 Validation, sanitisation, abuse controls

- Shared rules in `src/lib/validation.ts`: required fields; name 2–80; Indian mobile regex `^(?:\+?91|0)?[6-9]\d{9}$`; email regex; year 1980–next year; km ≤ 15,00,000; price ≤ 10,00,00,000; message 10–2,000 chars; allow-listed categories and kinds; photos ≤ 4, ≤ 5 MB, JPEG/PNG/WebP.
- Sanitisation: `trim()`, length checks, control/NUL stripping in summary builder; no HTML escaping needed because output is JSON/plain text and React escapes any UI rendering.
- Rate limit: 6 requests / 10 min / IP, in-memory `Map`, keyed from `x-forwarded-for`/`x-real-ip` (SEC-03).
- No content dedupe (DEF-08); no CSRF token; no origin check (SEC-04).
- **Logging/monitoring:** none (SEC-06). No request IDs, no delivery failure alerts.

---

## 7. Security Audit (summary)

Full detail in **`REVORA_SECURITY_AUDIT.md`**. No Critical findings. No exploitation attempts were made; only local, safe tests.

| ID | Severity | Finding | Location | Business impact | Fix |
| --- | --- | --- | --- | --- | --- |
| SEC-01 | **High** | 2 dependency advisories via `postcss ≤ 8.5.22` (Next 15.5.31); fix = Next 16.5.3 (breaking) | `package-lock.json`; `npm audit` | Build-time exposure; open High advisory in dependency gate | Upgrade/test Next 16 or pin patched postcss via overrides |
| SEC-02 | Medium | No CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS on any response | `next.config.ts`; header probe | No XSS/clickjacking defence-in-depth; fails standard header checks | Add `headers()` in `next.config.ts` or at hosting layer |
| SEC-03 | Medium | Rate limiter in-memory per instance, resets on restart, trusts `X-Forwarded-For`, shares one bucket per IP across forms | `route.ts:11-26, 80-86` | Bypass via multiple instances/spoofed header; NAT users blocked | Shared store (Redis), trusted proxy IP, per-kind limits |
| SEC-04 | Medium | No Origin/Referer check or CAPTCHA on public POST; identical spam accepted | `route.ts` | Cross-site form spam to inbox/webhook once delivery is live | Origin check + Turnstile/hCaptcha + dedupe |
| SEC-05 | Low | Upload type/size checks trust client-declared MIME; no magic-byte validation | `route.ts:105-137` | Mislabelled files could reach webhook consumer; nothing stored locally | Verify file signatures; treat uploads as untrusted downstream |
| SEC-06 | Low | No security or delivery logging/monitoring | Project-wide | 429/502 spikes and failures are invisible | Structured logs + alerts (no PII) |
| SEC-07 | Low | Raw user text (incl. `<script>`) forwarded to email/webhook | `route.ts:50-78` | Safe today; risk if a future consumer renders HTML unescaped | Escape on render downstream; document contract |
| SEC-08 | Info | No auth/admin/DB/session/cookies → auth bypass, IDOR, SQL injection, open redirect, cookie theft do not apply | Project-wide | None today; those risks start when admin/DB is added | Address in the future admin threat model |

**Verified controls:** no secrets in source/bundles; only `.env.example` (empty); `X-Powered-By` absent; strict server validation; safe error messages; method restrictions; honeypot and rate limit working; no `dangerouslySetInnerHTML`/`eval`; React escaping; sandbox CSP on `/_next/image`; no third-party scripts (no analytics/Maps embed loaded).

---

## 8. SEO Audit

Source: `audit-reports/evidence/http-probe.json` (24 URLs).

| Check | Result | Evidence |
| --- | --- | --- |
| Page titles | Unique on all 24 URLs; vehicle titles 53–68 chars (4 above 60) | http-probe |
| Meta descriptions | Unique on all 24; lengths 84–216 chars (404 = 216) | http-probe |
| Canonical URLs | Present on all pages, absolute via `metadataBase`; **404 page canonical = homepage** (DEF-01) | http-probe; `layout.tsx:38`, `not-found.tsx:6` |
| Sitemap | 23 URLs (7 static pages + 10 vehicle pages + 6 legal pages; 404 excluded); all resolve 200; placeholder host `https://www.revora.in` | http-probe |
| Robots.txt | `Allow: /`, `Disallow: /api/`, sitemap URL, host | probe |
| Headings | 1 H1 on every page; no skips in server HTML; **`/buy-cars` live DOM `h1 → h3`** (DEF-02) | http-probe; cdp-probe |
| Image alt text | 0 missing across 24 pages and 12 browser runs | http-probe; cdp-probe |
| Open Graph / Twitter | Present on every page (title, description, url, image `/og-cover.jpg`, large card on home) | http-probe |
| Structured data | `Organization` + `WebSite` JSON-LD on home only; valid JSON; no vehicle `Offer` schema (appropriate for demo listings) | http-probe |
| Internal linking | 57/57 targets 200; breadcrumbs, related cars, footer, CTA links present | http-probe; ui-journey |
| Indexability | 404 `noindex, nofollow`; Buy Cars inventory hidden from non-JS crawlers (DEF-03); all other content server-rendered | curl |
| Duplicate metadata | None | http-probe |
| Local SEO (showroom) | No showroom/location pages, no `AutoDealer`/`LocalBusiness` schema, no NAP data (placeholder address), no Google Business Profile link | Source inspection |
| Vehicle detail metadata | Vehicle-specific title, description, canonical, OG image per slug | http-probe; `lib/seo.ts` |
| Ranking/indexing claims | **None made** — no Search Console, hosting or crawl data was available | — |

**SEO findings**

| ID | Severity | Location | Evidence | Impact | Fix |
| --- | --- | --- | --- | --- | --- |
| DEF-01 | Low | `not-found.tsx` + `layout.tsx:38` | 404 canonical = `https://www.revora.in` | Soft-duplicate signal on error page | Remove root `alternates.canonical` (set per page) or override canonical in `not-found` |
| DEF-03 (SEO side) | Medium | `/buy-cars` | Initial HTML has only loading text, 0 cards | Inventory page has no indexable listing content without JS | Server-render the default listing / pass `searchParams` to the page |
| DEF-02 | Low | `/buy-cars` card titles (`h3`) | Live DOM heading order `h1 → h3` | Minor a11y/SEO outline gap | Add an `h2` for the results section |
| SEO-01 | Low | `sitemap.ts`, `seo.ts` | Default host `https://www.revora.in`; no env set | Canonicals/sitemap/OG may point to wrong domain after deployment | Set `NEXT_PUBLIC_SITE_URL` to the real production origin before build |
| SEO-02 | Low | Vehicle pages | 4 titles > 60 chars; several descriptions < 120 chars; 404 description 216 chars | Truncation in SERP / thin snippets | Trim vehicle meta; give `not-found` no meta description or a short one |
| SEO-03 | Info | Whole site | No LocalBusiness/Dealer schema, no location landing pages | Weak local intent coverage for a showroom business | Add showroom/NAP schema and location pages once real address exists |

Placeholder contact details and lack of real inventory are **content blockers** for local SEO (see ARC-08), not coding defects.

---

## 9. Performance Audit

### 9.1 Build output (production)

| Route | Route size | First Load JS |
| --- | --- | --- |
| Shared chunks | — | 103 kB |
| `/` | 2.07 kB | 119 kB |
| `/buy-cars` | 3.46 kB | 121 kB |
| `/buy-cars/[slug]` | 3.12 kB | 115 kB |
| `/sell-your-car` | 3.84 kB | 116 kB |
| `/contact` | 4.99 kB | 111 kB |
| `/api/enquiry` | dynamic | — |
| Total pages generated | 30 (24 routes + metadata routes) | — |

Static pages are prerendered; only `/contact` and `/api/enquiry` run per request. No client-side data fetching for content pages; React hydration is limited to interactive islands (header, forms, car browser, gallery, tabs).

### 9.2 Lab measurements (headless Chrome, localhost, 1440×900 unless noted)

| Page | LCP | CLS | TTFB | JS transfer (first run) | Images (first run) |
| --- | --- | --- | --- | --- | --- |
| Home desktop | 168 ms | 0 | 8 ms | 130 kB | 90 kB |
| Home mobile (390) | 64 ms | 0 | 5 ms | cached* | cached* |
| Buy Cars desktop | 60 ms | **0.456** | 8 ms | cached* | 32 kB |
| Buy Cars mobile | 64 ms | (cached*) | 13 ms | cached* | cached* |
| Vehicle desktop | 336 ms | 0 | 22 ms | 3 kB | 4 kB |
| Vehicle mobile | 228 ms | 0 | 59 ms | cached* | cached* |
| Sell desktop | 140 ms | 0 | 8 ms | cached* | cached* |
| Contact desktop | 104 ms | 0 | 32 ms | 5 kB | cached* |
| Services / About / Legal / 404 | 88–120 ms | 0 | 12–42 ms | cached* | cached* |

\*Runs after the first share the headless Chrome cache (0 kB transfer), so transfer sizes on later runs are not meaningful. LCP/CLS are still measured. These are **lab numbers on localhost over HTTP**, not field Core Web Vitals; no CrUX/Search Console data is available.

### 9.3 Performance findings

| ID | Severity | Location | Evidence | Impact | Fix |
| --- | --- | --- | --- | --- | --- |
| DEF-03 | Medium | `CarBrowser.tsx`, `/buy-cars` | CLS **0.456** (poor; good < 0.1) desktop; server HTML has only fallback text | Visible layout jump when filters + cards insert after hydration; worse on slower devices/networks; Core Web Vitals "needs improvement" | Server-render initial results (page receives `searchParams`, renders grid + filters); reserve filter-panel space; keep client component only for interactions |
| DEF-04 | Low | `next.config.ts`; image responses | `/_next/image` → `Cache-Control: public, max-age=60, must-revalidate`; `/images/*.jpg` → `public, max-age=0` | Repeat visits revalidate optimised images; static images always revalidated | Set `images.minimumCacheTTL` (e.g., 30 days) and long cache headers for `/images/*` and `/_next/static/*` (already immutable) via `headers()` or CDN |
| PERF-01 | Info | Vehicle cards | Non-priority images load lazily; home hero uses `priority` | Fine; LCP element is text-backed hero | Keep; re-check with field data after launch |
| PERF-02 | Info | `/buy-cars` client JS | 121 kB first-load JS (largest route) | Acceptable | Will shrink the gap with server-rendered list option |
| PERF-03 | Info | API | Single small POST → JSON; no DB queries | Fast; no database queries exist to optimise | Recheck once delivery/storage is added |

**API efficiency & caching:** `POST /api/enquiry` does no I/O unless a webhook/Resend call is configured, with a 12 s timeout. HTML routes are static (`s-maxage=31536000` from Next, no CDN in front locally). No database queries exist.

---

## 10. Responsive UI/UX Audit

**Viewports checked:** 390×844 (true mobile emulation via CDP), 820 px (tablet screenshots reviewed), 1440×900 (desktop; screenshots reviewed). Laptop widths between 820 and 1440 px were not tested individually; the CSS uses fluid grids with breakpoints at 640 / 860 / 1000 / 1080 px.

| Check | Result | Evidence |
| --- | --- | --- |
| Loads without blank screen or broken layout | Pass on every page | QA screenshots, tablet screenshots, 24-page crawl |
| Navigation and footer links | All work; mobile menu opens (6 links), navigates and closes automatically; active states correct | `ui-journey.json`; QA output |
| Header at 390 px | CTA "Sell Your Car" + hamburger; logo left; no wrap/overlap | QA + tablet screenshots |
| Header at 820 px | Same compact header; hero fits on one line | `tablet-home.jpg` |
| Home hero + search panel | Search panel overlaps hero bottom on desktop/tablet and sits cleanly on mobile | `tablet-home.jpg`; QA screenshots |
| Buy Cars cards | 3 columns desktop, 2 columns at 820 px, 1 column at 390 px; filter grid 4 → 2 → 1 columns | `tablet-buycars.jpg`; QA output |
| Vehicle page | Breadcrumb, title + price row, warning panel, large gallery, 3 thumbnails, 2-column spec grid, sections stack correctly | `tablet-vehicle.jpg`; QA output |
| Horizontal overflow | 0 overflowing elements in 41 QA cases + 3 tablet shots | QA + tablet output |
| Images | All load (28/28 on home desktop); 0 broken; 0 missing alt | `cdp-probe.json` |
| Empty state | "No demo listings match these filters" with a reset action | QA output |
| Loading state | Buy Cars shows a "Loading demonstration inventory…" fallback; form buttons show a sending state (code-inspected) | curl; `useEnquiry.ts` |
| Error states | Inline field errors + status panel; focus moves to the first invalid field | QA output |
| Success / failure states | Honest "not configured" notice verified; real success, network failure and 502 states are code-only (NOT VERIFIED) | `FormStatus.tsx`; QA output |
| Branding and typography | Consistent logo, orange accent, Manrope/Inter headings, eyebrow labels, buttons, card radii, breadcrumbs, dark page heroes across all pages | Screenshots reviewed |
| Forms UX | Visible labels, required markers, help text, inline errors, category select with sensible default, file upload rules shown, demo notice on sell page | QA + source inspection |
| Accessibility basics | 0 unlabeled controls; 0 missing alt; skip link first Tab stop; `aria-expanded` on menu; `aria-pressed` on gallery thumbs; tab roles on process tabs; labelled sections | `cdp-probe.json`; QA output |
| Heading order | Correct in server HTML; `/buy-cars` live DOM `h1 → h3` (DEF-02) | `http-probe.json`; `cdp-probe.json` |
| Full keyboard traversal / focus-ring visibility | Only the first Tab stop was checked; full Tab order, focus rings, Escape-to-close menu not tested | — (NOT VERIFIED) |
| Telugu / English switching | Not present; the site is English only | Source inspection |

**UI/UX verdict:** visually strong, consistent and professional at all three tested widths. The only visible defects are the heading skip on Buy Cars and the layout shift on the same page (DEF-03).

---

## 11. Test Results (summary)

Full matrix in **`REVORA_TEST_RESULTS.md`**. Environment: production build on localhost, headless Chrome, fictional data only.

| Result | Count |
| --- | --- |
| PASS | 55 |
| FAIL | 8 |
| NOT VERIFIED | 13 |
| NOT IMPLEMENTED | 3 |
| **Total** | **79** |

- **FAIL:** `/buy-cars` heading skip (TR-28); no duplicate detection (TR-55); 404 canonical (TR-68); missing security headers (TR-69); npm advisories (TR-71); `/buy-cars` CLS 0.456 (TR-75); inventory not in initial HTML (TR-78); short image cache headers (TR-79).
- **NOT VERIFIED:** clear-filters click, four individual filters, three sort modes, bogus-category handling, valid image upload end to end, client upload limits, loading state, network-failure message, 502 message, **real webhook/Resend delivery**, success panel, upload count/size limits, lint.
- **NOT IMPLEMENTED:** `/admin` login page, Telugu/English switch, automated test suite.
- **Commands:** `npx tsc --noEmit` exit 0 · `npm run build` exit 0 (30 pages, no warnings) · `npm audit` 2 advisories · `scripts/qa-cdp.mjs` exit 0 · audit probes exit 0.

---

## 12. Multi-Showroom Isolation Audit

**Model assumed by the brief:** REVORA builds an individually developed website for each showroom. It is not a SaaS platform with tenants.

| Requirement | Finding | Status |
| --- | --- | --- |
| Separate showroom domains | Each deployment sets its own `NEXT_PUBLIC_SITE_URL`; default is the shared placeholder `https://www.revora.in` (must be set per deployment) | Partially supported (config) |
| Separate branding and content | Content in `src/data/*.ts` per copy; brand name "REVORA" hardcoded in ~20 files outside the config (DEF-10) | Partially supported |
| Separate inventory | Static `vehicles.ts` per deployment | Supported (by code copy) |
| Separate admin credentials | No admin, no credentials exist anywhere | Not applicable |
| Separate customer enquiries | Each deployment sends leads only to its own env-configured webhook/email; nothing is stored | Supported (config) — unverified because delivery is unconfigured |
| Separate database / isolated tenant data | No database exists; isolation = separate deployment | Supported (no data to leak) |
| No cross-showroom data leakage | No shared runtime state, no shared DB, no cookies, no accounts; rate limiter is per-instance | Supported |
| Independent configuration and deployment | Separate repo copy + env; no shared infrastructure code in the project | Supported |

**Risks to manage:**

1. **Shared destination risk:** if two showroom deployments are configured with the same webhook URL or the same `ENQUIRY_TO_EMAIL` mailbox, leads will mix. This is a deployment/configuration risk, not code leakage. Use one destination per showroom and document ownership.
2. **Shared default domain:** if `NEXT_PUBLIC_SITE_URL` is not set for a deployment, its sitemap, canonical and OG URLs all point to `https://www.revora.in` — duplicate-domain and mis-ranking risk across showrooms (SEO-01).
3. **Hardcoded brand:** `Logo.tsx`, `layout.tsx` metadata, page metadata, `api/enquiry/route.ts` email subject/from-name (`REVORA`), and `FormStatus.tsx` all hardcode "REVORA" outside `src/data/site.ts`. A new showroom needs source edits, and a missed string mis-brands the site or its emails (DEF-10).
4. **No showroom entity:** there is no showroom ID, tenant field or ownership model. This is safe today because no data is stored. **If a database or admin panel is added, tenant isolation must be designed from the start** (tenant ID on every record, row-level scoping, per-tenant credentials) so one showroom cannot read another's leads or inventory.
5. **No accidental sharing today:** no customer information is written to disk, logs, cookies, localStorage or shared services. The only outbound data is the optional enquiry delivery.

**Verdict:** the architecture is a **single-site, independently deployed static website** and is compatible with "one website per showroom" as long as each showroom gets its own deployment and its own delivery destination. Multi-showroom readiness is limited by hardcoded branding and the unconfigured delivery pipeline (rating 4/10).

---

## 13. Missing Features

**Business modules absent from the codebase (previously listed as "complete"):**

- **Admin Panel:** login/logout, role-based permissions, inventory CRUD, sold/available status, lead management, PDI/finance/exchange management, dashboard and analytics, unauthorised-access protection (8 items).
- **Database / persistence:** no DB, schema, migrations, ORM, storage or lead inbox.
- **PDI:** booking, checklist/report, admin management; the "Car Inspection Coordination" service is hidden (`published:false`).
- **Finance:** finance enquiry form, EMI calculator, lender-approval disclosure.
- **Exchange:** exchange enquiry form, old-car information collection, admin management.
- **Buy/Sell extras:** available/sold status, test-drive booking, duplicate detection, callback request, WhatsApp link, clickable phone/email (placeholders only).
- **Localisation:** Telugu/English switching (English only).
- **Privacy/consent:** cookie consent banner (no cookies are set).
- **Platform hardening:** security headers, CAPTCHA/origin check, production rate limiting, logging/monitoring, automated tests, lint configuration.
- **Local SEO:** showroom/location pages, `AutoDealer`/`LocalBusiness` structured data, verified Google Maps embed (placeholder only).
- **Live content:** real contact details, real inventory and photos, completed legal documents (placeholders + review notice present).

---

## 14. Bugs and Defects

| ID | Severity | Affected file / page / API | Evidence | Business impact | Recommended solution |
| --- | --- | --- | --- | --- | --- |
| DEF-01 | Low | `/does-not-exist`; `app/layout.tsx:38`, `app/not-found.tsx` | 404 HTML canonical = `https://www.revora.in` (inherits root layout); robots correctly `noindex, nofollow` | Error page signals the homepage as canonical | Remove root `alternates.canonical` and set canonical per page, or override in `not-found` |
| DEF-02 | Low | `/buy-cars` car cards (`VehicleCard.tsx`) | Live DOM: `h1` then `h3` with no `h2` (both desktop and mobile) | Minor accessibility/SEO outline gap | Add an `h2` for the results section (visually hidden if needed) |
| DEF-03 | Medium | `/buy-cars`; `CarBrowser.tsx` | Initial HTML has only "Loading demonstration inventory…": 0 cards, 0 filter panel; lab CLS **0.456** desktop | Layout jump after hydration; inventory invisible without JavaScript | Server-render the initial results (pass `searchParams` to the page) and reserve space; keep client code for interactions only |
| DEF-04 | Low | Image caching (`next.config.ts`) | `/_next/image` → `public, max-age=60, must-revalidate`; `/images/hero.jpg` → `public, max-age=0` | Repeat visitors revalidate images; extra origin requests | Configure `images.minimumCacheTTL` and long-lived cache headers for `/images/*` |
| DEF-05 | Medium | All HTML responses; `next.config.ts` | No CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS (SEC-02) | No defence-in-depth; fails standard header checks | Add `headers()` in `next.config.ts` or at the proxy/CDN |
| DEF-06 | Medium | `api/enquiry/route.ts:11-26, 80-86` | In-memory Map, resets on restart, trusts `X-Forwarded-For`, one shared bucket per IP across all forms; NAT users hit 429 during testing (SEC-03) | Abuse bypass with multiple instances/spoofed header; legitimate users blocked | Shared store with TTL, trusted proxy IP, per-kind limits, eviction instead of full clear |
| DEF-07 | Medium | `api/enquiry/route.ts` POST | No Origin/Referer check, no CAPTCHA; cross-site form POST accepted (SEC-04) | Spam to inbox/webhook once delivery is live | Origin allow-list check + Turnstile/hCaptcha |
| DEF-08 | Low | `api/enquiry/route.ts` | Two identical valid submissions both returned 200 (TR-55) | Duplicate leads/spam emails | Short-window hash dedupe of kind + contact + message |
| DEF-09 | High | `package-lock.json` (postcss via `next@15.5.31`) | `npm audit`: 2 vulnerabilities (1 high, 1 moderate); fixes require `next@16.5.3` (SEC-01) | Open High advisory in dependency scans; build-pipeline exposure | Upgrade/test Next 16 or override postcss to patched version |
| DEF-10 | Low | ~20 files outside `src/data/site.ts` | Hardcoded "REVORA" (Logo, layout metadata, page metadata, API email subject/from-name, FormStatus) | Each showroom needs source edits; risk of mis-branded site/emails | Centralise brand strings in one config object |

No other functional defects were found in the tested pages, links, forms, API codes or layouts.

---

## 15. Technical Debt

| ID | Area | Evidence | Effect | Recommendation |
| --- | --- | --- | --- | --- |
| TD-01 | No automated tests | No test framework or files; only `scripts/qa-cdp.mjs` and audit tools | Regressions rely on manual runs | Add API tests (validation, rate limit, honeypot) and a small route smoke test in CI |
| TD-02 | No lint | No ESLint config, no `lint` script | Style and hook mistakes not caught | Add `eslint-config-next` + `npm run lint` |
| TD-03 | Single 2,845-line CSS file | `src/app/globals.css` | Harder to maintain and review | Split by section/component when the site grows |
| TD-04 | Unused exports | `IconCar` (`Icons.tsx:90`), `IconCheck` (`:165`), `IconUpload` (`:191`) | Dead code (tree-shaken, harmless) | Remove or use them |
| TD-05 | Static data, no CMS | `src/data/vehicles.ts`, `site.ts`, `legal.ts` | Every content change needs a code edit and redeploy (ARC-02) | Add CMS/DB or a documented content workflow |
| TD-06 | In-memory rate limiter | `route.ts:13, 24` | Not production-grade (DEF-06) | Replace with shared store |
| TD-07 | Duplicate asset | `public/og-cover.jpg` and `public/images/og-cover.jpg` are identical (121,820 bytes each) | Unneeded duplicate | Keep one file and update references |
| TD-08 | No logging/monitoring | No logger anywhere in `src/` (SEC-06) | Failures and abuse invisible | Add structured logs and alerts |
| TD-09 | Version control | `git ls-files` tracks only `README.md`; all app files untracked (ARC-06) | No history or review trail | Commit the project after approval |
| TD-10 | Legal and contact placeholders | `legal.ts` bracketed placeholders + `legalReviewNotice`; `site.ts` placeholders and `href:null` | Manual fill and review needed before launch | Track as launch content tasks with owners |

---

## 16. Deployment Readiness

**Deployment target requirements:**

- A **Node.js host** (Vercel, Netlify with Next runtime, a Node server, etc.). The project cannot be exported as a fully static site because `/api/enquiry`, `/contact` (dynamic) and `next/image` optimisation need a server.
- HTTPS at the edge/proxy; set HSTS and the other security headers there if not in `next.config.ts`.
- Environment variables set per deployment (see 2.4): `NEXT_PUBLIC_SITE_URL`, plus one delivery path (`ENQUIRY_WEBHOOK_URL` **or** `RESEND_API_KEY` + `ENQUIRY_TO_EMAIL` + `ENQUIRY_FROM_EMAIL`).
- Resend domain verification (SPF/DKIM) if email delivery is used.
- No database or storage to provision (none exists).

**Pre-launch checklist**

| # | Item | Status |
| --- | --- | --- |
| 1 | Production build passes; 0 type errors | ✅ Ready |
| 2 | All 24 pages load; links/images clean; sitemap/robots correct | ✅ Ready |
| 3 | Responsive 390/820/1440; forms, filters, gallery, nav verified | ✅ Ready |
| 4 | `.env.local`/production env configured; **enquiry delivery verified end-to-end** (webhook or Resend, plus success/502/network states) | ❌ Blocker |
| 5 | Real contact details: phone, WhatsApp, email, hours, address, map embed, socials (or remove the slots) | ❌ Blocker |
| 6 | `NEXT_PUBLIC_SITE_URL` set to the real domain; OG image/canonical/sitemap confirmed | ❌ Blocker |
| 7 | Legal documents reviewed by a qualified person; placeholders replaced; review notice removed | ❌ Blocker |
| 8 | Real inventory and photos (or launch clearly without inventory; remove demo labels/notice) | ❌ Blocker |
| 9 | Security headers, rate-limit hardening, origin check/CAPTCHA | ❌ Blocker (hardening) |
| 10 | High dependency advisory resolved or accepted in writing with a plan | ❌ Blocker (or accepted risk) |
| 11 | Error monitoring/logging and a named lead for enquiries | ⚠️ Missing |
| 12 | Project committed to version control | ⚠️ Missing |
| 13 | `/buy-cars` SSR + CLS fix, heading fix, 404 canonical, image cache (quality, not launch-stopping) | ⚠️ Recommended |

**Deployment verdict:** the build is deployable and stable, and the public website would work technically — but launching today would publish placeholder contact details, unreviewed legal text and a form that silently sends nothing. **NOT READY FOR PRODUCTION.**

---

## 17. Recommended Fix Priority

| Priority | Fix | Findings | Rough effort |
| --- | --- | --- | --- |
| **P0 — before launch** | Configure delivery (webhook or Resend) and test a real submission; verify success, loading, network-failure and 502 UI states | ARC-01; TR-48…TR-54 | 0.5–1 day + env setup |
| **P0** | Fill real contact details, WhatsApp link, map embed, social links or remove slots; set real domain | ARC-08; F-37 | 0.5 day |
| **P0** | Legal review and replace placeholders; remove review notice after sign-off | ARC-08; F-61 | External review |
| **P0** | Replace demo inventory/images with real listings (or launch as "no listings yet") | ARC-08; F-14 | Content task |
| **P0** | Add security headers (CSP, nosniff, frame, referrer, permissions, HSTS) | DEF-05; SEC-02 | 0.5 day |
| **P1 — hardening** | Replace in-memory rate limiter with shared store; add Origin check + Turnstile; duplicate suppression | DEF-06, DEF-07, DEF-08; SEC-03, SEC-04 | 1–2 days |
| **P1** | Resolve the postcss/Next advisory (upgrade to Next 16.5.3 with QA, or pin patched postcss) | DEF-09; SEC-01 | 0.5–1 day |
| **P1** | Server-render Buy Cars results; fix CLS, heading skip, 404 canonical, image cache | DEF-01…DEF-04; ARC-04 | 1 day |
| **P1** | Commit the project to git; add ESLint + basic automated tests | TD-01, TD-02, TD-09 | 0.5 day |
| **P2 — planned features** | Decide scope: Admin panel + auth + database + lead inbox; PDI; Finance/EMI; Exchange; Telugu/English; showroom-local SEO; multi-showroom config | ARC-02, ARC-03, ARC-05; sections 12–13 | Separate project phase |
| **P2** | Logging/monitoring, upload magic-byte checks, centralise brand config, CSS split, asset cleanup | TD-03…TD-08; SEC-05, SEC-06 | 1–2 days |

---

## Final Status

| Rating area | Score | Summary |
| --- | --- | --- |
| Functional completeness (against the full brief) | **4 / 10** | 26/64 features fully verified; all business modules (admin, DB, PDI, finance, exchange, lead handling, i18n) absent |
| UI/UX quality | **9 / 10** | Consistent, polished, responsive at 390/820/1440; minor a11y heading gap; strong empty/error states |
| Backend reliability | **5 / 10** | Validation, status codes, honeypot and rate limit verified; no persistence; delivery and success/error UI paths unverified |
| Security | **6 / 10** | No Critical; one High dependency advisory; three Medium hardening findings; no secrets; good validation |
| SEO readiness | **7 / 10** | Metadata, sitemap, robots, OG, alt text, internal links verified; client-rendered listing page, 404 canonical, placeholder domain |
| Performance | **7 / 10** | Small static bundles, fast lab LCP; one poor CLS route (0.456); short image cache; lab-only data |
| Mobile responsiveness | **9 / 10** | True 390 px emulation, 820 and 1440 verified; no horizontal overflow; menu, gallery, forms work |
| Multi-showroom readiness | **4 / 10** | Independent static deployment per showroom is supported with no shared data; branding hardcoded; delivery destination must be per-deployment |
| Production readiness | **3 / 10** | Build is stable, but delivery is unconfigured, content/legal are placeholders, security hardening is missing, 27 features are absent |

### Final status: ❌ NOT READY FOR PRODUCTION

**Blockers that must be fixed before launch:**

1. **Enquiry delivery:** configure `ENQUIRY_WEBHOOK_URL` or Resend keys; verify delivery end to end and the success/loading/network-error/502 states. Today every valid form says nothing was sent.
2. **Contact details and domain:** replace all placeholders in `src/data/site.ts`; add real WhatsApp/phone/email/map/social data or remove the slots; set `NEXT_PUBLIC_SITE_URL` to the real HTTPS domain.
3. **Legal:** qualified review of all 6 documents; fill bracketed fields; remove the review notice only after sign-off.
4. **Inventory content:** replace the 10 demo cars and demo/AI-generated photos with real listings, or launch explicitly without inventory.
5. **Security hardening:** add security headers; replace the in-memory rate limiter; add an origin check/CAPTCHA; resolve or formally accept the High dependency advisory.
6. **Scope decision:** if the business expects an admin panel, DB, PDI, finance, exchange and language switching, those 27 features must be built and audited — they do not exist today.

**When could it move to "READY AFTER MINOR FIXES"?** Only for the *public-website scope*: after blockers 1–4 and the security-header/rate-limit fixes are done and re-verified, the site would be a launch-ready marketing and enquiry website. For the full brief in the audit request, it remains **NOT READY**. No issue was fixed during this audit; remediation awaits explicit approval.

---

## Terminal Summary

| Metric | Result |
| --- | --- |
| Pages audited | **24** public URLs (23 sitemap URLs + 404) + 1 API route + sitemap/robots/icon/og assets |
| Features verified | **64** assessed: 26 fully verified · 9 partially · 1 UI only · 1 not verifiable · 27 not implemented |
| Tests passed | **55** |
| Tests failed | **8** |
| Tests not verified | **13** (plus 3 not-implemented test area markers) |
| Critical security findings | **0** |
| High security findings | **1** (postcss/Next dependency advisory; SEC-01) |
| Medium security findings | **3** (security headers; rate limiter; no origin check/CAPTCHA) |
| Missing features | Admin panel (login, RBAC, inventory CRUD, sold status, lead management, PDI/finance/exchange management, dashboard, access protection); database/lead storage; PDI; Finance/EMI; Exchange; Telugu/English switch; callback; WhatsApp; sold status; test-drive booking; cookie banner; security headers; automated tests/lint; live enquiry delivery |
| Production readiness | **NOT READY FOR PRODUCTION** — blockers: delivery unconfigured, placeholder contact/legal content, demo inventory, security hardening, missing business modules |
| Code changes made during audit | **None** |
