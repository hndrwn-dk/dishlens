import { AvoidId } from './kitchen';

/** `safe` phrases are ignored for that rule only: coconut milk is fine without milk, but still counts elsewhere. */
export type AvoidRule = { words: string[]; safe: string[] };

const rule = (words: string, safe = ''): AvoidRule => ({ words: split(words), safe: split(safe) });
const split = (list: string) => (list ? list.split(',').map((entry) => entry.trim()) : []);

const peanuts = rule(
  'peanut, groundnut, monkey nut, satay, sate, gado gado, pecel, nut butter, mixed nut',
);
const treeNuts = rule(
  'nut, almond, cashew, walnut, pecan, pistachio, hazelnut, macadamia, praline, marzipan, frangipane, nutella, pesto',
  'water chestnut',
);
const milk = rule(
  'milk, butter, buttermilk, buttercream, cheese, cheesecake, cream, yogurt, yoghurt, ghee, paneer, whey, casein, custard, mozzarella, parmesan, cheddar, feta, ricotta, mascarpone',
  'coconut milk, almond milk, oat milk, soy milk, rice milk, coconut cream, peanut butter, almond butter, cocoa butter, butter bean, cream of tartar',
);
const eggs = rule(
  'egg, yolk, mayonnaise, mayo, meringue, aioli, omelette, omelet, frittata, hollandaise, quiche, carbonara',
  'egg plant',
);
const fish = rule(
  'fish, seafood, salmon, tuna, cod, anchovy, sardine, mackerel, trout, tilapia, haddock, halibut, snapper, sea bass, catfish, pollock, worcestershire, dashi, bonito, roe, caviar, surimi',
);
const shellfish = rule(
  'shellfish, seafood, shrimp, prawn, scampi, crab, lobster, crayfish, scallop, clam, mussel, oyster, squid, calamari, octopus, krill, belacan, terasi, xo sauce',
  'oyster mushroom',
);
const soy = rule('soy, soya, soybean, tofu, bean curd, tempeh, tempe, edamame, miso, tamari, teriyaki, hoisin, kecap manis');
const wheat = rule(
  'wheat, flour, bread, breadcrumb, flatbread, sourdough, brioche, ciabatta, croissant, panko, pasta, spaghetti, macaroni, penne, lasagna, noodle, udon, ramen, couscous, semolina, bulgur, seitan, tortilla, pita, naan, roti, bun, baguette, pastry, filo, cracker, soy sauce',
  'rice flour, corn flour, almond flour, coconut flour, chickpea flour, rice noodle, glass noodle, corn tortilla',
);
const sesame = rule('sesame, tahini, hummus, halva, gomasio');
const pork = rule(
  'pork, bacon, ham, spam, lard, sausage, chorizo, pepperoni, salami, prosciutto, pancetta, hot dog, gelatin, gelatine',
);
const beef = rule(
  'beef, steak, veal, brisket, oxtail, bresaola, burger, hamburger, cheeseburger, tallow, bulgogi, rendang',
  'beef tomato',
);
const alcohol = rule(
  'alcohol, wine, beer, sake, mirin, rum, vodka, whisky, whiskey, brandy, cognac, sherry, bourbon, liqueur, liquor, champagne, prosecco, tequila, gin, vermouth, marsala, shaoxing, cider',
  'cider vinegar',
);
const otherMeat = rule(
  'meat, meatball, chicken, turkey, duck, goose, poultry, lamb, mutton, goat, venison, rabbit, liver, bone broth',
  'goat cheese',
);

export const AVOID_RULES: Record<AvoidId, AvoidRule[]> = {
  peanuts: [peanuts],
  'tree-nuts': [treeNuts],
  milk: [milk],
  eggs: [eggs],
  fish: [fish],
  shellfish: [shellfish],
  soy: [soy],
  wheat: [wheat],
  sesame: [sesame],
  pork: [pork],
  beef: [beef],
  alcohol: [alcohol],
  halal: [pork, alcohol],
  vegetarian: [otherMeat, pork, beef, fish, shellfish],
};

export const ADDED_SUGAR = rule('sugar, honey, syrup, molasses, agave, jaggery, condensed milk', 'sugar snap pea');
