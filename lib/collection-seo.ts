export const collections = {
  kaftans: {
    name: 'Kaftans',
    title: 'Men’s Nigerian Kaftans',
    description: 'Shop men’s kaftans in Nigeria, including Shadda, Morocco and embroidered styles. Compare fabrics and prices, or ask for a made-to-measure kaftan.',
    intro: 'Browse embroidered kaftans, Shadda and Morocco styles. Open a piece to compare its fabric options and prices, or ask the Jos studio about a kaftan made to your measurements.',
    image: '/studio/client/sky-blue-embroidered-kaftan.webp',
  },
  'agbada-babanriga': {
    name: 'Agbada',
    title: 'Men’s Agbada and Babanriga',
    description: 'Shop agbada and babanriga for men in Nigeria. See embroidered styles, compare fabric prices and ask about measurements and delivery.',
    intro: 'Explore embroidered agbada for weddings and other occasions. Each product page lists the available fabric prices. If you’re ordering from outside Jos, you can share your measurements before the studio starts work.',
    image: '/studio/client/green-embroidered-agbada.webp',
  },
  'senator-wear': {
    name: 'Senator Wear',
    title: 'Senator Wear for Men',
    description: 'Shop men’s senator wear in Nigeria. Browse short-sleeve and long-sleeve outfits with matching trousers and ask about sizing or delivery.',
    intro: 'Browse senator outfits with matching trousers, from short-sleeve styles to button-front designs. Choose a style to see its price and ask the studio about your size.',
    image: '/studio/client/stone-button-front-senator.webp',
  },
  'caps-accessories': {
    name: 'Caps and Accessories',
    title: 'Nigerian Fila Caps for Men',
    description: 'Shop Nigerian fila caps for men, including classic, striped and bend-cap styles. See prices and ask about fit, colours and delivery from Jos.',
    intro: 'Find a fila to wear with an agbada, kaftan or senator outfit. Compare classic and striped designs, then ask the studio about fit or a specific colour.',
    image: '/studio/thumb/fila-bend-cap.webp',
  },
  danshiki: {
    name: 'Danshiki',
    title: 'Men’s Danshiki and Dashiki',
    description: 'Shop embroidered men’s danshiki in Nigeria. See black, burgundy, blue and other styles, with prices by fabric on each product page.',
    intro: 'Browse men’s danshiki, also searched as dashiki, in a range of colours and embroidery styles. Open a design to see which fabrics you can order and what each costs.',
    image: '/studio/client/burgundy-embroidered-danshiki.webp',
  },
  jalabia: {
    name: 'Jalabia',
    title: 'Men’s Jalabia in Nigeria',
    description: 'Shop men’s jalabia in Nigeria, from embroidered diamond designs to tassel styles. See the price of each piece and ask about sizing and delivery.',
    intro: 'Compare long-sleeve jalabia styles with diamond embroidery or tassel details. Prices are listed per design, and the studio can help with sizing and delivery.',
    image: '/studio/client/blue-gold-tassel-jalabia.webp',
  },
  suits: {
    name: 'Suits',
    title: 'Men’s Suits in Nigeria',
    description: 'Browse men’s suits from SIM One Fashion, including three-piece and dinner suits. Compare fabrics and prices and ask about a made-to-measure fit.',
    intro: 'Explore three-piece suits and dinner wear. Choose a design to see its fabric choices and prices, then ask the studio about measurements and any custom extras.',
    image: '/studio/client/navy-three-piece-suit.webp',
  },
  'ready-to-wear': {
    name: 'Ready-to-Wear',
    title: 'Ready-to-Wear Nigerian Menswear',
    description: 'Shop ready-to-wear Nigerian menswear from SIM One Fashion. Explore the current selection and confirm your size and delivery with the Jos studio.',
    intro: 'Shop the current ready-to-wear selection. Open each item to see the design and price, then check your size and delivery with the studio before ordering.',
    image: '/studio/client/mint-buckle-detail-ready-to-wear.webp',
  },
} as const;

export type CollectionSlug = keyof typeof collections;

export function isCollectionSlug(slug?: string): slug is CollectionSlug {
  return Boolean(slug && Object.hasOwn(collections, slug));
}

export function resolveCollection(value?: string): CollectionSlug | undefined {
  if (isCollectionSlug(value)) return value;
  return (Object.keys(collections) as CollectionSlug[]).find(slug => collections[slug].name === value)
    ?? (value === 'Agbada / Babanriga' ? 'agbada-babanriga' : undefined);
}
