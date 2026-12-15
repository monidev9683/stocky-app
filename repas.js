// Idées de repas selon le stock. Aucun appel à un service : une liste de recettes et des comparaisons de noms.
import { norm, chercher } from './parser.js';

// clé: [nom affiché, noms de produits qui conviennent, quantité utilisée par défaut]
const PLAT_FAIT = /crepe|cake|croustillon|lumpia|^soupe|bouillon|epices?\b|en poudre|\bchips\b/;
const ING = {
  pates: ['pâtes', /^(pates|spaghetti|penne|pastine|macaroni|coquillettes|tagliatelles?|fusilli|farfalle)\b/], nouilles: ['nouilles', /nouilles/], riz: ['riz', /^riz\b/], semoule: ['semoule', /semoule|couscous/],
  pdt: ['pommes de terre', /^(pommes? de terre|patates?\b(?! douce))/], frites: ['frites', /frites/], croquettes: ['croquettes', /^croquettes?\b(?!.*(chat|chien))/], compote: ['compote', /compote/], pain: ['pain', /^(pain|baguette)\b/], farine: ['farine', /^farine/, 0], sucre: ['sucre', /^sucre/, 0],
  oeufs: ['œufs', /^oeufs?\b/, 4], lait: ['lait', /^lait\b/, .5], beurre: ['beurre', /^beurre$|^beurre (doux|sale|demi)/, 0], creme: ['crème', /^creme (fraiche|liquide|epaisse|entiere|legere)/], yaourt: ['yaourts', /^yaourts?\b/],
  fromage: ['fromage', /^(fromage(?! (blanc|fines))|gruyere|emmental|gouda|comte|mozzarella|parmesan|cheddar|tranches de fromage)/, 0],
  jambon: ['jambon', /^jambon/], lardons: ['lardons', /^(lardons?|bacon)/], poulet: ['poulet', /^(?!nugget|batonnet).*poulet(?!.*pane)/], hache: ['viande hachée', /^hache|viande hachee|steaks? hache/], saucisses: ['saucisses', /^(saucisses?|merguez|chipolatas?)\b(?!.*aperitif)/, 2],
  boudins: ['boudins', /^boudins?/, 2], agneau: ['agneau', /agneau/, 2], porc: ['porc', /brochettes? de porc|cotes? de porc|filet de porc|roti de porc/, 2], pita: ['viande de pita', /pita|kebab/], bolo: ['sauce bolo', /bolo/],
  panes: ['nuggets ou cordons bleus', /nuggets|cordons? bleus?|poulet.*panes?/, 4], poisson: ['poisson', /^(poisson(?! pane)|filets? de (colin|cabillaud|poisson|saumon)|pave|colin(?!.*pane)|cabillaud|saumon|truite)/, 2],
  poissonpane: ['poisson pané', /poisson pane|colin.*panes?|fish stick/, 4], thon: ['thon', /^thon/], sardines: ['sardines', /^(sardines?|filets? de maquereaux?)/], fruitsdemer: ['fruits de mer', /fruits de mer|crevettes|scampis?/],
  saucetomate: ['sauce tomate', /^(sauce tomate|concentre de tomate|tomates? (et oignons|pelees?|concassees?)|coulis|pulpe)/], tomates: ['tomates', /^tomates?(?! (et oignons|pelees?|concassees?))\b/, 2], oignon: ['oignons', /^(oignons?|echalotes?)\b/],
  carottes: ['carottes', /^carottes?/, 2], courgettes: ['courgettes', /^courgettes?/], poireaux: ['poireaux', /^poireaux?/], navets: ['navets', /^navets?/], brocoli: ['brocoli', /^brocolis?/], choufleur: ['chou-fleur', /^chou.?fleur/], choux: ['choux', /^chou(x)? (de|rouge|blanc|vert)/],
  harverts: ['haricots verts', /haricots? verts?/], epinards: ['épinards', /^epinards?/], surgeles: ['légumes surgelés', /legumes surgeles/], poivron: ['poivron', /^poivrons?/], aubergine: ['aubergine', /^aubergines?/], champignons: ['champignons', /champignon/],
  concombre: ['concombre', /^concombres?/], salade: ['salade', /^(salade|laitue|roquette|mache)/], mais: ['maïs', /^mais\b/], haricots: ['haricots en boîte', /^haricots?$|haricots? (blancs?|rouges?)|flageolets?/], poischiches: ['pois chiches', /pois chiches?/], lentilles: ['lentilles', /^lentilles?/],
  olives: ['olives', /^olives?/], ratatouille: ['ratatouille', /^ratatouille/], soupe: ['soupe', /^soupe/], pizza: ['pizza', /^pizzas?/], pommes: ['pommes', /^pommes?\b(?! de terre)/, 2], bananes: ['bananes', /^bananes?/, 2]
};
const LEGUME = 'brocoli|harverts|carottes|courgettes|choufleur|epinards|surgeles|poireaux|choux|poivron|champignons|navets|ratatouille';
ING.legume = ['un légume', null];

