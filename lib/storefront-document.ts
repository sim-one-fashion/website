import document from './templates/storefront.html?raw';
import { previewOrigin, siteOrigin } from './seo';
import { storefrontHeader } from './storefront-header';
import { storefrontIcon } from './storefront-icon';

const html = document.replaceAll(previewOrigin, siteOrigin).replace('<!-- storefront-icon -->', storefrontIcon).replace(
  '<!-- storefront-header -->',
  () => '<header class="ts-header sim-store-header">' + storefrontHeader('/') + '</header>',
);

export function storefrontDocument(method: string) {
  return new Response(method === 'HEAD' ? null : html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
