// Idées de repas selon le stock. Aucun appel à un service : une liste de recettes et des comparaisons de noms.
import { norm, chercher } from './parser.js';

// clé: [nom affiché, noms de produits qui conviennent, quantité utilisée par défaut]
const PLAT_FAIT = /crepe|cake|croustillon|lumpia|^soupe|bouillon|epices?\b|en poudre|\bchips\b/;
const ING = {
  pates: ['pâtes', /^(pates|spaghetti|penne|pastine|macaroni|coquillettes|tagliatelles?|fusilli|farfalle|ditalini|kritharaki|orzo|pastina|petites pates|mini rigatoni|rigatoni)\b/], nouilles: ['nouilles', /nouilles/], riz: ['riz', /^riz\b/], semoule: ['semoule', /semoule|couscous/],
  pdt: ['pommes de terre', /^(pommes? de terre|patates?\b(?! douce))/], frites: ['frites', /frites/], croquettes: ['croquettes', /^croquettes?\b(?!.*(chat|chien))/], compote: ['compote', /compote/], pain: ['pain', /^(pain|baguette)\b/], farine: ['farine', /^farine/, 0], sucre: ['sucre', /^sucre/, 0], huile: ['huile', /^huile/, 0], levure: ['levure', /^(levure|poudre a lever|baking)/, 0],
  oeufs: ['œufs', /^oeufs?\b/, 4], lait: ['lait', /^lait\b/, .5], beurre: ['beurre', /^beurre$|^beurre (doux|sale|demi)/, 0], creme: ['crème', /^creme (fraiche|liquide|epaisse|entiere|legere)/], yaourt: ['yaourts', /^yaourts?\b/],
  fromage: ['fromage', /^(fromage(?! (blanc|fines))|raclette|restes? de raclette|gruyere|emmental|gouda|comte|mozzarella|parmesan|cheddar|tranches de fromage)/, 0],
  jambon: ['jambon', /^jambon/], lardons: ['lardons', /^(lardons?|bacon)/], poulet: ['poulet', /^(?!nugget|batonnet|cordon|jambon).*(poulet|dinde)(?!.*pane)/], hache: ['viande hachée', /^hache|viande hachee|steaks? hache/], saucisses: ['saucisses', /^(saucisses?|merguez|chipolatas?)\b(?!.*aperitif)/, 2],
  boudins: ['boudins', /^boudins?/, 2], agneau: ['agneau', /agneau/, 2], porc: ['porc', /brochettes? de porc|cotes? de porc|filet de porc|roti de porc/, 2], pita: ['viande de pita', /pita|kebab|gyros/], bolo: ['sauce bolo', /bolo/],
  panes: ['nuggets ou cordons bleus', /nuggets|cordons? bleus?|poulet.*panes?/, 4], poisson: ['poisson', /^(poisson(?! pane)|filets? de (colin|cabillaud|poisson|saumon)|pave|colin(?!.*pane)|cabillaud|saumon|truite|limande)/, 2],
  poissonpane: ['poisson pané', /poisson pane|colin.*panes?|fish stick/, 4], thon: ['thon', /^thon/], sardines: ['sardines', /^(sardines?|pilchards?|filets? de (sardines?|maquereaux?))/], fromageblanc: ['fromage blanc', /^(fromage (blanc|frais)|skyr)/], fruitsdemer: ['fruits de mer', /fruits de mer|crevettes|scampis?/],
  saucetomate: ['sauce tomate', /^(sauce tomate|concentre de tomate|tomates? (et oignons|pelees?|concassees?)|coulis|pulpe)/], tomates: ['tomates', /^tomates?(?! (et oignons|pelees?|concassees?))\b/, 2], oignon: ['oignons', /^(oignons?|echalotes?)\b/], ail: ['ail', /^(ail|gousses? d.?ail|tetes? d.?ail)\b/, 0],
  echalote: ['échalotes', /^echalotes?\b/],
  carottes: ['carottes', /^carottes?/, 2], courgettes: ['courgettes', /^courgettes?/], poireaux: ['poireaux', /^poireaux?/], navets: ['navets', /^navets?/], brocoli: ['brocoli', /^brocolis?/], choufleur: ['chou-fleur', /^chou.?fleur/], choux: ['choux', /^chou(x)? (de|rouge|blanc|vert)/],
  harverts: ['haricots verts', /haricots? verts?/], epinards: ['épinards', /^epinards?/], surgeles: ['légumes surgelés', /legumes surgeles/], poivron: ['poivron', /^poivrons?/], aubergine: ['aubergine', /^aubergines?/], champignons: ['champignons', /champignon/],
  concombre: ['concombre', /^concombres?/], potiron: ['potiron', /^(potirons?|potimarrons?|butternut|courges?)\b/], asperges: ['asperges', /^asperges?/], petitspois: ['petits pois', /petits? pois/],
  salade: ['salade', /^(salade|laitue|roquette|mache)/], mais: ['maïs', /^mais\b/], haricots: ['haricots en boîte', /^haricots?$|haricots? (blancs?|rouges?)|flageolets?/], poischiches: ['pois chiches', /pois chiches?/], lentilles: ['lentilles', /^lentilles?/],
  olives: ['olives', /^olives?/], ratatouille: ['ratatouille', /^ratatouille/], soupe: ['soupe', /^soupe/], pizza: ['pizza', /^pizzas?/], pommes: ['pommes', /^pommes?\b(?! de terre)/, 2], bananes: ['bananes', /^bananes?/, 2], citron: ['citron', /^citrons?\b/],
  rizrond: ['riz à risotto', /^riz\b.*(risotto|arborio|carnaroli|rond)|^(arborio|carnaroli)/], parmesan: ['parmesan', /^(parmesan|grana|pecorino)/, 0], mozzarella: ['mozzarella', /^mozzarella/],
  saumon: ['saumon', /saumon/], cerises: ['cerises au sirop', /^(bocal de )?cerises?\b/], poires: ['poires', /^poires?\b/, 2], fruits: ['fruits', /^(peches?|nectarines?|abricots?|prunes?|framboises?|myrtilles?|mures|fraises?|ananas|fruits (des bois|rouges|au sirop))\b/], chocolat: ['chocolat noir', /^(tablettes? de )?chocolat\b(?!.*(poudre|chaud|lait a boire|boisson|glace))/], saintjacques: ['noix de Saint-Jacques', /saint.?jacques/, 6], chorizo: ['chorizo', /^chorizo/], crevettes: ['crevettes', /crevettes|scampis?/], bouillon: ['bouillon', /bouillon/, 0], bouillonpoule: ['cubes de bouillon de poule', /bouillon(?!.*(legumes|boeuf|poisson))/, 0], kiri: ['portions de Kiri', /kiri|vache qui rit|maredsous|fromages? fondus?/, 2]
};
const LEGUME = 'brocoli|harverts|carottes|courgettes|choufleur|epinards|surgeles|poireaux|choux|poivron|champignons|navets|ratatouille';
ING.legume = ['un légume', null];
// Produits précis : si l'enfant accepte le riz, il accepte aussi le riz à risotto.
const COMME = { rizrond: 'riz', parmesan: 'fromage', mozzarella: 'fromage', saumon: 'poisson', crevettes: 'fruitsdemer', saintjacques: 'fruitsdemer', chorizo: 'saucisses' };

