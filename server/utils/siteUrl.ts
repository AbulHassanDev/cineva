import type { Request } from 'express';

const PREVIEW_OR_LOCAL_HOST_PATTERN =
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|ais-dev-|ais-pre-)/i;

function sanitizeOrigin(raw?: string, rejectPreviewOrLocal = false): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === 'MY_APP_URL') return null;
  const normalized =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `https://${trimmed}`;
  if (rejectPreviewOrLocal && PREVIEW_OR_LOCAL_HOST_PATTERN.test(normalized)) {
    return null;
  }
  return normalized;
}

export function resolveSiteUrl(req?: Request): string {
  const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
  const envCandidates = [
    process.env.SITE_URL,
    process.env.VITE_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    isVercel ? undefined : process.env.APP_URL,
  ];

  for (const candidate of envCandidates) {
    const clean = sanitizeOrigin(candidate, isVercel);
    if (clean) return clean;
  }

  if (req) {
    const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)
      ?.split(',')[0]
      ?.trim();
    const proto = forwardedProto || req.protocol || 'https';
    const host =
      (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim() ||
      req.get('host');
    if (host) {
      const candidate = sanitizeOrigin(`${proto}://${host}`, false);
      if (candidate) return candidate;
    }
  }

  return '';
}
