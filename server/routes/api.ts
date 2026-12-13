import express from 'express';
import { z } from 'zod';
import { rateLimit, requireAdmin, requireAuth, type RequestWithAuth } from '../services/authMiddleware.js';
import { getRegisteredContentSources, upsertContentSource, verifyPlaybackEntitlement } from '../services/entitlementService.js';
import {
  getAllBaseTitles,
  getCategoriesList,
  getCategoryResults,
  getFilteredTitles,
  getHomeSections,
  getSimilarTitles,
  getTitleById,
  isTmdbConfigured,
  searchCatalog,
  upsertAdminOverride,
} from '../services/tmdbService.js';
import {
  GeminiServiceError,
  generateConversationalRecommendations,
} from '../services/recommendationService.js';
import {
  isSafeExternalHttpsUrl,
  isSafeMediaReference,
  requireSameOrigin,
  stripControlChars,
} from '../utils/security.js';
import type { TitleRecord } from '../types.js';

export const apiRouter = express.Router();

apiRouter.use(requireSameOrigin);

const MAX_PAGE_SIZE = 30;

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(100).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(18),
});

const titlesQuerySchema = paginationSchema.extend({
  type: z.enum(['movie', 'tv']).optional(),
  genre: z.string().max(64).transform(stripControlChars).optional(),
  language: z.string().max(16).regex(/^(all|[a-zA-Z-]{2,12})$/).optional(),
  year: z.string().regex(/^(all|\d{4})$/).optional(),
  sort: z.enum(['rating', 'release', 'title']).default('release'),
});

const searchQuerySchema = paginationSchema.extend({
  q: z.string().max(120).transform(stripControlChars).default(''),
  type: z.enum(['movie', 'tv']).optional(),
  genre: z.string().max(64).transform(stripControlChars).optional(),
  language: z.string().max(16).regex(/^(all|[a-zA-Z-]{2,12})$/).optional(),
  year: z.string().regex(/^(all|\d{4})$/).optional(),
});

const safeIdSchema = z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/);

const safeMediaRefSchema = z
  .string()
  .max(500)
  .refine((val) => val === '' || isSafeMediaReference(val), {
    message: 'Media path must be a valid HTTPS URL or local artwork reference.',
  });

const safeTrailerUrlSchema = z
  .string()
  .max(500)
  .refine((val) => val === '' || isSafeExternalHttpsUrl(val), {
    message: 'Trailer URL must be a valid public HTTPS URL.',
  });

const adminTitleBodySchema = z.object({
  id: safeIdSchema.optional(),
  tmdbId: z.number().int().positive().nullable().optional(),
  type: z.enum(['movie', 'tv']),
  title: z.string().transform(stripControlChars).pipe(z.string().min(1).max(200)),
  overview: z.string().transform(stripControlChars).pipe(z.string().min(1).max(2000)),
  posterPath: safeMediaRefSchema.optional(),
  backdropPath: safeMediaRefSchema.optional(),
  releaseDate: z.string().max(32).regex(/^(\d{4}(-\d{2}-\d{2})?|TBA)?$/).default('2026-01-01'),
  rating: z.number().min(0).max(10).nullable().optional(),
  runtime: z.number().int().min(1).max(1500).nullable().optional(),
  genres: z.array(z.string().transform(stripControlChars).pipe(z.string().min(1).max(64))).max(10).default(['Drama']),
  originalLanguage: z.string().min(2).max(16).regex(/^[a-zA-Z-]{2,16}$/).default('en'),
  categoryIds: z.array(z.string().min(1).max(64).regex(/^[a-z0-9-]+$/)).max(10).default(['trending']),
  trailerUrl: safeTrailerUrlSchema.nullable().optional(),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  playbackStatus: z.enum(['unavailable', 'trailer_only', 'licensed']).default('trailer_only'),
});

// Server-side in-memory fallback watchlist for token-authenticated API parity
// (Persistent storage lives in Cloud Firestore on the client SDK)
const serverWatchlistIndex = new Map<string, Map<string, { titleId: string; title: string; type: 'movie' | 'tv'; addedAt: string }>>();

