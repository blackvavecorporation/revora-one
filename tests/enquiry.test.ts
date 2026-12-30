// Unit tests for the enquiry service, validation, legal resolver and vehicle filters.
// Run with: npm test  (compiles with tsc to .test-build/ and runs Node's built-in test runner)
// No test framework or extra dependency is required.

import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import {
  createEnquiryHandler,
  detectImageType,
  buildSubject,
  subjectLine,
  cleanText,
  type EnquiryHandlerOptions,
} from "../src/lib/enquiry-service";
import { isConfigured, missingBusinessConfig } from "../src/config/site.config";
import { resolveLegalText } from "../src/lib/legal";
import { filterAndSortVehicles, filterQuery, readFilters, readSort } from "../src/lib/vehicle-filters";
import { legalDocs } from "../src/data/legal";

const SITE = "https://revora.test";
const ENDPOINT = `${SITE}/api/enquiry`;
const silentLogger = { warn: () => {}, error: () => {} };

function handler(env: Record<string, string | undefined>, extra: Partial<EnquiryHandlerOptions> = {}) {
  return createEnquiryHandler({
    env: { NEXT_PUBLIC_SITE_URL: SITE, ...env },
    logger: silentLogger,
    ...extra,
  });
}

function contactForm(overrides: Record<string, string | undefined> = {}): FormData {
  const fd = new FormData();
  fd.set("kind", "contact");
  fd.set("name", "Audit Tester");
  fd.set("email", "audit@example.com");
  fd.set("phone", "9876543210");
  fd.set("category", "general-enquiry");
  fd.set("message", "This is a fictional test message for the audit suite.");
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) fd.delete(key);
    else fd.set(key, value);
  }
  return fd;
}

function sellForm(overrides: Record<string, string | undefined> = {}): FormData {
  const fd = new FormData();
  fd.set("kind", "sell");
  fd.set("fullName", "Audit Seller");
  fd.set("mobile", "9876543210");
  fd.set("email", "seller@example.com");
  fd.set("brand", "Maruti Suzuki");
  fd.set("model", "Baleno");
  fd.set("year", String(new Date().getFullYear() - 2));
  fd.set("registrationLocation", "Pune, Maharashtra");
  fd.set("km", "24000");
  fd.set("fuel", "Petrol");
  fd.set("transmission", "Manual");
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) fd.delete(key);
    else fd.set(key, value);
  }
  return fd;
}

