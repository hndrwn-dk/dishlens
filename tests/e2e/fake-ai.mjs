// Stands in for the AI service. Keeps no state, so tests can run in parallel.
import { createServer } from 'node:http';

const dish = (title, protein, ...items) => ({
  title,
  total_time_min: 20,
  difficulty: 'easy',
  ingredients: items.map((item) => ({ item, amount: '200 g' })),
  steps: [`Prepare the ${items[0]}.`, `Cook with the ${items[1]} for 10 min.`, 'Serve warm.'],
  calories_est: 450,
  protein_g_est: protein,
  pantry_used: ['salt', 'oil'],
});

const PEANUT = dish('Peanut Noodles', 30, 'noodles', 'peanut butter');
const DISHES = [
  PEANUT,
  dish('Chicken Rice', 35, 'chicken breast', 'rice'),
  dish('Lentil Bowl', 18, 'lentils', 'carrot'),
  dish('Tofu Stir-fry', 24, 'tofu', 'broccoli'),
];

const FEAST = dish('Sunday Feast', 40, 'beef', 'potato', 'carrot', 'onion', 'garlic', 'walnuts in a very long and careful description');

function answer(system, user) {
  if (system.includes('noisy grocery terms')) {
    const names = user.match(/^Raw: (.*)$/m)[1].split(',').map((name) => name.trim()).filter(Boolean);
    return { items: names.map((name) => ({ name, confidence: 1 })) };
  }
  if (system.includes('swapping one ingredient')) {
    const recipe = JSON.parse(user.match(/^Original: (.*)$/m)[1]);
    const [, out, into] = user.match(/^Swap out: (.*); Swap in: (.*)\.$/m);
    return {
      ...recipe,
      title: `${recipe.title} with ${into}`,
      ingredients: recipe.ingredients.map((entry) => (entry.item === out ? { ...entry, item: into } : entry)),
      steps: recipe.steps.map((step) => step.replaceAll(out, into)),
    };
  }
  const servings = Number(user.match(/Servings: exactly (\d+)/)[1]);
  const dishes = user.includes('onlypeanut') ? [PEANUT] : user.includes('feast') ? [FEAST] : DISHES;
  return { recipes: dishes.map((entry) => ({ ...entry, servings })) };
}

/** Width and height of a JPEG, from its first "start of frame" part. */
function jpegSize(jpeg) {
  for (let at = 2; at < jpeg.length; at += 2 + jpeg.readUInt16BE(at + 2)) {
    if ([0xc0, 0xc1, 0xc2].includes(jpeg[at + 1])) return [jpeg.readUInt16BE(at + 7), jpeg.readUInt16BE(at + 5)];
  }
  throw new Error('not a JPEG');
}

/** The shape decides the answer: wide has food, square has none, tall has reached the limit. */
function answerPhoto(content) {
  const { url } = content.find(({ type }) => type === 'image_url').image_url;
  const jpeg = Buffer.from(url.replace('data:image/jpeg;base64,', ''), 'base64');
  const [width, height] = jpegSize(jpeg);
  if (jpeg.includes('Exif') || Math.max(width, height) > 1600) return { status: 500 };
  if (height > width) return { status: 429 };
  if (height === width) return { items: [] };
  return {
    items: [
      { name: 'egg', qty_guess: '6', confidence: 0.95 },
      { name: 'carrot', qty_guess: '3', confidence: 0.9 },
      { name: 'peanuts', confidence: 0.9 },
      { name: 'tofu', confidence: 0.4 },
    ],
  };
}

createServer(async (request, response) => {
  if (request.url === '/health') return response.end('ok');
  let body = '';
  for await (const chunk of request) body += chunk;
  const [system, user] = JSON.parse(body).messages.map(({ content }) => content);
  const send = (reply) => {
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply) } }] }));
  };
  if (system.includes('fridge photo')) {
    const { status, ...reply } = answerPhoto(user);
    if (!status) return send(reply);
    response.statusCode = status;
    return response.end();
  }
  const isRecipeWork = !system.includes('noisy grocery terms');
  if (isRecipeWork && /outage|busyday/.test(user)) {
    response.statusCode = user.includes('busyday') ? 429 : 500;
    return response.end('down');
  }
  send(answer(system, user));
}).listen(4100, '127.0.0.1');
