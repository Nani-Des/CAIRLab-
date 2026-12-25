// lib/requestGuard.ts
// Basic abuse protection for the public API routes: a per-visitor rate limit.
//
// The counters live in this server process's memory. That is enough for
// the live site (one Node process behind Apache); on serverless hosting each
// instance would keep its own count, so the limit would be looser there.
// Limits are deliberately generous for real people (a few tries per
// window) and tight for scripts.

import { NextResponse } from 'next/server';

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

// The live site sits behind Apache, which appends the real visitor address
// to X-Forwarded-For, so the LAST entry is the one we can trust (anything
// before it can be forged by the visitor).
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const last = forwarded.split(',').pop()?.trim();
    if (last) return last;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function prune(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Returns a ready-made 429 response when this visitor has used up their
 * allowance for `name`, otherwise null (carry on). `limit` requests are
 * allowed per `windowMs`.
 */
export function rateLimited(request: Request, name: string, limit: number, windowMs: number): NextResponse | null {
  const now = Date.now();
  if (buckets.size > 5000) prune(now);

  const key = `${name}:${clientIp(request)}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  bucket.count += 1;
  if (bucket.count <= limit) return null;

  const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  return NextResponse.json(
    { error: 'Too many attempts. Please wait a few minutes and try again.' },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } }
  );
}

const MINUTE = 60 * 1000;
export const WINDOWS = { tenMinutes: 10 * MINUTE, hour: 60 * MINUTE };
