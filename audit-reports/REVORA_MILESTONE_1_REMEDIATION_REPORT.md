# REVORA — Milestone 1 Remediation Report (P0 Production Blockers & Security)

Date: 2026-12-30. Scope: P0 production blockers and security remediation only. No new business modules (admin, inventory, PDI, finance, exchange, i18n, CRM, multi-showroom) were implemented, as required.

## 1. Summary of changes

This milestone fixed the P0 blockers that could be resolved in code without inventing business data or credentials:

- Enquiry delivery logic was rewritten as a testable server-side service with origin checks, rate limiting, body-size guards, optional Turnstile CAPTCHA, field and photo-signature validation, duplicate suppression, sanitised provider payloads, timeouts, and honest success/failure responses.
- Security remediation: PostCSS advisory removed (0 vulnerabilities), production security headers and CSP added, rate limiter hardened, origin validation and optional CAPTCHA added.
- Business configuration was centralised in `src/config/site.config.ts` from public environment variables; hardcoded "REVORA" references were removed from reusable components, metadata, forms and API messages.
- 404 canonical fixed; Buy Cars page now server-renders the filter panel and matching cards (CLS 0.456 -> 0); heading order fixed.
- Image cache raised from 60 seconds to 30 days for optimised images and 1 year for static images.
- Legal policy templates remain templates, but known business values are now filled from configuration and each policy lists the items still awaiting confirmation.
- 25 unit tests added; audit/security/test reports updated; original findings preserved for comparison.

## 2. Audit finding IDs addressed

- Priority 0 Enquiry Delivery: implemented server-side delivery mechanism with configurable webhook/Resend provider, validation, sanitisation, rate limiting, spam protection, timeouts, failure handling, honest responses, `.env.example` and tests.
- SEC-01: fixed (0 vulnerabilities, postcss 8.5.35 via override).
- SEC-02: fixed (security headers verified).
- SEC-03: partially fixed (hardened in-memory limiter; distributed limits documented as not implemented).
- SEC-04: partially fixed (origin validation + optional Turnstile; CAPTCHA configurable and disabled by default).
- DEF-01: fixed (404 canonical removed).
- DEF-04: fixed (image cache headers).
- DEF-05: fixed (security headers).
- DEF-06: partially fixed (rate limiter design hardened).
- DEF-07: partially fixed (origin validation + spam protection).
- DEF-08: fixed where safely implementable (in-memory duplicate suppression for delivered enquiries).
- DEF-09: fixed (postcss advisory).
- DEF-10: fixed (centralised business configuration).
- DEF-02: fixed (Buy Cars heading hierarchy h1 -> h2 -> h3).
- DEF-03: partially fixed (server-side initial render removes CLS; full data fetching from a backend remains a future milestone).

## 3. Files changed and why

New files:
- `src/config/site.config.ts` — per-deployment business configuration from public env vars, placeholder detection, `missingBusinessConfig()`.
- `src/lib/enquiry-service.ts` — server-side enquiry handling, testable without Next.js.
- `src/lib/legal.ts` — resolves legal templates, fills known business values, lists pending placeholders.
- `src/lib/vehicle-filters.ts` — shared filter/sort/URL helpers for server and client.
- `src/components/forms/TurnstileField.tsx` — optional Cloudflare Turnstile widget.
- `tests/enquiry.test.ts` — 25 unit tests.
- `tsconfig.test.json` — compile tests to `.test-build/` with CommonJS (no new dependency).
- `audit-reports/REVORA_MILESTONE_1_REMEDIATION_REPORT.md` — this report.
- `audit-reports/evidence/audit-baseline/` — copies of the original audit evidence.

