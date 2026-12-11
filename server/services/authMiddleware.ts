import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseAppletConfig from '../../firebase-applet-config.json' with { type: 'json' };

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  isAdmin: boolean;
}

export interface RequestWithAuth extends Request {
  authUser?: AuthenticatedUser;
}

const DEFAULT_ADMIN_EMAILS = ['malikabulhassan99@gmail.com'];

function getAllowedAdminEmails(): Set<string> {
  const configured = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...configured]);
}

function getFirebaseProjectId(): string | null {
  const envProject = process.env.FIREBASE_PROJECT_ID?.trim() || process.env.VITE_FIREBASE_PROJECT_ID?.trim();
  if (envProject) return envProject;

  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    new URL('../firebase-applet-config.json', import.meta.url),
    new URL('../../firebase-applet-config.json', import.meta.url),
  ];

  for (const candidate of candidates) {
    try {
      if (!fs.existsSync(candidate)) continue;
      const raw = JSON.parse(fs.readFileSync(candidate, 'utf-8')) as { projectId?: string };
      if (raw.projectId && raw.projectId !== 'remixed-project-id') {
        return raw.projectId;
      }
    } catch {
      // Try next candidate
    }
  }
  const bundledProjectId =
    typeof firebaseAppletConfig?.projectId === 'string' &&
    firebaseAppletConfig.projectId !== 'remixed-project-id'
      ? firebaseAppletConfig.projectId
      : null;
  return bundledProjectId;
}

function getAdminAuth() {
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  const app = getApps().length ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

export async function requireAuth(req: RequestWithAuth, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication required',
      code: 'UNAUTHENTICATED',
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing bearer token', code: 'UNAUTHENTICATED' });
    return;
  }

  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    res.status(503).json({
      error: 'Authentication verification unavailable',
      code: 'AUTH_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email?.toLowerCase() ?? null;
    const emailVerified = Boolean(decoded.email_verified);
    const adminEmails = getAllowedAdminEmails();
    const isAdmin = Boolean(email && emailVerified && adminEmails.has(email));

    req.authUser = {
      uid: decoded.uid,
      email: decoded.email ?? null,
      emailVerified,
      name: typeof decoded.name === 'string' ? decoded.name : null,
      isAdmin,
    };
    next();
  } catch {
    res.status(401).json({
      error: 'Invalid or expired authentication token',
      code: 'INVALID_TOKEN',
    });
  }
}

export async function requireAdmin(req: RequestWithAuth, res: Response, next: NextFunction): Promise<void> {
  await requireAuth(req, res, () => {
    if (!req.authUser?.isAdmin) {
      res.status(403).json({
        error: 'Administrator privileges required',
        code: 'FORBIDDEN',
      });
      return;
    }
    next();
  });
}

// Fixed-window in-memory rate limiter with bounded bucket growth
const MAX_RATE_ENTRIES = 5000;
const rateBucket = new Map<string, { count: number; resetAt: number }>();

function pruneRateBuckets(now: number): void {
  if (rateBucket.size < MAX_RATE_ENTRIES) return;
  for (const [k, v] of rateBucket.entries()) {
    if (v.resetAt <= now) {
      rateBucket.delete(k);
    }
  }
  while (rateBucket.size >= MAX_RATE_ENTRIES) {
    const oldestKey = rateBucket.keys().next().value;
    if (!oldestKey) break;
    rateBucket.delete(oldestKey);
  }
}

export function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${clientIp}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const entry = rateBucket.get(key);

    if (!entry || entry.resetAt <= now) {
      pruneRateBuckets(now);
      rateBucket.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - 1)));
      next();
      return;
    }

    if (entry.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    entry.count += 1;
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - entry.count)));
    next();
  };
}
