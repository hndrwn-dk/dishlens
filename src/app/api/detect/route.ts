import { NextRequest, NextResponse } from 'next/server';
import { failure } from '@/lib/failure';
import { detectIngredients, normalizeIngredients } from '@/lib/vision';

const MAX_BYTES = 4 * 1024 * 1024; // the browser makes photos much smaller than this
const JPEG_START = Buffer.from([0xff, 0xd8, 0xff]);

const refuse = (error: string) => NextResponse.json({ error }, { status: 400 });

export async function POST(req: NextRequest) {
  const formData = await req.formData().catch(() => null);
  const image = formData?.get('image');
  const text = formData?.get('text');

  try {
    if (image) {
      if (typeof image === 'string' || image.size > MAX_BYTES) return refuse('A JPEG photo of at most 4 MB is required');
      const jpeg = Buffer.from(await image.arrayBuffer());
      if (!jpeg.subarray(0, 3).equals(JPEG_START)) return refuse('A JPEG photo of at most 4 MB is required');
      return NextResponse.json({ items: await detectIngredients(jpeg) });
    }
    if (typeof text === 'string' && text.trim()) {
      return NextResponse.json({ items: await normalizeIngredients(text) });
    }
    return refuse('No image or text provided');
  } catch (error) {
    return failure(error, 'Failed to detect ingredients');
  }
}
