import { DetectedItem } from '@/types';
import { chatJson, ServiceError } from './chat';

// Simple ingredient normalization mapping (for future use)
// const INGREDIENT_MAP: Record<string, string> = {
//   'bell pepper': 'capsicum',
//   'spring onion': 'scallion',
//   'courgette': 'zucchini',
//   'aubergine': 'eggplant',
//   'rocket': 'arugula',
//   'coriander': 'cilantro',
//   'beetroot': 'beet',
//   'sweet potato': 'sweet potato',
//   'red pepper': 'red bell pepper',
//   'green pepper': 'green bell pepper',
//   'yellow pepper': 'yellow bell pepper',
// };

export async function detectIngredients(_imageBuffer: Buffer): Promise<DetectedItem[]> {
  // For MVP, we'll use a mock implementation
  // In production, this would integrate with Google Vision API
  return mockDetectIngredients();
}

function mockDetectIngredients(): DetectedItem[] {
  // Mock data for demo purposes
  return [
    { name: 'chicken breast', confidence: 0.9, qty_guess: '2 pieces', form: 'fresh' },
    { name: 'broccoli', confidence: 0.8, qty_guess: '1 head', form: 'fresh' },
    { name: 'carrot', confidence: 0.85, qty_guess: '3 medium', form: 'fresh' },
    { name: 'onion', confidence: 0.9, qty_guess: '1 large', form: 'fresh' },
    { name: 'garlic', confidence: 0.7, qty_guess: '3 cloves', form: 'fresh' },
  ];
}

export async function normalizeIngredients(rawText: string): Promise<DetectedItem[]> {
  const reply = await chatJson(
    `You clean noisy grocery terms into canonical ingredient names, with rough amounts.
Return JSON only: { "items": [{ "name": "", "qty_guess": "", "form": "", "confidence": 0-1 }] }.
Use singular, lowercase names. If amount unknown, omit.`,
    `Raw: ${rawText}

Pantry allowed by default: salt, pepper, oil. Do not invent items.`,
    0.3,
  );
  const items = (reply as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) throw new ServiceError('bad-json');
  return items.filter((item) => typeof item?.name === 'string' && item.name.trim());
}
