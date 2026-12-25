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
  const dishes = user.includes('onlypeanut') ? [PEANUT] : DISHES;
  return { recipes: dishes.map((entry) => ({ ...entry, servings })) };
}

createServer(async (request, response) => {
  if (request.url === '/health') return response.end('ok');
  let body = '';
  for await (const chunk of request) body += chunk;
  const [system, user] = JSON.parse(body).messages.map(({ content }) => content);
  const isRecipeWork = !system.includes('noisy grocery terms');
  if (isRecipeWork && /outage|busyday/.test(user)) {
    response.statusCode = user.includes('busyday') ? 429 : 500;
    return response.end('down');
  }
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(answer(system, user)) } }] }));
}).listen(4100, '127.0.0.1');
