import express, { type Request, type Response } from 'express';
import { getAllBaseTitles, getCategoriesList } from '../services/tmdbService.js';
import { resolveSiteUrl } from '../utils/siteUrl.js';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function sendRobotsTxt(req: Request, res: Response): void {
  const origin = resolveSiteUrl(req);
  const sitemapLine = origin ? `Sitemap: ${origin}/sitemap.xml` : 'Sitemap: /sitemap.xml';
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /profile',
      'Disallow: /my-list',
      'Disallow: /login',
      'Disallow: /api/',
      '',
      sitemapLine,
    ].join('\n')
  );
}

export function sendSitemapXml(req: Request, res: Response): void {
  const origin = resolveSiteUrl(req);
  const staticRoutes = [
    { path: '/', changefreq: 'daily', priority: '1.0' },
    { path: '/movies', changefreq: 'daily', priority: '0.9' },
    { path: '/tv-shows', changefreq: 'daily', priority: '0.9' },
    { path: '/search', changefreq: 'weekly', priority: '0.8' },
    { path: '/about', changefreq: 'monthly', priority: '0.5' },
    { path: '/privacy', changefreq: 'monthly', priority: '0.4' },
    { path: '/terms', changefreq: 'monthly', priority: '0.4' },
  ];

  const categoryRoutes = getCategoriesList().map((cat) => ({
    path: `/category/${encodeURIComponent(cat.slug)}`,
    changefreq: 'daily',
    priority: '0.8',
  }));

  const titleRoutes = getAllBaseTitles().map((title) => ({
    path: title.type === 'tv' ? `/series/${encodeURIComponent(title.id)}` : `/title/${encodeURIComponent(title.id)}`,
    changefreq: 'weekly',
    priority: '0.7',
  }));

  const allRoutes = [...staticRoutes, ...categoryRoutes, ...titleRoutes];
  const urlNodes = allRoutes
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(`${origin}${entry.path}`)}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join('\n');

  res.setHeader('Cache-Control', 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=7200');
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>`
  );
}

export const seoRouter = express.Router();
seoRouter.get('/robots.txt', sendRobotsTxt);
seoRouter.get('/sitemap.xml', sendSitemapXml);
