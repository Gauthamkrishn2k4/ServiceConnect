import type { NextConfig } from 'next';

// Server-side only (never prefixed with NEXT_PUBLIC_, so it is not exposed to the browser).
const BACKEND_URL = (process.env.BACKEND_URL ?? 'http://localhost:5000').replace(/\/$/, '');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async rewrites() {
    // The browser only ever talks to the frontend origin. Next proxies /api/* to the Express API,
    // so the HttpOnly auth cookie is first-party (works in Safari / with third-party cookie blocking).
    return [{ source: '/api/:path*', destination: `${BACKEND_URL}/api/:path*` }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
