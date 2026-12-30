// Server-side enquiry handling. Kept free of Next.js imports so it can be unit-tested
// directly with Node's test runner. The route handler in app/api/enquiry/route.ts is
// a thin wrapper around `createEnquiryHandler()`.
//
// Order of checks for POST /api/enquiry:
//   1. Origin check (rejects cross-site form posts; never treated as authentication)
//   2. Rate limit (per client + global, sliding window; counts every POST including malformed ones)
//   3. Content-type and body-size guard (multipart only, capped at maxBodyBytes)
//   4. Enquiry kind allow-list and honeypot
//   5. Optional Turnstile CAPTCHA verification (only when TURNSTILE_SECRET_KEY is set)
//   6. Field validation + photo checks (type, size, count, file signature)
//   7. Duplicate suppression (short window, only for enquiries that were actually delivered)
//   8. Delivery: webhook (multipart) -> else Resend email -> else honest { ok: true, delivered: false }

import { createHash } from "node:crypto";
import { business } from "../config/site.config";
import { isEnquiryKind, LIMITS, validateEnquiry, type EnquiryData, type EnquiryKind, type FieldErrors } from "./validation";

export const RATE_LIMIT_PER_CLIENT = 6;
export const RATE_LIMIT_GLOBAL = 60;
export const RATE_WINDOW_MS = 10 * 60 * 1000;
export const DEFAULT_MAX_BODY_BYTES = 24 * 1024 * 1024;
const DEDUPE_WINDOW_MS = 10 * 60 * 1000;
const PROVIDER_TIMEOUT_MS = 12_000;
const CAPTCHA_TIMEOUT_MS = 8_000;
const MAX_RATE_KEYS = 5000;
const MAX_DEDUPE_KEYS = 2000;

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_URL = "https://api.resend.com/emails";

export type EnquiryLogger = {
  warn: (event: string, fields?: Record<string, unknown>) => void;
  error: (event: string, fields?: Record<string, unknown>) => void;
};

const defaultLogger: EnquiryLogger = {
  warn: (event, fields = {}) => console.warn(JSON.stringify({ scope: "enquiry", level: "warn", event, ...fields })),
  error: (event, fields = {}) => console.error(JSON.stringify({ scope: "enquiry", level: "error", event, ...fields })),
};

export type EnquiryHandlerOptions = {
  /** Environment source. Defaults to process.env, read on every request. */
  env?: Record<string, string | undefined>;
  /** Fetch implementation for provider calls. Defaults to global fetch. */
  fetchImpl?: typeof fetch;
  /** Clock, injectable for tests. */
  now?: () => number;
  /** Structured logger. Never receives names, emails, phone numbers or message bodies. */
  logger?: EnquiryLogger;
  /** Maximum accepted request body in bytes. */
  maxBodyBytes?: number;
  /** Override rate limit values (mainly for tests). */
  rateLimit?: { perClient?: number; global?: number; windowMs?: number };
  /** Override duplicate window (mainly for tests). */
  dedupeWindowMs?: number;
};

const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  fullName: "Full name",
  email: "Email",
  phone: "Phone",
  mobile: "Mobile",
  categoryLabel: "Enquiry category",
  message: "Message",
  vehicle: "Vehicle (reference)",
  vehicleName: "Vehicle",
  brand: "Car brand",
  model: "Car model",
  year: "Manufacturing year",
  registrationLocation: "Registration location",
  km: "Kilometres driven",
  fuel: "Fuel type",
  transmission: "Transmission",
  expectedPrice: "Expected selling price (INR)",
  additionalInfo: "Additional information",
};

const KIND_TITLES: Record<EnquiryKind, string> = {
  contact: "Contact enquiry",
  vehicle: "Vehicle enquiry",
  sell: "Sell-your-car enquiry",
};

// ---------------------------------------------------------------------------
// Small helpers (exported for unit tests)
// ---------------------------------------------------------------------------

/** Removes control characters that are not useful in plain-text output. Keeps \n and \t. */
export function cleanText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

