// Liste proposée au premier lancement. Chacun compte ce qu'il a, puis ajoute ou supprime des produits.
// Une ligne = endroit, catégorie, puis les produits (« nom:unité », l'unité est facultative).
const LISTE = [
  ['Frigo', 'Produits frais', 'Lait:bouteilles, Œufs, Beurre, Yaourts, Crème fraîche, Fromage râpé, Fromage, Jambon'],
  ['Frigo', 'Légumes frais', 'Carottes, Tomates, Salade, Courgettes, Concombres'],
  ['Congélateur', 'Viande et poisson', 'Poulet, Viande hachée, Saucisses, Poisson pané'],
  ['Congélateur', 'Surgelés', 'Légumes surgelés:sachets, Frites:sachets, Pizzas, Glaces'],
  ['Placard', 'Pâtes, riz, féculents', 'Pâtes:paquets, Riz:paquets, Semoule:paquets, Pommes de terre:kg'],
  ['Placard', 'Conserves', 'Thon:boîtes, Maïs:boîtes, Haricots:boîtes, Pois chiches:boîtes, Sauce tomate:pots, Soupe:briques'],
  ['Placard', 'Épicerie', "Huile d'olive:bouteilles, Vinaigre:bouteilles, Farine:paquets, Sucre:paquets, Café:paquets, Thé:boîtes"],
  ['Placard', 'Épices et sauces', 'Sel, Poivre, Herbes de Provence, Ketchup, Mayonnaise, Moutarde'],
  ['Placard', 'Petit-déjeuner et goûter', 'Pain, Céréales:paquets, Confiture:pots, Pâte à tartiner:pots, Biscuits:paquets'],
  ['Placard', 'Fruits', 'Pommes, Bananes, Oranges'],
  ['Placard', 'Boissons', 'Eau:bouteilles, Jus de fruits:bouteilles, Sodas:bouteilles'],
  ['Placard', 'Cuisine', 'Papier aluminium:rouleaux, Film alimentaire:rouleaux, Papier cuisson:rouleaux'],
  ['Buanderie', 'Ménage', 'Lessive:bidons, Adoucissant:bidons, Liquide vaisselle:bouteilles, Éponges, Essuie-tout:rouleaux, Nettoyant multi-usage:bouteilles, Nettoyant WC:bouteilles, Sacs poubelle:rouleaux'],
  ['Salle de bain', 'Hygiène', 'Papier toilette:rouleaux, Dentifrice, Brosses à dents, Gel douche, Shampoing, Déodorant, Savon pour les mains, Mouchoirs:paquets, Coton']
];
// q: null veut dire « à compter » : le produit n'arrive pas dans les courses tant qu'on n'a rien indiqué.
export const listeDeDepart = () => LISTE.flatMap(([lieu, rayon, noms], i) => noms.split(', ').map((x, j) => {
  const [nom, unite = ''] = x.split(':');
  return { id: `b${i}-${j}`, nom, q: null, min: 1, unite, lieu, rayon };
}));