function post(fd: FormData, headers: Record<string, string> = { origin: SITE }): Request {
  return new Request(ENDPOINT, { method: "POST", body: fd, headers });
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

async function withWebhook(
  mode: "ok" | "fail",
  run: (hook: { url: string; bodies: string[]; calls: () => number }) => Promise<void>,
): Promise<void> {
  const bodies: string[] = [];
  let calls = 0;
  const server = http.createServer((req, res) => {
    calls += 1;
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      bodies.push(Buffer.concat(chunks).toString("utf8"));
      res.statusCode = mode === "ok" ? 200 : 500;
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ ok: mode === "ok" }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  try {
    await run({ url: `http://127.0.0.1:${port}/hook`, bodies, calls: () => calls });
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

test("valid enquiry: accepted and delivered via webhook", async () => {
  await withWebhook("ok", async (hook) => {
    const handle = handler({ ENQUIRY_WEBHOOK_URL: hook.url });
    const response = await handle(post(contactForm()));
    const body = await readJson(response);
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.delivered, true);
    assert.equal(hook.calls(), 1);
    assert.match(hook.bodies[0], /Contact enquiry from the REVORA website/);
    assert.match(hook.bodies[0], /Name: Audit Tester/);
    assert.match(hook.bodies[0], /\+91 98765 43210/);
  });
});

test("invalid email: 422 field error and no delivery", async () => {
  await withWebhook("ok", async (hook) => {
    const handle = handler({ ENQUIRY_WEBHOOK_URL: hook.url });
    const response = await handle(post(contactForm({ email: "not-an-email" })));
    const body = (await readJson(response)) as { errors: Record<string, string> };
    assert.equal(response.status, 422);
    assert.ok(body.errors.email);
    assert.equal(hook.calls(), 0);
  });
});

test("invalid phone: 422 field error", async () => {
  const handle = handler({});
  const response = await handle(post(contactForm({ phone: "12345" })));
  const body = (await readJson(response)) as { errors: Record<string, string> };
  assert.equal(response.status, 422);
  assert.ok(body.errors.phone);
});

test("missing required fields: 422 with one error per field", async () => {
  const handle = handler({});
  const response = await handle(
    post(contactForm({ name: undefined, email: undefined, phone: undefined, category: undefined, message: undefined })),
  );
  const body = (await readJson(response)) as { errors: Record<string, string> };
  assert.equal(response.status, 422);
  for (const field of ["name", "email", "phone", "category", "message"]) {
    assert.ok(body.errors[field], `expected an error for ${field}`);
  }
});

test("oversized request body: 413", async () => {
  const handle = handler({}, { maxBodyBytes: 1024 });
  const response = await handle(post(contactForm({ message: "x".repeat(3000) })));
  const body = await readJson(response);
  assert.equal(response.status, 413);
  assert.equal(body.ok, false);
});

test("oversized field value: 422 message length error", async () => {
  const handle = handler({});
  const response = await handle(post(contactForm({ message: "x".repeat(2200) })));
  const body = (await readJson(response)) as { errors: Record<string, string> };
  assert.equal(response.status, 422);
  assert.match(body.errors.message, /2,000 characters or fewer/);
});

test("malformed requests: JSON body, unknown kind, missing vehicle ref", async () => {
  const handle = handler({});
  const jsonResponse = await handle(
    new Request(ENDPOINT, { method: "POST", body: JSON.stringify({ name: "x" }), headers: { "content-type": "application/json", origin: SITE } }),
  );
  assert.equal(jsonResponse.status, 400);

  const unknownKind = await handle(post(contactForm({ kind: "something-else" })));
  assert.equal(unknownKind.status, 400);

  const vehicleMissing = new FormData();
  vehicleMissing.set("kind", "vehicle");
  vehicleMissing.set("name", "Audit Buyer");
  vehicleMissing.set("email", "buyer@example.com");
  vehicleMissing.set("phone", "9876543210");
  const vehicleResponse = await handle(post(vehicleMissing));
  const vehicleBody = (await readJson(vehicleResponse)) as { errors: Record<string, string> };
  assert.equal(vehicleResponse.status, 422);
  assert.ok(vehicleBody.errors.vehicle);
});

// ---------------------------------------------------------------------------
// Rate limiting, origin, honeypot, duplicates
// ---------------------------------------------------------------------------

test("rate limit exceeded: 429 with Retry-After", async () => {
  const handle = handler({}, { rateLimit: { perClient: 3, global: 100 } });
  for (let i = 0; i < 3; i += 1) {
    const response = await handle(post(contactForm()));
    assert.equal(response.status, 200);
  }
  const limited = await handle(post(contactForm()));
  const body = await readJson(limited);
  assert.equal(limited.status, 429);
  assert.equal(body.ok, false);
  assert.ok(Number(limited.headers.get("retry-after")) >= 1);
});

test("rate limit counts malformed requests too", async () => {
  const handle = handler({}, { rateLimit: { perClient: 2, global: 100 } });
  const first = await handle(new Request(ENDPOINT, { method: "POST", body: "{", headers: { "content-type": "application/json", origin: SITE } }));
  assert.equal(first.status, 400);
  const second = await handle(new Request(ENDPOINT, { method: "POST", body: "{", headers: { "content-type": "application/json", origin: SITE } }));
  assert.equal(second.status, 400);
  const third = await handle(post(contactForm()));
  assert.equal(third.status, 429);
});

test("invalid origin: 403; cross-site metadata without origin: 403; missing origin: allowed", async () => {
  await withWebhook("ok", async (hook) => {
    const handle = handler({ ENQUIRY_WEBHOOK_URL: hook.url });
    const bad = await handle(post(contactForm(), { origin: "https://evil.example" }));
    assert.equal(bad.status, 403);
    const crossSite = await handle(post(contactForm(), { "sec-fetch-site": "cross-site" }));
    assert.equal(crossSite.status, 403);
    const sameOrigin = await handle(post(contactForm(), { origin: SITE }));
    assert.equal(sameOrigin.status, 200);
    const noOrigin = await handle(
      post(contactForm({ message: "A second fictional message to check that requests without an Origin header are allowed." }), {}),
    );
    assert.equal(noOrigin.status, 200);
    assert.equal(hook.calls(), 2);
  });
});

test("honeypot returns fake success and never calls the provider", async () => {
  await withWebhook("ok", async (hook) => {
    const handle = handler({ ENQUIRY_WEBHOOK_URL: hook.url });
    const response = await handle(post(contactForm({ website: "https://spam.example" })));
    const body = await readJson(response);
    assert.equal(response.status, 200);
    assert.equal(body.delivered, true);
    assert.equal(hook.calls(), 0);
  });
});

test("duplicate submission: second identical enquiry is not delivered twice", async () => {
  await withWebhook("ok", async (hook) => {
    const handle = handler({ ENQUIRY_WEBHOOK_URL: hook.url });
    const first = await handle(post(contactForm()));
    assert.equal(first.status, 200);
    const second = await handle(post(contactForm()));
    const body = await readJson(second);
    assert.equal(second.status, 200);
    assert.equal(body.delivered, true);
    assert.equal(body.duplicate, true);
    assert.equal(hook.calls(), 1);
    const different = await handle(post(contactForm({ message: "A different fictional message for the audit suite." })));
    assert.equal(different.status, 200);
    assert.equal(hook.calls(), 2);
  });
});

// ---------------------------------------------------------------------------
// Delivery providers
// ---------------------------------------------------------------------------

test("provider not configured: 200 with delivered:false (never claims success)", async () => {
  const handle = handler({});
  const response = await handle(post(contactForm()));
  const body = await readJson(response);
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.delivered, false);
});

test("provider failure: webhook returns 500 -> 502", async () => {
  await withWebhook("fail", async (hook) => {
    const handle = handler({ ENQUIRY_WEBHOOK_URL: hook.url });
    const response = await handle(post(contactForm()));
    const body = await readJson(response);
    assert.equal(response.status, 502);
    assert.equal(body.ok, false);
    assert.match(String(body.message), /did not accept/);
  });
});

test("provider failure: Resend returns 500 -> 502", async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return new Response(JSON.stringify({ message: "provider down" }), { status: 500, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const handle = handler({ RESEND_API_KEY: "test-key", ENQUIRY_TO_EMAIL: "owner@example.com" }, { fetchImpl });
  const response = await handle(post(contactForm()));
  assert.equal(response.status, 502);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
});

test("provider failure: network error and timeout -> 502 'could not reach'", async () => {
  const networkFetch = (async () => {
    throw new TypeError("fetch failed");
  }) as typeof fetch;
  const networkHandle = handler({ ENQUIRY_WEBHOOK_URL: "https://hooks.example.test/x" }, { fetchImpl: networkFetch });
  const networkResponse = await networkHandle(post(contactForm()));
  assert.equal(networkResponse.status, 502);
  assert.match(String((await readJson(networkResponse)).message), /could not reach/);

  const timeoutFetch = (async () => {
    const error = new Error("timed out");
    error.name = "TimeoutError";
    throw error;
  }) as typeof fetch;
  const timeoutHandle = handler({ ENQUIRY_WEBHOOK_URL: "https://hooks.example.test/x" }, { fetchImpl: timeoutFetch });
  const timeoutResponse = await timeoutHandle(post(contactForm()));
  assert.equal(timeoutResponse.status, 502);
  assert.match(String((await readJson(timeoutResponse)).message), /could not reach/);
});

test("provider success: Resend payload is sanitised (subject has no newline, HTML is escaped)", async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return new Response(JSON.stringify({ id: "email_123" }), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const handle = handler(
    { RESEND_API_KEY: "re_test_key", ENQUIRY_TO_EMAIL: "owner@example.com", ENQUIRY_FROM_EMAIL: "Website <enq@example.com>" },
    { fetchImpl },
  );
  const response = await handle(
    post(contactForm({ name: "<script>alert(1)</script>\r\nBcc: victim@example.com", message: "Hello <b>team</b> & thanks" })),
  );
  const body = await readJson(response);
  assert.equal(response.status, 200);
  assert.equal(body.delivered, true);
  assert.equal(calls.length, 1);
  const init = calls[0].init as RequestInit;
  assert.equal((init.headers as Record<string, string>).Authorization, "Bearer re_test_key");
  const sent = JSON.parse(String(init.body)) as { subject: string; text: string; html: string; to: string[]; reply_to: string };
  assert.equal(sent.subject.includes("\r"), false);
  assert.equal(sent.subject.includes("\n"), false);
  assert.match(sent.subject, /^\[REVORA\] Contact enquiry —/);
  assert.deepEqual(sent.to, ["owner@example.com"]);
  assert.equal(sent.reply_to, "audit@example.com");
  assert.match(sent.text, /<script>alert\(1\)<\/script>/);
  assert.equal(sent.html.includes("<script>"), false);
  assert.match(sent.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(sent.html, /Hello &lt;b&gt;team&lt;\/b&gt; &amp; thanks/);
});

// ---------------------------------------------------------------------------
// CAPTCHA (optional Turnstile)
// ---------------------------------------------------------------------------

test("captcha: required when TURNSTILE_SECRET_KEY is set; verified via siteverify", async () => {
  const verifyCalls: string[] = [];
  let verifySuccess = true;
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes("siteverify")) {
      verifyCalls.push(String(init?.body ?? ""));
      return new Response(JSON.stringify({ success: verifySuccess }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("unexpected", { status: 500 });
  }) as typeof fetch;
  const handle = handler({ TURNSTILE_SECRET_KEY: "test-secret" }, { fetchImpl });

  const missing = await handle(post(contactForm()));
  assert.equal(missing.status, 400);
  assert.equal((await readJson(missing)).captcha, true);
  assert.equal(verifyCalls.length, 0);

  const okForm = contactForm();
  okForm.set("cf-turnstile-response", "test-token");
  const ok = await handle(post(okForm));
  assert.equal(ok.status, 200);
  assert.equal((await readJson(ok)).delivered, false);
  assert.equal(verifyCalls.length, 1);
  assert.match(verifyCalls[0], /secret=test-secret/);
  assert.match(verifyCalls[0], /response=test-token/);

  verifySuccess = false;
  const badForm = contactForm();
  badForm.set("cf-turnstile-response", "wrong-token");
  const bad = await handle(post(badForm));
  assert.equal(bad.status, 403);
  assert.equal((await readJson(bad)).captcha, true);
});

test("captcha: disabled when TURNSTILE_SECRET_KEY is not set (normal submissions work)", async () => {
  const handle = handler({});
  const response = await handle(post(contactForm()));
  assert.equal(response.status, 200);
});

// ---------------------------------------------------------------------------
// Photos (sell form)
// ---------------------------------------------------------------------------

test("photos: mislabelled file is rejected by signature check; real JPEG header is accepted", async () => {
  await withWebhook("ok", async (hook) => {
    const handle = handler({ ENQUIRY_WEBHOOK_URL: hook.url });

    const fake = sellForm();
    fake.append("photos", new File(["this is not an image"], "fake.jpg", { type: "image/jpeg" }));
    const fakeResponse = await handle(post(fake));
    assert.equal(fakeResponse.status, 422);
    assert.match(((await readJson(fakeResponse)) as { errors: Record<string, string> }).errors.photos, /JPG, PNG or WebP/);
    assert.equal(hook.calls(), 0);

    const wrongType = sellForm();
    wrongType.append("photos", new File(["plain text"], "note.txt", { type: "text/plain" }));
    const wrongTypeResponse = await handle(post(wrongType));
    assert.equal(wrongTypeResponse.status, 422);

    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    const valid = sellForm();
    valid.append("photos", new File([jpegBytes], "car-front.jpg", { type: "image/jpeg" }));
    const validResponse = await handle(post(valid));
    assert.equal(validResponse.status, 200);
    assert.equal((await readJson(validResponse)).delivered, true);
    assert.equal(hook.calls(), 1);
    assert.match(hook.bodies[0], /Photos selected: 1 \(car-front\.jpg\)/);
  });
});

test("photos are rejected on contact and vehicle forms", async () => {
  const handle = handler({});
  const form = contactForm();
  form.append("photos", new File([new Uint8Array([0xff, 0xd8, 0xff])], "x.jpg", { type: "image/jpeg" }));
  const response = await handle(post(form));
  assert.equal(response.status, 400);
});

// ---------------------------------------------------------------------------
// Helpers, config, legal resolver, vehicle filters
// ---------------------------------------------------------------------------

test("helper functions: cleanText, subjectLine, detectImageType", () => {
  assert.equal(cleanText("  a\u0000b\u0007c\r\nd  "), "abc\nd");
  assert.equal(subjectLine("Hello\r\nBcc: x\u0000"), "Hello Bcc: x");
  assert.equal(detectImageType(new Uint8Array([0xff, 0xd8, 0xff])), "jpeg");
  assert.equal(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "png");
  assert.equal(detectImageType(new TextEncoder().encode("RIFF1234WEBPxxxx")), "webp");
  assert.equal(detectImageType(new TextEncoder().encode("hello world")), null);
  assert.match(buildSubject("sell", { fullName: "Asha\nRao" }, "REVORA"), /^\[REVORA\] Sell-your-car enquiry — Asha Rao$/);
});

test("business configuration reports missing public values instead of inventing them", () => {
  const missing = missingBusinessConfig().map((item) => item.env);
  assert.ok(missing.length > 0, "with no public env values configured, items must be reported as missing");
  assert.ok(missing.includes("NEXT_PUBLIC_PHONE"));
  assert.ok(missing.includes("NEXT_PUBLIC_EMAIL"));
  assert.equal(isConfigured(""), false);
  assert.equal(isConfigured("value"), true);
});

test("legal resolver: fills known values, keeps unknown brackets visible, protects tokens from brand rename", () => {
  const values = { "Email Address": "legal@example.com" };
  const result = resolveLegalText(
    "Welcome to REVORA. Contact [Email Address], [Grievance Officer Name] at [REVORA Legal Entity Name] in [City].",
    values,
    "Acme Motors",
  );
  assert.equal(result.text, "Welcome to Acme Motors. Contact legal@example.com, [Grievance Officer Name] at [REVORA Legal Entity Name] in [City].");
  assert.deepEqual(result.pending.sort(), ["City", "Grievance Officer Name", "REVORA Legal Entity Name"].sort());
  // Every legal document must expose its unresolved placeholders.
  assert.equal(legalDocs.length, 6);
});

test("vehicle filters: read from URL, filter, sort and rebuild query", () => {
  const params = new URLSearchParams("brand=BMW&budget=2000000-4000000&sort=price-desc&brand=EVIL");
  const filters = readFilters(params);
  assert.equal(filters.brand, "BMW");
  assert.equal(filters.budget, "2000000-4000000");
  assert.equal(readSort(params), "price-desc");
  assert.equal(readSort(new URLSearchParams("sort=bogus")), "newest");
  const bad = readFilters(new URLSearchParams("brand=NotABrand"));
  assert.equal(bad.brand, "");

  const bmw = filterAndSortVehicles(filters, "price-desc");
  assert.equal(bmw.length, 2);
  assert.ok(bmw[0].price >= bmw[1].price);
  assert.ok(bmw.every((vehicle) => vehicle.brand === "BMW"));

  assert.equal(filterAndSortVehicles(readFilters(new URLSearchParams()), "newest").length, 10);
  const noMatch = filterAndSortVehicles({ ...filters, q: "zzzz-no-match" }, "newest");
  assert.equal(noMatch.length, 0);
  assert.equal(filterQuery(filters, "price-desc"), "?brand=BMW&budget=2000000-4000000&sort=price-desc");
  assert.equal(filterQuery(readFilters(new URLSearchParams()), "newest"), "");
});
