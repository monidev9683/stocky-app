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

import { PASSE_DEPART, ALIMENTS, equilibre } from '../repas.js';
const E = { passe: PASSE_DEPART, viande: true };
test('enfant difficile : ni purée, ni légume refusé, toujours de la viande', () => {
  const l = proposer(RECETTES.filter(GENRES[''][1]), listeDeDepart(), E);
  assert.ok(l.length >= 12, String(l.length)); assert.ok(!l.some(a => /purée|Stoemp|parmentier|Omelette|Crêpes$/.test(a.recette.nom)));
  for (const a of l) { assert.ok(a.viande); for (const x of a.lignes) assert.ok(x.cache || x.cles.every(c => PASSE_DEPART.includes(c) || ['lait', 'farine', 'sucre', 'beurre', 'yaourt'].includes(c) || (c === 'pdt' && x.cles.includes('frites'))), a.recette.nom + ' ' + x.nom); }
});
test('le légume prévu devient un légume accepté', () => {
  const s = S([['Riz', 2], ['Filet de poulet', 1], ['Brocoli', 1], ['Haricots verts', 1]]);
  assert.equal(analyser(R('Riz au poulet'), s).lignes[2].produit.nom, 'Brocoli');
  assert.equal(analyser(R('Riz au poulet'), s, E.passe).lignes[2].produit.nom, 'Haricots verts');
});
test('trois idées variées', () => {
  const t = proposer(RECETTES, S([['Pâtes', 2], ['Riz', 2], ['Thon', 2], ['Viande hachée', 1], ['Filet de poulet', 1], ['Sauce tomate', 2], ['Brocoli', 1], ['Haricots', 1], ['Maïs', 1], ['Œufs', 6]])).slice(0, 3);
  assert.equal(new Set(t.map(a => a.recette.id)).size, 3); assert.ok(new Set(t.map(a => a.lignes.map(l => l.cle).find(c => ['thon', 'hache', 'poulet', 'oeufs'].includes(c)))).size > 1);
});
test('compléter un repas sans légume', () => assert.equal(equilibre(analyser(R('Croque-monsieur'), [], E.passe), S([['Compote de pommes', 2]]), E.passe).ajout, 'Compote de pommes'));

import { GENRES } from '../repas.js';
test('chaque type de repas a des idées, sans dessert au dîner', () => {
  for (const k of ['', 'vite', 'four', 'leger', 'douceur']) assert.ok(RECETTES.filter(GENRES[k][1]).length >= 5, k);
  assert.ok(!RECETTES.filter(GENRES[''][1]).some(r => r.nom === 'Crêpes'));
});
test('les recettes ont du goût, et les deux gratins sont différents', () => {
  for (const r of RECETTES) assert.ok(r.epices && r.quantites && r.etapes, r.nom);
  assert.ok(R('Gratin de pommes de terre').ing.includes('fromage'));
  assert.ok(R('Gratin dauphinois').ing.includes('ail') && !R('Gratin dauphinois').ing.includes('fromage'));
  assert.equal(analyser(R('Gratin dauphinois'), S([['Pommes de terre', 2], ['Crème fraîche', 1], ['Ail', 1]])).manquent, 0);
});
test('les idées changent chaque jour, et rien ne se perd', () => {
  const s = listeDeDepart().map(p => ({ ...p, q: 2 })), noms = n => proposer(RECETTES, s, null, n).map(a => a.recette.nom);
  const a = noms(1), b = noms(2);
  assert.ok(!a.slice(0, 3).some(x => b.slice(0, 3).includes(x)));
  assert.deepEqual(a, noms(1)); assert.deepEqual([...a].sort(), [...b].sort());
  assert.equal(proposer(RECETTES, s, null, 5)[0].manquent, 0);
});
test('risottos : le bon riz, le bon fromage et le bouillon', () => {
  assert.equal(RECETTES.filter(GENRES.risotto[1]).length, 10);
  const r = R('Risotto aux champignons'), a = analyser(r, S([['Riz', 0], ['Champignons', 1], ['Emmental', 0], ['Bouillon de poule', 2]]));
  assert.deepEqual(a.lignes.slice(0, 3).map(l => [l.etat, l.produit?.nom, l.aAcheter]), [['manque', undefined, 'riz à risotto'], ['ok', 'Champignons', 'champignons'], ['manque', undefined, 'parmesan']]);
  assert.equal(a.lignes.at(-1).etat, 'ok');
  assert.equal(analyser(r, S([['Riz', 2], ['Riz arborio', 1], ['Champignons', 1], ['Parmesan', 1]])).lignes[0].produit.nom, 'Riz arborio');
  assert.equal(analyser(r, [], ['champignons', 'fromage']).refuse, true);
});

