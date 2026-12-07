export const journalImageAccept = '.heic,.heif,image/heic,image/heif,image/jpeg,image/png,image/webp,image/avif';

const maxUploadBytes = 15 * 1024 * 1024;
const invalidImage = 'Choose a valid HEIC, JPEG, PNG, WebP or AVIF image.';

export async function prepareJournalImage(file: File): Promise<Blob> {
  if (file.size > maxUploadBytes) throw new Error('Choose an image under 15 MB.');

  const header = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const fourCC = (offset: number) => String.fromCharCode(...header.slice(offset, offset + 4));
  const brands = fourCC(4) === 'ftyp'
    ? [fourCC(8), ...Array.from({ length: Math.max(0, Math.floor((header.length - 16) / 4)) }, (_, index) => fourCC(16 + index * 4))]
    : [];
  const avif = brands.includes('avif') || brands.includes('avis');
  const heic = !avif && brands.some(brand => ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1'].includes(brand));
  const jpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const png = header[0] === 0x89 && fourCC(1) === 'PNG\r';
  const webp = fourCC(0) === 'RIFF' && fourCC(8) === 'WEBP';
  if (!heic && !jpeg && !png && !webp && !avif) throw new Error(invalidImage);

  let bitmap: ImageBitmap | undefined;
  try {
    let source: Blob = file;
    if (heic) {
      const { heicTo } = await import('heic-to');
      source = await heicTo({ blob: file, type: 'image/png' });
    }
    bitmap = await createImageBitmap(source);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error(invalidImage);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const optimized = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error(invalidImage)), 'image/webp', 0.85);
    });
    if (optimized.size > 5 * 1024 * 1024) throw new Error(invalidImage);
    return optimized;
  } catch {
    throw new Error(heic
      ? 'This HEIC photo could not be converted. Export it as JPEG and try again.'
      : invalidImage);
  } finally {
    bitmap?.close();
  }
}
