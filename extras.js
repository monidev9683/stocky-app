// Petits plus : couleurs, dates de péremption, liste à partager et réussites du budget.

// nom : [affiché, couleur forte, couleur des boutons]. Les teintes complètes sont dans style.css.
export const COULEURS = {
  epicerie: ['Épicerie', '#1c4a38', '#a8531d'], rose: ['Rose et mauve', '#6b3a86', '#b92b6c'], ocean: ['Océan', '#0b4a66', '#b4452a'],
  tomate: ['Tomate', '#8a2419', '#33683d'], ardoise: ['Ardoise', '#333c4a', '#2f62a8']
};

const jourN = s => Date.parse(s + 'T00:00:00Z') / 864e5;
// Jours avant la date notée : négatif si elle est dépassée, null s'il n'y a pas de date ou plus de stock.
export const joursAvant = (p, aujourdhui) => p.perime && p.q !== 0 ? jourN(p.perime) - jourN(aujourdhui) : null;
export function direDate(n, date) {
  if (n < 0) return 'date dépassée'; if (n === 0) return 'jusqu\'à aujourd\'hui'; if (n === 1) return 'jusqu\'à demain';
  return n < 7 ? `encore ${n} jours` : `jusqu'au ${date.slice(8)}/${date.slice(5, 7)}`;
}
export function aSurveiller(produits, aujourdhui) {
  const l = produits.map(p => ({ p, n: joursAvant(p, aujourdhui) })).filter(x => x.n != null && x.n <= 3).sort((a, b) => a.n - b.n);
  return { vite: l.filter(x => x.n >= 0), depasses: l.filter(x => x.n < 0) };
}

// groupes : [[catégorie, [« 2 boîtes de thon », ...]], ...]
export const texteListe = (titre, groupes) => `${titre}\n` + groupes.map(([g, l]) => `\n${g}\n${l.map(x => `- ${x}`).join('\n')}\n`).join('');

// Une période terminée est réussie si le budget a tenu. Avec moins de 3 dépenses notées, on ne peut pas le savoir.
export function bilan(depenses, vivre, debut, fin) {
  const d = depenses.filter(x => x.date >= debut && x.date < fin), reste = Math.round((vivre - d.reduce((t, x) => t + x.montant, 0)) * 100) / 100;
  return { compte: d.length >= 3 && vivre > 0, reussi: reste >= 0, reste };
}
export function moisDernier(aujourdhui) {
  const [a, m] = aujourdhui.split('-').map(Number), p = m === 1 ? [a - 1, 12] : [a, m - 1], s = x => String(x).padStart(2, '0');
  return { debut: `${p[0]}-${s(p[1])}-01`, fin: `${a}-${s(m)}-01` };
}
