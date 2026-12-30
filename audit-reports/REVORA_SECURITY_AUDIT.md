# REVORA — Security Audit

- **Audit date:** 30 December 2026
- **Scope:** the REVORA project (`D:\REVORA`), exercised only on the local production build at `http://localhost:3000`. No production system was touched and no real user data was accessed.
- **Approach:** defensive review by source inspection (`src/`, `next.config.ts`, `package.json`), HTTP header/route probes, `npm audit`, and safe local API tests with fictional data. No destructive payloads or exploitation attempts were made.
- **Constraint:** audit only — no code, dependency or configuration was changed.

## 1. Findings summary

| ID | Severity | Title | Location |
| --- | --- | --- | --- |
| SEC-01 | High | Vulnerable transitive dependency: `postcss <=8.5.22` via `next@15.5.31` | `package-lock.json` (npm audit) |
| SEC-02 | Medium | Missing HTTP security headers (CSP, nosniff, frame, referrer, permissions, HSTS) | `next.config.ts`; all HTML responses |
| SEC-03 | Medium | Rate limiter is in-memory, per-instance, trusts forwarded IP headers, resets on restart | `src/app/api/enquiry/route.ts:11-26, 80-86` |
| SEC-04 | Medium | No origin/referer check or CAPTCHA on the public POST endpoint | `src/app/api/enquiry/route.ts` |
| SEC-05 | Low | Upload validation trusts client-declared MIME type and size; no magic-byte check | `src/app/api/enquiry/route.ts:105-137` |
| SEC-06 | Low | No security logging or monitoring of failed deliveries, 429s or suspicious input | Project-wide (no logger) |
| SEC-07 | Low | User text forwarded verbatim (including `<script>`) into email/webhook summary | `src/app/api/enquiry/route.ts:50-78` |
| SEC-08 | Informational | No authentication, admin, database, sessions or redirects exist — those risk classes do not apply, but also provide no protection layer | Project-wide |

Positive findings and non-applicable areas are in sections 3 and 4.

## 2. Findings in detail

### SEC-01 — Vulnerable dependency: postcss via Next 15 (High)

- **Severity:** High (as rated by the scanner)
- **Location:** `node_modules/postcss` pulled in by `next@15.5.31` (`package.json` → `next: 15.5.31`)
- **Evidence:** `npm audit` reports `postcss <=8.5.22`, **2 vulnerabilities (1 high, 1 moderate)**:
  - High: PostCSS XSS via unescaped `</style>` in CSS stringify output — GHSA-qx2v-qp2m-jg93
  - High-advisory group: arbitrary file read / information disclosure via attacker-controlled `sourceMappingURL` in CSS comments — GHSA-6g55-p6wh-862q, GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849
  - Fix path: `npm audit fix --force` → installs `next@16.5.3` (breaking major upgrade).
- **Business impact:** postcss is a **build-time** tool here. The site does not process user-supplied CSS, and nothing reads `sourceMappingURL` at runtime, so remote exploitation of a visitor is unlikely. The risk is mainly to the build/CI pipeline (e.g., if untrusted CSS is ever built) and to any future dependency gate or client security requirement. It is still an open High advisory on a production dependency tree.
- **Recommended fix:** Plan and test a Next 16 upgrade (`next@16.5.3`) after the audit, or faster: check whether the patched `postcss@8.5.23+` can be pinned through an npm `overrides` entry with the current Next 15. Verify with `npm audit` and a full rebuild + QA run. Do not use `--force` without testing.

### SEC-02 — Missing HTTP security headers (Medium)

- **Severity:** Medium
- **Location:** `next.config.ts` (only `reactStrictMode`, `poweredByHeader`, `images`); no `headers()` block and no middleware
- **Evidence:** response header probe (`audit-reports/evidence/http-probe.json`, keys `csp/xcto/xfo/referrer/hsts`):

  | Response | CSP | X-Content-Type-Options | X-Frame-Options | Referrer-Policy | HSTS | Permissions-Policy |
  | --- | --- | --- | --- | --- | --- | --- |
  | `/` (HTML) | no | no | no | no | no | no |
  | CSS / JS assets | no | no | no | no | no | no |
  | `/images/hero.jpg` | no | no | no | no | no | no |
  | `/api/enquiry` | no | no | no | no | no | no |

  Only `/_next/image` returns a sandbox CSP (`script-src 'none'; frame-src 'none'; sandbox`) for its own image responses. `X-Powered-By` is correctly absent (`poweredByHeader:false`).
