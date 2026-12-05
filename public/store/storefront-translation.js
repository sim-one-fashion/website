const cached = new Map();
const storageKey = 'sim-one-translations-v1';
try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey));
  if (Array.isArray(saved)) saved.forEach(([key, value]) => cached.set(key, value));
} catch { /* Translation still works when session storage is unavailable. */ }
const pending = new Set();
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
    signal: AbortSignal.timeout(5500),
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
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Translation unavailable');
    return (await response.json()).translated;
  }
}

export async function translateNewText(locale, sources, signal, onBatch) {
  const texts = [...new Set(sources)].filter(text => /\p{L}/u.test(text) && !protectedText.test(text)
    && !cached.has(locale + ':' + text) && !pending.has(locale + ':' + text));
  const batches = [];
  let batch = [];
  let length = 0;
  for (const text of texts) {
    const parts = splitText(text);
    if (batch.length && (length + text.length > 1250 || batch.length >= 16 || parts.length > 1)) {
      batches.push(batch);
      batch = [];
      length = 0;
    }
    if (parts.length > 1) {
      batches.push([{ text, parts }]);
    } else {
      batch.push({ text, parts });
      length += text.length;
    }
  }
  if (batch.length) batches.push(batch);

  const keysInQueue = texts.map(text => locale + ':' + text);
  keysInQueue.forEach(key => pending.add(key));

  async function run() {
    while (batches.length && !signal.aborted) {
      const work = batches.shift();
      const keys = work.map(({ text }) => locale + ':' + text);
      try {
        const translated = await (work[0].parts.length > 1
          ? Promise.all(work[0].parts.map(async part => (await fetchTranslations(locale, [part]))[0]))
          : fetchTranslations(locale, work.map(({ text }) => text)));
        if (work[0].parts.length > 1) {
          if (translated.every(Boolean)) cached.set(keys[0], translated.join(' '));
        } else {
          work.forEach((_, index) => {
            if (translated[index]) cached.set(keys[index], translated[index]);
          });
        }
        onBatch(locale);
      } catch {
        // Keep the published wording when the translation service is unavailable.
      }
    }
  }
  try {
    await Promise.all([run(), run(), run()]);
  } finally {
    try { sessionStorage.setItem(storageKey, JSON.stringify([...cached].slice(-500))); }
    catch { /* Keep the current page translations in memory. */ }
    keysInQueue.forEach(key => pending.delete(key));
  }
}
