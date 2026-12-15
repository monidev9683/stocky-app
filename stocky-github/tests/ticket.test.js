import test from 'node:test';
import assert from 'node:assert/strict';
import { lireTicket, deviner } from '../ticket.js';

const LIDL = `LIDL BELGIUM
Rue de l'Exemple 12
Tel 0800 12345
                       EUR
LAIT DEMI ECREME    1,09 B
THON NATUREL   0,89 x 2   1,78 B
Bananes             1,32 B
  0,664 kg x 1,99 EUR/kg
Oeufs sol x10       2,49 B
Remise Lidl Plus   -0,50
Papier WC           3,99 A
Sous-total         10,17
A PAYER            10,17
Bancontact         10,17
TVA B 6%            0,35
15.12.26 18:42`;
test('ticket Lidl', () => {
  const r = lireTicket(LIDL, '2026-12-15');
  assert.equal(r.total, 10.17); assert.equal(r.date, '2026-12-15'); assert.equal(r.magasin, 'Lidl');
  assert.deepEqual(r.lignes.map(l => [l.nom, l.prix, l.q.n ?? l.q.poids]), [['LAIT DEMI ECREME', 1.09, 1], ['THON NATUREL', 1.78, 2], ['Bananes', 1.32, 664], ['Oeufs sol x10', 2.49, 1], ['Papier WC', 3.99, 1]]);
});
test('quantité sous le produit', () => {
  const r = lireTicket('Spaghetti 1,58\n2 x 0,79\nTOTAL EUR 1,58', '2026-12-15');
  assert.deepEqual(r.lignes.map(l => [l.nom, l.q.n]), [['Spaghetti', 2]]); assert.equal(r.total, 1.58);
});
test('texte sans ticket', () => assert.deepEqual(lireTicket('bonjour\nrien ici', '2026-12-15').lignes, []));
const P = ['Thon', "Huile d'olive", 'Papier WC', 'Filet de poulet', 'Riz basmati'].map((nom, i) => ({ id: 'p' + i, nom }));
test('deviner le produit', () => {
  assert.equal(deviner("THON HUILE OLIVE", P).produit.nom, 'Thon');
  assert.equal(deviner('FILET POULET 500G', P).produit.nom, 'Filet de poulet');
  assert.equal(deviner('PILES AAA', P).produit, undefined);
});
test('la mémoire passe en premier', () => {
  assert.equal(deviner('RZ BASM.', P, { 'rz basm': 'p4' }).produit.nom, 'Riz basmati');
  assert.equal(deviner('SAC CAISSE', P, { 'sac caisse': '-' }).ignorer, true);
});
