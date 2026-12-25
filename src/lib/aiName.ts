export const DEFAULT_AI_URL = 'https://generativelanguage.googleapis.com/v1beta/openai';

const NAMES = { 'googleapis.com': 'Google', 'deepseek.com': 'DeepSeek' };

/** The company people's photos and choices are sent to, for the privacy text. */
export function aiName(baseUrl?: string): string {
  const url = baseUrl || DEFAULT_AI_URL;
  const host = URL.canParse(url) ? new URL(url).hostname : '';
  const known = Object.entries(NAMES).find(([domain]) => host === domain || host.endsWith(`.${domain}`));
  return known ? known[1] : 'an outside AI service';
}
