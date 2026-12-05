const locales = new Set(['ha', 'ig', 'zh', 'fr', 'es', 'ru', 'yo', 'de']);
const limit = 3200;
const marker = /\s*\[\s*\[\s*(\d+)\s*\]\s*\]\s*/g;
const cache = new Map<string, string>();

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: 'invalid_origin' }, { status: 403 });
  }

  const body = await request.text();
  if (body.length > limit * 3) return Response.json({ error: 'request_too_large' }, { status: 413 });
  let input;
  try {
    input = JSON.parse(body);
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 });
  }
  const { locale, texts } = input ?? {};
  if (!locales.has(locale) || !Array.isArray(texts) || texts.length < 1 || texts.length > 30
    || texts.some(text => typeof text !== 'string' || !text.trim() || /\[\s*\[\s*\d+\s*\]\s*\]/.test(text))
    || texts.join('').length > limit) {
    return Response.json({ error: 'invalid_translation_request' }, { status: 400 });
  }

  const missing = [...new Set<string>(texts)].filter(text => !cache.has(locale + ':' + text));
  if (missing.length) {
    const url = new URL('https://translate.googleapis.com/translate_a/single');
    const query = missing.length === 1 ? missing[0] : missing.map((text, index) => '[[' + index + ']] ' + text).join('\n\n');
    url.search = new URLSearchParams({ client: 'gtx', sl: 'en', tl: locale === 'zh' ? 'zh-CN' : locale, dt: 't', q: query }).toString();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(7500), cache: 'no-store' });
      if (!response.ok) throw new Error('Translation service unavailable');
      const data = await response.json();
      if (!Array.isArray(data) || !Array.isArray(data[0])) throw new Error('Invalid translation response');
      const translated = data[0].map((part: unknown) => Array.isArray(part) && typeof part[0] === 'string' ? part[0] : '').join('').trim();
      const sections = translated.replace(/[［］]/g, bracket => bracket === '［' ? '[' : ']').split(marker);
      if (missing.length === 1 && translated) {
        cache.set(locale + ':' + missing[0], translated);
      } else if (!sections[0].trim() && sections.length === missing.length * 2 + 1) {
        const indices = new Set(sections.filter((_, index) => index % 2 === 1).map(Number));
        if (indices.size !== missing.length) throw new Error('Incomplete translation');
        for (let index = 1; index < sections.length; index += 2) {
          const source = missing[Number(sections[index])];
          if (source && sections[index + 1].trim()) cache.set(locale + ':' + source, sections[index + 1].trim());
        }
      }
    } catch {
      return Response.json({ error: 'translation_unavailable' }, { status: 503 });
    }
  }

  const translated = texts.map((text: string) => cache.get(locale + ':' + text) ?? null);
  while (cache.size > 2500) {
    const first = cache.keys().next();
    if (first.done) break;
    cache.delete(first.value);
  }
  return Response.json({ translated });
}
