import { publicDb } from './studio';
import document from './templates/storefront.html?raw';
import { storefrontHeader } from './storefront-header';
import { storefrontIcon } from './storefront-icon';

const html = document.replace('<!-- storefront-icon -->', storefrontIcon).replace(
  '<!-- storefront-header -->',
  () => '<header class="ts-header sim-store-header">' + storefrontHeader('/') + '</header>',
);

type Review = { name: string; description: string; rating: number; source: string };

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function reviewCard(review: Review) {
  const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
  return `<li class="sim-review-card"><div class="sim-review-author">
    <span class="sim-review-initial" aria-hidden="true">${escapeHtml(review.name.slice(0,1))}</span>
    <div><strong>${escapeHtml(review.name)}</strong><span>${escapeHtml(review.source)}</span></div></div>
    <div class="sim-review-stars" role="img" aria-label="${review.rating} out of 5 stars">${stars}</div>
    <blockquote><p>${escapeHtml(review.description)}</p></blockquote></li>`;
}

export async function storefrontDocument(method: string) {
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' };
  if (method === 'HEAD') return new Response(null, { headers });
  const { data } = await publicDb.from('site_reviews').select('name,description,rating,source')
    .eq('status','published').order('position').order('created_at').abortSignal(AbortSignal.timeout(3500));
  const first = data?.[0];
  if (!first) return new Response(html.replace(/<section [^>]*data-reviews>[\s\S]*?<\/section>/, ''), { headers });
  const excerpt = first.description.length > 100 ? first.description.slice(0,97).trimEnd() + '…' : first.description;
  const feature = `<div class="tailor-feature"><p class="tailor-quote">“${escapeHtml(excerpt)}”</p><p class="tailor-byline">${escapeHtml(first.name)}</p></div>`;
  return new Response(html.replace('<!-- featured-review -->', () => feature)
    .replace('<!-- review-cards -->', () => data.map(reviewCard).join('')), { headers });
}