// Quantités : pour 4 personnes. Elles sont écrites pour la lecture, le stock ne les calcule pas.
// « a|b » : l'un ou l'autre. « ? » à la fin : facultatif. « * » à la fin : mixé dans la sauce, donc invisible.
const R = (nom, dessin, temps, ing, etapes, epices, quantites) => ({ id: norm(nom).replace(/[^a-z0-9]+/g, '-'), nom, dessin, temps, ing: ing.split(' '), etapes, epices, quantites });
// Tous les risottos ont la même base. « avant » : ce qu'on cuit à part. « fin » : ce qu'on ajoute au riz cuit.
const RISOTTO = (nom, dessin, temps, ing, fin, avant, epices, quantites) => R(nom, dessin, temps, ing, `${avant} Compte 75 g de riz rond et 25 cl de bouillon chaud par personne. Ne rince pas le riz. Fais-le revenir 2 minutes dans un peu d'huile${ing.includes('oignon') ? ", avec l'oignon haché" : ''}. ${ing.includes('saucetomate') ? 'Ajoute la sauce tomate ou les tomates en dés. ' : ''}Verse le bouillon louche par louche, en remuant, pendant environ 18 minutes : attends qu'il soit absorbé avant d'en remettre. ${fin}`.trim(), epices, `300 g de riz rond, 1 litre de bouillon, ${quantites}`);
export const RECETTES = [
  R("Batch cooking : lentilles, trois repas","🥕",50,"lentilles carottes oignon saucetomate pates","Fais revenir les oignons et les carottes en dés. Ajoute les lentilles et couvre largement d’eau. Laisse frémir 30 min jusqu’à tendreté. Répartis en trois. 1. Assaisonne une part en salade. 2. Mixe la deuxième avec son jus pour une soupe. 3. Mijote la dernière 10 min avec la sauce tomate et sers sur les pâtes cuites.","vinaigrette, thym, poivre","Pour trois repas de quatre personnes, 750 g de lentilles vertes sèches, 900 g de carottes, 3 oignons, 500 ml de sauce tomate, 320 g de pâtes"),
  R("Batch cooking : pommes de terre, trois repas","🥔",60,"pdt poireaux oeufs lait fromage","Cuis les pommes de terre en cubes 15 min à l’eau et fais fondre les poireaux émincés 15 min à couvert. Divise les légumes en trois. 1. Écrase une part avec 20 cl de lait chaud. 2. Dore une part à la poêle et cuis les œufs battus dessus jusqu’à ce qu’ils soient pris. 3. Couvre le reste de fromage et de 10 cl de lait. Gratine 15 min à 200 °C.","muscade, sel, poivre","Pour trois repas de quatre personnes, 3 kg de pommes de terre, 1,2 kg de poireaux, 8 œufs, 30 cl de lait, 150 g de fromage"),
  R("Batch cooking : pois chiches, trois repas","🥙",35,"poischiches carottes semoule saucetomate pain","Égoutte les pois chiches. Fais revenir les carottes râpées 8 min. Divise le tout en trois. 1. Mélange une part à la semoule réhydratée et assaisonne. 2. Fais mijoter une part avec la sauce tomate et le cumin 15 min. 3. Mixe le reste avec un filet d’huile et un peu d’eau. Étale sur le pain grillé.","cumin, vinaigrette, huile","Pour trois repas de quatre personnes, 1,5 kg de pois chiches cuits égouttés, 900 g de carottes, 280 g de semoule, 500 ml de sauce tomate, 8 tranches de pain"),
  R("Salade de pâtes au thon et au maïs","🥗",20,"pates thon mais","Cuis les pâtes, égoutte et refroidis-les sous l’eau froide. Ajoute le maïs égoutté et le thon émietté. Mélange à la vinaigrette.","vinaigrette, poivre","300 g de pâtes, 200 g de thon égoutté, 200 g de maïs"),
  R("Salade de lentilles aux carottes","🥕",35,"lentilles carottes oignon","Cuis les lentilles 25 à 30 min à l’eau. Égoutte-les et laisse tiédir. Mélange avec les carottes râpées, l’oignon finement émincé et la vinaigrette.","vinaigrette à la moutarde","280 g de lentilles vertes sèches, 4 carottes, 1 petit oignon"),
  R("Salade de pommes de terre aux œufs","🥚",25,"pdt oeufs concombre","Cuis les pommes de terre en dés 15 min à l’eau. Fais durcir les œufs 10 min dans l’eau bouillante. Refroidis et écale-les. Mélange les pommes de terre égouttées au concombre en dés et à la vinaigrette. Ajoute les œufs en quartiers.","vinaigrette, ciboulette","800 g de pommes de terre, 6 œufs, 1 concombre"),
  R("Gratin façon tartiflette aux restes de raclette","🧀",40,"pdt fromage oignon lardons?","Cuis les pommes de terre en rondelles 12 min à l’eau. Fais dorer les oignons avec les lardons si tu en as. Alterne dans un plat avec les pommes de terre égouttées. Couvre de restes de raclette ou de gouda. Passe au four 20 min à 200 °C.","poivre, muscade","1 kg de pommes de terre, 2 oignons, 150 g de fromage restant, 100 g de lardons facultatifs"),
  R("Pain perdu salé au four","🥖",35,"pain lait oeufs fromage","Coupe le pain en cubes et répartis dans un plat. Bats les œufs avec le lait et verse dessus. Laisse imbiber 5 min. Parsème de fromage et cuis à 180 °C environ 25 min, jusqu’à ce que le centre soit pris.","poivre, thym","300 g de pain rassis, 40 cl de lait, 4 œufs, 80 g de fromage"),
  R("Mijoté de chou et pommes de terre","🥬",40,"choux pdt carottes","Émince le chou et coupe les autres légumes en petits dés. Fais revenir le chou 5 min. Ajoute les légumes et 40 cl d’eau. Couvre et laisse mijoter 30 min en remuant de temps en temps.","huile, thym, sel, poivre","600 g de chou, 700 g de pommes de terre, 3 carottes"),
  R("Carottes et pois chiches mijotés au paprika","🍲",30,"carottes poischiches saucetomate","Fais revenir les carottes en fines rondelles avec le paprika 3 min. Ajoute la sauce et 15 cl d’eau. Laisse mijoter 15 min à couvert. Ajoute les pois chiches égouttés et poursuis 8 min.","huile, paprika, sel","600 g de carottes, 500 g de pois chiches cuits, 400 ml de sauce tomate"),
  R('Pastina', '🍲', 15, 'pates bouillonpoule kiri|fromage?',
    "Mets 1,5 à 2 litres d'eau à chauffer avec les 2 cubes de bouillon de poule. Quand l'eau bout, ajoute les petites pâtes grecques. Laisse cuire le temps indiqué sur le paquet. Ne vide pas l'eau : c'est le bouillon. Sers dans une assiette creuse ou un grand bol. À ma façon : écrase 2 portions de Kiri dans ton bol. Sinon, mets le fromage que tu veux : une grosse cuillère à soupe de crème de Maredsous, du cheddar, ou rien du tout.",
    "le bouillon suffit, goûte avant de saler",
    "1,5 à 2 litres d'eau, 2 cubes de bouillon de poule, 250 g de petites pâtes grecques, 2 portions de Kiri par bol ou le fromage de ton choix"),
  // Sans viande ni poisson, avec ce qu'il y a dans la liste de départ.
  R('Curry de lentilles', '🍛', 40, 'riz lentilles saucetomate oignon ail? carottes? creme?',
    "Fais revenir l'oignon et l'ail avec un peu d'huile et le curry. Ajoute les lentilles rincées, la sauce tomate et deux fois leur volume d'eau. Laisse mijoter environ 25 minutes, jusqu'à ce que les lentilles soient tendres, et rajoute de l'eau s'il en manque. Ajoute un peu de crème à la fin, si tu en as. Sers avec le riz.",
    "curry, sel, poivre",
    "300 g de lentilles, 300 g de riz, 40 cl de sauce tomate, 1 oignon, 1 gousse d'ail"),
  R('Curry de pois chiches', '🍛', 25, 'riz poischiches saucetomate oignon epinards? creme?',
    "Fais revenir l'oignon avec un peu d'huile et le curry. Ajoute les pois chiches rincés et la sauce tomate. Laisse mijoter 15 minutes. Ajoute les épinards et la crème, si tu en as, et réchauffe 5 minutes. Sers avec le riz.",
    "curry, sel, poivre",
    "2 boîtes de pois chiches, 300 g de riz, 40 cl de sauce tomate, 1 oignon"),
  R('Chili sans viande', '🍲', 35, 'riz haricots saucetomate oignon mais? poivron?',
    "Fais revenir l'oignon et le poivron avec un peu d'huile et le paprika. Ajoute les haricots rincés, le maïs et la sauce tomate. Laisse mijoter 20 minutes. Goûte, sale et poivre. Sers avec le riz.",
    "paprika, cumin, sel, poivre",
    "2 boîtes de haricots rouges, 1 petite boîte de maïs, 300 g de riz, 50 cl de sauce tomate, 1 oignon, 1 poivron"),
  R('Œufs à la tomate', '🍳', 25, 'oeufs saucetomate oignon poivron? pain?',
    "Fais revenir l'oignon et le poivron avec un peu d'huile. Ajoute la sauce tomate et le paprika, et laisse mijoter 10 minutes. Creuse des petits trous dans la sauce et casse un œuf dans chacun. Couvre et cuis 6 à 8 minutes, jusqu'à ce que le blanc soit bien pris. Sers avec du pain.",
    "paprika, sel, poivre",
    "8 œufs, 60 cl de sauce tomate, 1 oignon, 1 poivron, du pain"),
  R('Couscous aux légumes', '🍲', 40, 'semoule poischiches carottes|courgettes|navets saucetomate? oignon?',
    "Fais revenir l'oignon avec un peu d'huile, le paprika et le curry. Ajoute les légumes en morceaux et un peu de sauce tomate, puis couvre d'eau. Laisse mijoter environ 25 minutes, jusqu'à ce que les légumes soient tendres. Ajoute les pois chiches 5 minutes avant la fin. Sers sur la semoule.",
    "paprika, curry ou ras el hanout, sel, poivre",
    "300 g de semoule, 800 g de légumes, 1 boîte de pois chiches, 20 cl de sauce tomate, 1 oignon"),
  R('Nouilles sautées aux légumes', '🍜', 20, `nouilles ${LEGUME} oeufs? oignon? ail?`,
    "Cuis les nouilles comme indiqué sur le paquet, puis égoutte-les. Fais sauter les légumes en petits morceaux à feu vif, avec un peu d'huile, pendant 8 à 10 minutes. Pousse-les sur le côté, casse les œufs dans la poêle et brouille-les. Ajoute les nouilles et mélange 2 minutes.",
    "sauce soja si tu en as, sel, poivre",
    "300 g de nouilles, 600 g de légumes, 4 œufs, 1 oignon"),
  R('Galettes de pommes de terre et de légumes', '🥔', 35, 'pdt carottes|courgettes oeufs farine oignon? fromage?',
    "Râpe les pommes de terre, les légumes et l'oignon. Presse-les bien dans un torchon propre pour enlever l'eau. Mélange avec les œufs, la farine, le sel et le poivre. Fais chauffer de l'huile dans une poêle et dépose des petits tas aplatis. Cuis 4 à 5 minutes de chaque côté, jusqu'à ce que ce soit bien doré.",
    "sel, poivre, herbes de Provence",
    "800 g de pommes de terre, 300 g de carottes ou de courgettes, 2 œufs, 4 cuillères à soupe de farine, 1 oignon"),
  R('Pâtes bolognaise de lentilles', '🍝', 40, 'pates lentilles saucetomate oignon carottes? ail? fromage?',
    "Fais revenir l'oignon, l'ail et les carottes en tout petits dés, avec un peu d'huile. Ajoute les lentilles rincées, la sauce tomate et deux fois le volume des lentilles en eau. Laisse mijoter environ 25 minutes, jusqu'à ce que les lentilles soient tendres. Mélange avec les pâtes et ajoute du fromage au moment de servir.",
    "herbes de Provence, sel, poivre",
    "400 g de pâtes, 250 g de lentilles, 50 cl de sauce tomate, 2 carottes, 1 oignon, 1 gousse d'ail"),
  R('Soupe minestrone à ma sauce', '🍲', 60, `pates saucetomate ${LEGUME} oignon pdt? haricots? petitspois? fromage?`,
    "Prends tous les légumes que tu as, même les fonds de placard : carottes, courgettes, brocoli, chou-fleur, poireau, petits pois. Tout est au choix. Coupe-les en petits morceaux, avec les oignons blancs et quelques petits dés de pommes de terre. Mets-les dans une grande casserole avec le coulis de tomates. Ajoute la même quantité d'eau que de coulis. Laisse mijoter 30 à 45 minutes, pour que tout prenne bien le goût, et rajoute de l'eau s'il en manque. Vers la fin, ajoute les haricots rouges égouttés et les petites pâtes, et compte le temps indiqué sur le paquet de pâtes. Goûte, puis ajoute les épices que tu aimes. Quand c'est cuit, arrête le feu. Le fromage se met à la fin, dans l'assiette, jamais pendant la cuisson : du gruyère, de la mozzarella, ou rien du tout. C'est encore meilleur le lendemain : laisse tiédir, puis range la soupe au frigo dans les deux heures.",
    "sel, poivre, paprika, herbes de Provence, basilic (au choix)",
    "800 g de légumes au choix, 2 oignons blancs, 2 petites pommes de terre, 70 cl de coulis de tomates, 70 cl d'eau, 150 g de petites pâtes (ditalini), 1 boîte de haricots rouges, 100 g de gruyère ou de mozzarella si tu veux"),
  R('Saint-Jacques, chorizo et purée de petits pois', '🐟', 25, 'saintjacques chorizo petitspois',
    "Cuis les petits pois surgelés dans de l'eau avec un peu de sel. Une fois cuits, égoutte-les et mixe-les, avec un peu de sel et de poivre. Reste léger : le chorizo donne déjà du goût. Pendant ce temps, coupe le chorizo en dés et fais-le bien griller à la poêle. Réserve les dés et garde l'huile qu'il a rendue. Dans la même poêle, snacke les noix de Saint-Jacques. Dans l'assiette, mets la purée au fond, puis les dés de chorizo, et pose les noix de Saint-Jacques dessus. Termine avec un filet d'huile de chorizo.",
    "sel, poivre",
    "24 à 32 noix de Saint-Jacques (6 à 8 par personne), 800 g de petits pois surgelés, 150 g de chorizo"),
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
  R('Tartinade de sardines', '🥪', 10, 'sardines fromageblanc echalote|ail citron? pain?',
    "Égoutte les sardines et écrase-les à la fourchette. Hache finement l'échalote, ou un peu d'ail. Mélange-la avec les sardines et le fromage blanc. Sale, poivre, et ajoute un filet de citron. Si tu aimes, termine avec de la ciboulette ou du persil. Garde au frais, puis étale sur du pain grillé.",
    "gros sel, poivre, ciboulette ou persil si tu aimes",
    "2 boîtes de sardines, 150 g de fromage blanc, 1 échalote ou 1 petite gousse d'ail, 1 filet de citron, 1 pincée de gros sel, 1 pincée de poivre, 8 tranches de pain"),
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
  RISOTTO('Risotto aux carottes et au cumin', '🥕', 35, 'rizrond carottes oignon? bouillon?', "Incorpore les carottes et remue une minute pour lier le riz.", "Râpe les carottes et fais-les fondre 8 minutes à feu doux avec le cumin. Réserve.", "½ cuillère à café de cumin, poivre", "4 carottes, 1 oignon"),
  RISOTTO('Risotto à la fondue de poireaux', '🍚', 40, 'rizrond poireaux beurre? bouillon?', "Ajoute la fondue de poireaux et mélange hors du feu. Laisse reposer 2 minutes à couvert.", "Lave et émince les poireaux. Fais-les fondre 12 minutes à couvert avec un peu de beurre ou d’huile et deux cuillères d’eau. Réserve.", "poivre, muscade", "3 poireaux, 15 g de beurre"),
  RISOTTO('Risotto au parmesan', '🍚', 30, 'rizrond parmesan|fromage oignon? beurre? bouillon?', "Hors du feu, ajoute le parmesan et une noix de beurre. Couvre 2 minutes et sers tout de suite.", "", "sel, poivre", "100 g de parmesan, 1 oignon, 20 g de beurre"),
  RISOTTO('Risotto aux champignons', '🍄', 35, 'rizrond champignons parmesan|fromage oignon? beurre? bouillon?', "Hors du feu, ajoute les champignons, le parmesan et une noix de beurre.", "Fais dorer les champignons à part (100 g par personne) et garde-les de côté.", "sel, poivre, persil, ail", "400 g de champignons, 80 g de parmesan, 1 oignon, 20 g de beurre"),
  RISOTTO('Risotto courgette et citron', '🍋', 35, 'rizrond courgettes parmesan|fromage citron? oignon? bouillon?', "Hors du feu, ajoute les courgettes, le parmesan et un peu de jus de citron.", "Fais dorer les courgettes en petits dés (une demi par personne) et garde-les de côté.", "sel, poivre, basilic", "2 courgettes, 80 g de parmesan, 1 demi-citron, 1 oignon"),
  RISOTTO('Risotto au potiron', '🍚', 45, 'rizrond potiron parmesan|fromage oignon? beurre? bouillon?', "Hors du feu, ajoute le potiron, le parmesan et une noix de beurre.", "Cuis le potiron en dés dans un peu d'eau (150 g par personne), puis écrase-le à la fourchette.", "sel, poivre, muscade", "600 g de potiron, 80 g de parmesan, 1 oignon, 20 g de beurre"),
  RISOTTO('Risotto asperges et petits pois', '🌿', 35, 'rizrond asperges petitspois parmesan|fromage oignon? bouillon?', "Hors du feu, ajoute les légumes et le parmesan.", "Cuis les asperges en tronçons et les petits pois 5 minutes à l'eau (100 g de légumes par personne).", "sel, poivre, menthe ou basilic", "400 g d'asperges et de petits pois, 80 g de parmesan, 1 oignon"),
  RISOTTO('Risotto tomate et mozzarella', '🍅', 35, 'rizrond saucetomate|tomates mozzarella|fromage oignon? bouillon?', "Hors du feu, ajoute la mozzarella en dés (30 g par personne) et laisse-la fondre.", "", "sel, poivre, basilic, ail", "300 g de sauce tomate, 125 g de mozzarella, 1 oignon"),
  RISOTTO('Risotto poulet et poireaux', '🍗', 40, 'rizrond poulet poireaux parmesan|fromage creme? bouillon?', "Ajoute le poulet et les poireaux, réchauffe bien, puis mélange le parmesan hors du feu.", "Cuis le poulet en petits morceaux jusqu'au cœur (100 g par personne) et garde-le de côté. Fais fondre les poireaux émincés 10 minutes.", "sel, poivre, thym", "400 g de poulet, 2 poireaux, 60 g de parmesan"),
  RISOTTO('Risotto lardons et petits pois', '🥓', 35, 'rizrond lardons petitspois parmesan|fromage oignon? bouillon?', "Ajoute les lardons et les petits pois, réchauffe bien, puis mélange le parmesan hors du feu.", "Fais dorer les lardons (50 g par personne) et garde-les de côté. Cuis les petits pois 5 minutes à l'eau.", "poivre, persil", "200 g de lardons, 300 g de petits pois, 60 g de parmesan, 1 oignon"),
  RISOTTO('Risotto aux crevettes', '🦐', 35, 'rizrond crevettes|fruitsdemer oignon? citron? creme? bouillon?', "Ajoute les crevettes, réchauffe bien et termine avec un peu de jus de citron.", "Cuis les crevettes à la poêle jusqu'à ce qu'elles soient roses et fermes (100 g par personne), puis garde-les de côté.", "sel, poivre, ail, persil", "400 g de crevettes, 1 oignon, 1 demi-citron"),
  RISOTTO('Risotto saumon et épinards', '🐟', 35, 'rizrond saumon epinards creme? citron? bouillon?', "Ajoute le saumon émietté et les épinards, puis réchauffe bien.", "Cuis le saumon à cœur à la poêle (100 g par personne) et garde-le de côté. Fais fondre les épinards et égoutte-les bien.", "sel, poivre, aneth", "400 g de saumon, 400 g d'épinards, 10 cl de crème"),
  // Tout cuit ensemble, dans un seul plat ou une seule casserole.
  R('Plaque de légumes rôtis', '🥕', 50, 'carottes|courgettes|poivron|brocoli|choufleur|aubergine|champignons|potiron|poireaux pdt? oignon? tomates?', "Prends tous les légumes qui restent dans ton frigo. Coupe-les en morceaux, les plus durs en plus petit, et l'oignon en quatre. Étale-les sur une plaque, sans les empiler. Ajoute un filet d'huile, du sel, du poivre et les épices que tu aimes. Cuis 35 à 40 minutes à 200 °C, en remuant à mi-cuisson.", "sel, poivre, paprika, herbes de Provence, ou ce que tu aimes", "1,2 kg de légumes variés, 1 oignon, 4 cuillères à soupe d'huile d'olive"),
  R('Plaque vide-frigo au poulet', '🍗', 60, 'poulet carottes|courgettes|poivron|brocoli|choufleur|champignons|potiron|poireaux pdt? oignon? tomates?', "Coupe tous tes légumes en morceaux, les pommes de terre en plus petit et l'oignon en quatre. Étale-les sur une plaque. Pose les cuisses de poulet au milieu. Ajoute un filet d'huile, du sel, du poivre et les épices que tu aimes. Cuis 45 minutes à 200 °C, en remuant les légumes à mi-cuisson. Vérifie que le poulet est cuit au cœur, sinon prolonge.", "sel, poivre, paprika, herbes de Provence, ail", "4 cuisses de poulet, 600 g de pommes de terre, 800 g de légumes variés, 1 oignon, 4 cuillères à soupe d'huile d'olive"),
  R('Poulet, pommes de terre et carottes au four', '🍗', 60, 'poulet pdt carottes oignon?', "Coupe les pommes de terre et les carottes en petits morceaux. Mélange tout dans un grand plat avec de l'huile, du sel et des herbes. Pose le poulet dessus. Cuis 50 minutes à 200 °C et vérifie que le poulet est cuit au cœur.", "sel, poivre, thym, ail", "600 g de poulet, 800 g de pommes de terre, 4 carottes, 1 oignon, 3 cuillères à soupe d'huile"),
  R('Pâtes tout-en-un à la tomate', '🍝', 20, 'pates saucetomate oignon? epinards|courgettes? fromage?', "Mets tout dans une grande casserole, sauf le fromage : 100 g de pâtes et 25 cl d'eau par personne, avec la sauce. Cuis à petits bouillons environ 12 minutes, en remuant souvent. Ajoute un peu d'eau si ça accroche. Termine avec le fromage.", "sel, poivre, basilic, ail", "400 g de pâtes, 1 litre d'eau, 400 g de sauce tomate, 1 oignon, 60 g de fromage"),
  R('Riz au poulet dans une seule casserole', '🍛', 40, 'riz poulet petitspois|carottes|poivron oignon? bouillon?', "Fais dorer le poulet en petits morceaux. Ajoute le riz, les légumes et deux fois le volume du riz en bouillon. Couvre et cuis 20 minutes à feu doux. Vérifie que le poulet est cuit au cœur.", "sel, poivre, curry ou paprika", "300 g de riz, 500 g de poulet, 300 g de légumes, 70 cl de bouillon, 1 oignon"),
  R('Saucisses, pommes de terre et poivrons au four', '🌭', 50, 'saucisses pdt poivron|courgettes|carottes oignon?', "Coupe les légumes en petits morceaux. Mélange tout dans un grand plat avec de l'huile. Cuis 40 minutes à 200 °C, en remuant à mi-cuisson. Vérifie que les saucisses sont cuites au cœur.", "poivre, paprika, herbes de Provence", "4 à 8 saucisses selon leur taille, 800 g de pommes de terre, 2 poivrons, 1 oignon, 3 cuillères à soupe d'huile"),
  R('Poisson, courgettes et tomates au four', '🐟', 35, 'poisson courgettes tomates citron? olives?', "Coupe les légumes en fines rondelles dans un grand plat, avec de l'huile. Cuis 15 minutes à 200 °C. Pose le poisson dessus et remets 12 à 15 minutes, jusqu'à ce qu'il se détache facilement.", "sel, poivre, herbes de Provence, citron", "600 g de poisson, 3 courgettes, 4 tomates, 3 cuillères à soupe d'huile d'olive"),
  R('Gratin de pâtes sans précuisson', '🧀', 50, 'pates saucetomate fromage jambon|thon?', "Mets les pâtes crues dans un grand plat avec la sauce tomate. Couvre d'eau juste à hauteur, sale et mélange. Couvre le plat et cuis 30 minutes à 200 °C. Mélange, ajoute le fromage et remets 10 minutes sans couvrir.", "sel, poivre, origan", "400 g de pâtes, 600 g de sauce tomate, 150 g de fromage râpé, 4 tranches de jambon"),
  R('Chili et riz dans une seule casserole', '🌶️', 40, 'hache haricots saucetomate riz mais? oignon?', "Cuis bien la viande. Ajoute la sauce tomate, le riz cru, du cumin et deux fois le volume du riz en eau. Couvre et cuis 18 minutes à feu doux. Ajoute les haricots et réchauffe 5 minutes.", "sel, poivre, cumin, paprika, ail", "400 g de viande hachée, 250 g de riz, 400 g de sauce tomate, 400 g de haricots rouges, 1 oignon"),
  R('Lentilles, saucisses et carottes', '🍲', 45, 'lentilles saucisses carottes oignon? bouillon?', "Fais dorer les saucisses en rondelles. Ajoute les carottes en dés, les lentilles sèches et trois fois leur volume d'eau. Cuis 30 minutes à petits bouillons. Avec des lentilles en boîte, cuis d'abord les carottes et ajoute les lentilles à la fin.", "poivre, laurier, moutarde", "300 g de lentilles sèches, 4 à 8 saucisses selon leur taille, 4 carottes, 1 oignon"),
  // Batch cooking : on cuisine une fois pour plusieurs repas.
  R('Batch cooking : une sauce bolo, trois repas', '🍝', 75, 'hache saucetomate carottes pates pdt haricots riz oignon? fromage?', "Pour 4 personnes : fais cuire 1,2 kg de viande hachée avec l'oignon et les carottes râpées. Ajoute la sauce tomate et laisse mijoter 30 minutes. Partage en trois boîtes. Laisse tiédir, puis range au frigo dans les deux heures. Repas 1 : la sauce sur des pâtes. Repas 2, le lendemain : un hachis avec de la purée, doré au four. Repas 3, au congélateur : ajoute des haricots et du cumin, et sers en chili avec du riz.", "sel, poivre, origan, ail, cumin pour le chili", "1,2 kg de viande hachée, 1,2 kg de sauce tomate, 4 carottes, 2 oignons, 400 g de pâtes, 1 kg de pommes de terre, 400 g de haricots rouges, 300 g de riz"),
  R('Batch cooking : le poulet rôti, trois repas', '🍗', 90, 'poulet pdt carottes semoule pain salade|tomates oignon? bouillon?', "Pour 4 personnes : cuis au four environ 2 kg de poulet, des pommes de terre et des carottes, à 200 °C. Vérifie que le poulet est cuit au cœur. Détache la viande qui reste. Laisse tiédir, puis range au frigo dans les deux heures. Repas 1 : poulet et légumes du four. Repas 2, le lendemain : semoule, poulet bien réchauffé et carottes. Repas 3, au plus tard le surlendemain : sandwichs au poulet et crudités.", "sel, poivre, thym, paprika, ail", "2 kg de poulet, 1 kg de pommes de terre, 8 carottes, 300 g de semoule, 8 tranches de pain, 1 salade"),
  R('Batch cooking : les légumes rôtis, trois repas', '🍆', 70, 'courgettes poivron oignon pates oeufs semoule fromage poischiches?', "Pour 4 personnes : coupe 2 kg de légumes en morceaux. Cuis-les 40 minutes à 200 °C avec de l'huile et des herbes. Partage en trois boîtes. Laisse tiédir, puis range au frigo dans les deux heures. Repas 1 : légumes et semoule. Repas 2, le lendemain : mixe les légumes en sauce pour des pâtes. Repas 3, au plus tard le surlendemain : omelette aux légumes et au fromage.", "sel, poivre, herbes de Provence, ail", "2 kg de légumes, 300 g de semoule, 400 g de pâtes, 8 œufs, 150 g de fromage"),
  R('Batch cooking : les boulettes, trois repas', '🍖', 75, 'hache saucetomate oeufs pain frites|pdt semoule pates harverts|haricots|carottes', "Pour 4 personnes : mélange 1,2 kg de viande hachée, 2 œufs et du pain émietté. Forme des boulettes et cuis-les 20 minutes au four à 200 °C, à cœur. Partage en trois boîtes. Laisse tiédir, puis range au frigo dans les deux heures. Repas 1 : boulettes, frites et légumes. Repas 2, le lendemain : boulettes à la sauce tomate et semoule. Repas 3, au congélateur : boulettes à la sauce tomate sur des pâtes.", "sel, poivre, paprika, ail, persil", "1,2 kg de viande hachée, 2 œufs, 2 tranches de pain, 800 g de sauce tomate, 800 g de frites, 300 g de semoule, 400 g de pâtes, 500 g de légumes"),
  R('Crêpes', '🥞', 30, 'farine oeufs lait sucre?',
    "Mélange la farine, le sucre et le sel. Ajoute les œufs, puis le lait petit à petit pour éviter les grumeaux, et un peu de vanille. Laisse reposer 30 minutes si tu as le temps. Cuis de fines crêpes dans une poêle chaude et beurrée, environ 1 minute de chaque côté.",
    "une pincée de sel, vanille",
    "250 g de farine, 4 œufs, 50 cl de lait, 2 cuillères à soupe de sucre, une pincée de sel"),
  R('Pain perdu', '🍞', 15, 'pain oeufs lait sucre? beurre?',
    "Bats les œufs avec le lait. Si tu aimes, ajoute un peu de sucre et de cannelle. Trempe chaque tranche 20 à 30 secondes de chaque côté : plus le pain est rassis, plus il peut tremper. Fais dorer à la poêle avec un peu de beurre, 3 minutes de chaque côté. Sers chaud (facultatif : tartine-le de choco ou de confiture, avec un bol de lait ou de chocolat chaud).",
    "cannelle ou vanille, si tu aimes",
    "8 tranches de pain, 3 œufs, 30 cl de lait, 1 cuillère à soupe de sucre (facultatif), une pincée de cannelle (facultatif), 20 g de beurre"),
  { ...R('Soan Cake', '🍫', 90, 'farine sucre oeufs beurre levure chocolat',
    "Mélange le beurre bien mou avec le sucre et le sucre vanillé. Ajoute les œufs un par un, puis la farine, la levure et 3 cuillères à soupe de poudre d'amande. Mélange bien. Fais fondre la moitié de la tablette de chocolat noir, puis verse-la dans la pâte. Mélange aussi de la brésilienne dans la pâte (des éclats de noisettes caramélisés). Mets la pâte dans un moule beurré. Cuis 40 à 50 minutes à 180 °C, chaleur tournante. Surveille la fin de la cuisson : le gâteau est cuit quand la lame d'un couteau ressort sèche. Sors le gâteau et laisse-le refroidir légèrement. Fais fondre le reste du chocolat, ou plus si tu veux. Verse-le sur le gâteau pour le couvrir complètement, le dessus et tout le tour. Mets-le 5 à 10 minutes au congélateur : le chocolat doit durcir un peu, mais pas trop, pour que la déco colle. Décore avec des M&M's ou des Smarties, et encore de la brésilienne. Laisse bien refroidir, le temps que le chocolat durcisse, puis sers. Allergies : ce gâteau contient du blé, des œufs, du lait, des amandes et des noisettes. Certains M&M's contiennent aussi des cacahuètes.",
    "sucre vanillé, poudre d'amande",
    "250 g de farine, 230 g de sucre, 250 g de beurre, 4 œufs, 1 paquet de sucre vanillé, 1 paquet de levure chimique, 3 cuillères à soupe de poudre d'amande, 1 tablette de chocolat noir ou d'un autre chocolat (la moitié dans la pâte et le reste pour couvrir), 1 paquet de M&M's ou de Smarties, un peu de brésilienne pour la pâte et pour la déco"), pour: 'Pour un gâteau entier' }, // le quatre-quarts au chocolat de Soan
  { ...R('Cake aux cerises de ma mère', '🍒', 65, 'farine sucre oeufs beurre levure cerises|pommes|poires|fruits',
    "Mélange la farine, le sucre, le sucre vanillé, la levure, les œufs et le beurre bien mou. Verse la pâte dans un moule beurré. Vide le sirop du bocal de cerises et égoutte-les bien. Mets les cerises dans la pâte et mélange. À la place des cerises, tu peux mettre des morceaux de pommes, de poires, ou les fruits que tu veux. Cuis 40 à 50 minutes à 180 °C. Surveille la fin de la cuisson : le gâteau est cuit quand la lame d'un couteau ressort sèche.",
    "sucre vanillé",
    "250 g de farine, 250 g de sucre, 250 g de beurre, 4 œufs, 1 sachet de sucre vanillé, 1 sachet de levure chimique, 1 bocal de cerises au sirop ou les fruits de ton choix"), pour: 'Pour un gâteau entier' },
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
const DOUCEURS = ['soan-cake', 'cake-aux-cerises-de-ma-mere', 'crepes', 'pain-perdu', 'gateau-au-yaourt', 'compote-de-pommes-maison', 'pommes-au-four'];
export const estDouceur = r => DOUCEURS.includes(r.id);
const UN_PLAT = ['plaque-de-legumes-rotis', 'plaque-vide-frigo-au-poulet', 'poulet-pommes-de-terre-et-carottes-au-four', 'pates-tout-en-un-a-la-tomate', 'riz-au-poulet-dans-une-seule-casserole', 'saucisses-pommes-de-terre-et-poivrons-au-four', 'poisson-courgettes-et-tomates-au-four', 'gratin-de-pates-sans-precuisson', 'chili-et-riz-dans-une-seule-casserole', 'lentilles-saucisses-et-carottes'];
export const estBatch = r => r.id.startsWith('batch-cooking');
// Végétarien : ni viande ni poisson, même en option. Les pizzas du commerce n'y sont pas, on ne sait pas ce qu'il y a dessus.
const ANIMAL = new Set(['jambon', 'lardons', 'poulet', 'hache', 'saucisses', 'boudins', 'agneau', 'porc', 'pita', 'bolo', 'panes', 'poisson', 'poissonpane', 'thon', 'sardines', 'fruitsdemer', 'saumon', 'crevettes', 'saintjacques', 'chorizo', 'pizza', 'bouillonpoule']);
export const estVege = r => !r.perso && !r.ing.some(x => x.replace(/[?*]$/, '').split('|').some(c => ANIMAL.has(c)));
// Types de repas : nom affiché et recettes concernées. Les desserts ne sont pas proposés comme repas.
export const GENRES = {
  '': ['Tout', r => !estDouceur(r) && !estBatch(r)], // une session de batch cooking n'est pas une idée pour ce soir
  vege: ['Végétarien', r => !estDouceur(r) && !estBatch(r) && estVege(r)],
  unplat: ['Tout-en-un', r => UN_PLAT.includes(r.id)],
  batch: ['Batch cooking', estBatch],
  vite: ['Vite fait', r => !estDouceur(r) && r.temps <= 20],
  risotto: ['Risottos', r => /risotto/i.test(r.nom)],
  four: ['Au four ou mijoté', r => !estDouceur(r) && !estBatch(r) && /\bfour\b|mijot|gratin|stoemp|hachis/i.test(`${r.nom} ${r.etapes}`)],
  leger: ['Salades et soupes', r => /salade de|soupe|pastina|tartin|omelette|ratatouille/i.test(r.nom)],
  douceur: ['Goûter et dessert', estDouceur],
  perso: ['Mes repas', r => !!r.perso]
};

// Repas pas chers : aucun ingrédient obligatoire parmi ceux qui font vite monter le ticket.
const CHERS = ['poisson', 'saumon', 'crevettes', 'fruitsdemer', 'saintjacques', 'agneau', 'porc', 'pita', 'asperges'];
export const estPasCher = r => !!r.perso || !r.ing.some(x => !/[?*]$/.test(x) && x.split('|').every(c => CHERS.includes(c)));

const VIANDES = ['jambon', 'lardons', 'poulet', 'hache', 'saucisses', 'boudins', 'agneau', 'porc', 'pita', 'bolo', 'panes'];
const GROUPES = {
  feculent: ['pates', 'nouilles', 'riz', 'rizrond', 'semoule', 'pdt', 'frites', 'croquettes', 'pain', 'farine', 'pizza'],
  proteine: [...VIANDES, 'poisson', 'poissonpane', 'thon', 'sardines', 'fruitsdemer', 'saumon', 'crevettes', 'saintjacques', 'chorizo', 'oeufs', 'lentilles', 'poischiches'],
  legume: [...LEGUME.split('|'), 'tomates', 'saucetomate', 'concombre', 'salade', 'mais', 'haricots', 'aubergine', 'potiron', 'asperges', 'petitspois', 'soupe', 'oignon'],
  fruit: ['compote', 'pommes', 'bananes']
};
const A_COTE = ['harverts', 'haricots', 'compote', 'mais', 'carottes', 'brocoli', 'epinards', 'choufleur', 'courgettes', 'tomates', 'concombre', 'pommes', 'bananes'];

// Ce qu'on peut cocher pour un enfant difficile : « ça passe » ou non.
export const ALIMENTS = [
  ['Féculents', { frites: 'Frites', croquettes: 'Croquettes', pates: 'Pâtes', nouilles: 'Nouilles', riz: 'Riz', semoule: 'Semoule', pain: 'Pain', pdt: 'Pommes de terre et purée' }],
  ['Viandes, poissons, œufs', { hache: 'Viande hachée', bolo: 'Sauce bolo', poulet: 'Poulet', panes: 'Nuggets, cordons bleus', saucisses: 'Saucisses', jambon: 'Jambon', lardons: 'Lardons', porc: 'Brochettes, porc', pita: 'Viande de pita', boudins: 'Boudin', agneau: 'Agneau', poissonpane: 'Poisson pané', poisson: 'Poisson', thon: 'Thon', sardines: 'Sardines', fruitsdemer: 'Fruits de mer', oeufs: 'Œufs' }],
  ['Légumes et fruits', { harverts: 'Haricots verts', haricots: 'Haricots blancs ou rouges', mais: 'Maïs', carottes: 'Carottes', brocoli: 'Brocoli', epinards: 'Épinards', choufleur: 'Chou-fleur', courgettes: 'Courgettes', tomates: 'Tomates', concombre: 'Concombre', salade: 'Salade', poischiches: 'Pois chiches', lentilles: 'Lentilles', poireaux: 'Poireaux', navets: 'Navets', choux: 'Choux', champignons: 'Champignons', petitspois: 'Petits pois', potiron: 'Potiron', asperges: 'Asperges', poivron: 'Poivron', oignon: 'Oignons', ratatouille: 'Ratatouille', soupe: 'Soupe', olives: 'Olives', compote: 'Compote', pommes: 'Pommes', bananes: 'Bananes' }],
  ['Le reste', { saucetomate: 'Sauce tomate', fromage: 'Fromage', creme: 'Crème', pizza: 'Pizza' }]
];
const CHOIX = Object.assign({}, ...ALIMENTS.map(([, o]) => o));
export const PASSE_DEPART = ['frites', 'croquettes', 'pates', 'nouilles', 'riz', 'pain', 'hache', 'bolo', 'poulet', 'panes', 'saucisses', 'jambon', 'lardons', 'poissonpane', 'oeufs', 'harverts', 'haricots', 'compote', 'pommes', 'bananes', 'saucetomate', 'fromage', 'creme', 'pizza'];

// « Boîtes de sardines », « paquet de riz » : on regarde le produit, pas l'emballage.
const EMBALLAGE = /^((mes|des|les|petites?|grandes?|petits?|grands?) )*(boites?|conserves?|paquets?|sachets?|pots?|bocal|bocaux|briques?|barquettes?|bouteilles?|filets?(?= d.? ?(oignons?|pommes? de terre|citrons?)))( en (boite|conserve)s?)?( de | d.? ?| )(?=\w{3})|^(mes|des|les) /;
// Le mot-clé compte aussi plus loin dans le nom : « Bio carottes », « Surgelé épinards », « Barilla pâtes ».
// Mais pas dans « jus de pommes », « biscuits au beurre » ou « sauce tomates » : là, c'est un autre produit.
const LIEN = /(^| )(de|du|des|au|aux|a|la|le|pour|sans|avec|et|gout|saveur)( |$)|\b[dl]'/;
const AUTRE = /\b(jus|sauces?|huiles?|vinaigre|chips|soupes?|compotes?|purees?|yaourts?|gateaux?|biscuits?|gaufres?|sirop|glaces?|sorbet|shampoi?ng|gel|savon|creme|tartes?|quiches?|pizzas?|salades?|confiture|chocolat|galettes?|arome|lait|farine|graines?|croquettes|bonbons?|the|tisane|eau|boisson|nourriture|patee?|litiere|toasts?|crackers?|noix|pese|presse|couteau|coupe|plat|moule)\b/;
const libre = {}; // les mêmes mots-clés, sans l'obligation d'être au début
const motCle = (n, cle) => {
  if (ING[cle][1].test(n)) return true;
  if (/\^\(\?!/.test(ING[cle][1].source)) return false; // « poulet » se cherche déjà partout, avec ses exceptions
  const m = (libre[cle] ||= new RegExp(ING[cle][1].source.replace(/\^/g, '\\b'))).exec(n), avant = m ? n.slice(0, m.index).trim() : '';
  return !!m && !!avant && avant.split(' ').length <= 3 && !LIEN.test(avant) && !AUTRE.test(avant);
};
const convient = (p, cle) => { if (!ING[cle][1]) return false; const n = norm(p.nom).replace(EMBALLAGE, ''); return motCle(n, cle) && (cle === 'bouillon' || (cle === 'soupe' ? !/bouillon/.test(n) : !PLAT_FAIT.test(n))); };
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
      cles = (tousLegumes ? A_COTE : brutes).filter(c => passe.includes(COMME[c] || c) || !((COMME[c] || c) in CHOIX) || (c === 'pdt' && brutes.includes('frites') && passe.includes('frites')));
      if (!cles.length) { refuse = true; cles = brutes; }
    }
    let nom, candidats;
    if (recette.perso) { const r = chercher(x, produits); nom = x; candidats = (r.sur ? [r.sur] : r.choix).map(p => ({ p, cle: null })); }
    else { nom = tousLegumes ? (passe ? cles.slice(0, 3).map(c => ING[c][0]).join(' ou ') : 'un légume') : cles.slice(0, 3).map(c => ING[c][0]).join(' ou '); candidats = cles.flatMap(c => produits.filter(p => convient(p, c)).map(p => ({ p, cle: c }))); }
    if (!recette.perso && cles.includes('fromage')) candidats.sort((a, b) => /rape|gruyere|emmental|parmesan/.test(norm(b.p.nom)) - /rape|gruyere|emmental|parmesan/.test(norm(a.p.nom)));
    const la = candidats.find(c => c.p.q > 0), inconnu = candidats.find(c => c.p.q == null), c = la || inconnu || candidats.find(x => !COMME[cles[0]] || x.cle === cles[0]); // à racheter : le riz à risotto, pas le riz ordinaire
   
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
