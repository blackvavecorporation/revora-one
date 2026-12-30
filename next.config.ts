import type { NextConfig } from "next";

// Security headers are set for every response except Next's image optimiser, which
// sends its own sandbox CSP. See README.md ("Security headers") for the two documented
// allowances in the Content-Security-Policy and why they are needed.
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.revora.in").replace(/\/+$/, "");
const hstsEnabled = siteUrl.startsWith("https://") && (process.env.ENABLE_HSTS ?? "true").toLowerCase() !== "false";

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js App Router hydrates pages with inline bootstrap/flight scripts. Remove
  // 'unsafe-inline' only after the app moves to nonce- or hash-based script loading.
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  // next/image sets a color style attribute; Cloudflare Turnstile injects inline styles.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://challenges.cloudflare.com",
  "font-src 'self'",
  "connect-src 'self' https://challenges.cloudflare.com",
  // Turnstile widget and the operator-configured Google Maps embed (NEXT_PUBLIC_MAP_EMBED_URL).
  "frame-src 'self' https://challenges.cloudflare.com https://www.google.com https://maps.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ...(hstsEnabled ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // Cache optimised images for 30 days instead of the 60-second default.
    minimumCacheTTL: 2592000,
  },
  async headers() {
    return [
      {
        // Every response except /_next/image (which keeps Next's own sandbox CSP).
        source: "/:path((?!_next/image).*)",
        headers: securityHeaders,
      },
      {
        // Optimised images are immutable for a given URL; raise the 60-second default.
        source: "/_next/image",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, immutable" }],
      },
      {
        // Static images in public/ never change once deployed.
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/og-cover.jpg",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
    ];
  },
};

export default nextConfig;
