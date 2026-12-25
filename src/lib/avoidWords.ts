import { AvoidId } from './kitchen';

/** `safe` phrases are ignored for that rule only: coconut milk is fine without milk, but still counts elsewhere. */
export type AvoidRule = { words: string[]; safe: string[] };

const rule = (words: string, safe = ''): AvoidRule => ({ words: split(words), safe: split(safe) });
const split = (list: string) => (list ? list.split(',').map((entry) => entry.trim()) : []);

// Whole words are compared, so joined words (crabmeat, soymilk) need their own entry. Plurals are automatic.
// When a dish usually contains the food (pad thai, pesto), list the dish: hiding too much is safer than too little.
const peanuts = rule(
  `peanut, peanutbutter, groundnut, monkey nut, nut, arachis, satay, sate, gado gado, pecel, pad thai, kung pao, massaman,
  nut butter`,
  'cashew nut, pine nut, brazil nut, macadamia nut, water chestnut',
);
const treeNuts = rule(
  `nut, almond, cashew, cashewnut, walnut, pecan, pistachio, hazelnut, filbert, macadamia, chestnut, pignoli, pignolia,
  praline, marzipan, frangipane, nutella, gianduja, amaretti, amaretto, macaron, baklava, nougat, turron, pesto, romesco,
  dukkah, granola, muesli`,
  'water chestnut, chestnut mushroom',
);
const milk = rule(
  `milk, buttermilk, milkshake, butter, buttercream, cream, creme, ice cream, half and half, cheese, cheesecake, yogurt,
  yoghurt, ghee, paneer, whey, casein, curd, custard, dairy, lactose, kefir, labneh, lassi, raita, tzatziki, gelato,
  dulce de leche, bechamel, alfredo, croissant, brioche, mozzarella, burrata, bocconcini, parmesan, parmigiano, reggiano,
  grana padano, pecorino, asiago, cheddar, feta, halloumi, ricotta, mascarpone, gouda, edam, emmental, gruyere, comte, brie,
  camembert, provolone, manchego, stilton, gorgonzola, roquefort, fontina, havarti, raclette, taleggio, queso, cotija,
  monterey jack, colby, quark`,
  `coconut milk, almond milk, oat milk, soy milk, soya milk, rice milk, cashew milk, hemp milk, coconut cream, coconut yogurt,
  peanut butter, almond butter, cashew butter, nut butter, cocoa butter, butter bean, butter lettuce, bean curd,
  cream of tartar`,
);
const eggs = rule(
  `egg, eggnog, eggwash, yolk, albumen, mayonnaise, mayo, meringue, pavlova, macaron, aioli, remoulade, tartar sauce,
  tartare sauce, caesar, omelette, omelet, tamagoyaki, frittata, hollandaise, bearnaise, quiche, souffle, custard, carbonara,
  shakshuka, french toast, brioche`,
  'egg plant',
);
const fish = rule(
  `fish, seafood, salmon, lox, gravlax, tuna, cod, anchovy, sardine, pilchard, mackerel, herring, kipper, trout, tilapia, basa,
  pangasius, haddock, halibut, snapper, sea bass, barramundi, grouper, sea bream, swordfish, monkfish, catfish, milkfish,
  mahi mahi, pollock, whiting, whitebait, flounder, turbot, plaice, sole, eel, unagi, perch, fishcake, worcestershire, caesar,
  dashi, bonito, roe, caviar, surimi, bouillabaisse`,
);
const shellfish = rule(
  `shellfish, seafood, shrimp, prawn, scampi, langoustine, crab, crabmeat, crabstick, lobster, crayfish, crawfish, scallop, clam,
  cockle, mussel, oyster, whelk, conch, abalone, geoduck, squid, calamari, cuttlefish, octopus, snail, escargot, krill, surimi,
  belacan, terasi, xo sauce, paella, bouillabaisse`,
  'oyster mushroom',
);
const soy = rule(
  `soy, soya, soybean, soymilk, tofu, bean curd, beancurd, tempeh, tempe, edamame, okara, yuba, natto, miso, tamari, shoyu,
  teriyaki, hoisin, ponzu, kecap, gochujang, doenjang, ssamjang, black bean sauce, oyster sauce, worcestershire,
  textured vegetable protein, tvp`,
);
// Also covers barley and rye, so people who avoid gluten can use it.
const wheat = rule(
  `wheat, gluten, barley, rye, malt, spelt, farro, durum, kamut, einkorn, emmer, freekeh, semolina, bulgur, couscous, seitan,
  flour, dough, batter, tempura, roux, bechamel, bread, breaded, breadcrumb, breadstick, crumb, panko, crouton, flatbread,
  shortbread, cornbread, gingerbread, crispbread, sourdough, brioche, ciabatta, focaccia, baguette, bagel, bun, croissant, pretzel,
  sandwich, french toast, pita, naan, roti, chapati, paratha, matzo, tortilla, burrito, quesadilla, cracker, pizza, pasta,
  spaghetti, macaroni, penne, rigatoni, fusilli, farfalle, fettuccine, fettucine, linguine, linguini, tagliatelle, pappardelle,
  orecchiette, vermicelli, angel hair, ziti, orzo, lasagna, lasagne, cannelloni, ravioli, tortellini, gnocchi, noodle, udon, ramen,
  soba, somen, dumpling, wonton, gyoza, spring roll, pastry, filo, phyllo, pie, quiche, crepe, pancake, waffle, muffin, scone,
  doughnut, donut, cake, cupcake, cheesecake, cookie, biscuit, soy sauce, shoyu, teriyaki, hoisin, ponzu, kecap, gochujang,
  oyster sauce`,
  `rice flour, corn flour, almond flour, coconut flour, chickpea flour, gram flour, oat flour, tapioca flour, potato flour,
  buckwheat flour, rice noodle, glass noodle, zucchini noodle, shirataki noodle, rice vermicelli, rice pasta, rice cake,
  rice cracker, corn tortilla, fish cake, crab cake, potato cake, cookie sheet, cookie cutter, cake pan, cake tin, muffin tin,
  muffin pan, pie dish, pie pan, pizza stone, pizza oven, shepherds pie, cottage pie`,
);
const sesame = rule(
  `sesame, tahini, tahina, hummus, hummous, houmous, humus, halva, halvah, gomasio, zaatar, za atar, dukkah, furikake,
  baba ganoush, everything bagel`,
);
const pork = rule(
  `pork, bacon, ham, gammon, spam, lard, lardon, sausage, bratwurst, frankfurter, wiener, kielbasa, andouille, hot dog, hotdog,
  chorizo, nduja, pepperoni, salami, salumi, soppressata, capicola, mortadella, prosciutto, pancetta, guanciale, speck, char siu,
  bak kwa, spare rib, baby back rib, carnitas, al pastor, tonkatsu, tonkotsu, boar, gelatin, gelatine`,
);
const beef = rule(
  `beef, beefburger, steak, sirloin, ribeye, rib eye, short rib, filet mignon, entrecote, wagyu, veal, brisket, oxtail, pastrami,
  bresaola, biltong, jerky, burger, hamburger, cheeseburger, cheesesteak, meatloaf, bolognese, tallow, suet, bulgogi, rendang`,
  'beef tomato',
);
const alcohol = rule(
  `alcohol, wine, beer, lager, ale, stout, cider, sake, soju, makgeolli, mirin, shaoxing, baijiu, arak, tuak, rum, vodka, whisky,
  whiskey, bourbon, brandy, cognac, grappa, schnapps, absinthe, tequila, gin, vermouth, sherry, marsala, champagne, prosecco,
  chardonnay, merlot, pinot, cabernet, sauvignon, riesling, rioja, chianti, liqueur, liquor, amaretto, limoncello, kahlua,
  cointreau, triple sec, grand marnier, campari, aperol`,
  'cider vinegar, ginger ale',
);
const otherMeat = rule(
  `meat, meatball, meatloaf, chicken, hen, capon, turkey, duck, goose, quail, pheasant, partridge, poultry, drumstick, giblet, lamb,
  mutton, goat, venison, bison, ostrich, rabbit, liver, kidney, tripe, offal, foie gras, haggis, gyro, schmaltz, bone marrow,
  bone broth`,
  'goat cheese, goat milk, kidney bean',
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