- **Business impact:** no defence-in-depth for XSS or clickjacking: the site can be framed by other sites, browsers may MIME-sniff, and no referrer or feature restrictions apply. With no login or admin, the direct exploit risk is low-to-moderate, but this is a standard launch requirement and a common check in security reviews/monitoring.
- **Recommended fix:** add a `headers()` block in `next.config.ts` (or set them at the hosting/CDN layer) for `/:path*`: `Content-Security-Policy` (start in report-only; the site needs `'self'` for scripts, inline styles are not used, `img-src 'self' data:`, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and HSTS at the HTTPS terminator. Re-test with the header probe.

### SEC-03 — Rate limiter weaknesses (Medium)

- **Severity:** Medium
- **Location:** `src/app/api/enquiry/route.ts` lines 11–26 (constants, `attempts` Map, `isRateLimited`) and around line 80–86 (`clientKey`)
- **Evidence:** `RATE_LIMIT = 6`, `RATE_WINDOW_MS = 10 min`, `attempts = new Map<string, number[]>()`. Observed: 7th and 8th POSTs in the window → `429 "Too many requests…"`; after a server restart the same IP could post again immediately. Key is derived from request headers `x-forwarded-for` / `x-real-ip` (client-supplied unless a trusted proxy overwrites them). The map is cleared entirely when `attempts.size > 5000` (line 24).
- **Business impact:**
  - In serverless or multi-instance hosting each instance has its own counter, so the effective limit multiplies; a restart clears it.
  - A client can rotate `X-Forwarded-For` to bypass the limit if the deployment is not behind a proxy that sets it.
  - Because the limit is shared by IP across all four form kinds, real users behind one office/NAT IP can be blocked for 10 minutes after 6 submissions (observed during this audit when repeated test posts triggered 429s).
- **Recommended fix:** use a shared store (e.g., Redis/Upstash with TTL) in production; derive the IP from a trusted header only (or the platform's connection IP); consider separate limits per form kind and a slightly higher allowance for shared IPs; keep the honeypot. Do not clear the whole map on overflow — evict the oldest entries instead.

### SEC-04 — Public POST endpoint has no origin check or CAPTCHA (Medium)

- **Severity:** Medium
- **Location:** `src/app/api/enquiry/route.ts` (`POST`); `src/components/forms/*` (honeypot field `website`)
- **Evidence:** a bot filling the hidden `website` field receives a fake success `{ok:true, delivered:true}` (line 102–104) — good bot handling. However, there is no `Origin`/`Referer` check, no CAPTCHA/token, and no CSRF token: a plain cross-site HTML form can POST here with any content. Test `TR-55` also shows identical submissions are both accepted.
- **Business impact:** if delivery is enabled, third parties can spam the business inbox/webhook and consume the email/webhook quota; the only barriers are the in-memory rate limit (SEC-03) and the honeypot (trivial for targeted bots). No user session or account can be hijacked because there is no state.
- **Recommended fix:** reject POSTs whose `Origin` (or `Referer`) is not the site's own origin (allow configured site origin + `localhost` in dev); optionally add Cloudflare Turnstile/hCaptcha to the forms; add content-level duplicate suppression (hash of kind + fields + message within a short window); keep limits and honeypot.

### SEC-05 — Upload validation trusts client-declared type and size (Low)

- **Severity:** Low
- **Location:** `src/app/api/enquiry/route.ts` (photo loop, lines ~105–137); shared constants in `src/lib/validation.ts`
- **Evidence:** API checks `file.type` against `image/jpeg`, `image/png`, `image/webp`, size ≤ 5 MB, count ≤ 4. A file declared `text/plain` was rejected with 422 (test `TR-47`). No magic-byte/signature inspection is done; a mislabelled file with a valid declared type would pass. Photos are not stored on the server (forwarded to a webhook only when configured).
- **Business impact:** low — no files are written to disk or served back; the risk depends on what the configured webhook does with uploaded files. A malicious file could reach the team's inbox/automation under an image extension.
- **Recommended fix:** verify file signatures (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF….WEBP`) in the route; keep size/count limits on both client and server; document that the webhook consumer must treat uploads as untrusted.

### SEC-06 — No security logging or monitoring (Low)

- **Severity:** Low
- **Location:** project-wide; the only API route has no logger (only default Next.js stdout lines in `/tmp/revora-audit-server.log`)
- **Evidence:** no logging library, no `console` calls in `src/` (grep returned none), no request IDs. Delivery failures (502 code path, line 202) and rate-limit hits (429) leave no trace beyond Next's default access lines.
- **Business impact:** failed or blocked enquiries cannot be detected; abuse spikes go unnoticed; no audit trail exists for lead handling.
- **Recommended fix:** add minimal structured logging (timestamp, kind, outcome, status, hashed IP — no message/contact body) with an alert threshold for 429/502 rates; configure hosting log drains.

### SEC-07 — User text forwarded verbatim to delivery targets (Low)

- **Severity:** Low
- **Location:** `src/app/api/enquiry/route.ts` lines 50–78 (`buildSummary`, `buildSubject`)
- **Evidence:** a name containing `<script>alert(1)</script>` was accepted (200) and the JSON response reflects nothing (test `TR-62`). The same raw text is placed into the plain-text email / webhook JSON. React escapes it when any stored value is rendered in a UI (there is no UI showing it). If a future webhook consumer renders HTML without escaping, the payload could execute there.
- **Business impact:** none on this website today; a conditional risk for future admin panels or HTML email templates.
- **Recommended fix:** treat stored/forwarded lead text as untrusted downstream (escape on render, use text templates); optionally strip angle brackets or control characters from the email summary; do not change the JSON structure.

### SEC-08 — No authentication / admin / database (Informational)

- **Severity:** Informational
- **Location:** project-wide
- **Evidence:** no login, session, cookie, role, middleware, ORM or database code exists. `/admin` returns 404. `git ls-files` tracks only `README.md`; no `.env`/`.env.local` exists; only `.env.example` with empty values is present.
- **Business impact:** the classic server-side risks (broken auth, privilege escalation, IDOR, SQL/NoSQL injection, session theft, CSRF against a logged-in user, database access control) **do not exist today**. When an admin panel or database is added, these must be designed and audited from scratch.
- **Recommended fix:** none now; include them in the threat model of the future admin/database work.

## 3. Verified positive controls

| Control | Evidence |
| --- | --- |
| No secrets, API keys or tokens in source, bundles or env files | `grep` over `src/`, `scripts/`, `README.md`, `package.json` → no matches; only `.env.example` with empty placeholders; no `.env*` in git |
| `X-Powered-By` removed | `poweredByHeader: false`; header probe shows absent |
| Server-side validation is shared and strict | `src/lib/validation.ts`: required fields, Indian mobile regex, email regex, year 1980–next year, km ≤ 15,00,000, price ≤ 10,00,00,000, message ≤ 2,000 chars, allow-listed kinds and categories; tested 400/422 responses |
| Safe error responses | API returns generic messages and field-level validation text; no stack traces or internal paths |
| Method restrictions | `GET /api/enquiry` → 405; `OPTIONS` → 204 with `Allow: OPTIONS, POST` |
| Honeypot and rate limit | Fake-success on `website` field; 429 after 6 POSTs / 10 min (with the caveats in SEC-03) |
| No SQL / No database | No ORM, no SQL, no DB connection string anywhere |
| No dangerouslySetInnerHTML, no `eval` | Source inspection of all `src/` files |
| No user-controlled redirects or links | No redirect params; no external `target=_blank` links; external URLs are only static Unsplash/font docs in scripts and data |
| Image optimisation responses are sandboxed | `/_next/image` sets `Content-Security-Policy: script-src 'none'; frame-src 'none'; sandbox` |
| React output escaping | All rendered lead/page text goes through JSX text nodes; no raw HTML injection points |
| CSP not needed for third-party scripts | No analytics, no ad scripts, no embeds (Google Maps is a placeholder, not loaded) |
| HTTPS | Local HTTP only; production HTTPS/HSTS must be verified at hosting time (see SEC-02) |

## 4. Risk classes checked and found not applicable (today)

| Area from the checklist | Result | Reason |
| --- | --- | --- |
| Authentication weaknesses | Not applicable | No login or accounts exist |
| Authorization / IDOR | Not applicable | No user-owned resources or object IDs exposed |
| Admin route protection | Not applicable | No admin area exists (`/admin` → 404) |
| SQL / NoSQL injection | Not applicable | No database, no queries; input is only forwarded as text |
| XSS | Low residual risk | React escapes all rendered content; no raw HTML sinks; CSP absent (SEC-02) |
| CSRF | Low residual risk | No session state to abuse; cross-site form spam possible (SEC-04) |
| Open redirects | Not applicable | No redirect parameters or dynamic redirects |
| File upload | Low | Type/size/count checked; no magic-byte check; nothing stored locally (SEC-05) |
| API abuse / rate limiting | Medium | Present but in-memory and header-trusting (SEC-03, SEC-04) |
| CORS | Not applicable | No `Access-Control-Allow-Origin` headers; responses are not readable cross-origin; simple cross-site POST is still possible (SEC-04) |
| Cookie / session security | Not applicable | No cookies or sessions are set |
| Secret exposure | Pass | No secrets in repo or bundles; `.env.example` only; `.env*` git-ignored |
| Dependency vulnerabilities | High | 2 advisories via postcss (SEC-01) |
| Sensitive data exposure | Pass | No customer data exists; server does not persist submissions; reports contain fictional test data only |
| Insecure error messages | Pass | Generic API errors; no internals leaked |
| Database access controls | Not applicable | No database |
| Logging / monitoring | Low | No application logging (SEC-06) |

## 5. Security posture summary

The site has a **small and clean attack surface**: no login, no database, no cookies, no secrets, strict server-side validation, a working honeypot and rate limit, and no raw-HTML sinks. The real gaps are **hardening and delivery abuse controls**: security headers are absent, the rate limiter is not production-grade, the endpoint has no origin check or CAPTCHA, the dependency tree has an open high advisory, and there is no monitoring. None of these is a Critical vulnerability in the current feature set; they are launch blockers for a site that will receive public form spam.

**Security rating: 6/10** (no critical issues; one High dependency advisory, three Medium hardening findings).

---

## Milestone 1 remediation results (2026-12-30)

Original findings are preserved above. Status after Milestone 1:

| Finding | Original | After Milestone 1 | Notes |
| --- | --- | --- | --- |
| SEC-01 PostCSS / Next.js dependency advisory | High | **Fixed** | `npm audit` now reports **0 vulnerabilities**. Next.js stayed at 15.5.31; transitive `postcss` was pinned to 8.5.35 through `package.json` `overrides` (smallest safe compatible change). |
| SEC-02 Missing security headers | Medium | **Fixed** | `next.config.ts` now sends CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy and HSTS (HTTPS-gated). Verified on `/`, `/buy-cars`, `/api/enquiry`, 404 and static assets via `http-probe.mjs`. |
| SEC-03 In-memory rate limiter | Medium | **Partially fixed** | Sliding window now counts every POST (including malformed ones), prunes expired entries instead of clearing, is bounded (5000 keys), and adds a global bucket. Limitations documented: per instance only, not distributed. |
| SEC-04 Origin validation / CAPTCHA | Medium | **Partially fixed** | Origin check added (403 on cross-site Origin / cross-site fetch metadata; missing headers allowed through to other controls). Optional Cloudflare Turnstile CAPTCHA added, active only when both `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` are set; disabled by default. Not treated as authentication. |
| SEC-05 File upload MIME sniffing | Low | **Fixed** | Photo uploads now also check file signatures (JPEG/PNG/WebP magic bytes), in addition to declared type, size and count. |
| SEC-06 No application logging | Low | **Partially fixed** | Structured one-line JSON logging (`scope: "enquiry"`) added for delivery failures, rate-limit hits, CAPTCHA failures and missing delivery configuration. No personal data or secrets are logged. |
| SEC-07 Raw text forwarded to providers | Low | **Fixed** | Email subject has control characters stripped (no header injection); HTML email body escapes all user text; plain-text summary cleans control characters. |
| SEC-08 No auth/admin/database | Informational | **Not in scope** | Explicitly excluded from this milestone (future milestones). |

**Remaining security risks after Milestone 1:**

- Rate limiting is per server instance; distributed limits are not implemented (documented production requirement).
- Turnstile and real delivery were not exercised against live providers (no keys configured during the audit/milestone).
- CSP keeps `script-src 'unsafe-inline'` and `style-src 'unsafe-inline'` (required for Next.js inline hydration scripts and `next/image` style attributes). Documented as a technical necessity with a migration path to nonce-based CSP.
- No persistent lead storage exists, so duplicate suppression and any future audit trail rely on the in-memory maps.
- The legal policy templates and business details remain placeholders until the owner supplies them.
- `/_next/image` keeps Next's own sandbox CSP; security headers such as X-Content-Type-Options are not applied to that endpoint.
