import express from 'express';
import { apiRouter } from '../server/routes/api.js';
import { seoRouter } from '../server/routes/seo.js';
import { applySecurityHeaders } from '../server/utils/security.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '128kb' }));
app.use(applySecurityHeaders({ isDev: false, allowIframePreview: false }));

// Restore rewritten path on Vercel when routed through /api/index?__path=...
app.use((req, _res, next) => {
  const rawPath = req.query.__path;
  if (typeof rawPath === 'string' && rawPath.startsWith('/')) {
    const parsed = new URL(req.url || '/', 'https://cineva.local');
    parsed.searchParams.delete('__path');
    const qs = parsed.searchParams.toString();
    req.url = qs ? `${rawPath}?${qs}` : rawPath;
    delete req.query.__path;
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ status: 'ok', service: 'cineva' });
});

app.use(seoRouter);
app.use('/api', apiRouter);

export default app;
