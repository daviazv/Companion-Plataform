import sharp from 'sharp';
import type { ChatCompletionContentPartImage } from 'openai/resources/chat/completions';
import { imageFormat } from '@/engines/import/ocr';

export const VISION_IMAGE_RESERVATION = 8192;
export const MAX_VISION_IMAGE = 4 * 1024 * 1024;
export const MAX_VISION_BASE64 = Math.ceil(MAX_VISION_IMAGE / 3) * 4;

export async function normalizeVisionImage(input: Buffer): Promise<Buffer> {
  if (input.length > MAX_VISION_IMAGE || !imageFormat(input)) throw new Error('Formato de imagem inválido');
  const image = sharp(input, { limitInputPixels: 16_000_000, failOn: 'error' });
  const metadata = await image.metadata();
  if (!['png', 'jpeg', 'webp'].includes(metadata.format ?? '') || (metadata.pages ?? 1) > 1) {
    throw new Error('Formato de imagem inválido');
  }
  return image.rotate().flatten({ background: '#ffffff' })
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 84 }).toBuffer();
}

export function kafoxImage(image: Buffer): ChatCompletionContentPartImage {
  return { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + image.toString('base64') } };
}