function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const ARTWORK_PALETTES = [
  ['#1E293B', '#FF5A36', '#0B0E17'],
  ['#1B2432', '#F59E0B', '#090D14'],
  ['#221D2E', '#E11D48', '#0B0A12'],
  ['#16262E', '#0EA5E9', '#080C10'],
  ['#25211E', '#F97316', '#0A0908'],
  ['#1E242B', '#10B981', '#070B0E'],
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

// Local high-craft SVG poster & backdrop renderer for clearly labeled demo seed data
apiRouter.get('/artwork/:kind/:id', rateLimit(180, 60_000), async (req, res) => {
  const kind = req.params.kind;
  const idParsed = safeIdSchema.safeParse(req.params.id);
  if ((kind !== 'poster' && kind !== 'backdrop') || !idParsed.success) {
    res.status(400).json({ error: 'Invalid artwork parameters', code: 'BAD_REQUEST' });
    return;
  }

  const title = await getTitleById(idParsed.data);
  const label = title?.title || 'Cineva Selection';
  const year = title?.releaseDate ? title.releaseDate.slice(0, 4) : '2026';
  const genre = title?.genres?.[0] || 'Cinema';
  const palette = ARTWORK_PALETTES[hashString(idParsed.data) % ARTWORK_PALETTES.length];
  const [surface, accent, deep] = palette;

  const isPoster = kind === 'poster';
  const width = isPoster ? 400 : 1280;
  const height = isPoster ? 600 : 720;

  const words = label.split(/\s+/);
  const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
  const line2 = words.slice(Math.ceil(words.length / 2)).join(' ');

  const svg = isPoster
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${surface}"/>
      <stop offset="55%" stop-color="${deep}"/>
      <stop offset="100%" stop-color="#050608"/>
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="28%" r="60%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="600" fill="url(#bg)"/>
  <rect width="400" height="600" fill="url(#glow)"/>
  <circle cx="300" cy="175" r="110" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1.5"/>
  <circle cx="300" cy="175" r="68" fill="none" stroke="#FFFFFF" stroke-opacity="0.12" stroke-width="1"/>
  <path d="M0 410 Q140 350 400 430 L400 600 L0 600 Z" fill="#08090D" fill-opacity="0.88"/>
  <rect x="28" y="32" width="36" height="3" rx="1.5" fill="${accent}"/>
  <text x="28" y="60" fill="#A4A8B5" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" letter-spacing="2">${escapeXml(genre.toUpperCase())}</text>
  <text x="28" y="476" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700">${escapeXml(line1)}</text>
  ${line2 ? `<text x="28" y="512" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700">${escapeXml(line2)}</text>` : ''}
  <text x="28" y="556" fill="#A4A8B5" font-family="monospace" font-size="13">${escapeXml(year)} · CINEVA ARCHIVE</text>
</svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${deep}"/>
      <stop offset="50%" stop-color="${surface}"/>
      <stop offset="100%" stop-color="#08090D"/>
    </linearGradient>
    <radialGradient id="spot" cx="75%" cy="35%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#bg)"/>
  <rect width="1280" height="720" fill="url(#spot)"/>
  <circle cx="960" cy="260" r="240" fill="none" stroke="${accent}" stroke-opacity="0.2" stroke-width="2"/>
  <circle cx="960" cy="260" r="150" fill="none" stroke="#FFFFFF" stroke-opacity="0.1" stroke-width="1"/>
  <path d="M0 520 Q420 430 1280 560 L1280 720 L0 720 Z" fill="#08090D" fill-opacity="0.82"/>
</svg>`;

  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(svg);
});

// GET /api/home
apiRouter.get('/home', rateLimit(90, 60_000), async (_req, res) => {
  try {
    const data = await getHomeSections();
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.json(data);
  } catch {
    res.status(500).json({ error: 'Failed to load homepage collections', code: 'HOME_LOAD_FAILED' });
  }
});

// GET /api/titles
apiRouter.get('/titles', rateLimit(120, 60_000), async (req, res) => {
  const parsed = titlesQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid query parameters', code: 'INVALID_QUERY' });
    return;
  }
  try {
    const result = await getFilteredTitles(parsed.data);
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to load titles', code: 'TITLES_LOAD_FAILED' });
  }
});

// GET /api/search?q=
apiRouter.get('/search', rateLimit(60, 60_000), async (req, res) => {
  const parsed = searchQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid search query', code: 'INVALID_SEARCH' });
    return;
  }
  try {
    const result = await searchCatalog(parsed.data);
    res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=300');
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Search service unavailable', code: 'SEARCH_FAILED' });
  }
});

// GET /api/categories
apiRouter.get('/categories', rateLimit(120, 60_000), (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=900, stale-while-revalidate=1800');
  res.json({
    categories: getCategoriesList(),
    usingDemoData: !isTmdbConfigured(),
  });
});

// GET /api/categories/:slug
apiRouter.get('/categories/:slug', rateLimit(120, 60_000), async (req, res) => {
  const slugParsed = z.string().min(1).max(64).regex(/^[a-z0-9-]+$/).safeParse(req.params.slug);
  const pageParsed = paginationSchema.safeParse(req.query);
  if (!slugParsed.success || !pageParsed.success) {
    res.status(400).json({ error: 'Invalid category parameters', code: 'INVALID_CATEGORY' });
    return;
  }
  try {
    const result = await getCategoryResults(slugParsed.data, pageParsed.data.page, pageParsed.data.limit);
    if (!result.category) {
      res.status(404).json({ error: 'Category not found', code: 'NOT_FOUND' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to load category', code: 'CATEGORY_FAILED' });
  }
});

// GET /api/titles/:id
apiRouter.get('/titles/:id', rateLimit(120, 60_000), async (req, res) => {
  const idParsed = safeIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    res.status(400).json({ error: 'Invalid title ID', code: 'INVALID_ID' });
    return;
  }
  try {
    const title = await getTitleById(idParsed.data);
    if (!title) {
      res.status(404).json({ error: 'Title not found', code: 'NOT_FOUND' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.json({ title, usingDemoData: title.dataSource === 'demo_seed' });
  } catch {
    res.status(500).json({ error: 'Failed to load title details', code: 'TITLE_DETAIL_FAILED' });
  }
});

// GET /api/titles/:id/similar
apiRouter.get('/titles/:id/similar', rateLimit(120, 60_000), async (req, res) => {
  const idParsed = safeIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    res.status(400).json({ error: 'Invalid title ID', code: 'INVALID_ID' });
    return;
  }
  try {
    const items = await getSimilarTitles(idParsed.data);
    res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=600, stale-while-revalidate=1200');
    res.json({ items });
  } catch {
    res.status(500).json({ error: 'Failed to load similar titles', code: 'SIMILAR_FAILED' });
  }
});

// GET /api/titles/:id/sources — Server-side playback entitlement verification
apiRouter.get('/titles/:id/sources', rateLimit(60, 60_000), async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const idParsed = safeIdSchema.safeParse(req.params.id);
  const territoryParsed = z
    .string()
    .min(2)
    .max(8)
    .regex(/^[A-Za-z]{2,8}$/)
    .default('US')
    .safeParse(req.query.territory);
  if (!idParsed.success || !territoryParsed.success) {
    res.status(400).json({ error: 'Invalid entitlement request', code: 'INVALID_REQUEST' });
    return;
  }
  try {
    const entitlement = await verifyPlaybackEntitlement(idParsed.data, territoryParsed.data);
    res.json(entitlement);
  } catch {
    res.status(500).json({ error: 'Playback verification failed', code: 'ENTITLEMENT_FAILED' });
  }
});

// GET /api/profile (Protected)
apiRouter.get('/profile', rateLimit(40, 60_000), requireAuth, (req: RequestWithAuth, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    uid: req.authUser?.uid,
    email: req.authUser?.email,
    emailVerified: req.authUser?.emailVerified,
    name: req.authUser?.name,
    isAdmin: req.authUser?.isAdmin ?? false,
  });
});

// GET /api/watchlist (Protected)
apiRouter.get('/watchlist', rateLimit(40, 60_000), requireAuth, (req: RequestWithAuth, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const uid = req.authUser!.uid;
  const items = Array.from(serverWatchlistIndex.get(uid)?.values() || []);
  res.json({ items });
});

// POST /api/watchlist (Protected)
apiRouter.post('/watchlist', rateLimit(30, 60_000), requireAuth, (req: RequestWithAuth, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const schema = z.object({
    titleId: safeIdSchema,
    title: z.string().transform(stripControlChars).pipe(z.string().min(1).max(200)),
    type: z.enum(['movie', 'tv']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid watchlist payload', code: 'INVALID_BODY' });
    return;
  }
  const uid = req.authUser!.uid;
  const userMap = serverWatchlistIndex.get(uid) || new Map();
  const entry = {
    ...parsed.data,
    addedAt: new Date().toISOString(),
  };
  userMap.set(parsed.data.titleId, entry);
  serverWatchlistIndex.set(uid, userMap);
  res.status(201).json({ item: entry });
});

// DELETE /api/watchlist/:id (Protected)
apiRouter.delete('/watchlist/:id', rateLimit(30, 60_000), requireAuth, (req: RequestWithAuth, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const idParsed = safeIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    res.status(400).json({ error: 'Invalid title ID', code: 'INVALID_ID' });
    return;
  }
  const uid = req.authUser!.uid;
  const userMap = serverWatchlistIndex.get(uid);
  if (userMap) {
    userMap.delete(idParsed.data);
  }
  res.json({ removed: true, titleId: idParsed.data });
});

// GET /api/admin/summary (Protected Admin)
apiRouter.get('/admin/summary', rateLimit(30, 60_000), requireAdmin, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const titles = getAllBaseTitles();
  res.json({
    totalTitles: titles.length,
    publishedTitles: titles.filter((t) => t.isPublished).length,
    featuredTitles: titles.filter((t) => t.isFeatured).length,
    categoriesCount: getCategoriesList().length,
    contentSourcesCount: getRegisteredContentSources().length,
    tmdbConnected: isTmdbConfigured(),
  });
});

// POST /api/admin/titles (Protected Admin)
apiRouter.post('/admin/titles', rateLimit(20, 60_000), requireAdmin, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const parsed = adminTitleBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid catalog title payload', code: 'INVALID_BODY' });
    return;
  }

  const id = parsed.data.id || `${parsed.data.type}_${Date.now()}`;
  const record: TitleRecord = {
    id,
    tmdbId: parsed.data.tmdbId ?? null,
    type: parsed.data.type,
    title: parsed.data.title,
    overview: parsed.data.overview,
    posterPath: parsed.data.posterPath || `/api/artwork/poster/${id}`,
    backdropPath: parsed.data.backdropPath || `/api/artwork/backdrop/${id}`,
    releaseDate: parsed.data.releaseDate,
    rating: parsed.data.rating ?? null,
    runtime: parsed.data.runtime ?? null,
    genres: parsed.data.genres,
    originalLanguage: parsed.data.originalLanguage,
    categoryIds: parsed.data.categoryIds,
    cast: [],
    trailerUrl: parsed.data.trailerUrl || null,
    isFeatured: parsed.data.isFeatured,
    isPublished: parsed.data.isPublished,
    playbackStatus: parsed.data.playbackStatus,
    dataSource: 'firestore',
  };

  upsertAdminOverride(record);
  res.status(201).json({ title: record });
});

// PATCH /api/admin/titles/:id (Protected Admin)
apiRouter.patch('/admin/titles/:id', rateLimit(20, 60_000), requireAdmin, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const idParsed = safeIdSchema.safeParse(req.params.id);
  const parsed = adminTitleBodySchema.partial().safeParse(req.body);
  if (!idParsed.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid title update payload', code: 'INVALID_BODY' });
    return;
  }

  const existing = await getTitleById(idParsed.data);
  if (!existing) {
    res.status(404).json({ error: 'Title not found', code: 'NOT_FOUND' });
    return;
  }

  const updated: TitleRecord = {
    ...existing,
    ...parsed.data,
    id: existing.id,
  };
  upsertAdminOverride(updated);
  res.json({ title: updated });
});

// POST /api/admin/sources (Protected Admin)
apiRouter.post('/admin/sources', rateLimit(20, 60_000), requireAdmin, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const schema = z.object({
    titleId: safeIdSchema,
    provider: z.string().transform(stripControlChars).pipe(z.string().min(1).max(100)),
    sourceType: z.enum(['hls', 'dash', 'mp4']),
    sourceReference: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .refine((val) => isSafeExternalHttpsUrl(val), {
        message: 'Stream source reference must be a valid public HTTPS URL.',
      }),
    territories: z.array(z.string().regex(/^(\*|[A-Za-z]{2,8})$/)).min(1).max(20),
    isLicensed: z.boolean(),
    licenseStatus: z.enum(['active', 'expired', 'revoked', 'pending']),
    expiresAt: z
      .string()
      .max(64)
      .refine((val) => val === '' || !Number.isNaN(Date.parse(val)), {
        message: 'Expiry date must be a valid ISO timestamp.',
      })
      .nullable()
      .optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid content source payload', code: 'INVALID_BODY' });
    return;
  }

  const record = {
    id: `src_${parsed.data.titleId}`,
    ...parsed.data,
    expiresAt: parsed.data.expiresAt || null,
  };
  upsertContentSource(record);
  res.status(201).json({ source: record });
});

// POST /api/recommendations/chat — AI-powered conversational mood & preference recommendations
apiRouter.post('/recommendations/chat', rateLimit(25, 60_000), async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const chatSchema = z.object({
    messages: z
      .array(
        z.object({
          role: z.enum(['user', 'model']),
          text: z.string().transform(stripControlChars).pipe(z.string().min(1).max(600)),
        })
      )
      .min(1)
      .max(16),
    preferredLanguage: z
      .string()
      .max(16)
      .regex(/^(all|[a-z]{2,3}(-[A-Z]{2})?)$/i)
      .optional(),
  });

  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please enter a valid recommendation prompt.',
      code: 'INVALID_CHAT_REQUEST',
    });
    return;
  }

  try {
    const result = await generateConversationalRecommendations({
      messages: parsed.data.messages,
      preferredLanguage: parsed.data.preferredLanguage,
    });
    res.json(result);
  } catch (error) {
    if (error instanceof GeminiServiceError) {
      res.status(error.status).json({ error: error.message, code: error.code });
      return;
    }
    res.status(502).json({
      error: 'Unable to generate recommendations right now. Please try again.',
      code: 'RECOMMENDATION_FAILED',
    });
  }
});
