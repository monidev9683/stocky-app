import test from 'node:test';
import assert from 'node:assert/strict';
import { listeDeDepart, manquants } from '../base.js';
import { comprendre, norm } from '../parser.js';
import { RECETTES, analyser } from '../repas.js';

const L = listeDeDepart(), nom = t => comprendre(t, L, []).actions.map(a => a.sur?.nom);
test('aucun produit en double', () => {
  assert.equal(new Set(L.map(p => norm(p.nom))).size, L.length);
  assert.equal(new Set(L.map(p => p.id)).size, L.length);
});
test('chaque produit de la liste est reconnu quand on dit son nom', () => {
  for (const p of L) assert.deepEqual(nom(`j'ai pris 2 ${p.nom}`), [p.nom], p.nom);
});
test('façons de parler', () => {
  assert.deepEqual(nom('il me reste 2 ailes de poulet et un chou-fleur'), ['Ailes de poulet', 'Chou-fleur']);
  assert.deepEqual(nom("j'ai pris de la viande hachée de porc"), ['Haché de porc']);
  assert.deepEqual(nom("j'ai mangé des chicons"), ['Chicons (endives)']);
  assert.ok(comprendre("j'ai pris du poulet", L, []).actions[0].choix.length > 3);
  assert.ok(comprendre("j'ai pris de la viande hachée", L, []).actions[0].choix.length >= 3);
});
test('compléter ne double rien', () => {
  assert.equal(manquants(L).length, 0);
  const m = manquants([{ nom: 'aubergine' }, { nom: 'Patate douce' }]).map(p => p.nom);
  assert.ok(!m.includes('Aubergines') && !m.includes('Patates douces') && m.includes('Poireaux'));
});
test('les nouveaux produits servent dans les repas', () => {
  const va = (n, cle) => RECETTES.some(r => analyser(r, [{ id: 'a', nom: n, q: 2, unite: '' }]).lignes.some(l => l.etat === 'ok' && l.cle === cle));
  for (const [n, c] of [['Filets de dinde', 'poulet'], ['Dos de poulet', 'poulet'], ['Limande', 'poisson'], ['Émincé de gyros', 'pita'], ['Cordons bleus au porc', 'panes'], ['Haché de bœuf', 'hache'], ['Choux de Bruxelles', 'choux']]) assert.ok(va(n, c), n);
  assert.ok(!va('Cordons bleus à la volaille', 'poulet') && !va('Jambon de dinde', 'poulet'));
});
