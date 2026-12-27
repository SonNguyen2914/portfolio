import type { NextConfig } from "next";

/* OLD ADDRESSES KEEP WORKING (2026-12-08).
   Until December 2026 the bare domain namson.dev WAS the Trivela site:
   its board lived at /trivela, its older name at /bet-suggester, its
   data routes at /api and its console at /ops. Trivela now lives at
   trivela.namson.dev and this site (the portfolio) answers the bare
   domain, so every old bookmark, shared link and notice is sent on to
   the same path on the new host. Query strings carry through.

   `permanent: false` (307) on purpose for the first weeks: a browser
   caches a 308 for good, and a temporary redirect can still be undone
   if the move has to be rolled back. Flip to `true` once it has settled. */
const TRIVELA = "https://trivela.namson.dev";

/* WHAT EVERY ANSWER SAYS ABOUT ITSELF (2026-12-26).
   The site sent only the host's own transport header. These four are the
   ones that cost nothing here:
   - nosniff: a file is what its type says it is, never guessed.
   - Referrer-Policy: another site learns the origin it was reached from,
     not the page.
   - frame-ancestors / X-Frame-Options: only this site may show its pages
     in a frame (it does: /asteroid frames /asteroid/demo.html). Both are
     sent because older browsers know only the second.
   - Permissions-Policy: no page here, and no frame in one, uses the
     camera, microphone or location.
   No script or style policy on purpose: Next's own inline scripts would
   need a nonce on every request, which would end static serving. */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  async redirects() {
    return [
      { source: "/trivela", destination: `${TRIVELA}/trivela`, permanent: false },
      { source: "/trivela/:path*", destination: `${TRIVELA}/trivela/:path*`, permanent: false },
      // /bet-suggester was Trivela's first address; the Trivela app
      // itself redirects it to /trivela, so hand it over unchanged.
      { source: "/bet-suggester", destination: `${TRIVELA}/bet-suggester`, permanent: false },
      { source: "/bet-suggester/:path*", destination: `${TRIVELA}/bet-suggester/:path*`, permanent: false },
      { source: "/ops/:path*", destination: `${TRIVELA}/ops/:path*`, permanent: false },
      { source: "/api/:path*", destination: `${TRIVELA}/api/:path*`, permanent: false },
    ];
  },
};

export default nextConfig;
