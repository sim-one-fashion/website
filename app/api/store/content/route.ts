import { publicDb } from '@/lib/studio';
import { socialProfiles, whatsappNumber } from '@/lib/public-settings';

export async function GET() {
  const [pages, business] = await Promise.all([
    publicDb.from('site_sections').select('section_key,published_content').in('section_key', ['home', 'testimonials']).abortSignal(AbortSignal.timeout(5000)),
    publicDb.from('business_settings').select('address,phone,email,whatsapp_phone,announcement,social_links').eq('id', 1).abortSignal(AbortSignal.timeout(5000)).maybeSingle(),
  ]);
  if (pages.error || business.error) return Response.json({ error: 'content_unavailable' }, { status: 503 });

  const published = Object.fromEntries((pages.data ?? []).map(row => [row.section_key, row.published_content]));
  const settings = business.data;
  return Response.json({
    home: published.home ?? null,
    testimonial: published.testimonials ?? null,
    settings: settings ? {
      address: settings.address,
      phone: settings.phone,
      email: settings.email,
      whatsapp: whatsappNumber(settings.whatsapp_phone),
      announcement: settings.announcement,
      socials: socialProfiles(settings.social_links),
    } : null,
  }, { headers: { 'Cache-Control': 'public, max-age=30' } });
}