/** Single-line text safe for an email subject (no CR/LF or control characters). */
export function subjectLine(value: string, maxLength = 80): string {
  return value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Returns the image family from the first bytes of a file, or null. */
export function detectImageType(bytes: Uint8Array): "jpeg" | "png" | "webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && png.every((byte, index) => bytes[index] === byte)) return "png";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

/** Plain-text summary sent to the business. User content is cleaned but not interpreted. */
export function buildSummary(
  kind: EnquiryKind,
  data: EnquiryData,
  photoNames: string[],
  siteName: string,
  photoNote = "",
): string {
  const lines = [`${KIND_TITLES[kind]} from the ${siteName} website`, `Received: ${new Date().toISOString()}`, ""];
  for (const [key, label] of Object.entries(FIELD_LABELS)) {
    const raw = data[key];
    if (raw) lines.push(`${label}: ${cleanText(String(raw))}`);
  }
  if (photoNames.length > 0) {
    lines.push("", `Photos selected: ${photoNames.length} (${photoNames.map((name) => subjectLine(name, 120)).join(", ")})`);
    if (photoNote) lines.push(photoNote);
  }
  return lines.join("\n");
}

export function buildSubject(kind: EnquiryKind, data: EnquiryData, siteName: string): string {
  const who = subjectLine(data.name || data.fullName || "Website visitor", 80) || "Website visitor";
  return subjectLine(`[${siteName}] ${KIND_TITLES[kind]} — ${who}`, 180);
}

/** Escaped HTML version of the plain-text summary for email clients. */
export function summaryToHtml(summary: string): string {
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#17191d">${summary
    .split("\n")
    .map((line) => (line ? `<p style="margin:0 0 8px">${escapeHtml(line)}</p>` : "<br>"))
    .join("")}</div>`;
}

function normaliseOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin.toLowerCase();
  } catch {
    return null;
  }
}

function fingerprint(kind: EnquiryKind, data: EnquiryData, photoNames: string[]): string {
  return createHash("sha256").update(JSON.stringify([kind, data, photoNames])).digest("hex");
}

function jsonResponse(body: Record<string, unknown>, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders,
    },
  });
}

// ---------------------------------------------------------------------------
// Sliding-window rate limiter (per instance)
// ---------------------------------------------------------------------------

class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();
  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number,
  ) {}

  /** Records an attempt if allowed. Returns retry-after seconds when limited. */
  consume(key: string): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
    const now = this.now();
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((time) => time > cutoff);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((recent[0] + this.windowMs - now) / 1000)) };
    }
    recent.push(now);
    this.hits.delete(key); // refresh insertion order for eviction
    this.hits.set(key, recent);
    if (this.hits.size > MAX_RATE_KEYS) {
      const oldest = this.hits.keys().next().value;
      if (oldest !== undefined) this.hits.delete(oldest);
    }
    return { allowed: true };
  }
}

// ---------------------------------------------------------------------------
// Handler factory
// ---------------------------------------------------------------------------

type DeliverySuccess = { ok: true; provider: "webhook" | "resend" };
type DeliveryFailure = {
  ok: false;
  provider: "webhook" | "resend";
  reason: "timeout" | "network" | "provider_status" | "provider_error";
  status?: number;
};

export function createEnquiryHandler(options: EnquiryHandlerOptions = {}) {
  const getEnv = (): Record<string, string | undefined> => options.env ?? process.env;
  const fetchImpl = (): typeof fetch => options.fetchImpl ?? fetch;
  const now = options.now ?? (() => Date.now());
  const logger = options.logger ?? defaultLogger;
  const maxBodyBytes = options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
  const dedupeWindowMs = options.dedupeWindowMs ?? DEDUPE_WINDOW_MS;

  const perClientLimiter = new SlidingWindowLimiter(
    options.rateLimit?.perClient ?? RATE_LIMIT_PER_CLIENT,
    options.rateLimit?.windowMs ?? RATE_WINDOW_MS,
    now,
  );
  const globalLimiter = new SlidingWindowLimiter(
    options.rateLimit?.global ?? RATE_LIMIT_GLOBAL,
    options.rateLimit?.windowMs ?? RATE_WINDOW_MS,
    now,
  );

  // Fingerprints of enquiries that were actually delivered recently.
  const deliveredFingerprints = new Map<string, number>();

  function allowedOrigins(env: Record<string, string | undefined>, requestUrl: string): Set<string> {
    const allowed = new Set<string>();
    const requestOrigin = normaliseOrigin(requestUrl);
    if (requestOrigin) allowed.add(requestOrigin);
    const siteOrigin = normaliseOrigin(env.NEXT_PUBLIC_SITE_URL ?? business.url);
    if (siteOrigin) allowed.add(siteOrigin);
    for (const entry of (env.ENQUIRY_ALLOWED_ORIGINS ?? "").split(",")) {
      const origin = normaliseOrigin(entry.trim());
      if (origin) allowed.add(origin);
    }
    return allowed;
  }

  /**
   * Browser POSTs normally carry an Origin header. If it is present it must match this
   * deployment. If it is absent (non-browser clients), a contradictory Sec-Fetch-Site
   * header is rejected, otherwise the request is allowed to continue to the other controls.
   * Origin validation is an abuse filter, NOT authentication.
   */
  function originAllowed(request: Request, env: Record<string, string | undefined>): boolean {
    const origin = request.headers.get("origin");
    if (origin !== null) {
      const normalised = normaliseOrigin(origin);
      return normalised !== null && allowedOrigins(env, request.url).has(normalised);
    }
    const site = request.headers.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") return false;
    return true;
  }

  /**
   * Client key for rate limiting. Production deployments behind a trusted proxy
   * (Vercel, Netlify, a reverse proxy that overwrites X-Forwarded-For / X-Real-IP)
   * must set ENQUIRY_TRUSTED_PROXY=true so real client IPs are used. Without that
   * setting all visitors share one bucket: stricter, never weaker.
   */
  function clientKey(request: Request, env: Record<string, string | undefined>): string {
    if ((env.ENQUIRY_TRUSTED_PROXY ?? "").toLowerCase() !== "true") return "shared";
    const realIp = request.headers.get("x-real-ip")?.trim();
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ip = realIp || forwarded || "unknown";
    return ip.slice(0, 64) || "unknown";
  }

  async function readLimitedBody(
    request: Request,
    limit: number,
  ): Promise<{ kind: "ok"; body: Uint8Array<ArrayBuffer> } | { kind: "too-large" } | { kind: "empty" }> {
    const declared = Number(request.headers.get("content-length") ?? "");
    if (Number.isFinite(declared) && declared > limit) return { kind: "too-large" };
    const stream = request.body;
    if (!stream) return { kind: "empty" };
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    let tooLarge = false;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (tooLarge || total > limit) {
          // Over the limit: free what we buffered and drain the rest without storing it,
          // so the request body is never kept in memory and the connection closes cleanly.
          tooLarge = true;
          chunks.length = 0;
          continue;
        }
        chunks.push(value);
      }
    } catch {
      return tooLarge ? { kind: "too-large" } : { kind: "empty" };
    }
    if (tooLarge) return { kind: "too-large" };
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { kind: "ok", body: merged };
  }

  async function parseFormData(body: Uint8Array<ArrayBuffer>, contentType: string): Promise<FormData | null> {
    try {
      const response = new Response(body, { headers: { "content-type": contentType } });
      return await response.formData();
    } catch {
      return null;
    }
  }

  async function verifyTurnstile(
    env: Record<string, string | undefined>,
    token: string,
    remoteIp: string | undefined,
  ): Promise<"ok" | "invalid" | "unavailable"> {
    const secret = (env.TURNSTILE_SECRET_KEY ?? "").trim();
    try {
      const form = new URLSearchParams();
      form.set("secret", secret);
      form.set("response", token);
      if (remoteIp && remoteIp !== "shared" && remoteIp !== "unknown") form.set("remoteip", remoteIp);
      const response = await fetchImpl()(TURNSTILE_VERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: form.toString(),
        signal: AbortSignal.timeout(CAPTCHA_TIMEOUT_MS),
      });
      if (!response.ok) return "unavailable";
      const result = (await response.json().catch(() => null)) as { success?: boolean } | null;
      return result?.success === true ? "ok" : "invalid";
    } catch {
      return "unavailable";
    }
  }

  async function sendWebhook(
    env: Record<string, string | undefined>,
    kind: EnquiryKind,
    data: EnquiryData,
    summary: string,
    photos: File[],
  ): Promise<DeliverySuccess | DeliveryFailure> {
    const url = (env.ENQUIRY_WEBHOOK_URL ?? "").trim();
    const outgoing = new FormData();
    outgoing.set("kind", kind);
    outgoing.set("source", `${business.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "website"}-website`);
    for (const [key, value] of Object.entries(data)) outgoing.set(key, cleanText(value));
    outgoing.set("summary", summary);
    for (const file of photos) outgoing.append("photos", file, subjectLine(file.name, 120) || "photo");
    try {
      const response = await fetchImpl()(url, {
        method: "POST",
        body: outgoing,
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
      });
      try {
        await response.body?.cancel();
      } catch {
        // Body already consumed or absent.
      }
      if (!response.ok) return { ok: false, provider: "webhook", reason: "provider_status", status: response.status };
      return { ok: true, provider: "webhook" };
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      return { ok: false, provider: "webhook", reason: name === "TimeoutError" || name === "AbortError" ? "timeout" : "network" };
    }
  }

  async function sendResendEmail(
    env: Record<string, string | undefined>,
    kind: EnquiryKind,
    data: EnquiryData,
    summary: string,
  ): Promise<DeliverySuccess | DeliveryFailure> {
    const apiKey = (env.RESEND_API_KEY ?? "").trim();
    const toEmail = (env.ENQUIRY_TO_EMAIL ?? "").trim();
    const fromEmail = (env.ENQUIRY_FROM_EMAIL ?? "").trim() || `${business.name} Website <onboarding@resend.dev>`;
    try {
      const response = await fetchImpl()(RESEND_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: data.email,
          subject: buildSubject(kind, data, business.name),
          text: summary,
          html: summaryToHtml(summary),
        }),
        signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
      });
      try {
        await response.body?.cancel();
      } catch {
        // Body already consumed or absent.
      }
      if (!response.ok) return { ok: false, provider: "resend", reason: "provider_status", status: response.status };
      return { ok: true, provider: "resend" };
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      return { ok: false, provider: "resend", reason: name === "TimeoutError" || name === "AbortError" ? "timeout" : "network" };
    }
  }

  return async function handleEnquiry(request: Request): Promise<Response> {
    const env = getEnv();

    // 1. Origin check.
    if (!originAllowed(request, env)) {
      logger.warn("enquiry_origin_rejected");
      return jsonResponse({ ok: false, message: "This request is not allowed." }, 403);
    }

    // 2. Rate limit: every POST counts, including malformed ones.
    const key = clientKey(request, env);
    const globalCheck = globalLimiter.consume("__global__");
    const clientCheck = perClientLimiter.consume(`client:${key}`);
    if (!globalCheck.allowed || !clientCheck.allowed) {
      const retryAfter = Math.max(globalCheck.allowed ? 0 : globalCheck.retryAfterSeconds, clientCheck.allowed ? 0 : clientCheck.retryAfterSeconds);
      logger.warn("enquiry_rate_limited", { scope: !clientCheck.allowed ? "client" : "global" });
      return jsonResponse(
        { ok: false, message: "Too many requests. Please wait a few minutes and try again." },
        429,
        { "Retry-After": String(retryAfter) },
      );
    }

    // 3. Content type and body size guard.
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
      return jsonResponse({ ok: false, message: "Invalid form submission." }, 400);
    }
    const read = await readLimitedBody(request, maxBodyBytes);
    if (read.kind === "too-large") {
      logger.warn("enquiry_body_too_large");
      return jsonResponse({ ok: false, message: "The submission is too large. Please reduce the photo sizes and try again." }, 413);
    }
    if (read.kind === "empty") {
      return jsonResponse({ ok: false, message: "Invalid form submission." }, 400);
    }
    const formData = await parseFormData(read.body, contentType);
    if (!formData) {
      return jsonResponse({ ok: false, message: "Invalid form submission." }, 400);
    }

    // 4. Kind allow-list and honeypot.
    const kindValue = String(formData.get("kind") ?? "");
    if (!isEnquiryKind(kindValue)) {
      return jsonResponse({ ok: false, message: "Unknown enquiry type." }, 400);
    }
    const kind = kindValue;

    // Honeypot: real visitors never fill this hidden field. Pretend success for bots.
    if (String(formData.get("website") ?? "").trim() !== "") {
      return jsonResponse({ ok: true, delivered: true });
    }

    // 5. Optional CAPTCHA (active only when TURNSTILE_SECRET_KEY is configured).
    if ((env.TURNSTILE_SECRET_KEY ?? "").trim() !== "") {
      const token = String(formData.get("cf-turnstile-response") ?? formData.get("turnstileToken") ?? "").trim();
      if (!token) {
        return jsonResponse(
          { ok: false, captcha: true, message: "Spam verification is required. Please complete the verification and try again." },
          400,
        );
      }
      const captcha = await verifyTurnstile(env, token, key);
      if (captcha === "unavailable") {
        logger.error("enquiry_captcha_unavailable");
        return jsonResponse({ ok: false, message: "We could not verify the form submission. Please try again shortly." }, 502);
      }
      if (captcha !== "ok") {
        logger.warn("enquiry_captcha_failed");
        return jsonResponse({ ok: false, captcha: true, message: "Spam verification failed. Please try again." }, 403);
      }
    }

    // 6. Field validation.
    const raw: Record<string, unknown> = {};
    for (const [keyName, value] of formData.entries()) {
      if (typeof value === "string") raw[keyName] = value;
    }
    const { errors, data } = validateEnquiry(kind, raw);

    // Photos are accepted for the sell-your-car form only.
    const photos: File[] = [];
    if (kind === "sell") {
      const files = formData.getAll("photos").filter((entry): entry is File => entry instanceof File && entry.size > 0);
      if (files.length > LIMITS.photos) {
        errors.photos = `You can add up to ${LIMITS.photos} photos.`;
      } else {
        for (const file of files) {
          if (!(LIMITS.photoTypes as readonly string[]).includes(file.type)) {
            errors.photos = "Photos must be JPG, PNG or WebP images.";
            break;
          }
          if (file.size > LIMITS.photoSize) {
            errors.photos = "Each photo must be 5 MB or smaller.";
            break;
          }
          const signature = detectImageType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
          const expected = file.type === "image/jpeg" ? "jpeg" : file.type === "image/png" ? "png" : "webp";
          if (signature !== expected) {
            errors.photos = "Photos must be JPG, PNG or WebP images.";
            break;
          }
          photos.push(file);
        }
      }
    } else if (formData.getAll("photos").length > 0) {
      return jsonResponse({ ok: false, message: "Unexpected file upload." }, 400);
    }

    if (Object.keys(errors).length > 0) {
      return jsonResponse({ ok: false, errors: errors as FieldErrors }, 422);
    }

    // 7. Delivery configuration.
    const webhookUrl = (env.ENQUIRY_WEBHOOK_URL ?? "").trim();
    const resendKey = (env.RESEND_API_KEY ?? "").trim();
    const toEmail = (env.ENQUIRY_TO_EMAIL ?? "").trim();
    const hasDelivery = webhookUrl !== "" || (resendKey !== "" && toEmail !== "");

    if (!hasDelivery) {
      // Validated but not sent. Never claim success; the browser shows an honest notice.
      // Duplicate suppression is not applied here because nothing was delivered.
      logger.warn("enquiry_delivery_not_configured", { kind });
      return jsonResponse({ ok: true, delivered: false });
    }

    // Duplicate suppression for recently delivered, identical enquiries.
    const photoNames = photos.map((file) => file.name);
    const fp = fingerprint(kind, data, photoNames);
    const nowMs = now();
    const seenAt = deliveredFingerprints.get(fp);
    if (seenAt !== undefined) {
      if (nowMs - seenAt < dedupeWindowMs) {
        return jsonResponse({ ok: true, delivered: true, duplicate: true });
      }
      deliveredFingerprints.delete(fp);
    }

    // 8. Deliver.
    const summary = buildSummary(kind, data, photoNames, business.name);
    const outcome = webhookUrl
      ? await sendWebhook(env, kind, data, summary, photos)
      : await sendResendEmail(
          env,
          kind,
          data,
          buildSummary(
            kind,
            data,
            photoNames,
            business.name,
            "Note: photos were selected in the form but email delivery is text-only. Ask the sender to share them by email or WhatsApp.",
          ),
        );

    if (!outcome.ok) {
      logger.error("enquiry_delivery_failed", { provider: outcome.provider, reason: outcome.reason, status: outcome.status, kind });
      const message =
        outcome.reason === "timeout" || outcome.reason === "network"
          ? "We could not reach the enquiry service. Please try again shortly."
          : "The enquiry service did not accept the submission. Please try again shortly.";
      return jsonResponse({ ok: false, message }, 502);
    }

    deliveredFingerprints.delete(fp);
    deliveredFingerprints.set(fp, nowMs);
    if (deliveredFingerprints.size > MAX_DEDUPE_KEYS) {
      const oldest = deliveredFingerprints.keys().next().value;
      if (oldest !== undefined) deliveredFingerprints.delete(oldest);
    }
    return jsonResponse({ ok: true, delivered: true, provider: outcome.provider });
  };
}
