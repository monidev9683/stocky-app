// Idées de repas selon le stock. Aucun appel à un service : une liste de recettes et des comparaisons de noms.
import { norm, chercher } from './parser.js';

// clé: [nom affiché, noms de produits qui conviennent, quantité utilisée par défaut]
const PLAT_FAIT = /crepe|cake|croustillon|lumpia|^soupe|bouillon|epices?\b|en poudre|\bchips\b/;
const ING = {
  pates: ['pâtes', /^(pates|spaghetti|penne|pastine|macaroni|coquillettes|tagliatelles?|fusilli|farfalle)\b/], nouilles: ['nouilles', /nouilles/], riz: ['riz', /^riz\b/], semoule: ['semoule', /semoule|couscous/],
  pdt: ['pommes de terre', /^(pommes? de terre|patates?\b(?! douce))/], frites: ['frites', /frites/], croquettes: ['croquettes', /^croquettes?\b(?!.*(chat|chien))/], compote: ['compote', /compote/], pain: ['pain', /^(pain|baguette)\b/], farine: ['farine', /^farine/, 0], sucre: ['sucre', /^sucre/, 0], huile: ['huile', /^huile/, 0], levure: ['levure', /^(levure|poudre a lever|baking)/, 0],
  oeufs: ['œufs', /^oeufs?\b/, 4], lait: ['lait', /^lait\b/, .5], beurre: ['beurre', /^beurre$|^beurre (doux|sale|demi)/, 0], creme: ['crème', /^creme (fraiche|liquide|epaisse|entiere|legere)/], yaourt: ['yaourts', /^yaourts?\b/],
  fromage: ['fromage', /^(fromage(?! (blanc|fines))|gruyere|emmental|gouda|comte|mozzarella|parmesan|cheddar|tranches de fromage)/, 0],
  jambon: ['jambon', /^jambon/], lardons: ['lardons', /^(lardons?|bacon)/], poulet: ['poulet', /^(?!nugget|batonnet|cordon|jambon).*(poulet|dinde)(?!.*pane)/], hache: ['viande hachée', /^hache|viande hachee|steaks? hache/], saucisses: ['saucisses', /^(saucisses?|merguez|chipolatas?)\b(?!.*aperitif)/, 2],
  boudins: ['boudins', /^boudins?/, 2], agneau: ['agneau', /agneau/, 2], porc: ['porc', /brochettes? de porc|cotes? de porc|filet de porc|roti de porc/, 2], pita: ['viande de pita', /pita|kebab|gyros/], bolo: ['sauce bolo', /bolo/],
  panes: ['nuggets ou cordons bleus', /nuggets|cordons? bleus?|poulet.*panes?/, 4], poisson: ['poisson', /^(poisson(?! pane)|filets? de (colin|cabillaud|poisson|saumon)|pave|colin(?!.*pane)|cabillaud|saumon|truite|limande)/, 2],
  poissonpane: ['poisson pané', /poisson pane|colin.*panes?|fish stick/, 4], thon: ['thon', /^thon/], sardines: ['sardines', /^(sardines?|filets? de maquereaux?)/], fruitsdemer: ['fruits de mer', /fruits de mer|crevettes|scampis?/],
  saucetomate: ['sauce tomate', /^(sauce tomate|concentre de tomate|tomates? (et oignons|pelees?|concassees?)|coulis|pulpe)/], tomates: ['tomates', /^tomates?(?! (et oignons|pelees?|concassees?))\b/, 2], oignon: ['oignons', /^(oignons?|echalotes?)\b/], ail: ['ail', /^(ail|gousses? d.?ail|tetes? d.?ail)\b/, 0],
  carottes: ['carottes', /^carottes?/, 2], courgettes: ['courgettes', /^courgettes?/], poireaux: ['poireaux', /^poireaux?/], navets: ['navets', /^navets?/], brocoli: ['brocoli', /^brocolis?/], choufleur: ['chou-fleur', /^chou.?fleur/], choux: ['choux', /^chou(x)? (de|rouge|blanc|vert)/],
  harverts: ['haricots verts', /haricots? verts?/], epinards: ['épinards', /^epinards?/], surgeles: ['légumes surgelés', /legumes surgeles/], poivron: ['poivron', /^poivrons?/], aubergine: ['aubergine', /^aubergines?/], champignons: ['champignons', /champignon/],
  concombre: ['concombre', /^concombres?/], salade: ['salade', /^(salade|laitue|roquette|mache)/], mais: ['maïs', /^mais\b/], haricots: ['haricots en boîte', /^haricots?$|haricots? (blancs?|rouges?)|flageolets?/], poischiches: ['pois chiches', /pois chiches?/], lentilles: ['lentilles', /^lentilles?/],
  olives: ['olives', /^olives?/], ratatouille: ['ratatouille', /^ratatouille/], soupe: ['soupe', /^soupe/], pizza: ['pizza', /^pizzas?/], pommes: ['pommes', /^pommes?\b(?! de terre)/, 2], bananes: ['bananes', /^bananes?/, 2]
};
const LEGUME = 'brocoli|harverts|carottes|courgettes|choufleur|epinards|surgeles|poireaux|choux|poivron|champignons|navets|ratatouille';
ING.legume = ['un légume', null];