test('un seul plat et batch cooking', () => {
  assert.equal(RECETTES.filter(GENRES.unplat[1]).length, 10); assert.equal(RECETTES.filter(GENRES.batch[1]).length, 4);
  assert.ok(!RECETTES.filter(GENRES[''][1]).some(GENRES.batch[1]));
});

test('risotto : le riz ordinaire ne suffit pas, et les repas chers sont écartés', async () => {
  const { estPasCher } = await import('../repas.js');
  assert.equal(analyser(R('Risotto au parmesan'), S([['Riz', 2], ['Parmesan', 1]])).lignes[0].etat, 'manque');
  assert.equal(analyser(R('Risotto au parmesan'), S([['Riz à risotto', 2], ['Parmesan', 1]])).manquent, 0);
  for (const n of ['Risotto au parmesan', 'Pâtes au thon', 'Chili']) assert.ok(estPasCher(R(n)), n);
  for (const n of ['Risotto aux crevettes', 'Risotto saumon et épinards', 'Agneau et semoule', 'Brochettes et riz']) assert.ok(!estPasCher(R(n)), n);
});

test('l\'emballage ne cache pas le produit', () => {
  const e = (r, nom) => analyser(R(r), S([[nom, 3]])).lignes[0].etat;
  for (const n of ['Sardines', 'Boîtes de sardines', 'Conserve de sardines', 'Filets de sardines', 'Mes sardines', "Boîte sardines à l'huile"]) assert.equal(e('Tartinade de sardines', n), 'ok', n);
  for (const n of ['Paquets de pâtes', 'Pâtes']) assert.equal(e('Pâtes au thon', n), 'ok', n);
  assert.equal(e('Omelette garnie', "Boîte d'œufs"), 'ok');
  for (const n of ['Boîtes de conservation', 'Sachets congélation', 'Paquet de chips']) assert.equal(e('Tartinade de sardines', n), 'manque', n);
});

test('mot-clé : frais, en conserve ou surgelé, le produit est reconnu', () => {
  const seul = (cle, nom) => analyser({ id: 'x', nom: 'x', ing: [cle], etapes: '' }, S([[nom, 1]])).lignes[0].etat;
  for (const [c, ...noms] of [['ratatouille', 'Ratatouille en conserve', 'Conserve de ratatouille', 'Conserves ratatouille'], ['petitspois', 'Petits pois surgelés', 'Boîte de petits pois', 'Petits pois frais'], ['epinards', 'Surgelé épinards', 'Épinards congelés'], ['carottes', 'Bio carottes', 'Mini carottes'], ['pates', 'Barilla pâtes'], ['sardines', 'Conserve : sardines', 'Petites sardines'], ['hache', 'Bœuf haché'], ['tomates', 'Grosses tomates']])
    for (const n of noms) assert.equal(seul(c, n), 'ok', n);
  for (const [c, n] of [['pommes', 'Jus de pommes'], ['beurre', 'Biscuits au beurre'], ['tomates', 'Sauce tomates'], ['lait', 'Chocolat lait'], ['olives', "Huile d'olives"], ['pommes', 'Pommes de terre'], ['pain', 'Coupe pain'], ['carottes', 'Purée carottes'], ['citron', 'Produit vaisselle au citron']]) assert.equal(seul(c, n), 'manque', n);
});
