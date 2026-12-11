import express from 'express';
import { apiRouter } from '../server/routes/api.ts';
import { applySecurityHeaders } from '../server/utils/security.ts';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '128kb' }));
app.use(applySecurityHeaders({ isDev: false, allowIframePreview: false }));

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ status: 'ok', service: 'cineva' });
});

app.use('/api', apiRouter);

export default app;
