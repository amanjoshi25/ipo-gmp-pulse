import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { IpoRecord } from '../src/types/ipo.ts';

const DEFAULT_SITE_URL =
  process.env.SITE_URL?.replace(/\/+$/, '') || 'https://ipo-gmp-pulse.vercel.app';

const STATIC_ROUTES = [
  '/',
  '/allotment',
  '/calculator',
  '/guides',
  '/about',
  '/disclaimer',
  '/privacy',
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates public/sitemap.xml and public/robots.txt for active IPO pages & static routes.
 */
export async function writeSeoFiles(
  publicDir: string,
  records: IpoRecord[],
): Promise<void> {
  await mkdir(publicDir, { recursive: true });
  const today = new Date().toISOString().slice(0, 10);

  const urls: Array<{ loc: string; changefreq: string; priority: string }> =
    STATIC_ROUTES.map((route) => ({
      loc: `${DEFAULT_SITE_URL}${route}`,
      changefreq: route === '/' || route === '/allotment' ? 'daily' : 'weekly',
      priority: route === '/' ? '1.0' : '0.8',
    }));

  for (const ipo of records) {
    const slug = ipo.slug ?? ipo.id;
    urls.push({
      loc: `${DEFAULT_SITE_URL}/ipo/${encodeURIComponent(slug)}`,
      changefreq: 'daily',
      priority: ipo.status === 'Open' ? '0.9' : '0.7',
    });
  }

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  const robotsTxt = [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${DEFAULT_SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');

  await Promise.all([
    writeFile(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8'),
    writeFile(path.join(publicDir, 'robots.txt'), robotsTxt, 'utf8'),
  ]);
}
