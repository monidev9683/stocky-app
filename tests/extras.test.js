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
