import { publicDb } from '@/lib/studio';

type OrderItem = { slug: string; quantity: number };
type Product = { slug: string; name: string; price_kobo: number | null };

export async function POST(request: Request) {
  const data = await request.json().catch(() => null) as { items?: unknown } | null;
  const items = data?.items;
  if (!Array.isArray(items) || items.length === 0 || items.length > 20 ||
    items.some(item => !item || typeof item.slug !== 'string' || !/^[a-z0-9-]{1,100}$/.test(item.slug)
      || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) ||
    new Set(items.map(item => item.slug)).size !== items.length) {
    return Response.json({ error: 'invalid_cart' }, { status: 400 });
  }
  const result = await publicDb.from('products').select('slug,name,price_kobo')
    .eq('status', 'published').in('slug', items.map(item => item.slug));
  if (result.error) return Response.json({ error: 'catalogue_unavailable' }, { status: 503 });

  const products = new Map<string, Product>((result.data || []).map(product => [product.slug, product]));
  const checked = (items as OrderItem[]).map(item => {
    const product = products.get(item.slug);
    if (!product || typeof product.price_kobo !== 'number' || !Number.isSafeInteger(product.price_kobo) || product.price_kobo <= 0) return null;
    return { slug: item.slug, quantity: item.quantity, name: product.name, price: product.price_kobo };
  });
  if (checked.some(item => item === null)) return Response.json({ error: 'item_unavailable' }, { status: 409 });

  return Response.json({ items: checked }, { headers: { 'Cache-Control': 'no-store' } });
}
