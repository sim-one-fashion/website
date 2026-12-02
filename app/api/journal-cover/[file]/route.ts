import { publicDb } from '@/lib/studio';

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|avif)$/.test(file)) {
    return new Response(null, { status: 404 });
  }
  const { data, error } = await publicDb.storage.from('draft-media').download('journal/' + file);
  if (error || !data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      'Content-Type': data.type || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
