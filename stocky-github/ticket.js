// Transforme le texte d'un ticket de caisse en lignes de produits, et devine à quel produit du stock elles correspondent.
import { norm, mots, chercher, proche } from './parser.js';

const PRIX = /(-?\s?\d{1,4}\s?[.,]\s?\d{2})\s*(?:€|eur)?\s*[a-z0-9%*]{0,2}\s*$/i;
const nombre = s => parseFloat(s.replace(/\s/g, '').replace(',', '.'));
const PAS_PRODUIT = /\b(tva|btw|sous.?total|subtota\w*|total\w*|totaal|payer|betalen|betaling|paiement|bancontact|maestro|mastercard|visa|carte|kaart|especes|cash|rendu|wisselgeld|monnaie|arrondi|remise|reduction|korting|promo\w*|bon d.achat|cheque|ticket|caisse|kassa|tel|merci|bedankt|montant|bedrag|solde|points?|ht|ttc|excl|incl|articles?|economise\w*|epargne\w*)\b/;
const MAGASINS = [[/\blidl\b/, 'Lidl'], [/\baldi\b/, 'Aldi'], [/colruyt/, 'Colruyt'], [/delhaize/, 'Delhaize'], [/carrefour/, 'Carrefour'], [/albert heijn/, 'Albert Heijn'], [/kruidvat/, 'Kruidvat'], [/\baction\b/, 'Action'], [/intermarche/, 'Intermarché']];

export function lireTicket(texte, aujourdhui) {
  const lignes = [], tout = norm(texte);
  let total = null, sur = false, date = null, avant = null; // avant : quantité écrite sur la ligne au-dessus du produit
  const d = tout.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20)?(\d{2})\b/);
  if (d) {
    const iso = `20${d[4]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`, age = (Date.parse(aujourdhui) - Date.parse(iso)) / 864e5;
    if (age >= 0 && age < 90) date = iso;
  }
  for (const brut of texte.split(/\r?\n/)) {
    const l = brut.replace(/[|_~«»]/g, ' ').replace(/\s+/g, ' ').trim(), n = norm(l);
    if (!l) continue;
    const prix = l.match(PRIX);
    if (/\b(total|totaal|a payer|te betalen)\b/.test(n) && !/sous|sub|tva|btw|\bht\b|articles?\b/.test(n)) {
      if (prix) { const v = nombre(prix[1]); if (!sur && v > 0) { total = v; sur = true; } }
      continue;
    }
    if (total == null && /bancontact|maestro|visa|mastercard|montant|bedrag/.test(n) && prix) { total = nombre(prix[1]); continue; }
    // « 2 x 0,89 », « 0,89 x 2 » ou « 0,532 kg x 1,99 », seuls sur leur ligne ou après le nom
    const poids = l.match(/(\d+[.,]\d{3}|\d+[.,]?\d*)\s*kg\s*[x*×]/i);
    const fois = !poids && (l.match(/(?:^|\s)(\d{1,2})\s*[x*×]\s*\d+[.,]\d{2}/i) || l.match(/\d+[.,]\d{2}\s*(?:€|eur)?\s*[x*×]\s*(\d{1,2})(?!\d|[.,]\d)/i));
    const q = poids ? { poids: Math.round(nombre(poids[1]) * 1000) } : fois ? { n: +fois[1] } : null;
    if (PAS_PRODUIT.test(n)) continue;
    let nom = l.replace(PRIX, '');
    if (q) nom = nom.slice(0, Math.max(0, nom.search(/\d+[.,]?\d*\s*(?:€|eur|kg)?\s*[x*×]/i)));
    nom = nom.replace(/[^\p{L}\d%)]+$/u, '').replace(/^[^\p{L}\d]+/u, '').replace(/^\d{4,}\s*/, '').trim();
    const lettres = (nom.match(/\p{L}/gu) || []).length;
    if (q && lettres < 3) { // quantité seule : elle complète le produit voisin
      const dernier = lignes.at(-1);
      if (dernier && dernier.q.seul && (!prix || !dernier.prix || Math.abs(dernier.prix - nombre(prix[1])) < .015 || q.poids || Math.abs(q.n * nombre((l.match(/\d+[.,]\d{2}/) || ['0'])[0]) - dernier.prix) < .03)) dernier.q = q;
      else avant = q;
      continue;
    }
    if (!prix || lettres < 3 || total != null) continue;
    const v = nombre(prix[1]);
    if (v <= 0 || v > 500) continue;
    const dansLeNom = nom.match(/^(\d{1,2})\s+(?=\p{L}{3})/u);
    lignes.push({ nom: dansLeNom ? nom.slice(dansLeNom[0].length) : nom, prix: v, q: q || avant || (dansLeNom ? { n: +dansLeNom[1] } : { n: 1, seul: true }) });
    avant = null;
  }
  return { lignes, total, date, magasin: MAGASINS.find(([re]) => re.test(tout))?.[1] || '' };
}

export const cleTicket = nom => mots(nom).join(' ') || norm(nom);

// memoire : { 'lait demi ecreme': 'id du produit' }, ce que la personne a choisi les fois d'avant.
export function deviner(nom, produits, memoire = {}) {
  const vu = memoire[cleTicket(nom)];
  if (vu === '-') return { ignorer: true, certain: true };
  const connu = vu && produits.find(p => p.id === vu);
  if (connu) return { produit: connu, certain: true };
  const r = chercher(nom, produits);
  if (r.sur && mots(r.sur.nom)[0] === mots(nom)[0]) return { produit: r.sur, certain: true };
  const q = mots(nom); let mieux = null, note = 0;
  for (const p of produits) {
    const m = mots(p.nom); if (!m.length) continue;
    const egaux = m.filter(x => q.some(t => proche(t, x) || (t.length > 3 && x.startsWith(t)))).length;
    const s = egaux / m.length + (q[0] && proche(q[0], m[0]) ? 1 : 0);
    if (s > note) { note = s; mieux = p; }
  }
  return note >= 1 ? { produit: mieux, certain: false } : { certain: false };
}
