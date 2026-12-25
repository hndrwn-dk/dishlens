// Google's terms allow only paid use of Gemini in apps for people in the European Economic Area,
// the United Kingdom and Switzerland: https://ai.google.dev/gemini-api/terms
const PAID_ONLY = new Set(
  [
    'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE', // European Union
    'AX GF GP MF MQ RE YT', // its regions that have a code of their own
    'IS LI NO', // the rest of the European Economic Area
    'GB CH',
  ].flatMap((codes) => codes.split(' ')),
);

/** Whether this app may not be used in a country. An unknown country is allowed. */
export const isBlocked = (country: string | null, service: string) =>
  service === 'Google' && country !== null && PAID_ONLY.has(country);