// Quantités : pour 4 personnes. Elles sont écrites pour la lecture, le stock ne les calcule pas.
// « a|b » : l'un ou l'autre. « ? » à la fin : facultatif. « * » à la fin : mixé dans la sauce, donc invisible.
const R = (nom, dessin, temps, ing, etapes, epices, quantites) => ({ id: norm(nom).replace(/[^a-z0-9]+/g, '-'), nom, dessin, temps, ing: ing.split(' '), etapes, epices, quantites });
export const RECETTES = [
  R('Pâtes bolo aux légumes cachés', '🍝', 45, 'pates hache|bolo saucetomate carottes|courgettes|surgeles|poivron* fromage?',
    "Cuis les légumes 15 à 20 minutes, jusqu'à ce qu'ils soient tendres. Mixe-les avec la sauce tomate pour qu'elle soit bien lisse. Cuis la viande 8 à 10 minutes avec l'ail, du sel et du poivre. Ajoute la sauce et l'origan, puis laisse mijoter 10 minutes. Goûte, resale si besoin et sers sur les pâtes.",
    "sel, poivre, ail, origan ou basilic",
    "400 g de pâtes, 400 g de viande hachée, 400 g de sauce tomate, 300 g de légumes, 1 gousse d'ail"),
  R('Pâtes jambon, sauce au fromage et légumes cachés', '🧀', 25, 'pates jambon|lardons fromage lait|creme choufleur|courgettes|surgeles*',
    "Cuis les légumes 15 minutes et mixe-les avec le lait et le fromage. Ajoute du poivre et une pincée de muscade. Goûte avant de saler : le jambon et le fromage salent déjà. Verse sur les pâtes et ajoute le jambon en petits morceaux.",
    "sel, poivre, muscade",
    "400 g de pâtes, 4 tranches de jambon, 300 g de légumes, 20 cl de lait ou de crème, 100 g de fromage râpé"),
  R('Riz, poulet et sauce douce aux légumes cachés', '🍛', 40, 'riz poulet saucetomate carottes|courgettes|poivron|surgeles*',
    "Coupe le poulet en petits morceaux. Assaisonne-le avec du sel, du poivre et du paprika, puis cuis-le à cœur, environ 10 minutes. Cuis les légumes 15 minutes. Mixe-les avec la sauce tomate et un peu d'ail. Mélange avec le poulet et laisse chauffer 5 minutes. Sers avec le riz.",
    "sel, poivre, paprika doux, ail",
    "300 g de riz, 500 g de poulet, 400 g de sauce tomate, 300 g de légumes, 1 cuillère à café de paprika"),
  R('Pain pizza maison', '🍕', 20, 'pain saucetomate jambon|poulet|hache|thon fromage carottes|courgettes|poivron?',
    "Tartine le pain de sauce tomate. Tu peux mixer un légume cuit dans la sauce. Ajoute la viande déjà cuite et le fromage. Termine avec de l'origan, du poivre et un filet d'huile d'olive. Passe au four 10 minutes à 200 °C.",
    "poivre, origan, un filet d'huile d'olive",
    "8 tranches de pain, 8 cuillères à soupe de sauce tomate, 4 tranches de jambon ou 200 g de viande cuite, 150 g de fromage râpé"),
  R('Burger maison', '🍔', 25, 'pain hache fromage? frites|croquettes haricots|harverts|mais|compote?',
    "Mélange la viande hachée avec du sel, du poivre et un peu de paprika, puis forme des steaks. Cuis-les à cœur, environ 5 minutes de chaque côté. Pose le fromage dessus en fin de cuisson. Monte le burger avec le pain et ta sauce. Sers avec les frites.",
    "sel, poivre, paprika, sauce au choix",
    "4 pains, 500 g de viande hachée, 4 tranches de fromage, 800 g de frites, 1 cuillère à café de paprika"),
  R('Saucisses, croquettes et haricots', '🌭', 25, 'saucisses croquettes|frites haricots|harverts',
    "Cuis les saucisses à cœur, environ 15 minutes à feu moyen. Cuis les croquettes au four ou à l'air fryer. Réchauffe les haricots avec un peu d'ail, du persil et du poivre.",
    "poivre, ail, persil",
    "4 à 8 saucisses selon leur taille, 600 g de croquettes, 600 g de haricots"),
  R('Boulettes, frites et haricots', '🍖', 35, 'hache frites|croquettes haricots|harverts|mais saucetomate?',
    "Mélange la viande avec du sel, du poivre, du paprika, de l'ail et du persil. Forme de petites boulettes. Cuis-les à cœur, environ 12 minutes à la poêle ou 20 minutes au four à 200 °C. Sers avec les frites et les haricots.",
    "sel, poivre, paprika, ail, persil",
    "500 g de viande hachée, 800 g de frites, 500 g de haricots, 1 cuillère à café de paprika, 1 gousse d'ail"),
  R('Nuggets et croquettes', '🍗', 20, 'panes croquettes|frites compote|pommes|haricots|harverts',
    "Cuis les nuggets et les croquettes comme indiqué sur l'emballage. Poivre légèrement et sers avec une sauce. Sers la compote à côté ou en dessert.",
    "poivre, paprika, sauce au choix",
    "16 à 20 nuggets, 600 g de croquettes, 400 g de compote ou de haricots"),
  R('Crêpes jambon fromage', '🥞', 35, 'farine oeufs lait jambon fromage compote|pommes?',
    "Mélange 250 g de farine, 4 œufs, 50 cl de lait et une pincée de sel. Cuis de fines crêpes dans une poêle chaude. Garnis-les de jambon et de fromage, avec du poivre et un peu de muscade. Plie-les et réchauffe-les à la poêle.",
    "sel, poivre, muscade",
    "250 g de farine, 4 œufs, 50 cl de lait, 8 tranches de jambon, 150 g de fromage râpé"),
  R('Pâtes sauce bolo', '🍝', 15, 'pates bolo fromage?',
    "Cuis les pâtes dans de l'eau salée. Réchauffe la sauce 5 minutes à petits bouillons avec du poivre et du basilic. Mélange et ajoute du fromage râpé.",
    "poivre, basilic ou origan",
    "400 g de pâtes, 500 g de sauce bolo, 80 g de fromage râpé"),
  R('Pâtes bolognaise', '🍝', 30, 'pates hache saucetomate oignon? fromage?',
    "Fais revenir l'oignon et l'ail dans un peu d'huile. Ajoute la viande, sale, poivre et cuis-la 8 à 10 minutes. Ajoute la sauce tomate, l'origan et une feuille de laurier. Laisse mijoter 15 minutes ou plus. Retire le laurier et sers sur les pâtes.",
    "sel, poivre, ail, origan, laurier",
    "400 g de pâtes, 500 g de viande hachée, 500 g de sauce tomate, 1 oignon, 1 gousse d'ail, 1 cuillère à café d'origan"),
  R('Pâtes au thon', '🍝', 15, 'pates thon saucetomate|creme oignon? olives?',
    "Cuis les pâtes dans de l'eau salée. Fais revenir l'ail, puis chauffe la sauce avec le thon émietté. Poivre et ajoute le persil. Mélange le tout.",
    "sel, poivre, ail, persil",
    "400 g de pâtes, 2 boîtes de thon, 400 g de sauce tomate ou 20 cl de crème, 1 oignon, 1 gousse d'ail"),
  R('Pâtes aux lardons', '🍝', 20, 'pates lardons|jambon creme|oeufs fromage?',
    "Cuis les pâtes dans de l'eau salée. Fais dorer les lardons environ 8 minutes. Hors du feu, ajoute la crème ou les œufs battus, puis les pâtes bien chaudes. Poivre généreusement et ajoute un peu de muscade. Goûte avant de saler : les lardons salent déjà.",
    "poivre, muscade",
    "400 g de pâtes, 200 g de lardons, 20 cl de crème ou 3 œufs, 80 g de fromage râpé"),
  R('Pâtes au poisson et à la crème', '🍝', 20, 'pates poisson creme',
    "Sale et poivre le poisson, puis cuis-le à la poêle, 3 à 4 minutes de chaque côté. Émiette-le et ajoute la crème, l'aneth et un peu de citron. Mélange avec les pâtes.",
    "sel, poivre, aneth ou persil, citron",
    "400 g de pâtes, 400 g de poisson, 25 cl de crème, un demi-citron"),
  R('Nouilles sautées', '🍜', 20, `nouilles poulet|oeufs|porc ${LEGUME} oignon?`,
    "Cuis les nouilles. Coupe la viande en lanières et cuis-la à cœur, environ 8 minutes, ou brouille les œufs. Ajoute l'ail, le gingembre et les légumes, et fais sauter 5 à 7 minutes. Ajoute les nouilles et la sauce soja, puis poivre. Goûte avant de saler : la sauce soja est très salée.",
    "sauce soja, ail, gingembre, poivre",
    "300 g de nouilles, 400 g de viande ou 4 œufs, 500 g de légumes, 3 cuillères à soupe de sauce soja, 1 gousse d'ail"),
  R('Riz sauté aux œufs', '🍳', 20, `riz oeufs ${LEGUME} oignon?`,
    "Cuis le riz. Fais sauter les légumes avec l'ail 5 à 7 minutes, pousse-les sur le côté et brouille les œufs. Ajoute le riz, la sauce soja et du poivre, puis mélange.",
    "sauce soja, ail, poivre",
    "300 g de riz, 4 œufs, 400 g de légumes, 2 cuillères à soupe de sauce soja, 1 gousse d'ail"),
  R('Riz au poulet', '🍛', 30, `riz poulet ${LEGUME} creme?`,
    "Coupe le poulet et assaisonne-le avec du sel, du poivre et du curry. Cuis-le à cœur avec l'ail, environ 10 minutes. Ajoute les légumes, puis un peu de crème ou de bouillon. Laisse mijoter 5 minutes et sers avec le riz.",
    "sel, poivre, curry ou paprika, ail",
    "300 g de riz, 500 g de poulet, 500 g de légumes, 20 cl de crème ou de bouillon, 2 cuillères à café de curry"),
  R('Poulet, pommes de terre et légumes', '🍗', 55, `poulet pdt ${LEGUME}`,
    "Coupe les pommes de terre en morceaux. Mélange-les avec le poulet, de l'huile, du sel, du poivre, du paprika, de l'ail et du thym. Mets le tout au four à 200 °C, environ 40 minutes. Vérifie que le poulet est cuit au cœur. Cuis les légumes à part et sale-les.",
    "sel, poivre, paprika, ail, thym",
    "4 cuisses de poulet, 1 kg de pommes de terre, 600 g de légumes, 3 cuillères à soupe d'huile, 2 cuillères à café de paprika, 2 gousses d'ail"),
  R('Poisson, riz et légumes', '🐟', 25, `poisson riz|pdt ${LEGUME}`,
    "Cuis le riz et les légumes dans de l'eau salée. Sale et poivre le poisson, puis poêle-le 3 à 4 minutes de chaque côté. Ajoute du citron et des herbes au moment de servir.",
    "sel, poivre, citron, persil ou aneth",
    "4 filets de poisson, 300 g de riz, 600 g de légumes, 1 citron"),
  R('Poisson pané et légumes', '🐟', 25, `poissonpane pdt|riz|frites|croquettes ${LEGUME}`,
    "Cuis le poisson pané comme indiqué sur l'emballage. Assaisonne les légumes avec du sel, du poivre et un peu de beurre. Sers avec du citron.",
    "sel, poivre, citron",
    "4 à 8 morceaux de poisson pané, 800 g de pommes de terre ou 300 g de riz, 600 g de légumes"),
  R('Nuggets ou cordons bleus', '🍗', 25, `panes frites|croquettes|pdt|riz ${LEGUME}`,
    "Cuis la viande panée comme indiqué sur l'emballage. Fais revenir les légumes avec un peu d'ail, du persil, du sel et du poivre.",
    "sel, poivre, ail, persil",
    "4 cordons bleus ou 16 à 20 nuggets, 800 g de pommes de terre ou 300 g de riz, 600 g de légumes"),
  R('Riz aux fruits de mer', '🦐', 25, 'riz fruitsdemer creme|saucetomate oignon?',
    "Fais revenir l'oignon et l'ail. Ajoute les fruits de mer et cuis-les bien, environ 5 minutes. Ajoute la sauce, le paprika, du sel et du poivre. Sers avec le riz et le persil.",
    "sel, poivre, ail, paprika ou curcuma, persil",
    "300 g de riz, 500 g de fruits de mer, 20 cl de crème ou de sauce tomate, 1 oignon, 1 gousse d'ail"),
  R('Omelette garnie', '🍳', 10, 'oeufs fromage|jambon|lardons|champignons|pdt salade?',
    "Bats les œufs avec du sel, du poivre et la ciboulette. Fais revenir la garniture. Verse les œufs et laisse prendre 4 à 5 minutes à feu moyen.",
    "sel, poivre, ciboulette ou persil",
    "8 œufs, 150 g de garniture, une noix de beurre"),
  R('Quiche sans pâte', '🥧', 45, 'oeufs lait farine lardons|jambon|thon|poireaux fromage?',
    "Mélange 4 œufs, 100 g de farine et 50 cl de lait. Ajoute du sel, du poivre et une pincée de muscade. Ajoute la garniture. Cuis 35 minutes au four à 180 °C.",
    "sel, poivre, muscade",
    "4 œufs, 100 g de farine, 50 cl de lait, 200 g de garniture, 80 g de fromage râpé"),
  R('Croque-monsieur', '🥪', 15, 'pain jambon fromage salade?',
    "Tartine le pain d'un peu de moutarde. Garnis-le de jambon et de fromage, puis poivre et ajoute un peu de muscade. Fais dorer 3 minutes de chaque côté à la poêle, ou 10 minutes au four à 200 °C.",
    "poivre, muscade, un peu de moutarde",
    "8 tranches de pain, 4 tranches de jambon, 8 tranches de fromage ou 150 g de râpé"),
  R('Tartines de sardines', '🥪', 10, 'sardines pain tomates|beurre|concombre',
    "Fais griller le pain. Écrase les sardines avec du citron, du poivre et du persil, puis tartine. Ajoute les tomates.",
    "poivre, citron, persil",
    "8 tranches de pain, 2 boîtes de sardines, 2 tomates, un demi-citron"),
  R('Soupe et tartines', '🍲', 10, 'soupe pain|fromage',
    "Réchauffe la soupe 5 à 10 minutes, jusqu'aux premiers bouillons. Goûte, puis ajoute du poivre et des herbes. Sers avec du pain et du fromage.",
    "poivre, herbes au choix",
    "1 litre à 1,2 litre de soupe, 8 tranches de pain, 100 g de fromage"),
  R('Soupe de légumes maison', '🍲', 40, 'pdt carottes|poireaux|navets|courgettes oignon?',
    "Fais revenir l'oignon dans un peu de beurre ou d'huile. Ajoute les légumes en morceaux et couvre d'eau. Ajoute un cube de bouillon et le laurier. Cuis 25 minutes. Retire le laurier, mixe, puis goûte avant de saler et de poivrer.",
    "sel, poivre, bouillon, laurier ou thym",
    "300 g de pommes de terre, 700 g de légumes, 1 oignon, 1 litre d'eau, 1 cube de bouillon"),
  R('Steak haché frites', '🍔', 20, 'hache frites|pdt salade?',
    "Cuis les frites et sale-les à la sortie. Sale et poivre la viande, puis cuis-la à cœur avec un peu d'échalote, environ 5 minutes de chaque côté. Ajoute une salade.",
    "sel, poivre, ail ou échalote",
    "4 steaks hachés, 800 g de frites, 1 salade, 1 échalote"),
  R('Hachis parmentier', '🥘', 65, 'hache pdt lait|beurre oignon? fromage?',
    "Cuis les pommes de terre 20 minutes à l'eau et fais une purée avec du sel, du poivre et de la muscade. Fais revenir l'oignon et l'ail. Ajoute la viande, le thym, du sel et du poivre, et cuis-la 8 à 10 minutes. Mets la viande au fond d'un plat et la purée dessus. Couvre de fromage râpé et fais dorer au four 20 minutes à 200 °C.",
    "sel, poivre, muscade, ail, thym ou persil",
    "1 kg de pommes de terre, 500 g de viande hachée, 15 cl de lait, 30 g de beurre, 1 oignon, 1 gousse d'ail, 80 g de fromage râpé"),
  R('Chili', '🌶️', 35, 'hache haricots saucetomate riz mais?',
    "Fais revenir l'ail et la viande 8 à 10 minutes, jusqu'à ce qu'elle soit bien cuite. Ajoute le cumin, le paprika, le piment, du sel et du poivre. Ajoute les haricots et la sauce tomate. Laisse mijoter 20 minutes. Sers avec le riz.",
    "sel, poivre, ail, cumin, paprika, piment selon ton goût",
    "500 g de viande hachée, 500 g de haricots égouttés, 400 g de sauce tomate, 300 g de riz, 1 gousse d'ail, 2 cuillères à café de cumin, 1 cuillère à café de paprika"),
  R('Couscous rapide', '🍲', 50, 'semoule poischiches carottes|courgettes|navets poulet|saucisses|agneau saucetomate?',
    "Fais dorer la viande avec le ras el hanout, le cumin, du sel et du poivre. Ajoute les légumes et couvre de bouillon. Laisse mijoter environ 30 minutes, jusqu'à ce que la viande soit bien cuite. Ajoute les pois chiches 5 minutes avant la fin. Sers sur la semoule.",
    "sel, poivre, ras el hanout, cumin, bouillon",
    "300 g de semoule, 600 g de viande, 700 g de légumes, 1 boîte de pois chiches, 75 cl de bouillon, 2 cuillères à café de ras el hanout"),
  R('Agneau et semoule', '🍖', 45, `agneau semoule ${LEGUME}`,
    "Assaisonne l'agneau avec du sel, du poivre, du cumin et du ras el hanout. Fais-le dorer avec l'ail. Ajoute les légumes et un peu d'eau, puis laisse mijoter environ 25 minutes, jusqu'à ce que tout soit bien cuit. Sers avec la semoule.",
    "sel, poivre, cumin, ras el hanout, ail",
    "600 g d'agneau en petits morceaux, 300 g de semoule, 600 g de légumes, 2 cuillères à café de ras el hanout, 1 gousse d'ail"),
  R('Saucisses purée', '🌭', 40, 'saucisses pdt lait|beurre',
    "Cuis les pommes de terre 20 minutes dans de l'eau salée. Écrase-les avec le lait ou le beurre, du poivre et de la muscade. Cuis les saucisses à cœur, environ 15 minutes.",
    "sel, poivre, muscade",
    "4 à 8 saucisses selon leur taille, 1 kg de pommes de terre, 15 cl de lait, 40 g de beurre"),
  R('Stoemp aux légumes', '🥔', 45, 'pdt carottes|poireaux|choux|epinards saucisses|lardons|boudins',
    "Cuis les pommes de terre avec les légumes 25 minutes dans de l'eau salée. Écrase-les avec un peu de beurre, du poivre et de la muscade. Sers avec la viande bien cuite.",
    "sel, poivre, muscade",
    "1 kg de pommes de terre, 500 g de légumes, 40 g de beurre, 4 saucisses ou 200 g de lardons"),
  R('Saucisses aux haricots', '🌭', 25, 'saucisses haricots|lentilles saucetomate? oignon?',
    "Cuis les saucisses à cœur, environ 15 minutes. Réchauffe les haricots avec la sauce tomate, l'ail, le thym et le laurier. Poivre, ajoute les saucisses et laisse mijoter 5 minutes. Retire le laurier.",
    "poivre, ail, thym, laurier",
    "4 à 8 saucisses selon leur taille, 800 g de haricots cuits, 300 g de sauce tomate, 1 gousse d'ail"),
  R('Boudin, pommes et purée', '🍎', 45, 'boudins pommes pdt',
    "Cuis les pommes de terre 20 minutes à l'eau et fais une purée avec le lait, le beurre, du sel, du poivre et de la muscade. Poêle les boudins à feu doux, environ 12 minutes, jusqu'à ce qu'ils soient bien chauds à cœur. Poêle les pommes en quartiers avec un peu de beurre et de cannelle.",
    "sel, poivre, muscade, un peu de cannelle",
    "4 boudins, 4 pommes, 1 kg de pommes de terre, 15 cl de lait, 40 g de beurre"),
  R('Brochettes et riz', '🍢', 25, `porc riz|pdt|semoule ${LEGUME}`,
    "Assaisonne les brochettes avec de l'huile, du sel, du poivre, du paprika, de l'ail et des herbes. Cuis-les à cœur, environ 15 minutes à la poêle ou 20 minutes au four à 200 °C. Sers avec le riz et les légumes.",
    "sel, poivre, paprika, ail, herbes de Provence",
    "8 brochettes, 300 g de riz, 600 g de légumes, 2 cuillères à soupe d'huile, 1 cuillère à café de paprika"),
  R('Assiette pita', '🥙', 20, 'pita pain|frites|riz tomates|salade|oignon|choux',
    "Fais sauter la viande à feu vif, environ 10 minutes, jusqu'à ce qu'elle soit bien cuite. Si elle n'est pas déjà épicée, ajoute du cumin, du paprika, du sel et du poivre. Sers avec les crudités et la sauce à l'ail.",
    "sel, poivre, cumin, paprika, sauce à l'ail",
    "600 g de viande de pita, 4 pains ou 800 g de frites, 1 salade, 2 tomates, 1 oignon"),
  R('Poêlée pommes de terre et lardons', '🥔', 40, 'pdt lardons oignon fromage?',
    "Coupe les pommes de terre en petits dés et fais-les dorer environ 20 minutes. Ajoute l'oignon, les lardons, l'ail, le thym et le paprika. Laisse cuire encore 8 minutes. Poivre et goûte avant de saler : les lardons salent déjà.",
    "poivre, ail, thym, paprika",
    "1 kg de pommes de terre, 200 g de lardons, 1 oignon, 1 gousse d'ail, 2 cuillères à soupe d'huile"),
  R('Gratin de pommes de terre', '🥔', 80, 'pdt creme|lait fromage',
    "Coupe 1 kg de pommes de terre en fines tranches. Range-les dans un plat avec du sel, du poivre, de la muscade et un peu d'ail à chaque couche. Couvre avec 50 cl de crème ou de lait. Cuis 40 minutes au four à 180 °C. Ajoute le fromage râpé et remets 20 minutes, jusqu'à ce qu'il soit bien doré.",
    "sel, poivre, muscade, ail",
    "1 kg de pommes de terre, 50 cl de crème ou de lait, 150 g de fromage râpé, 1 gousse d'ail, une pincée de muscade"),
  R('Gratin dauphinois', '🥔', 105, 'pdt creme ail lait?',
    "Frotte le plat avec une gousse d'ail coupée en deux, puis beurre-le. Coupe 1 kg de pommes de terre en fines tranches, sans les rincer après : leur amidon épaissit la crème. Chauffe 40 cl de crème et 20 cl de lait (ou 60 cl de crème) avec le reste de l'ail, du sel, du poivre et de la muscade. Range les pommes de terre dans le plat et verse la crème chaude dessus. Cuis environ 1 h 15 au four à 160 °C, jusqu'à ce qu'un couteau entre tout seul. Laisse reposer 10 minutes. Le vrai dauphinois se fait sans fromage.",
    "sel, poivre, muscade",
    "1 kg de pommes de terre, 40 cl de crème, 20 cl de lait, 2 gousses d'ail, une noix de beurre, une pincée de muscade"),
  R('Gratin de légumes', '🥦', 45, 'choufleur|brocoli|courgettes|poireaux lait farine beurre fromage',
    "Cuis les légumes 10 minutes dans de l'eau salée et égoutte-les bien. Fais une sauce blanche avec 40 g de beurre, 40 g de farine et 50 cl de lait. Ajoute du sel, du poivre et de la muscade. Verse sur les légumes, couvre de fromage râpé et fais dorer au four 20 minutes à 200 °C.",
    "sel, poivre, muscade",
    "1 kg de légumes, 40 g de beurre, 40 g de farine, 50 cl de lait, 120 g de fromage râpé, une pincée de muscade"),
  R('Ratatouille et riz', '🍆', 20, 'ratatouille riz|semoule|pates oeufs?',
    "Réchauffe la ratatouille 10 minutes avec un peu d'ail et des herbes de Provence. Goûte, sale et poivre. Sers avec le riz et un œuf au plat.",
    "sel, poivre, ail, herbes de Provence",
    "800 g de ratatouille, 300 g de riz, 4 œufs"),
  R('Salade de riz au thon', '🥗', 20, 'riz thon mais|tomates|concombre|olives oeufs?',
    "Cuis le riz dans de l'eau salée, refroidis-le vite sous l'eau froide et garde-le au frigo. Ajoute le thon, les légumes et le persil. Mélange avec une vinaigrette et poivre.",
    "sel, poivre, vinaigrette, persil",
    "300 g de riz, 2 boîtes de thon, 400 g de légumes, 4 cuillères à soupe de vinaigrette"),
  R('Salade de pois chiches', '🥗', 10, 'poischiches tomates|concombre|oignon thon|fromage|olives',
    "Rince les pois chiches. Prépare une sauce avec l'huile d'olive, le citron, le cumin, du sel et du poivre. Mélange tout et ajoute le persil.",
    "sel, poivre, cumin, citron, huile d'olive, persil",
    "2 boîtes de pois chiches, 300 g de crudités, 1 boîte de thon ou 150 g de fromage, 3 cuillères à soupe d'huile d'olive, un demi-citron, 1 cuillère à café de cumin"),
  R('Pizza et crudités', '🍕', 15, 'pizza salade|tomates|concombre|carottes',
    "Ajoute un peu d'origan sur la pizza. Cuis-la comme indiqué sur l'emballage. Prépare les crudités avec une vinaigrette.",
    "origan, vinaigrette",
    "2 grandes pizzas, 500 g de crudités, 3 cuillères à soupe de vinaigrette"),
  R('Crêpes', '🥞', 30, 'farine oeufs lait sucre?',
    "Mélange la farine, le sucre et le sel. Ajoute les œufs, puis le lait petit à petit pour éviter les grumeaux, et un peu de vanille. Laisse reposer 30 minutes si tu as le temps. Cuis de fines crêpes dans une poêle chaude et beurrée, environ 1 minute de chaque côté.",
    "une pincée de sel, vanille",
    "250 g de farine, 4 œufs, 50 cl de lait, 2 cuillères à soupe de sucre, une pincée de sel"),
  R('Pain perdu', '🍞', 15, 'pain oeufs lait sucre? beurre?',
    "Bats les œufs avec le lait. Si tu aimes, ajoute un peu de sucre et de cannelle. Trempe chaque tranche 20 à 30 secondes de chaque côté : plus le pain est rassis, plus il peut tremper. Fais dorer à la poêle avec un peu de beurre, 3 minutes de chaque côté. Sers chaud (facultatif : tartine-le de choco ou de confiture, avec un bol de lait ou de chocolat chaud).",
    "cannelle ou vanille, si tu aimes",
    "8 tranches de pain, 3 œufs, 30 cl de lait, 1 cuillère à soupe de sucre (facultatif), une pincée de cannelle (facultatif), 20 g de beurre"),
  R('Gâteau au yaourt', '🍰', 50, 'yaourt farine sucre oeufs huile levure',
    "Garde le pot de yaourt pour mesurer. Mélange 1 yaourt, 2 pots de sucre, 3 pots de farine, 3 œufs et un demi-pot d'huile. Ajoute un sachet de levure, une pincée de sel et la vanille. Cuis 35 minutes au four à 180 °C.",
    "vanille ou zeste de citron, une pincée de sel",
    "1 yaourt, 2 pots de sucre, 3 pots de farine, 3 œufs, un demi-pot d'huile, 1 sachet de levure"),
  R('Compote de pommes maison', '🍎', 25, 'pommes sucre?',
    "Épluche les pommes et coupe-les en morceaux. Mets-les dans une casserole avec l'eau et la cannelle. Cuis 20 minutes à feu doux, à couvert, en remuant de temps en temps. Écrase ou mixe. Goûte, puis ajoute du sucre petit à petit si les pommes sont acides.",
    "cannelle ou vanille",
    "1 kg de pommes, 10 cl d'eau, 1 à 2 cuillères à soupe de sucre (facultatif), une demi-cuillère à café de cannelle (facultatif)"),
  R('Pommes au four', '🍎', 35, 'pommes sucre|beurre',
    "Retire le cœur des pommes. Mets un peu de sucre ou de beurre au milieu, et de la cannelle si tu aimes. Verse un fond d'eau dans le plat. Cuis 30 minutes au four à 180 °C.",
    "cannelle, si tu aimes",
    "4 pommes, 4 cuillères à café de sucre ou 20 g de beurre, une pincée de cannelle (facultatif)")
];
const DOUCEURS = ['crepes', 'pain-perdu', 'gateau-au-yaourt', 'compote-de-pommes-maison', 'pommes-au-four'];
export const estDouceur = r => DOUCEURS.includes(r.id);
// Types de repas : nom affiché et recettes concernées. Les desserts ne sont pas proposés comme repas.
export const GENRES = {
  '': ['Tout', r => !estDouceur(r)],
  vite: ['Vite fait', r => !estDouceur(r) && r.temps <= 20],
  four: ['Au four ou mijoté', r => !estDouceur(r) && /\bfour\b|mijot|gratin|stoemp|hachis/i.test(`${r.nom} ${r.etapes}`)],
  leger: ['Salades et soupes', r => /salade de|soupe|tartine|omelette|ratatouille/i.test(r.nom)],
  douceur: ['Goûter et dessert', estDouceur],
  perso: ['Mes repas', r => !!r.perso]
};

