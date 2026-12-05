import { brandName, siteOrigin } from './seo';

export function publicUrl(path: string) {
  return new URL(path, siteOrigin).href;
}

export function breadcrumbs(entries: Array<[string, string]>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: entries.map(([name, path], index) => ({
      '@type': 'ListItem', position: index + 1, name, item: publicUrl(path),
    })),
  };
}

export const studioEntity = { '@id': publicUrl('/#studio'), name: brandName };

export function jsonLd(nodes: object[]) {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replaceAll('<', '\\u003c');
}
