import express from 'express';
import { sendRobotsTxt } from '../server/routes/seo.ts';

const app = express();
app.set('trust proxy', 1);
app.get('*', sendRobotsTxt);

export default app;
