// Vercel function: /sitemap.xml (rewritten here in vercel.json).
// Lists the fixed pages plus every published model and its category, so Google
// always sees the current exhibitions without editing this file.
import { CONFIG } from '../config.js';

const PAGES = ['/', '/explore', '/categories', '/collections', '/popular', '/recent', '/about', '/contact'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export default async function handler(req, res) {
  const site = CONFIG.SITE_URL.replace(/\/+$/, '');
  let models = [];
  try {
    const r = await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/models?select=public_id,category_slug,updated_at&status=eq.published`, {
      headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}` },
    });
    if (r.ok) models = await r.json();
  } catch { /* still serve the fixed pages */ }

  const day = (d) => (d ? String(d).slice(0, 10) : null);
  const urls = PAGES.map((p) => ({ loc: site + p }));
  const cats = [...new Set(models.map((m) => m.category_slug).filter(Boolean))];
  cats.forEach((c) => urls.push({ loc: `${site}/category/${encodeURIComponent(c)}` }));
  models.forEach((m) => urls.push({ loc: `${site}/models/${encodeURIComponent(m.public_id)}`, lastmod: day(m.updated_at) }));

  const body = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')
    + '\n</urlset>\n';
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(body);
}
