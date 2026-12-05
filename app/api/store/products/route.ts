import { fabricOptions } from '@/lib/fabric-options';
import { media, publicDb } from '@/lib/studio';

export async function GET() {
  const { data, error } = await publicDb.from('products').select('slug,name,price_kobo,image_paths,fabric_options')
    .eq('status', 'published').abortSignal(AbortSignal.timeout(5500));
  if (error) return Response.json({ error: 'catalogue_unavailable' }, { status: 503 });

  return Response.json({
    products: (data ?? []).map(product => {
      const path = product.image_paths?.[0];
      const thumbnail = path?.match(/^\/studio\/demo\/(jalabia|danshiki|kaftan|agbada|suit|fila-bend-cap|hand-knitted-morocco-kaftan)\.(webp|jpg)$/);
      return {
        slug: product.slug, name: product.name, price: product.price_kobo,
        fabricOptions: fabricOptions(product.fabric_options),
        image: thumbnail ? '/studio/thumb/' + thumbnail[1] + '.webp' : path ? media(path) : null,
      };
    }),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
