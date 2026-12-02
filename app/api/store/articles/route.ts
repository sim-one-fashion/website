import { media, publicDb } from '@/lib/studio';

export async function GET() {
  const { data, error } = await publicDb.from('blog_posts')
    .select('slug,title,excerpt,cover_image_path,publish_at')
    .eq('status', 'published')
    .lte('publish_at', new Date().toISOString())
    .order('publish_at', { ascending: false })
    .order('slug')
    .limit(4)
    .abortSignal(AbortSignal.timeout(5500));

  if (error) return Response.json({ error: 'articles_unavailable' }, { status: 503 });

  return Response.json({
    articles: (data ?? []).map(post => ({
      href: '/blog/' + encodeURIComponent(post.slug),
      title: post.title,
      excerpt: post.excerpt,
      cover: post.cover_image_path ? media(post.cover_image_path) : null,
      publishedAt: post.publish_at,
    })),
  }, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
