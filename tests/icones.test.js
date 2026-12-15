import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ICONES, nomIcone } from '../icones.js';
import { RECETTES } from '../repas.js';
test('chaque dessin de l\'appli a son icône au trait', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const tous = new Set([...app.matchAll(/'(\p{Extended_Pictographic}\uFE0F?)'/gu)].map(m => m[1]).concat(RECETTES.map(r => r.dessin), app.match(/const PALETTE = \(([^;]+)\)\.split/)[1].match(/\p{Extended_Pictographic}\uFE0F?/gu)));
  assert.ok(tous.size > 90); assert.deepEqual([...tous].filter(e => e !== '🛒' && nomIcone(e) === 'chariot'), []);
});
test('que des lignes droites', () => { for (const [n, d] of Object.entries(ICONES)) assert.match(d, /^[MLHVZ\d. ]+$/, n); });
