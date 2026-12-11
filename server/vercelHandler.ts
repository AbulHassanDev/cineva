import type { IncomingMessage, ServerResponse } from 'node:http';
import express, { type NextFunction, type Request, type Response } from 'express';
import { apiRouter } from './routes/api.js';
import { seoRouter } from './routes/seo.js';
import { applySecurityHeaders } from './utils/security.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '128kb' }));
app.use(applySecurityHeaders({ isDev: false, allowIframePreview: false }));

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ status: 'ok', service: 'cineva' });
});

app.use(seoRouter);
app.use('/api', apiRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  console.error('[cineva-api-error]', message);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Internal server error', code: 'INTERNAL_ERROR' });
  }
});

function restoreRewrittenUrl(rawUrl: string | undefined): string {
  const safeUrl = rawUrl || '/';
  try {
    const parsed = new URL(safeUrl, 'https://cineva.local');
    const rewrittenPath = parsed.searchParams.get('__path');
    if (rewrittenPath && rewrittenPath.startsWith('/')) {
      parsed.searchParams.delete('__path');
      const qs = parsed.searchParams.toString();
      return qs ? `${rewrittenPath}?${qs}` : rewrittenPath;
    }
    return safeUrl;
  } catch {
    return safeUrl;
  }
}

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  return new Promise<void>((resolve) => {
    const done = () => {
      res.removeListener('finish', done);
      res.removeListener('close', done);
      resolve();
    };
    res.once('finish', done);
    res.once('close', done);

    try {
      req.url = restoreRewrittenUrl(req.url);
      app(req as unknown as Request, res as unknown as Response);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Serverless dispatch failure';
      console.error('[cineva-handler-error]', message);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Internal server error', code: 'HANDLER_FAILED' }));
      }
      done();
    }
  });
}
