import type { NextRequest } from "next/server";
import { createEnquiryHandler } from "@/lib/enquiry-service";

// Enquiry handling.
// All logic lives in src/lib/enquiry-service.ts (origin check, rate limit, validation,
// optional CAPTCHA, duplicate suppression, delivery via webhook or Resend).
// Only POST is exported: Next.js answers other methods with 405 and OPTIONS with 204.

const handler = createEnquiryHandler();

export async function POST(request: NextRequest) {
  return handler(request);
}