// « a|b » : l'un ou l'autre. « ? » à la fin : facultatif. « * » à la fin : mixé dans la sauce, donc invisible.
const R = (nom, dessin, temps, ing, etapes) => ({ id: norm(nom).replace(/[^a-z0-9]+/g, '-'), nom, dessin, temps, ing: ing.split(' '), etapes });
export const RECETTES = [
  R('Pâtes bolo aux légumes cachés', '🍝', 35, 'pates hache|bolo saucetomate carottes|courgettes|surgeles|poivron* fromage?', 'Cuis les légumes jusqu\'à ce qu\'ils soient tendres. Mixe-les avec la sauce tomate pour qu\'elle soit bien lisse. Cuis bien la viande, ajoute la sauce et sers sur les pâtes.'),
  R('Pâtes jambon, sauce au fromage et légumes cachés', '🧀', 25, 'pates jambon|lardons fromage lait|creme choufleur|courgettes|surgeles*', 'Cuis les légumes et mixe-les avec le lait et le fromage. Verse sur les pâtes et ajoute le jambon en petits morceaux.'),
  R('Riz, poulet et sauce douce aux légumes cachés', '🍛', 35, 'riz poulet saucetomate carottes|courgettes|poivron|surgeles*', 'Cuis bien le poulet en petits morceaux. Mixe les légumes cuits avec la sauce tomate. Mélange et sers avec le riz.'),
  R('Pain pizza maison', '🍕', 20, 'pain saucetomate jambon|poulet|hache|thon fromage carottes|courgettes|poivron?', 'Tartine le pain de sauce tomate. Ajoute la viande déjà cuite et le fromage. Passe au four 10 minutes. Tu peux mixer un légume cuit dans la sauce.'),
  R('Burger maison', '🍔', 25, 'pain hache fromage? frites|croquettes haricots|harverts|mais|compote?', 'Cuis la viande hachée à cœur. Monte le burger avec le pain et le fromage. Sers avec les frites.'),
  R('Saucisses, croquettes et haricots', '🌭', 25, 'saucisses croquettes|frites haricots|harverts', 'Cuis les saucisses à cœur. Cuis les croquettes au four ou à l\'air fryer. Réchauffe les haricots.'),
  R('Boulettes, frites et haricots', '🍖', 35, 'hache frites|croquettes haricots|harverts|mais saucetomate?', 'Forme de petites boulettes. Cuis-les à la poêle ou au four, bien à cœur. Sers avec les frites et les haricots.'),
  R('Nuggets et croquettes', '🍗', 20, 'panes croquettes|frites compote|pommes|haricots|harverts', 'Cuis les nuggets et les croquettes comme indiqué sur l\'emballage. Sers la compote à côté ou en dessert.'),
  R('Crêpes jambon fromage', '🥞', 30, 'farine oeufs lait jambon fromage compote|pommes?', 'Fais des crêpes. Garnis-les de jambon et de fromage, plie-les et réchauffe-les à la poêle.'),
  R('Pâtes sauce bolo', '🍝', 15, 'pates bolo fromage?', 'Cuis les pâtes. Réchauffe la sauce à petits bouillons. Mélange et ajoute du fromage râpé.'),
  R('Pâtes bolognaise', '🍝', 30, 'pates hache saucetomate oignon? fromage?', "Fais revenir l'oignon, puis la viande jusqu'à ce qu'elle soit bien cuite. Ajoute la sauce tomate et laisse mijoter 15 minutes. Sers sur les pâtes."),
  R('Pâtes au thon', '🍝', 15, 'pates thon saucetomate|creme oignon? olives?', 'Cuis les pâtes. Chauffe la sauce avec le thon émietté. Mélange le tout.'),
  R('Pâtes aux lardons', '🍝', 20, 'pates lardons|jambon creme|oeufs fromage?', 'Cuis les pâtes. Fais dorer les lardons. Hors du feu, ajoute la crème ou les œufs battus, puis les pâtes bien chaudes.'),
  R('Pâtes au poisson et à la crème', '🍝', 20, 'pates poisson creme', "Cuis le poisson à la poêle, émiette-le et ajoute la crème. Mélange avec les pâtes."),
  R('Nouilles sautées', '🍜', 20, `nouilles poulet|oeufs|porc ${LEGUME} oignon?`, 'Cuis les nouilles. Fais sauter les légumes et la viande bien cuite, ou les œufs. Ajoute les nouilles et une sauce salée.'),
  R('Riz sauté aux œufs', '🍳', 20, `riz oeufs ${LEGUME} oignon?`, 'Cuis le riz. Fais sauter les légumes, pousse-les sur le côté et brouille les œufs. Ajoute le riz et mélange.'),
  R('Riz au poulet', '🍛', 30, `riz poulet ${LEGUME} creme?`, "Coupe le poulet et cuis-le jusqu'au cœur. Ajoute les légumes, puis un peu de crème ou de bouillon. Sers avec le riz."),
  R('Poulet, pommes de terre et légumes', '🍗', 45, `poulet pdt ${LEGUME}`, 'Mets le poulet et les pommes de terre au four à 200 °C, environ 40 minutes. Vérifie que le poulet est cuit au cœur. Cuis les légumes à part.'),
  R('Poisson, riz et légumes', '🐟', 25, `poisson riz|pdt ${LEGUME}`, 'Cuis le riz et les légumes. Poêle le poisson quelques minutes de chaque côté.'),
  R('Poisson pané et légumes', '🐟', 25, `poissonpane pdt|riz|frites|croquettes ${LEGUME}`, "Cuis le poisson pané comme indiqué sur l'emballage. Sers avec les légumes."),
  R('Nuggets ou cordons bleus', '🍗', 25, `panes frites|croquettes|pdt|riz ${LEGUME}`, "Cuis la viande panée comme indiqué sur l'emballage. Ajoute des légumes à côté."),
  R('Riz aux fruits de mer', '🦐', 25, 'riz fruitsdemer creme|saucetomate oignon?', "Fais revenir l'oignon, ajoute les fruits de mer, puis la sauce. Sers avec le riz."),
  R('Omelette garnie', '🍳', 10, 'oeufs fromage|jambon|lardons|champignons|pdt salade?', "Bats les œufs. Fais revenir la garniture, verse les œufs et laisse prendre."),
  R('Quiche sans pâte', '🥧', 45, 'oeufs lait farine lardons|jambon|thon|poireaux fromage?', 'Mélange 4 œufs, 100 g de farine et 50 cl de lait. Ajoute la garniture. Cuis 35 minutes à 180 °C.'),
  R('Croque-monsieur', '🥪', 15, 'pain jambon fromage salade?', 'Garnis le pain de jambon et de fromage. Fais dorer à la poêle ou au four.'),
  R('Tartines de sardines', '🥪', 10, 'sardines pain tomates|beurre|concombre', 'Fais griller le pain. Écrase les sardines et tartine. Ajoute les tomates.'),
  R('Soupe et tartines', '🍲', 10, 'soupe pain|fromage', 'Réchauffe bien la soupe. Sers avec du pain et du fromage.'),
  R('Soupe de légumes maison', '🍲', 40, 'pdt carottes|poireaux|navets|courgettes oignon?', "Coupe tout en morceaux et couvre d'eau. Cuis 25 minutes, puis mixe."),
  R('Steak haché frites', '🍔', 20, 'hache frites|pdt salade?', 'Cuis les frites. Cuis la viande hachée à cœur. Ajoute une salade.'),
  R('Hachis parmentier', '🥘', 50, 'hache pdt lait|beurre oignon? fromage?', "Fais une purée. Cuis bien la viande avec l'oignon. Mets la viande au fond d'un plat, la purée dessus, et fais dorer au four."),
  R('Chili', '🌶️', 35, 'hache haricots saucetomate riz mais?', 'Cuis bien la viande. Ajoute les haricots, la sauce tomate et du cumin. Laisse mijoter 20 minutes. Sers avec le riz.'),
  R('Couscous rapide', '🍲', 40, 'semoule poischiches carottes|courgettes|navets poulet|saucisses|agneau saucetomate?', "Cuis bien la viande, puis les légumes dans un bouillon. Ajoute les pois chiches. Sers sur la semoule."),
  R('Agneau et semoule', '🍖', 35, `agneau semoule ${LEGUME}`, "Fais dorer l'agneau et cuis-le avec les légumes et des épices. Sers avec la semoule."),
  R('Saucisses purée', '🌭', 35, 'saucisses pdt lait|beurre', 'Cuis les pommes de terre et écrase-les avec le lait ou le beurre. Cuis les saucisses à cœur.'),
  R('Stoemp aux légumes', '🥔', 40, 'pdt carottes|poireaux|choux|epinards saucisses|lardons|boudins', 'Cuis les pommes de terre avec les légumes et écrase-les. Sers avec la viande bien cuite.'),
  R('Saucisses aux haricots', '🌭', 25, 'saucisses haricots|lentilles saucetomate? oignon?', 'Cuis les saucisses à cœur. Réchauffe les haricots avec la sauce tomate et ajoute les saucisses.'),
  R('Boudin, pommes et purée', '🍎', 35, 'boudins pommes pdt', 'Fais une purée. Poêle les boudins, puis les pommes en quartiers.'),
  R('Brochettes et riz', '🍢', 25, `porc riz|pdt|semoule ${LEGUME}`, 'Cuis bien les brochettes au four ou à la poêle. Sers avec le riz et les légumes.'),
  R('Assiette pita', '🥙', 20, 'pita pain|frites|riz tomates|salade|oignon|choux', 'Fais sauter la viande à feu vif, bien cuite. Sers avec les crudités.'),
  R('Poêlée pommes de terre et lardons', '🥔', 30, 'pdt lardons oignon fromage?', "Coupe les pommes de terre en petits dés et fais-les dorer. Ajoute l'oignon et les lardons."),
  R('Gratin de pommes de terre', '🥔', 70, 'pdt creme|lait fromage?', 'Coupe les pommes de terre en fines tranches. Couvre de crème ou de lait. Cuis 1 heure à 180 °C.'),
  R('Gratin de légumes', '🥦', 45, 'choufleur|brocoli|courgettes|poireaux lait farine fromage', 'Cuis les légumes. Fais une sauce blanche avec beurre, farine et lait. Couvre de fromage et fais dorer au four.'),
  R('Ratatouille et riz', '🍆', 20, 'ratatouille riz|semoule|pates oeufs?', 'Réchauffe la ratatouille. Sers avec le riz et un œuf au plat.'),
  R('Salade de riz au thon', '🥗', 20, 'riz thon mais|tomates|concombre|olives oeufs?', 'Cuis le riz et laisse-le refroidir au frigo. Ajoute le thon, les légumes et une vinaigrette.'),
  R('Salade de pois chiches', '🥗', 10, 'poischiches tomates|concombre|oignon thon|fromage|olives', 'Rince les pois chiches. Mélange tout avec une vinaigrette.'),
  R('Pizza et crudités', '🍕', 15, 'pizza salade|tomates|concombre|carottes', "Cuis la pizza comme indiqué sur l'emballage. Prépare les crudités."),
  R('Crêpes', '🥞', 30, 'farine oeufs lait sucre?', 'Mélange 250 g de farine, 4 œufs et 50 cl de lait. Cuis de fines crêpes dans une poêle chaude.'),
  R('Pain perdu', '🍞', 15, 'pain oeufs lait sucre?', 'Trempe le pain dans les œufs battus avec le lait. Fais dorer à la poêle.'),
  R('Gâteau au yaourt', '🍰', 50, 'yaourt farine sucre oeufs', 'Garde le pot de yaourt pour mesurer : 1 yaourt, 2 pots de sucre, 3 pots de farine, 3 œufs, un demi-pot d\'huile et de la levure. Cuis 35 minutes à 180 °C.'),
  R('Compote de pommes maison', '🍎', 25, 'pommes sucre?', 'Coupe les pommes en morceaux. Cuis-les 20 minutes avec un fond d\'eau, puis écrase ou mixe.'),
  R('Pommes au four', '🍎', 35, 'pommes sucre|beurre', 'Retire le cœur des pommes. Ajoute un peu de sucre ou de beurre. Cuis 30 minutes à 180 °C.')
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

// Idées triées : d'abord ce qui est faisable. enfant = { passe: [...], viande: true } pour un enfant difficile.
export function proposer(recettes, produits, enfant = null) {
  const l = recettes.map(r => analyser(r, produits, enfant?.passe)).filter(a => !enfant || (!a.refuse && (!enfant.viande || a.viande || a.recette.perso || estDouceur(a.recette))));
  l.sort((a, b) => a.manquent - b.manquent || a.inconnus - b.inconnus || b.presents - a.presents || (a.recette.temps || 99) - (b.recette.temps || 99));
  // On évite trois idées de suite avec la même viande ou le même féculent.
  const sortie = [], cleDe = (a, g) => a.lignes.find(x => GROUPES[g].includes(x.cle))?.cle;
  while (l.length) {
    const trio = [l.shift()];
    while (trio.length < 3 && l.length) {
      const autre = f => l.findIndex(a => a.manquent <= trio[0].manquent + 1 && f(a));
      const p = a => trio.every(t => cleDe(t, 'proteine') !== cleDe(a, 'proteine')), f = a => trio.every(t => cleDe(t, 'feculent') !== cleDe(a, 'feculent'));
      let k = autre(a => p(a) && f(a)); if (k < 0) k = autre(p); trio.push(l.splice(Math.max(0, k), 1)[0]);
    }
    sortie.push(...trio);
  }
  return sortie;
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
