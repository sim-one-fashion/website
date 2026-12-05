import { fabricOptions, optionIdPattern } from '@/lib/fabric-options';
import { publicDb } from '@/lib/studio';

type OrderItem = { slug: string; quantity: number; variant?: string };
type Product = { slug: string; name: string; price_kobo: number | null; fabric_options: unknown };

export async function POST(request: Request) {
  const data = await request.json().catch(() => null) as { items?: unknown } | null;
  const items = data?.items;
  if (!Array.isArray(items) || items.length === 0 || items.length > 20 ||
    items.some(item => !item || typeof item.slug !== 'string' || !optionIdPattern.test(item.slug)
      || (item.variant !== undefined && (typeof item.variant !== 'string' || !optionIdPattern.test(item.variant)))
      || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) ||
    new Set(items.map(item => item.slug + ':' + (item.variant ?? ''))).size !== items.length) {
    return Response.json({ error: 'invalid_cart' }, { status: 400 });
  }
  const result = await publicDb.from('products').select('slug,name,price_kobo,fabric_options')
    .eq('status', 'published').in('slug', [...new Set(items.map(item => item.slug))]);
  if (result.error) return Response.json({ error: 'catalogue_unavailable' }, { status: 503 });

  const products = new Map<string, Product>((result.data || []).map(product => [product.slug, product]));
  const checked = (items as OrderItem[]).map(item => {
    const product = products.get(item.slug);
    if (!product) return null;
    const options = fabricOptions(product.fabric_options);
    const fabric = options.find(option => option.id === item.variant);
    if ((options.length || item.variant) && !fabric) return null;
    const price = fabric?.price ?? product.price_kobo;
    if (typeof price !== 'number' || !Number.isSafeInteger(price) || price <= 0) return null;
    return {
      slug: item.slug, quantity: item.quantity, name: product.name, price,
      ...(fabric ? { variant: fabric.id, fabric: fabric.name } : {}),
    };
  });
  if (checked.some(item => item === null)) return Response.json({ error: 'item_unavailable' }, { status: 409 });

  return Response.json({ items: checked }, { headers: { 'Cache-Control': 'no-store' } });
}
