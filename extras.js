// Petits plus : couleurs, dates de péremption, liste à partager et réussites du budget.

// nom : [affiché, couleur forte, couleur des boutons]. Les teintes complètes sont dans style.css.
export const COULEURS = {
  epicerie: ['Épicerie', '#1c4a38', '#a8531d'], rose: ['Rose et mauve', '#6b3a86', '#b92b6c'], ocean: ['Océan', '#0b4a66', '#b4452a'],
  tomate: ['Tomate', '#8a2419', '#33683d'], ardoise: ['Ardoise', '#333c4a', '#2f62a8']
};

// Le côté Carré a ses propres teintes : des dégradés sombres et un métal. nom : [affiché, haut du dégradé, bas du dégradé, métal]
export const COULEURS_PRO = {
  graphite: ['Graphite et champagne', '#3a3d42', '#101113', '#c9ad7c'], nuit: ['Bleu nuit et acier', '#24405f', '#0a1626', '#a9b8c8'], bordeaux: ['Bordeaux et or rose', '#5e2433', '#220b12', '#d3a08c'],
  anglais: ['Vert anglais et laiton', '#23483c', '#091a15', '#c2a866'], titane: ['Titane et platine', '#59626d', '#23282e', '#d0d5da']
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

// « 0470 12 34 56 » devient « 32470123456 ». Sans indicatif : Belgique, ou France pour un 06 ou 07 à dix chiffres. null si le numéro est incomplet.
export function numeroInternational(s) {
  let n = String(s).replace(/\(0\)/g, '').replace(/[^\d+]/g, '');
  if (n.startsWith('+')) n = n.slice(1); else if (n.startsWith('00')) n = n.slice(2);
  else if (/^0[67]\d{8}$/.test(n)) n = '33' + n.slice(1); else if (/^0\d{8,9}$/.test(n)) n = '32' + n.slice(1); else if (!/^3[23]\d{8,9}$/.test(n)) return null;
  return /^[1-9]\d{8,14}$/.test(n) ? n : null;
}
// Ces liens ouvrent WhatsApp ou les SMS avec le texte déjà écrit. Sans numéro, on choisit le contact dans l'appli.
export const liensEnvoi = (texte, numero = '') => ({
  whatsapp: `https://wa.me/${numero}?text=${encodeURIComponent(texte)}`,
  sms: `sms:${numero ? '+' + numero : ''}?&body=${encodeURIComponent(texte)}` // « ?& » marche sur iPhone et sur Android
});

// Dépenses additionnées jour après jour, du début de la période jusqu'à aujourd'hui.
export function cumul(depenses, debut, fin, aujourdhui) {
  const a = jourN(debut), total = Math.max(1, jourN(fin) - a), vu = Math.min(total, Math.max(1, jourN(aujourdhui) - a + 1)), points = []; let t = 0;
  for (let i = 0; i < vu; i++) { const du = depenses.filter(x => jourN(x.date) - a === i).reduce((s, x) => s + x.montant, 0); t = Math.round((t + du) * 100) / 100; points.push({ i, du, total: t }); }
  return { points, total };
}

// Une période terminée est réussie si le budget a tenu. Avec moins de 3 dépenses notées, on ne peut pas le savoir.
export function bilan(depenses, vivre, debut, fin) {
  const d = depenses.filter(x => x.date >= debut && x.date < fin), reste = Math.round((vivre - d.reduce((t, x) => t + x.montant, 0)) * 100) / 100;
  return { compte: d.length >= 3 && vivre > 0, reussi: reste >= 0, reste };
}
export function moisDernier(aujourdhui) {
  const [a, m] = aujourdhui.split('-').map(Number), p = m === 1 ? [a - 1, 12] : [a, m - 1], s = x => String(x).padStart(2, '0');
  return { debut: `${p[0]}-${s(p[1])}-01`, fin: `${a}-${s(m)}-01` };
}

// L'explication de l'appli : affichée dans « Comment ça marche » et lue par la voix de l'appareil (environ 30 secondes).
export const EXPLICATION = [
  'Salut, moi c\'est Stocky ! Je réunis ton stock, tes repas et ton budget.',
  'Appuie sur plus quand tu as un produit, et sur moins quand il n\'y en a plus : il part dans tes courses.',
  'Pour aller plus vite, touche le micro et dis par exemple : j\'ai pris deux boîtes de tomates.',
  'Avec l\'interface Fun, les enfants participent : ils comptent ce qu\'il y a dans les placards et me le disent au micro, même sans savoir lire.',
  'Je te propose des repas avec ce que tu as, et je t\'aide à suivre ton budget.'
];
