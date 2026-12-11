import express from 'express';
import { sendSitemapXml } from '../server/routes/seo.ts';

const app = express();
app.set('trust proxy', 1);
app.get('*', sendSitemapXml);

export default app;
