export const previewOrigin = 'https://simone.theestheradebayo.chatgpt.site';
export const productionOrigin = 'https://simonefashion.com';
export const siteOrigin = process.env.SITE_ORIGIN === productionOrigin ? productionOrigin : previewOrigin;
export const brandName = 'SIM One Fashion';
export const siteDescription = 'Shop men’s native wear in Nigeria, including kaftans, agbada, senator wear and fila caps. Visit SIM One Fashion in Jos or order for worldwide delivery.';
export const shareImage = '/studio/demo/agbada.webp';

export const pageSeo = {
  shop: ['Shop Nigerian Menswear', 'Browse kaftans, agbada, Jalabia, danshiki, suits and fila caps. Ask SIM One Fashion about sizes, availability and worldwide delivery.'],
  'custom-clothing': ['Men’s Tailor in Jos, Nigeria', 'Order a made-to-measure kaftan, agbada, senator outfit or suit from SIM One Fashion. Visit our Jos studio or share your measurements remotely.'],
  'bulk-production': ['Small-Batch Garment Production in Nigeria', 'Order 10 or more pieces from SIM One Fashion. Mix designs and quantities, and bring your fabric or ask the studio to source it.'],
  academy: ['Fashion Apprenticeship and Tailoring Training in Jos', 'Join SIM One Fashion’s 12-month, in-person tailoring apprenticeship in Jos, Nigeria. See programme fees and ask how to apply.'],
  blog: ['Nigerian Menswear and Tailoring Guides', 'Read SIM One Fashion’s guides on Nigerian menswear, choosing fabrics, getting the right fit and ordering from a tailor.'],
  contact: ['Contact Our Menswear Studio in Jos', 'Contact SIM One Fashion for orders, fittings, production or an international shipping quote from our studio in Jos, Nigeria.'],
  about: ['About SIM One Fashion in Jos', 'Meet SIM One Fashion, the Nigerian menswear studio founded by Shafiu Mashood in Jos. We offer custom tailoring, bulk garment production and worldwide delivery.'],
  '48-hour-production': ['48-Hour Production for Selected Menswear', 'Ask which kaftans and other styles qualify for 48-hour production. Confirm measurements, payment and shipping before ordering.'],
} as const;

export function metaDescription(text: string | null | undefined, fallback: string) {
  const clean = text?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  return clean.length <= 160 ? clean : clean.slice(0, 157).replace(/\s+\S*$/, '') + '…';
}
