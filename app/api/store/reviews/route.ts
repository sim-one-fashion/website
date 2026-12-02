const headers = { 'Cache-Control': 'no-store' };
const fields = [
  'rating', 'userRatingCount', 'googleMapsLinks.reviewsUri', 'attributions',
  'reviews.rating', 'reviews.text', 'reviews.authorAttribution',
  'reviews.relativePublishTimeDescription', 'reviews.googleMapsUri',
].join(',');

function configuration() {
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const placeId = process.env.GOOGLE_PLACES_ID?.trim();
  return key && placeId && /^[A-Za-z0-9_-]+$/.test(placeId) ? { key, placeId } : null;
}

export function GET() {
  return Response.json({ available: Boolean(configuration()) }, { headers });
}

export async function POST(request: Request) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    return Response.json({ error: 'invalid_origin' }, { status: 403, headers });
  }
  const config = configuration();
  if (!config) return Response.json({ error: 'reviews_unavailable' }, { status: 503, headers });

  try {
    const response = await fetch('https://places.googleapis.com/v1/places/' + config.placeId, {
      headers: { 'X-Goog-Api-Key': config.key, 'X-Goog-FieldMask': fields },
      signal: AbortSignal.timeout(5500),
    });
    if (!response.ok) return Response.json({ error: 'reviews_unavailable' }, { status: 502, headers });
    const place = await response.json() as { rating?: number; userRatingCount?: number; reviews?: unknown[]; googleMapsLinks?: unknown; attributions?: unknown[] };
    if (!Number.isFinite(place.rating) || !Number.isInteger(place.userRatingCount) || !Array.isArray(place.reviews) || !place.reviews.length) {
      return Response.json({ error: 'reviews_unavailable' }, { status: 502, headers });
    }
    return Response.json(place, { headers });
  } catch {
    return Response.json({ error: 'reviews_unavailable' }, { status: 502, headers });
  }
}
