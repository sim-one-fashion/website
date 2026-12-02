import type { Metadata } from 'next';
import Site from '@/components/Site';
import { brandName, metaDescription, pageSeo, shareImage } from '@/lib/seo';
import { media, publicDb } from '@/lib/studio';

type QueryValue = string | string[] | undefined;
type Props = {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<{ category?: QueryValue; q?: QueryValue }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [route, search] = await Promise.all([params, searchParams]);
  const [section, slug] = route.path;
  if (!Object.hasOwn(pageSeo, section) || route.path.length > 2 || (slug && section !== 'shop' && section !== 'blog')) {
    return { title: 'Page not found', robots: { index: false } };
  }

  let [title, description]: [string, string] = [...pageSeo[section as keyof typeof pageSeo]];
  let image = shareImage;
  let index = !search.q;
  const canonical = slug ? '/' + section + '/' + encodeURIComponent(slug) : '/' + section;

  if (slug && section === 'shop') {
    const { data: product } = await publicDb.from('products').select('name,description,image_paths')
      .eq('slug', slug).eq('status', 'published').abortSignal(AbortSignal.timeout(3500)).maybeSingle();
    if (product) {
      title = product.name;
      description = metaDescription(product.description, 'Ask SIM One Fashion about sizing, availability and worldwide delivery for ' + product.name + '.');
      if (product.image_paths?.[0]) image = media(product.image_paths[0]);
    } else {
      title = 'Product unavailable';
      index = false;
    }
  }

  if (slug && section === 'blog') {
    const { data: post } = await publicDb.from('blog_posts').select('title,excerpt,cover_image_path')
      .eq('slug', slug).eq('status', 'published').lte('publish_at', new Date().toISOString())
      .abortSignal(AbortSignal.timeout(3500)).maybeSingle();
    if (post) {
      title = post.title;
      description = metaDescription(post.excerpt, post.title + ' on the SIM One Fashion blog.');
      if (post.cover_image_path) image = media(post.cover_image_path);
    } else {
      title = 'Article unavailable';
      index = false;
    }
  }

  return {
    title,
    description,
    alternates: { canonical },
    robots: { index, follow: true },
    openGraph: { title: title + ' | ' + brandName, description, url: canonical, images: [image], siteName: brandName, type: slug && section === 'blog' ? 'article' : 'website' },
    twitter: { card: 'summary_large_image', title: title + ' | ' + brandName, description, images: [image] },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const [{ path }, query] = await Promise.all([params, searchParams]);
  const first = (value: QueryValue) => Array.isArray(value) ? value[0] : value;
  return <Site parts={path} filter={first(query.category)} search={first(query.q)} />;
}