Modified files:
- `src/app/api/enquiry/route.ts` — thin wrapper over `createEnquiryHandler()`.
- `src/lib/validation.ts` — relative imports (testable), broader control-character stripping.
- `src/data/site.ts` — uses `business` config; removes avoidable hardcoded "REVORA" from reusable text.
- `src/data/vehicles.ts` — one demo description no longer names the brand.
- `src/app/layout.tsx` — dynamic titles, no root canonical (fixes 404 canonical).
- `src/app/buy-cars/page.tsx` — server-side filter parsing and SSR grid.
- `src/components/CarBrowser.tsx` — uses shared filters, server-provided initial state, sr-only h2.
- `src/components/Logo.tsx`, `src/components/forms/FormStatus.tsx`, `src/components/ProcessTabs.tsx` — configured business name.
- `src/components/forms/ContactForm.tsx`, `SellCarForm.tsx`, `VehicleEnquiryForm.tsx` — Turnstile field.
- `src/app/legal/[slug]/page.tsx`, `src/app/legal/page.tsx` — resolved legal text and pending-item notice.
- `src/app/page.tsx`, `about/page.tsx`, `services/page.tsx`, `sell-your-car/page.tsx`, `contact/page.tsx` — configured business name in copy and metadata.
- `next.config.ts` — security headers, CSP, HSTS gating, image cache headers.
- `package.json` — postcss override, `test` script.
- `.gitignore` — ignores `.test-build/`.
- `.env.example`, `README.md` — full configuration, delivery, security, legal and deployment documentation.
- `audit-reports/REVORA_SECURITY_AUDIT.md`, `audit-reports/REVORA_TEST_RESULTS.md` — appended Milestone 1 results; originals preserved.

## 4. Dependency changes

- `next`: unchanged at 15.5.31 (no major upgrade).
- `react`, `react-dom`, `typescript`, `@types/*`: unchanged.
- Added `overrides.postcss = 8.5.35` in `package.json`; `npm install` changed one package.
- Result: `npm audit` reports **0 vulnerabilities** (was 2: 1 high + 1 moderate, both via postcss <= 8.5.22 through Next.js).
- No new runtime or development dependencies were introduced. Tests use Node's built-in test runner and the existing TypeScript compiler.

## 5. Security improvements

- Content-Security-Policy added (with documented `unsafe-inline` allowances for Next.js inline scripts and `next/image` style attributes; Turnstile and Google Maps embed allowed).
- X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS (HTTPS-gated) added.
- Rate limiter hardened: counts malformed requests, prunes instead of clearing, bounded map, global bucket.
- Origin validation added; missing/invalid headers handled without blocking legitimate clients.
- Optional Cloudflare Turnstile CAPTCHA added; disabled by default and configurable with two env keys.
- Photo uploads now check file signatures (magic bytes).
- Enquiry payloads sanitised for subject header injection and HTML email output.
- Structured, PII-free logging added for delivery failures and abuse events.

## 6. Enquiry delivery implementation

See section 3 of the task. Summary:

- `createEnquiryHandler()` in `src/lib/enquiry-service.ts` implements the full flow and is unit-tested without Next.js.
- `src/app/api/enquiry/route.ts` only wraps it.
- Configurable providers: `ENQUIRY_WEBHOOK_URL` (multipart, with photos) or Resend (`RESEND_API_KEY` + `ENQUIRY_TO_EMAIL`, text + escaped HTML).
- Honest responses: `{ok:true, delivered:false}` when unconfigured; `502` on provider failure; no success message on failure; honeypot returns a fake success without delivery.
- Duplicate suppression for identical delivered enquiries within 10 minutes.
- 24 MB body cap; 12-second provider timeouts; 8-second CAPTCHA timeout.
- No persistent storage: enquiries are validated and forwarded (or not sent). This limitation is documented and not misrepresented.

## 7. Environment variables required

Public (set before build): `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_PHONE`, `NEXT_PUBLIC_EMAIL`, `NEXT_PUBLIC_WHATSAPP`, `NEXT_PUBLIC_HOURS`, `NEXT_PUBLIC_ADDRESS`, `NEXT_PUBLIC_CITY`, `NEXT_PUBLIC_MAP_EMBED_URL`, `NEXT_PUBLIC_SOCIAL_*`, `NEXT_PUBLIC_LEGAL_ENTITY_NAME`, `NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE`, `NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME`, `NEXT_PUBLIC_GRIEVANCE_EMAIL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.

Server only: `ENQUIRY_WEBHOOK_URL`, `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, `ENQUIRY_FROM_EMAIL`, `ENQUIRY_TRUSTED_PROXY`, `ENQUIRY_ALLOWED_ORIGINS`, `TURNSTILE_SECRET_KEY`, `ENABLE_HSTS`.