const VIANDES = ['jambon', 'lardons', 'poulet', 'hache', 'saucisses', 'boudins', 'agneau', 'porc', 'pita', 'bolo', 'panes'];
const GROUPES = {
  feculent: ['pates', 'nouilles', 'riz', 'semoule', 'pdt', 'frites', 'croquettes', 'pain', 'farine', 'pizza'],
  proteine: [...VIANDES, 'poisson', 'poissonpane', 'thon', 'sardines', 'fruitsdemer', 'oeufs', 'lentilles', 'poischiches'],
  legume: [...LEGUME.split('|'), 'tomates', 'saucetomate', 'concombre', 'salade', 'mais', 'haricots', 'aubergine', 'soupe', 'oignon'],
  fruit: ['compote', 'pommes', 'bananes']
};
const A_COTE = ['harverts', 'haricots', 'compote', 'mais', 'carottes', 'brocoli', 'epinards', 'choufleur', 'courgettes', 'tomates', 'concombre', 'pommes', 'bananes'];

// Ce qu'on peut cocher pour un enfant difficile : « ça passe » ou non.
export const ALIMENTS = [
  ['Féculents', { frites: 'Frites', croquettes: 'Croquettes', pates: 'Pâtes', nouilles: 'Nouilles', riz: 'Riz', semoule: 'Semoule', pain: 'Pain', pdt: 'Pommes de terre et purée' }],
  ['Viandes, poissons, œufs', { hache: 'Viande hachée', bolo: 'Sauce bolo', poulet: 'Poulet', panes: 'Nuggets, cordons bleus', saucisses: 'Saucisses', jambon: 'Jambon', lardons: 'Lardons', porc: 'Brochettes, porc', pita: 'Viande de pita', boudins: 'Boudin', agneau: 'Agneau', poissonpane: 'Poisson pané', poisson: 'Poisson', thon: 'Thon', sardines: 'Sardines', fruitsdemer: 'Fruits de mer', oeufs: 'Œufs' }],
  ['Légumes et fruits', { harverts: 'Haricots verts', haricots: 'Haricots blancs ou rouges', mais: 'Maïs', carottes: 'Carottes', brocoli: 'Brocoli', epinards: 'Épinards', choufleur: 'Chou-fleur', courgettes: 'Courgettes', tomates: 'Tomates', concombre: 'Concombre', salade: 'Salade', poischiches: 'Pois chiches', lentilles: 'Lentilles', poireaux: 'Poireaux', navets: 'Navets', choux: 'Choux', champignons: 'Champignons', poivron: 'Poivron', oignon: 'Oignons', ratatouille: 'Ratatouille', soupe: 'Soupe', olives: 'Olives', compote: 'Compote', pommes: 'Pommes', bananes: 'Bananes' }],
  ['Le reste', { saucetomate: 'Sauce tomate', fromage: 'Fromage', creme: 'Crème', pizza: 'Pizza' }]
];
const CHOIX = Object.assign({}, ...ALIMENTS.map(([, o]) => o));
export const PASSE_DEPART = ['frites', 'croquettes', 'pates', 'nouilles', 'riz', 'pain', 'hache', 'bolo', 'poulet', 'panes', 'saucisses', 'jambon', 'lardons', 'poissonpane', 'oeufs', 'harverts', 'haricots', 'compote', 'pommes', 'bananes', 'saucetomate', 'fromage', 'creme', 'pizza'];

