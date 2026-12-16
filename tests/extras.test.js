import test from 'node:test';
import assert from 'node:assert/strict';
import { aSurveiller, joursAvant, direDate, texteListe, bilan, moisDernier } from '../extras.js';
const J = '2026-12-30';
test('dates de péremption', () => {
  const r = aSurveiller([{ nom: 'Yaourts', q: 2, perime: '2026-12-31' }, { nom: 'Jambon', q: 1, perime: '2026-12-28' }, { nom: 'Lait', q: 0, perime: '2026-12-30' }, { nom: 'Riz', q: 1, perime: '2027-06-01' }, { nom: 'Pain', q: 1 }], J);
  assert.deepEqual(r.vite.map(x => x.p.nom), ['Yaourts']); assert.deepEqual(r.depasses.map(x => x.p.nom), ['Jambon']);
  assert.equal(direDate(joursAvant({ q: 1, perime: '2026-12-31' }, J), '2026-12-31'), "jusqu'à demain"); assert.equal(joursAvant({ q: 1, perime: '2027-01-02' }, J), 3);
});
test('liste à partager', () => assert.equal(texteListe('Courses', [['Frais', ['Lait', 'Œufs (6)']]]), 'Courses\n\nFrais\n- Lait\n- Œufs (6)\n'));
test('budget tenu', () => {
  const d = [10, 20, 30].map((montant, i) => ({ montant, date: `2026-12-0${i + 1}` }));
  assert.deepEqual(bilan(d, 100, '2026-12-01', '2027-01-01'), { compte: true, reussi: true, reste: 40 });
  assert.equal(bilan(d, 50, '2026-12-01', '2027-01-01').reussi, false); assert.equal(bilan(d.slice(1), 100, '2026-12-01', '2027-01-01').compte, false);
  assert.equal(bilan([...d, { montant: 99, date: '2027-01-01' }], 100, '2026-12-01', '2027-01-01').reste, 40);
});
test('mois dernier', () => assert.deepEqual(moisDernier('2027-01-03'), { debut: '2026-12-01', fin: '2027-01-01' }));

import { numeroInternational, liensEnvoi } from '../extras.js';
test('numéros de téléphone', () => {
  for (const [s, n] of [['0470 12 34 56', '32470123456'], ['+32 470/12.34.56', '32470123456'], ['+32 (0)470 12 34 56', '32470123456'], ['0032470123456', '32470123456'], ['06 12 34 56 78', '33612345678'], ['0470 12', null], ['bonjour', null]]) assert.equal(numeroInternational(s), n, s);
});
test('liens WhatsApp et SMS', () => {
  const l = liensEnvoi('Pâtes & riz\n- Œufs', '32470123456');
  assert.equal(new URL(l.whatsapp).searchParams.get('text'), 'Pâtes & riz\n- Œufs'); assert.ok(l.sms.startsWith('sms:+32470123456?&body=P%C3%A2tes%20%26%20riz%0A'));
  assert.ok(liensEnvoi('x').whatsapp.startsWith('https://wa.me/?text='));
});

import { cumul, EXPLICATION, COULEURS, COULEURS_PRO } from '../extras.js';
test('courbe des dépenses', () => {
  const r = cumul([{ date: '2026-12-01', montant: 10 }, { date: '2026-12-03', montant: 5.5 }, { date: '2026-12-03', montant: 4.5 }], '2026-12-01', '2027-01-01', '2026-12-04');
  assert.equal(r.total, 31); assert.deepEqual(r.points.map(p => p.total), [10, 10, 20, 20]);
});
test('présentation courte, palettes séparées', () => { assert.ok(EXPLICATION.join(' ').split(/\s+/).length <= 105); assert.ok(!Object.keys(COULEURS).some(k => k in COULEURS_PRO)); });
