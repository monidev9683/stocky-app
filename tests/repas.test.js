import test from 'node:test';
import assert from 'node:assert/strict';
import { RECETTES, analyser, proposer } from '../repas.js';
import { listeDeDepart } from '../base.js';

const S = l => l.map(([nom, q, unite = ''], i) => ({ id: 'p' + i, nom, q, unite }));
const R = n => RECETTES.find(r => r.nom === n);
test('tout est là', () => {
  const a = analyser(R('Pâtes au thon'), S([['Spaghetti', 3, 'paquets'], ['Thon', 5, 'boîtes'], ['Sauce tomate ricotta', 1, 'pot']]));
  assert.equal(a.manquent, 0); assert.deepEqual(a.lignes.slice(0, 3).map(l => [l.produit.nom, l.q]), [['Spaghetti', .5], ['Thon', 1], ['Sauce tomate ricotta', 1]]);
});
test('ce qui manque et ce qui reste à compter', () => {
  const a = analyser(R('Croque-monsieur'), S([['Pain blanc', 1], ['Jambon', null], ['Fromage blanc', 2]]));
  assert.deepEqual(a.lignes.slice(0, 3).map(l => l.etat), ['ok', 'compter', 'manque']);
});
test('pas de confusion', () => {
  const s = S([['Épices poulet', 1], ['Soupe de poulet', 2], ['Pâte à tartiner au chocolat', 1], ['Crêpes jambon fromage', 8]]);
  assert.equal(analyser(R('Riz au poulet'), s).lignes[1].etat, 'manque');
  assert.equal(analyser(R('Pâtes sauce bolo'), s).lignes[0].etat, 'manque');
});
test('les repas faisables passent en premier', () => assert.equal(proposer(RECETTES, S([['Œufs', 6], ['Fromage', 1]]))[0].recette.nom, 'Omelette garnie'));
test('chaque ingrédient est connu et chaque recette est unique', () => {
  const tout = listeDeDepart(); for (const r of RECETTES) assert.ok(analyser(r, tout).total > 0);
  assert.equal(new Set(RECETTES.map(r => r.id)).size, RECETTES.length);
});
test('repas personnel', () => assert.equal(analyser({ perso: true, nom: 'x', ing: ['thon', 'citron'] }, S([['Thon', 2]])).manquent, 1));
