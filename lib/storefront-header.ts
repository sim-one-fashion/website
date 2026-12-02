import header from './templates/storefront-header.html?raw';

export function storefrontHeader(path: string, announcement?: string | null, detail = false, whatsapp = '2348034150577') {
  const message = announcement?.trim() || 'We deliver worldwide';
  const escaped = message.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return header
    .replaceAll('href="' + path + '"', 'href="' + path + '" aria-current="' + (detail ? 'location' : 'page') + '"')
    .replaceAll('<!-- announcement -->', () => escaped)
    .replace('data-store-tools', 'data-store-tools data-store-whatsapp="' + whatsapp + '"');
}
