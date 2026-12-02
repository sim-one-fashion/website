export const previewOrigin = 'https://sim-one-backend-preview.theestheradebayo.chatgpt.site';
export const siteOrigin = new URL(process.env.SITE_URL || process.env.URL || previewOrigin).origin;
export const brandName = 'SIM One Fashion';
export const siteDescription = 'Shop Nigerian menswear from SIM One Fashion, including kaftans, agbada, danshiki and suits. Ready-to-wear and made-to-measure clothing with worldwide delivery.';
export const shareImage = '/studio/demo/agbada.webp';

export const pageSeo = {
  shop: ['Shop Nigerian Menswear', 'Browse kaftans, agbada, Jalabia, danshiki, suits and fila caps. Ask SIM One Fashion about sizes, availability and worldwide delivery.'],
  'custom-clothing': ['Made-to-Measure Menswear', 'Share your top, trouser and Agbada measurements with SIM One Fashion for made-to-measure menswear and worldwide delivery.'],
  'bulk-production': ['Bulk Garment Production for Fashion Brands', 'Order 10 or more pieces from SIM One Fashion. Mix designs and quantities, and bring your fabric or ask the studio to source it.'],
  academy: ['Fashion Apprenticeship and Training', 'Join SIM One Fashion’s 12-month, in-person tailoring apprenticeship in Jos, Nigeria. See programme fees and ask how to apply.'],
  blog: ['Menswear and Studio Blog', 'Read SIM One Fashion updates on Nigerian menswear, tailoring and garment production.'],
  contact: ['Contact and Delivery Enquiries', 'Contact SIM One Fashion for orders, fittings, production or an international shipping quote from our studio in Jos, Nigeria.'],
  about: ['About Us', 'Meet SIM One Fashion, the Nigerian menswear studio founded by Shafiu Mashood in Jos. We offer custom tailoring, bulk garment production and worldwide delivery.'],
  '48-hour-production': ['48-Hour Production for Selected Menswear', 'Ask which kaftans and other styles qualify for 48-hour production. Confirm measurements, payment and shipping before ordering.'],
} as const;

export function metaDescription(text: string | null | undefined, fallback: string) {
  const clean = text?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  return clean.length <= 160 ? clean : clean.slice(0, 157).replace(/\s+\S*$/, '') + '…';
}
