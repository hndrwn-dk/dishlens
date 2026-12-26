# FridgeGenie

Take a photo of your fridge, or type what you have, and get dinner recipes that fit your household. Built with [Next.js](https://nextjs.org).

## My Kitchen

People can set how many they cook for, a diet (Halal or Vegetarian), foods to avoid, and a goal (less sugar or more protein). Every recipe and swap follows it.

- Settings are saved only in the browser. They are sent with each request to make recipes, and are never logged.
- Every AI recipe is checked against the avoid list before it is shown. The word lists are in `src/lib/avoidWords.ts`.
- "Wheat" also covers barley and rye. Halal means no pork or alcohol; the app cannot tell whether meat is certified.
- The check cannot replace reading labels, and the app says so.

## Fridge photos

- The browser makes a photo smaller and removes its location before sending it. Photos are never stored or logged.
- The AI service lists the food it sees. Unsure foods are marked "sure?" so people can check them.
- `src/components/DataNote.tsx` tells people which company receives their photos and choices. Keep it true when changing the service.

## Look

- Colours and shared styles (`btn`, `panel`, `field`, `bar`) are in `src/app/globals.css`. The browser tests fail when text is too faint to read or a control is too small to tap.
- The yellow notes are for foods to avoid, and pink ones for errors. The app never uses those colours for anything else.
- The icon is drawn in `src/app/icon.svg`. After changing it, make new PNG files in `public/icons`, `src/app/apple-icon.png` and `src/app/favicon.ico`.

## Address

The app is at https://fridgegenie.tursinalabs.com. It used to be at `dishlens-one.vercel.app`, and browsers keep settings apart for each address. So the old address runs the same app, which sends people to the new one with their My Kitchen settings after the `#` of the link (`src/lib/move.ts`).

Keep the old address connected to the project, and don't let Vercel redirect it: then people's avoid lists would stay behind.

## Countries

Google's [terms](https://ai.google.dev/gemini-api/terms) do not allow free Gemini in apps for people in the European Economic Area, the United Kingdom or Switzerland. While Gemini is the AI service, `src/middleware.ts` shows visitors there a short message and refuses their requests. It uses the country that Vercel adds to each request, so another host needs its own way to know the country. With a paid Gemini key, remove `src/middleware.ts`.

## Settings for developers

| Variable | Needed | Meaning |
| --- | --- | --- |
| `AI_API_KEY` | yes | Key for the AI service. Gemini keys are free in [Google AI Studio](https://aistudio.google.com/apikey) |
| `AI_BASE_URL` | no | Address of the AI service. Default: Gemini, `https://generativelanguage.googleapis.com/v1beta/openai` |
| `AI_MODEL` | no | Model name. Default: `gemini-3.5-flash-lite` |

Any service that accepts OpenAI-style chat requests, with pictures, works. To use DeepSeek, set `AI_API_KEY` to its key, `AI_BASE_URL` to `https://api.deepseek.com/v1` and `AI_MODEL` to `deepseek-flash`, then deploy again so the privacy text names the right company. On a paid service, limit requests per visitor first: the app has no limit of its own.

## Tests

```bash
npm test
```

```bash
npm run build && npm run test:e2e
```

The browser tests need Chromium (`npx playwright install chromium`) and use a fake AI service, so they need no key and cost nothing.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `src/app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
