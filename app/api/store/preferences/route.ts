type RateTable = { rates: Record<string, number>; updatedAt: string };
const currencies = ['USD', 'EUR', 'JPY', 'CNY', 'GBP', 'ZAR'];
let cached: { value: RateTable; expires: number } | undefined;
let pending: Promise<RateTable> | undefined;

async function getRates(): Promise<RateTable> {
  if (cached && cached.expires > Date.now()) return cached.value;
  pending ??= (async () => {
    const url = new URL('https://api.frankfurter.dev/v2/rates');
    url.searchParams.set('base', 'NGN');
    url.searchParams.set('quotes', currencies.join(','));
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Exchange rate service unavailable');
    const data = await response.json() as { quote: string; rate: number; date: string }[];
    const rates: Record<string, number> = { NGN: 1 };
    const dates: string[] = [];
    for (const code of currencies) {
      const row = data.find(entry => entry.quote === code);
      if (!row || !Number.isFinite(row.rate) || row.rate <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
        throw new Error('Invalid exchange rate');
      }
      rates[code] = row.rate;
      dates.push(row.date);
    }
    const updatedAt = dates.sort()[0];
    const value = { rates, updatedAt };
    cached = { value, expires: Date.now() + 60 * 60 * 1000 };
    return value;
  })().finally(() => { pending = undefined; });
  return pending;
}

export async function GET(request: Request) {
  const country = (request as Request & { cf?: { country?: string } }).cf?.country
    || request.headers.get('cf-ipcountry') || '';
  const table = await getRates().catch(() => cached?.value ?? null);
  return Response.json({ country: /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : null, ...table }, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
