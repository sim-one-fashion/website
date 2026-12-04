import { pageSeo, siteOrigin } from '@/lib/seo';
import { publicDb } from '@/lib/studio';

export const dynamic = "force-dynamic";
export async function GET() {
  const [products, articles] = await Promise.all([
    publicDb.from('products').select('slug').eq('status', 'published').abortSignal(AbortSignal.timeout(10000)),
    publicDb.from('blog_posts').select('slug').eq('status', 'published')
      .lte('publish_at', new Date().toISOString()).abortSignal(AbortSignal.timeout(10000)),
  ]);

  if (products.error || articles.error) {
    return new Response('Sitemap temporarily unavailable', { status: 503, headers: { 'Retry-After': '60' } });
  }

  const pages = ['/', ...Object.keys(pageSeo).map(page => '/' + page)];
  for (const item of products.data ?? []) pages.push('/shop/' + encodeURIComponent(item.slug));
  for (const item of articles.data ?? []) pages.push('/blog/' + encodeURIComponent(item.slug));

  const locations = [...new Set(pages)].map(path => '<url><loc>' + siteOrigin + path + '</loc></url>');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + locations.join('\n') + '\n</urlset>';

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}
