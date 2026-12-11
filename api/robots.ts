import express from 'express';
import { sendRobotsTxt } from '../server/routes/seo.ts';
import { applySecurityHeaders } from '../server/utils/security.ts';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(applySecurityHeaders({ isDev: false, allowIframePreview: false }));
app.get('*', sendRobotsTxt);

export default app;