const convient = (p, cle) => { const n = norm(p.nom); return ING[cle][1].test(n) && (cle === 'soupe' ? !/bouillon/.test(n) : !PLAT_FAIT.test(n)); };
const defaut = (p, cle) => {
  const n = ING[cle]?.[2] ?? 1;
  const v = n === 0 ? 0 : p.unite === 'g' ? 300 : p.unite === 'kg' || /^paquets?$/.test(p.unite) ? .5 : n;
  return Math.min(v, p.q ?? v);
};

// État de chaque ingrédient : 'ok' (il y en a), 'compter' (quantité inconnue) ou 'manque'.
export function analyser(recette, produits, passe = null) {
  const lignes = recette.ing.map(x => {
    const facultatif = x.endsWith('?'), cache = x.endsWith('*'), brutes = x.replace(/[?*]$/, '').split('|'), tousLegumes = x === LEGUME;
    let cles = brutes, refuse = false;
    if (passe && !recette.perso && !cache) {
      // À l'enfant difficile, on sert un légume ou un fruit qu'il accepte à la place du légume prévu.
      cles = (tousLegumes ? A_COTE : brutes).filter(c => passe.includes(c) || !(c in CHOIX) || (c === 'pdt' && brutes.includes('frites') && passe.includes('frites')));
      if (!cles.length) { refuse = true; cles = brutes; }
    }
    let nom, candidats;
    if (recette.perso) { const r = chercher(x, produits); nom = x; candidats = (r.sur ? [r.sur] : r.choix).map(p => ({ p, cle: null })); }
    else { nom = tousLegumes ? (passe ? cles.slice(0, 3).map(c => ING[c][0]).join(' ou ') : 'un légume') : cles.slice(0, 3).map(c => ING[c][0]).join(' ou '); candidats = cles.flatMap(c => produits.filter(p => convient(p, c)).map(p => ({ p, cle: c }))); }
    if (!recette.perso && cles.includes('fromage')) candidats.sort((a, b) => /rape|gruyere|emmental|parmesan/.test(norm(b.p.nom)) - /rape|gruyere|emmental|parmesan/.test(norm(a.p.nom)));
    const la = candidats.find(c => c.p.q > 0), inconnu = candidats.find(c => c.p.q == null), c = la || inconnu || candidats[0];
    return { nom, facultatif, refuse, cache, cle: c?.cle || cles[0], cles, etat: la ? 'ok' : inconnu ? 'compter' : 'manque', produit: c?.p || null, q: la && !facultatif ? defaut(la.p, la.cle) : 0,
      aAcheter: recette.perso ? x : tousLegumes && !passe ? 'Légumes surgelés' : ING[cles[0]][0] };
  }).filter(l => !(l.refuse && l.facultatif));
  const utiles = lignes.filter(l => !l.facultatif);
  return { recette, lignes, refuse: utiles.some(l => l.refuse), viande: utiles.some(l => VIANDES.includes(l.cle)), manquent: utiles.filter(l => l.etat === 'manque').length, inconnus: utiles.filter(l => l.etat === 'compter').length, total: utiles.length, presents: lignes.filter(l => l.etat === 'ok').length };
}

