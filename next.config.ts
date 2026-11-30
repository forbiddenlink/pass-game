import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

// Report-only until the console is clean on a real playthrough, then rename the key to
// Content-Security-Policy. 'unsafe-inline' covers Next's inline bootstrap scripts.
const cspReportOnly = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob: data:",
  "connect-src 'self' https://o4509096111112192.ingest.us.sentry.io",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // the share-card route reads its font from disk; make sure it ships with the function
  outputFileTracingIncludes: { '/r/[code]/og': ['./src/assets/fonts/**'] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Content-Security-Policy-Report-Only", value: cspReportOnly },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: "imkindageeky",
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  // Builds without the token (local, forks, previews) skip upload instead of failing.
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
});
