export type BlogCategory = { id: string | number; name: string };

export type BlogPost = {
  slug: string;
  title: string;
  excerpt?: string | null;
  cover_image_path?: string | null;
  category_id?: BlogCategory['id'] | null;
  publish_at?: string | null;
  body?: { text?: string } | null;
};

const dateFormat = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});

export function formatBlogDate(value?: string | null) {
  const date = new Date(value ?? '');
  return Number.isFinite(date.valueOf()) ? dateFormat.format(date) : null;
}

export function articlePresentation(post: BlogPost) {
  const styleArticle = post.slug === 'why-men-should-pay-more-attention-to-their-clothing';
  return {
    cover: post.cover_image_path || (styleArticle ? '/studio/agbada.webp' : null),
    coverAlt: styleArticle && !post.cover_image_path ? 'Ivory embroidered agbada on a tailor’s form' : '',
    category: styleArticle ? 'Style advice' : null,
    introduction: styleArticle ? 'How you dress shapes the impression you make, even on ordinary days.' : null,
  };
}
