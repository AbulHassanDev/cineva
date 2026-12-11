import type { NextFunction, Request, Response } from 'express';

const LOCAL_ARTWORK_REGEX = /^\/api\/artwork\/(poster|backdrop)\/[a-zA-Z0-9_-]{1,128}$/;

function isPrivateIpv4(host: string): boolean {
  const parts = host.split('.');
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : -1));
  if (nums.some((n) => n < 0 || n > 255)) return false;

  const [a, b] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function isPrivateOrLocalHostname(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, '').trim();
  if (!host) return true;

  if (
    host === 'localhost' ||
    host === 'localhost.localdomain' ||
    host === '0.0.0.0' ||
    host === '::' ||
    host === '::1' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home') ||
    host.endsWith('.lan') ||
    host.endsWith('.arpa')
  ) {
    return true;
  }

  if (isPrivateIpv4(host)) {
    return true;
  }

  if (host.includes(':')) {
    if (host.startsWith('::ffff:')) {
      const mapped = host.slice(7);
      if (isPrivateIpv4(mapped)) return true;
    }
    if (host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
      return true;
    }
  }

  // Reject single-label hostnames (e.g. internal service names like http(s)://metadata)
  if (!host.includes('.') && !host.includes(':')) {
    return true;
  }

  return false;
}

export function isSafeExternalHttpsUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0 || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (isPrivateOrLocalHostname(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isSafeMediaReference(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (LOCAL_ARTWORK_REGEX.test(trimmed)) return true;
  return isSafeExternalHttpsUrl(trimmed);
}

export function stripControlChars(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export function buildContentSecurityPolicy(options: {
  allowInlineScripts: boolean;
  strictProductionDirectives: boolean;
}): string {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    `script-src 'self' ${options.allowInlineScripts ? "'unsafe-inline' " : ''}https://apis.google.com https://www.gstatic.com https://va.vercel-scripts.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://image.tmdb.org https://lh3.googleusercontent.com https://*.googleusercontent.com",
    "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://www.googleapis.com https://apis.google.com https://*.firebaseio.com wss://*.firebaseio.com https://vitals.vercel-insights.com https://va.vercel-scripts.com https:",
    "media-src 'self' https: blob:",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://accounts.google.com https://grand-talent-hjlsj.firebaseapp.com https://*.firebaseapp.com",
    "worker-src 'self' blob:",
  ];

  if (options.strictProductionDirectives) {
    directives.push("frame-ancestors 'none'");
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

export function applySecurityHeaders(options: {
  isDev: boolean;
  allowIframePreview: boolean;
}) {
  const csp = buildContentSecurityPolicy({
    allowInlineScripts: options.isDev,
    strictProductionDirectives: !options.allowIframePreview,
  });

  return (_req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (!options.allowIframePreview) {
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    }
    next();
  };
}

function getTrustedOriginHosts(req: Request): Set<string> {
  const hosts = new Set<string>();
  const forwardedHost = req.headers['x-forwarded-host'];
  const firstForwarded = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : typeof forwardedHost === 'string'
      ? forwardedHost.split(',')[0]?.trim()
      : '';

  if (firstForwarded) hosts.add(firstForwarded.toLowerCase());
  if (req.headers.host) hosts.add(req.headers.host.toLowerCase());

  const envHosts = [
    process.env.SITE_URL,
    process.env.VITE_SITE_URL,
    process.env.APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];

  for (const candidate of envHosts) {
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate.startsWith('http') ? candidate : `https://${candidate}`);
      hosts.add(parsed.host.toLowerCase());
    } catch {
      // Ignore malformed env values
    }
  }

  return hosts;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function requireSameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const secFetchSite = req.headers['sec-fetch-site'];
  if (typeof secFetchSite === 'string' && secFetchSite === 'cross-site') {
    res.status(403).json({
      error: 'Cross-origin state-changing request blocked.',
      code: 'ORIGIN_FORBIDDEN',
    });
    return;
  }

  const originHeader = req.headers.origin;
  if (!originHeader) {
    next();
    return;
  }

  try {
    const originUrl = new URL(originHeader);
    const trustedHosts = getTrustedOriginHosts(req);
    if (!trustedHosts.has(originUrl.host.toLowerCase())) {
      res.status(403).json({
        error: 'Cross-origin state-changing request blocked.',
        code: 'ORIGIN_FORBIDDEN',
      });
      return;
    }
    next();
  } catch {
    res.status(403).json({
      error: 'Invalid request origin.',
      code: 'ORIGIN_FORBIDDEN',
    });
  }
}
