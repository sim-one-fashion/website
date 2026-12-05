const cached = new Map();
const storageKey = 'sim-one-translations-v1';
try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey));
  if (Array.isArray(saved)) saved.forEach(([key, value]) => cached.set(key, value));
} catch { /* Translation still works when session storage is unavailable. */ }
const pending = new Map();
const protectedText = /^(?:https?:\/\/\S+|[^\s@]+@[^\s@]+|(?:SIM One Fashion|SIM One|WhatsApp|TikTok|Instagram|Facebook|Google|NGN|USD|EUR|JPY|CNY|GBP|ZAR))$/i;
const maxLength = 1050;

export function dynamicTranslation(locale, text) {
  return cached.get(locale + ':' + text);
}

function splitText(text) {
  const parts = [];
  let remaining = text;
  while (remaining.length > maxLength) {
    const boundary = remaining.lastIndexOf(' ', maxLength);
    const end = boundary > 0 ? boundary : maxLength;
    parts.push(remaining.slice(0, end));
    remaining = remaining.slice(end).trimStart();
  }
  parts.push(remaining);
  return parts;
}

async function fetchPublicTranslations(locale, texts) {
  const url = new URL('https://translate.googleapis.com/translate_a/single');
  const query = texts.length === 1 ? texts[0] : texts.map((text, index) => '[[' + index + ']] ' + text).join('\n\n');
  url.search = new URLSearchParams({ client: 'gtx', sl: 'en', tl: locale === 'zh' ? 'zh-CN' : locale, dt: 't', q: query });
  const response = await fetch(url, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(3500),
  });
  if (!response.ok) throw new Error('Translation unavailable');
  const [segments] = await response.json();
  const translated = segments.map(segment => segment[0] || '').join('').trim();
  if (texts.length === 1) return [translated || null];

  const output = Array(texts.length).fill(null);
  const sections = translated.replace(/[［］]/g, bracket => bracket === '［' ? '[' : ']')
    .split(/\s*\[\s*\[?\s*(\d+)\s*\]\s*\]?\s*/g);
  for (let index = 1; index < sections.length; index += 2) {
    const position = Number(sections[index]);
    if (position < output.length) output[position] = sections[index + 1].trim() || null;
  }
  if (output.some(Boolean)) return output;
  throw new Error('Incomplete translation');
}

async function fetchTranslations(locale, texts) {
  try {
    return await fetchPublicTranslations(locale, texts);
  } catch {
    const response = await fetch('/api/store/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale, texts }),
      signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) throw new Error('Translation unavailable');
    return (await response.json()).translated;
  }
}

export function canTranslate(text) {
  return typeof text === 'string' && /\p{L}/u.test(text) && !protectedText.test(text);
}

function batchesOf(texts) {
  const batches = [];
  let batch = [];
  let length = 0;
  for (const text of texts) {
    const size = encodeURIComponent(text).length + 28;
    if (batch.length && (length + size > 4800 || batch.length >= 34)) {
      batches.push(batch);
      batch = [];
      length = 0;
    }
    batch.push(text);
    length += size;
  }
  if (batch.length) batches.push(batch);
  return batches;
}

async function translateParts(locale, parts) {
  try {
    const result = await fetchTranslations(locale, parts);
    const missing = parts.filter((_, index) => !result?.[index]);
    if (!missing.length) return new Map(parts.map((text, index) => [text, result[index]]));
    const retry = await Promise.allSettled(missing.slice(0, 6).map(text =>
      fetchPublicTranslations(locale, [text]).then(([output]) => [text, output])));
    return new Map([
      ...parts.map((text, index) => [text, result?.[index]]),
      ...retry.flatMap(outcome => outcome.status === 'fulfilled' ? [outcome.value] : []),
    ]);
  } catch {
    return new Map();
  }
}

export async function translateNewText(locale, sources) {
  if (locale === 'en') return true;
  const keys = [...new Set(sources)].filter(canTranslate).map(text => [locale + ':' + text, text]);
  const uncached = keys.filter(([key]) => !cached.has(key) && !pending.has(key));
  if (uncached.length) {
    const fragments = new Map(uncached.map(([key, text]) => [key, splitText(text)]));
    const parts = [...new Set([...fragments.values()].flat())];
    const work = Promise.all(batchesOf(parts).map(batch => translateParts(locale, batch)))
      .then(results => {
        const translated = new Map(results.flatMap(result => [...result]));
        for (const [key, partsToJoin] of fragments) {
          const output = partsToJoin.map(part => translated.get(part));
          if (output.every(Boolean)) cached.set(key, output.join(' '));
        }
      }).finally(() => {
        for (const [key] of uncached) pending.delete(key);
        try { sessionStorage.setItem(storageKey, JSON.stringify([...cached].slice(-500))); }
        catch { /* The current page still keeps its translations in memory. */ }
      });
    for (const [key] of uncached) pending.set(key, work);
  }
  await Promise.all(new Set(keys.map(([key]) => pending.get(key)).filter(Boolean)));
  return keys.every(([key]) => cached.has(key));
}
