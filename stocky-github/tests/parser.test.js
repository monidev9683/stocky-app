import test from 'node:test';
import assert from 'node:assert/strict';
import { comprendre, versUnite } from '../parser.js';

const P = [
  ['Thon', 'Conserves', 'boîtes'], ['Riz basmati', 'Pâtes, riz, semoule', 'sachets'], ['Riz long grain', 'Pâtes, riz, semoule', 'sachets'],
  ['Spaghetti', 'Pâtes, riz, semoule', 'paquets'], ['Penne', 'Pâtes, riz, semoule', 'kg'], ['Pâte à tartiner au chocolat', 'Tartinables'],
  ['Œufs', 'Frigo'], ['Café en grains', 'Épicerie'], ['Tomates et oignons', 'Conserves', 'conserve'], ['Beurre', 'Frigo'],
  ['Shampoing', 'Hygiène'], ['Brocoli', 'Surgelés', 'g'], ['Pizzas margherita', 'Plats'], ['Eau', 'Boissons'], ['Courgettes', 'Légumes frais']
].map(([nom, rayon, unite], id) => ({ id, nom, rayon, unite }));
const E = ['Courses alimentaires', 'Hygiène', 'Ménage', 'Essence et transport', 'Mon fils', 'Loisirs et sorties', 'Imprévus'];
const lire = t => {
  const r = comprendre(t, P, E);
  return { d: r.depense, a: r.actions.map(a => [a.faire, a.sur?.nom ?? a.choix.map(p => p.nom), a.sur ? versUnite(a.q, a.sur) : null]) };
};

test('plusieurs produits pris', () =>
  assert.deepEqual(lire("J'ai pris 2 boîtes de thon et une pizza").a, [['pris', 'Thon', 2], ['pris', 'Pizzas margherita', 1]]));
test('un nom qui contient « et » reste entier', () =>
  assert.deepEqual(lire("j'ai utilisé tomates et oignons").a, [['pris', 'Tomates et oignons', 1]]));
test('achat avec montant', () => {
  const r = lire("J'ai racheté 6 œufs et du café, 14,50 €");
  assert.deepEqual(r.a, [['achat', 'Œufs', 6], ['achat', 'Café en grains', 1]]);
  assert.deepEqual(r.d, { montant: 14.5, enveloppe: 'Courses alimentaires' });
});
test('achat hygiène', () => assert.equal(lire('acheté un shampoing 3 euros').d.enveloppe, 'Hygiène'));
test('dépense seule', () => {
  const r = lire("J'ai dépensé 110 balles d'essence");
  assert.deepEqual(r, { d: { montant: 110, enveloppe: 'Essence et transport' }, a: [] });
});
test('plus de beurre', () => assert.equal(lire("il n'y a plus de beurre").a[0][0], 'vide'));
test('il ne reste plus', () => assert.equal(lire('il ne reste plus de beurre').a[0][0], 'vide'));
test('fini avec un nombre = une seule unité', () => assert.deepEqual(lire("j'ai fini une pizza").a[0], ['pris', 'Pizzas margherita', 1]));
test('il reste', () => assert.deepEqual(lire('il reste 3 œufs').a[0], ['reste', 'Œufs', 3]));
test('ambigu : on demande', () => {
  assert.deepEqual(lire("j'ai pris du riz").a[0][1].slice(0, 2), ['Riz basmati', 'Riz long grain']);
  assert.ok(lire("j'ai pris des pâtes").a[0][1].includes('Spaghetti'));
});
test('poids', () => {
  assert.deepEqual(lire("j'ai pris 200 g de brocoli").a[0], ['pris', 'Brocoli', 200]);
  assert.deepEqual(lire("j'ai pris 500 g de penne").a[0], ['pris', 'Penne', 0.5]);
});
test('inconnu', () => assert.deepEqual(lire("j'ai pris du lait").a[0], ['pris', [], null]));
test('faute de frappe : on demande', () => assert.deepEqual(lire("j'ai pris une courgete").a[0][1], ['Courgettes']));
test('plusieurs poulets : on demande', () => {
  const L = ['Dés de poulet', 'Filet de poulet', 'Beurre', "Beurre à l'ail"].map((nom, id) => ({ id, nom }));
  assert.equal(comprendre("j'ai mangé du poulet", L, E).actions[0].choix.length, 2);
  assert.equal(comprendre("j'ai pris du beurre", L, E).actions[0].sur.nom, 'Beurre');
});
test('bavardage ignoré', () => assert.deepEqual(lire('bonjour').a, []));
test('les accents restent dans la question', () => assert.equal(comprendre("j'ai pris des pâtés", P, E).actions[0].dit, 'pâtés'));
test('erreurs du micro', () => {
  assert.deepEqual(lire("j'ai pris 2 tons").a[0], ['pris', 'Thon', 2]);
  assert.deepEqual(lire("j'ai pris deux boîtes de ton").a[0], ['pris', 'Thon', 2]);
});
test('liste de courses', () => {
  assert.deepEqual(lire('il faut 2 boîtes de thon et du beurre').a, [['liste', 'Thon', 2], ['liste', 'Beurre', 1]]);
  assert.equal(lire("ajoute du lait à la liste").a[0][0], 'liste');
  assert.equal(lire("j'ai dépensé 30 € de courses").d.enveloppe, 'Courses alimentaires');
});
test('abricots ne devient pas confiture', () => {
  const L = [{ id: 1, nom: "Confiture d'abricot" }];
  assert.equal(comprendre('il faut des abricots', L, E).actions[0].sur, undefined);
  assert.equal(comprendre('il faut de la confiture', L, E).actions[0].sur.nom, "Confiture d'abricot");
});
test('dépense de ménage', () => assert.equal(lire("j'ai dépensé 12 € de produits de ménage").d.enveloppe, 'Ménage'));