// « numero » est le numéro du jour : il fait tourner les groupes de trois, pour que les idées changent chaque matin.
// Idées triées : d'abord ce qui est faisable. enfant = { passe: [...], viande: true } pour un enfant difficile.
export function proposer(recettes, produits, enfant = null, numero = 0) {
  const l = recettes.map(r => analyser(r, produits, enfant?.passe)).filter(a => !enfant || (!a.refuse && (!enfant.viande || a.viande || a.recette.perso || estDouceur(a.recette))));
  l.sort((a, b) => a.manquent - b.manquent || a.inconnus - b.inconnus || b.presents - a.presents || (a.recette.temps || 99) - (b.recette.temps || 99));
  // On évite trois idées de suite avec la même viande ou le même féculent.
  const trios = [], cleDe = (a, g) => a.lignes.find(x => GROUPES[g].includes(x.cle))?.cle;
  while (l.length) {
    const trio = [l.shift()];
    while (trio.length < 3 && l.length) {
      const autre = f => l.findIndex(a => a.manquent <= trio[0].manquent + 1 && f(a));
      const p = a => trio.every(t => cleDe(t, 'proteine') !== cleDe(a, 'proteine')), f = a => trio.every(t => cleDe(t, 'feculent') !== cleDe(a, 'feculent'));
      let k = autre(a => p(a) && f(a)); if (k < 0) k = autre(p); trio.push(l.splice(Math.max(0, k), 1)[0]);
    }
    trios.push(trio);
  }
  // On ne mélange pas : les repas faisables tournent entre eux, ceux qui demandent des achats restent après.
  const niveau = t => t[0].manquent * 2 + (t[0].inconnus ? 1 : 0);
  return [...new Set(trios.map(niveau))].flatMap(n => { const g = trios.filter(t => niveau(t) === n), k = numero % g.length; return [...g.slice(k), ...g.slice(0, k)]; }).flat();
}

// Ce que contient le repas, et de quoi le compléter avec le stock s'il manque un légume ou un fruit.
export function equilibre(a, produits, passe = null) {
  const a_ = g => a.lignes.some(l => l.etat !== 'manque' && GROUPES[g].includes(l.cle)) || a.lignes.some(l => !l.facultatif && GROUPES[g].includes(l.cle));
  const contient = [['feculent', 'féculent'], ['proteine', 'protéines'], ['legume', 'légumes'], ['fruit', 'fruit']].filter(([g]) => a_(g)).map(([, n]) => n);
  if (a_('legume') || a_('fruit') || a.recette.perso || estDouceur(a.recette)) return { contient, ajout: null };
  const ok = A_COTE.filter(c => !passe || passe.includes(c));
  const p = ok.map(c => produits.find(x => x.q > 0 && convient(x, c))).find(Boolean);
  return { contient, ajout: p ? p.nom : ok.length ? ING[ok[0]][0] : null };
}