A full list with descriptions is in `.env.example` and `README.md`.

## 8. Owner information and credentials still required

- Public contact details: phone, email, address, city, hours, map embed URL, social profiles, showroom name.
- Legal entity details: legal entity name, registered address, jurisdiction city, policy effective date, Grievance Officer name/email/phone.
- Refund and delivery terms still undecided: refund days/percentages, refund processing days, payment-failure refund days, delivery charges, delivery areas, damage-reporting hours, enquiry retention period.
- Enquiry delivery credentials: webhook URL or Resend API key and verified sender/recipient emails.
- Optional: Cloudflare Turnstile site and secret keys.
- Legal review and approval of all six policies by a qualified Indian legal professional.
- Real inventory, real photographs, and removal of demo labels when live listings are available.

## 9. Tests executed and results

- `npm run typecheck` (tsc --noEmit): **PASS** (exit 0).
- `npm test` (25 unit tests): **PASS** (25/25).
- `npm run build`: **PASS** (exit 0, 30 pages, 0 warnings, shared JS 103 kB).
- `npm run qa`: **PASS** (only expected 404/422 console entries).
- `npm audit`: **PASS** (0 vulnerabilities).
- `http-probe.mjs`: 24 pages, 23 sitemap URLs, 57/57 internal targets 200, 0 duplicate titles/descriptions, security headers present, 404 has no canonical, optimised image cache 30 days.
- `cdp-probe.mjs`: CLS 0 on all pages, no heading skips, no unlabeled controls, no broken images.
- Real end-to-end delivery: **NOT VERIFIED** (no provider keys).
- Turnstile live widget: **NOT VERIFIED** (server-side verification tested with mocked responses).
- Field Web Vitals: **NOT VERIFIED** (local lab only, served over HTTP).

## 10. Remaining security risks

Listed in `REVORA_SECURITY_AUDIT.md` (Milestone 1 section): per-instance rate limiting; `unsafe-inline` in CSP; no persistent storage; placeholder business/legal data; `/_next/image` keeps Next's sandbox CSP; Turnstile and delivery not exercised against live providers.

## 11. Deferred defects

- DEF-02 (Buy Cars heading) and DEF-03 (CLS) were fixed in this milestone.
- Remaining unverified tests from the original audit (TR-36, TR-37, TR-38, TR-42, TR-48, TR-49, TR-50, TR-51, TR-52, TR-53, TR-54, TR-64, TR-72) were not repeated.
- No database, admin panel, PDI, finance, EMI, exchange, i18n, test-drive booking, CRM or multi-showroom features were implemented (explicitly out of scope).
- Legal policy templates still require owner decisions and legal review.
- `public/og-cover.jpg` duplicate of `public/images/og-cover.jpg` (121,820 bytes each) was not removed (low priority, left for a cleanup pass).
- Unused icon exports (`IconCar`, `IconCheck`, `IconUpload`) were not removed (low priority).

## 12. Deployment instructions

1. Set all required environment variables from `.env.example` in the hosting dashboard before building (public variables are inlined at build time).
2. Serve over HTTPS so HSTS applies; set `ENQUIRY_TRUSTED_PROXY=true` only when client IP headers are trustworthy.
3. Configure enquiry delivery (`ENQUIRY_WEBHOOK_URL` or Resend) and test a real submission plus a forced failure.
4. Optionally enable Cloudflare Turnstile with both keys.
5. Replace placeholder business and legal details, complete legal review, then rebuild and redeploy.
6. After deploy, check `/api/enquiry` behaviour and response headers (for example with `audit-reports/tools/http-probe.mjs`).

## 13. Production readiness assessment

- Public website scope: **READY AFTER MINOR FIXES** — the listed code/P0 items are fixed; remaining work is owner-supplied content, credentials and legal review.
- Full business platform scope (admin, inventory, PDI, finance, exchange, i18n, CRM, multi-showroom): **NOT READY** — those modules are intentionally not implemented and remain future milestones.

Stop condition: no commit, push, deploy or next milestone was started. Awaiting review and explicit approval.
EOF
echo done