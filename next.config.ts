import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

// The portal talks to Supabase Auth/PostgREST/Functions/Storage directly from
// the browser. Without its origin in connect-src, CSP blocks sign-in and data
// sync (which looks like an offline connection failure to the app).
const supabaseConnectOrigins = (() => {
  const raw = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  if (!raw) return "https://*.supabase.co wss://*.supabase.co";
  try {
    const url = new URL(raw);
    const wsProtocol = url.protocol === "https:" ? "wss:" : "ws:";
    return `${url.origin} ${wsProtocol}//${url.host}`;
  } catch {
    return "https://*.supabase.co wss://*.supabase.co";
  }
})();

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js hydration requires inline bootstrap scripts; no third-party scripts are allowed.
      // React Fast Refresh (development only) evaluates modules, so allow eval in dev.
      `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"} https://www.google.com https://www.gstatic.com https://js.paystack.co`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      // Vercel Blob client uploads talk to vercel.com and the private store
      // domain; Supabase serves auth/data/storage; Paystack checkout talks to
      // its API and checkout frame.
      `connect-src 'self' ${supabaseConnectOrigins} https://vercel.com https://*.blob.vercel-storage.com https://api.paystack.co https://checkout.paystack.com https://*.paystack.co https://*.paystack.com`,
      "frame-src 'self' https://www.google.com https://maps.google.com https://paystack.com https://checkout.paystack.com https://standard.paystack.co https://*.paystack.co https://*.paystack.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
      // Upgrading is only correct once the site is served over HTTPS.
      ...(isProduction ? ["upgrade-insecure-requests"] : []),
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Standalone output is only needed for the Docker image; local `next start`
  // keeps the standard build layout.
  output: process.env.DOCKER_BUILD === "1" ? "standalone" : undefined,
  outputFileTracingIncludes: {
    "/**": ["./node_modules/.prisma/client/**/*"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  experimental: {
    serverActions: {
      // Three application documents at 4 MB each, plus form fields.
      bodySizeLimit: "14mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        source: "/media/:path*",
        headers: [
          // A deleted photo should disappear from caches within a day, not a year.
          { key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
