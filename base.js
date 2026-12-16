import { mots } from './parser.js';

// Liste proposée au premier lancement. Chacun compte ce qu'il a, puis ajoute ou supprime des produits.
// Une ligne = endroit, catégorie, puis les produits (« nom:unité », l'unité est facultative).
const LISTE = [
  ['Frigo', 'Produits frais', 'Lait:bouteilles, Œufs, Beurre, Yaourts, Crème fraîche, Fromage râpé, Fromage, Mozzarella, Fromage blanc, Jambon, Lardons'],
  ['Frigo', 'Légumes frais', 'Carottes, Tomates, Salade, Courgettes, Concombres, Aubergines, Poivrons, Poireaux, Chou-fleur, Choux de Bruxelles, Brocoli, Haricots verts, Épinards, Champignons, Chicons (endives), Céleri, Radis, Avocats'],
  ['Placard', 'Légumes frais', 'Pommes de terre:kg, Patates douces:kg, Oignons, Échalotes, Ail'],
  ['Congélateur', 'Viande', "Haché de bœuf, Haché de porc, Haché porc et bœuf, Steaks, Côtes de porc, Rôti de porc, Côtes d'agneau, Saucisses, Merguez, Boudins, Boulettes, Cordons bleus au porc, Émincé de gyros"],
  ['Congélateur', 'Volaille', 'Poulet entier, Blancs de poulet, Cuisses de poulet, Ailes de poulet, Dos de poulet, Nuggets de poulet, Cordons bleus à la volaille, Filets de dinde'],
  ['Congélateur', 'Poisson', 'Saumon, Cabillaud, Limande, Poisson pané, Crevettes'],
  ['Congélateur', 'Surgelés', 'Légumes surgelés:sachets, Petits pois:sachets, Frites:sachets, Croquettes:sachets, Pizzas, Glaces'],
  ['Placard', 'Pâtes, riz, féculents', 'Pâtes:paquets, Spaghetti:paquets, Nouilles:paquets, Riz:paquets, Semoule:paquets, Lentilles:paquets'],
  ['Placard', 'Conserves', 'Thon:boîtes, Sardines:boîtes, Maïs:boîtes, Haricots:boîtes, Pois chiches:boîtes, Tomates pelées:boîtes, Concentré de tomate:boîtes, Sauce tomate:pots, Soupe:briques, Olives:pots, Cornichons:pots'],
  ['Placard', 'Épicerie', "Huile d'olive:bouteilles, Huile de tournesol:bouteilles, Vinaigre:bouteilles, Farine:paquets, Sucre:paquets, Levure:sachets, Cubes de bouillon, Café:paquets, Thé:boîtes, Chips:paquets"],
  ['Placard', 'Épices et sauces', 'Sel, Poivre, Herbes de Provence, Paprika, Curry, Ketchup, Mayonnaise, Moutarde'],
  ['Placard', 'Petit-déjeuner et goûter', 'Pain, Pain de mie, Céréales:paquets, Confiture:pots, Miel:pots, Pâte à tartiner:pots, Chocolat:tablettes, Biscuits:paquets, Compote:pots'],
  ['Placard', 'Fruits', 'Pommes, Poires, Bananes, Oranges, Clémentines, Citrons, Kiwis, Raisin, Fraises'],
  ['Placard', 'Boissons', 'Eau:bouteilles, Jus de fruits:bouteilles, Sodas:bouteilles, Sirop:bouteilles'],
  ['Placard', 'Cuisine', 'Papier aluminium:rouleaux, Film alimentaire:rouleaux, Papier cuisson:rouleaux'],
  ['Buanderie', 'Ménage', 'Lessive:bidons, Adoucissant:bidons, Liquide vaisselle:bouteilles, Éponges, Essuie-tout:rouleaux, Nettoyant multi-usage:bouteilles, Nettoyant WC:bouteilles, Sacs poubelle:rouleaux'],
  ['Salle de bain', 'Hygiène', 'Papier toilette:rouleaux, Dentifrice, Brosses à dents, Gel douche, Shampoing, Déodorant, Savon pour les mains, Mouchoirs:paquets, Coton']
];
// q: null veut dire « à compter » : le produit n'arrive pas dans les courses tant qu'on n'a rien indiqué.
export const listeDeDepart = () => LISTE.flatMap(([lieu, rayon, noms], i) => noms.split(', ').map((x, j) => {
  const [nom, unite = ''] = x.split(':');
  return { id: `b${i}-${j}`, nom, q: null, min: 1, unite, lieu, rayon };
}));

// Les produits courants qui ne sont pas encore dans le stock, pour compléter sans toucher au reste.
const cle = nom => mots(nom).sort().join(' ');
export function manquants(produits) {
  const connus = new Set(produits.map(p => cle(p.nom)));
  return listeDeDepart().filter(p => !connus.has(cle(p.nom)));
}
