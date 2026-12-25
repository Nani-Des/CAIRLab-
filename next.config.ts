import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== 'production';

const contentSecurityPolicy = [
  "default-src 'self'",
  // 'unsafe-eval' is only for the dev server's hot reloading.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://www.clarity.ms https://scripts.clarity.ms`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
  "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "connect-src 'self' https://*.clarity.ms https://*.api.sanity.io https://*.apicdn.sanity.io",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const nextConfig: NextConfig = {
  /* config options here */
  // Lets the dev server accept requests from a phone on the same network
  // (e.g. testing via a mobile hotspot at 172.20.10.2:3000) instead of
  // blocking them as a cross-origin request. Add more IPs here if you test
  // from other devices/networks later.
  allowedDevOrigins: ['172.20.10.2'],

  // Baseline security headers on every response. Deliberately not adding a
  // Content-Security-Policy here — Sanity Studio (embedded at /studio)
  // relies on inline scripts/styles it controls itself, and a CSP strict
  // enough to matter risks breaking Studio in ways that are easy to miss
  // in testing. Add one later as a deliberate, tested step if you want it.
  // The Hackathon page became the Initiatives page — keep old links working
  // (Sanity events, the site popup, anything already shared).
  async redirects() {
    return [{ source: '/hackathon', destination: '/initiatives#hackathon', permanent: true }];
  },

  // Search engines and some browsers still request the classic /favicon.ico
  // address — serve the CAIRLab logo (app/icon.png) there instead of a 404,
  // so they stop showing a stale/default icon.
  async rewrites() {
    return [{ source: '/favicon.ico', destination: '/icon.png' }];
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      // Content-Security-Policy for the public site — everything except
      // /studio, which needs its own inline scripts and loads from many
      // Sanity hosts. Inline scripts/styles stay allowed because Next.js
      // writes some inline (a nonce-based policy would be stricter but
      // forces every page to render dynamically); the rest is locked to the
      // few outside services the site really uses: Google Fonts, Font
      // Awesome (cdnjs) and Microsoft Clarity.
      {
        source: '/((?!studio).*)',
        headers: [{ key: 'Content-Security-Policy', value: contentSecurityPolicy }],
      },
    ];
  },
};

export default nextConfig;
