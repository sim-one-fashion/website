import { siteDescription, siteOrigin } from './seo';
import { publicDb } from './studio';
import document from './templates/storefront.html?raw';
import { storefrontHeader } from './storefront-header';
import { storefrontIcon } from './storefront-icon';

const html = document.replaceAll('<!-- site-origin -->', siteOrigin)
  .replaceAll('<!-- site-description -->', siteDescription)
  .replace('<!-- storefront-icon -->', storefrontIcon).replace(
  '<!-- storefront-header -->',
  () => '<header class="ts-header sim-store-header">' + storefrontHeader('/') + '</header>',
);

type Review = { name: string; description: string; rating: number; source: string };

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function reviewCard(review: Review) {
  const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
  const source = review.source.trim();
  const isGoogle = /^google(?: maps)?(?: reviews?)?$/i.test(source);
  const sourceText = source && !isGoogle ? `<span>${escapeHtml(source)}</span>` : '';
  const sourceLogo = isGoogle
    ? '<img class="sim-review-google-mark" src="/brand/google-g.png" alt="Google review" width="18" height="18" loading="lazy">'
    : '';
  return `<li class="sim-review-card"><div class="sim-review-author">
    <span class="sim-review-initial" aria-hidden="true">${escapeHtml(review.name.slice(0,1))}</span>
    <div class="sim-review-profile"><strong>${escapeHtml(review.name)}</strong>${sourceText}</div>${sourceLogo}</div>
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
