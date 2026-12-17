// Comprend des phrases simples en français : « j'ai pris 2 thons et du riz ».
// Tout se passe dans le navigateur : pas de serveur, pas de clé d'API.

export const norm = s => String(s).toLowerCase()
  .replace(/œ/g, 'oe').replace(/[’`]/g, "'")
  .normalize('NFD').replace(/[̀-ͯ]/g, '');

const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8,
  neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, demi: 0.5, demie: 0.5 };
const UNITES = ('paquet boite sachet bouteille pot bocal bocaux conserve rouleau rouleaux bidon botte cube ' +
  'tupperware tranche brique canette barquette kg g gr gramme kilo l litre petite petit grand grande').split(' ');
const VIDES = new Set(('je j ai a as on nous tu il elle y en de d du des le la les l au aux et avec pour sans que qu ' +
  'mon ma mes ce cette ces encore aussi puis alors voila euh heu ben bah bon donc quelques peu tout toute toutes ' +
  'tous est sont etait dans frigo congelateur armoire placard buanderie maison aujourd hui hier matin midi soir ne pas plus ' +
  'me m reste restent reste avons suis c n s se sa son ses tiens pris prise prises prendre utilise utilisee ' +
  'utiliser mange mangee manger bu boire sorti sortie consomme cuisine jete jetee fini finie finis termine ' +
  'terminee vide achete achetee acheter rachete rachetee racheter ramene ajoute ajouter recu depense depenser ' +
  'faut faudrait manque besoin liste courses mettre mets stock stocks etageres placards remis remise remises remets remettre range rangee ranger ' +
  'paye payee payer coute euro euros balle balles fois').split(' '));
const racine = m => m.length > 3 ? m.replace(/[sx]$/, '') : m;
const UNITES_R = new Set(UNITES.map(racine));

// « viande hachée » veut dire « haché », et « petits pois » compte pour un seul mot (« petit » est ignoré ailleurs).
export const mots = s => norm(s).replace(/[^a-z0-9]+/g, ' ').replace(/\bviandes? hachees?\b/g, 'hache').replace(/\bpetits? pois\b/g, 'petitpois').trim().split(' ')
  .filter(m => m && !VIDES.has(m) && !/^\d/.test(m) && !(m in NOMBRES)).map(racine).filter(m => !UNITES_R.has(m));

const INTENTIONS = [
  ['liste', /\b(liste|il (me |m'en |nous )?(faut|faudrait|manque)|besoin)\b/],
  ['vide', /\b(plus (de|d|du|des|aucun|rien)\b|(fini|finie|finis|termine|terminee|vide)\b)/],
  ['reste', /\b(il (me |m'en |nous )?reste|reste|j'ai encore|on a encore|il y a encore)\b/],
  ['achat', /\b(r?achete\w*|ramene\w*|ajoute\w*|remis\w*|remets?|remettre|range\w*|recu|fait les courses)\b/],
  ['depense', /\b(depense\w*|paye\w*|coute\w*)\b/],
  ['pris', /\b(pris\w*|utilise\w*|mange\w*|bu|sorti\w*|consomme\w*|cuisine|jete\w*)\b/]
];

const ENVELOPPES = [
  ['Essence et transport', /\b(essence|diesel|carburant|plein|bus|train|parking|transport)\b/],
  ['Ménage', /\b(menage|menager|nettoyage|lessive|buanderie)\b/],
  ['Hygiène', /\b(hygiene|pharmacie|coiffeur|maquillage)\b/],
  ['Mon fils', /\b(fils|ecole|cantine|garderie)\b/],
  ['Enfants', /\b(enfants?|fils|fille|ecole|cantine|garderie)\b/],
  ['Loisirs et sorties', /\b(resto|restaurant|cinema|sortie|loisirs?|fast food|snack)\b/],
  ['Courses alimentaires', /\b(courses|lidl|aldi|colruyt|delhaize|carrefour|boulangerie|supermarche)\b/]
];

export function enveloppeDe(texte, noms) {
  const t = norm(texte);
  for (const n of noms) { const m = mots(n); if (m.length && m.every(x => mots(t).includes(x))) return n; }
  const e = ENVELOPPES.find(([n, re]) => noms.includes(n) && re.test(t));
  return e ? e[0] : null;
}

export function proche(a, b) { // une seule faute de frappe acceptée
  if (a === b) return true;
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, fautes = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++fautes > 1) return false;
    if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
  }
  return fautes + (a.length - i) + (b.length - j) <= 1;
}

// Renvoie { sur: produit } si on est certain, sinon { choix: [...] }.
export function chercher(requete, produits) {
  const q = mots(requete);
  if (!q.length) return { choix: [] };
  const liste = produits.map(p => ({ p, m: mots(p.nom), r: mots(p.rayon || '') }));
  // « 2 boîtes de tomates » : les tomates en conserve, pas les fraîches.
  if (/\b(boites?|conserves?)\b/.test(norm(requete))) {
    const b = liste.filter(x => /boite|conserve/.test(norm(x.p.unite || '')) && q.every(t => x.m.includes(t))), tot = b.filter(x => q.includes(x.m[0]));
    if ((tot.length ? tot : b).length === 1) return { sur: (tot.length ? tot : b)[0].p };
  }
  const egal = liste.filter(x => x.m.length === q.length && q.every(t => x.m.includes(t)));
  const debut = liste.filter(x => q.includes(x.m[0]) && q.every(t => x.m.includes(t)));
  const dedans = liste.filter(x => q.every(t => x.m.includes(t)));
  const rayon = liste.filter(x => q.every(t => x.r.includes(t)));
  const unis = (...l) => [...new Set(l.flat().map(x => x.p))].slice(0, 14);
  // « poulet » ne doit pas viser « Dés de poulet » s'il existe d'autres poulets.
  const unMot = p => norm(p.nom).replace(/\(.*\)/, '').trim().split(/[^a-z0-9]+/).filter(Boolean).length === 1;
  if (egal.length === 1) return q.length > 1 || dedans.length === 1 || unMot(egal[0].p)
    ? { sur: egal[0].p } : { choix: unis(egal, dedans) };
  if (egal.length) return { choix: unis(egal) };
  const bons = unis(debut, dedans, rayon);
  if (bons.length === 1) return { sur: bons[0] };
  if (bons.length) return { choix: bons };
  const flou = liste.filter(x => q.every(t => x.m.some(m => proche(t, m))));
  if (flou.length) return { choix: unis(flou) };
  const partiel = q.length > 1 ? liste.filter(x => q.some(t => t.length > 3 && x.m.includes(t))) : [];
  return { choix: unis(partiel) };
}

export const pas = p => p.unite === 'g' ? 100 : p.unite === 'kg' ? 0.5 : 1;

function quantite(clause) {
  const poids = clause.match(/(\d+(?:\.\d+)?)\s*(kg|kilos?|g|gr|grammes?)\b/);
  if (poids) return { poids: +poids[1] * (/^k/.test(poids[2]) ? 1000 : 1) };
  const n = clause.match(/(?:^|[\s'])(\d+(?:\.\d+)?)(?=[\s]|$)/);
  if (n) return { n: +n[1], dit: true };
  for (const m of clause.split(/[^a-z]+/)) if (m in NOMBRES) return { n: NOMBRES[m], dit: true };
  return { n: 1 };
}

export function versUnite(q, p) {
  if (q.poids != null) {
    if (p.unite === 'g') return q.poids;
    if (p.unite === 'kg') return q.poids / 1000;
    return 1;
  }
  return q.n * pas(p);
}

export function comprendre(texte, produits, enveloppes) {
  let t = ' ' + norm(texte).replace(/(\d),(\d)/g, '$1.$2') + ' ';
  // Le micro écrit souvent « tons » pour « thons » et « pattes » pour « pâtes ».
  t = t.replace(/\b(\d+|un|deux|trois|quatre|cinq|six|du|de|le|les|des)( (?:boites?|conserves?) de)? tons?\b/g, '$1$2 thon').replace(/\bpattes\b/g, 'pates');
  let montant = null;
  t = t.replace(/(\d+(?:\.\d+)?)\s*(?:€|euros?\b|balles?\b)\s*(\d{2}\b)?/, (_, a, c) => {
    montant = +a + (c ? +c / 100 : 0); return ' ';
  });
  // Les produits dont le nom contient « et » ou une virgule ne doivent pas être coupés en deux.
  for (const p of produits) {
    const n = norm(p.nom);
    if (/ et |,/.test(n) && t.includes(n)) t = t.replace(n, n.replace(/ et /g, ' ').replace(/,/g, ' '));
  }
  const ou = enveloppeDe(texte, enveloppes);
  const actions = [];
  const original = new Map(String(texte).toLowerCase().split(/[\s,;.!?]+|['’]/).flatMap(m => mots(m).map(r => [r, m])));
  if (/\bviandes? hachees?\b/.test(norm(texte))) original.set('hache', 'viande hachée');
  original.set('petitpoi', 'petits pois');
  let intention = null, achat = false;
  for (const clause of t.split(/,|;|\.\s|\bet\b|\bpuis\b/)) {
    const vu = INTENTIONS.find(([, re]) => re.test(clause));
    if (vu) intention = vu[0];
    const q = quantite(clause);
    let faire = intention || (montant != null ? 'depense' : 'pris');
    if (faire === 'depense') { if (ou) continue; faire = 'achat'; }
    if (faire === 'achat') achat = true;
    if (faire === 'vide' && q.dit && !/plus (de|d|du|des|aucun)\b/.test(clause)) faire = 'pris';
    const dit = mots(clause);
    if (!dit.length || (montant != null && ou && !chercher(clause, produits).sur)) continue;
    let trouve = chercher(clause, produits);
    // « abricots » sur la liste ne veut pas forcément dire « Confiture d'abricot » : on demande.
    if (faire === 'liste' && trouve.sur && !dit.includes(mots(trouve.sur.nom)[0])) trouve = { choix: [trouve.sur] };
    if (!intention && montant == null && !trouve.sur && !trouve.choix.length) continue; // « bonjour »
    actions.push({ faire, q, dit: dit.map(m => original.get(m) || m).join(' '), ...trouve });
  }
  let depense = null;
  if (montant != null) {
    const trouves = actions.map(a => a.sur).filter(Boolean);
    const tous = re => trouves.length && trouves.every(p => re.test(norm(p.rayon || '') + ' ' + norm(p.lieu || '')));
    const repli = tous(/menag|buanderie/) ? 'Ménage' : tous(/hygi|maquill|salle de bain/) ? 'Hygiène' : trouves.length || achat ? 'Courses alimentaires' : 'Imprévus';
    depense = { montant, enveloppe: ou || (enveloppes.includes(repli) ? repli : enveloppes[0]) };
  }
  return { actions, depense };
}

// Ce qu'on dicte pour la liste de courses. Le micro n'écrit pas de virgules : on coupe devant « du », « des », « 3 »…
// « je veux prendre du lait des œufs et 3 pizzas » devient ['du lait', 'des œufs', '3 pizzas'].
export function listeDictee(texte) {
  let t = ' ' + String(texte).toLowerCase().replace(/’/g, "'").replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, ' ').trim() + ' ';
  const debut = /^\s*(?:alors|bon|euh|donc|et|s'il te plaît|stocky|ajoute[rz]?|rajoute[rz]?|mets?|mettre|note[rz]?|prend(?:s|re)?|acheter|achète|racheter|avoir|(?:je|j'|on|tu)\s?(?:veux|voudrais|aimerais|vais|dois|peux|veut|va|doit|prends?|ai besoin|a besoin)|il (?:me |nous )?(?:faut|faudrait|manque)|bien|aussi)(?=\s)/;
  while (debut.test(t)) t = t.replace(debut, '');
  t = t.replace(/\s(?:dans|sur|à) (?:ma|la|les|mes) (?:liste(?: de courses)?|courses)(?=\s)/g, ' ').replace(/\ss'il te plaît(?=\s)/g, ' ');
  const nombre = '(?:\\d+(?:\\.\\d+)?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|quinze|vingt)';
  t = t.replace(new RegExp(`([^\\s,;]+) (?=(?:du|de la|de l'|des|${nombre})[\\s']?)(?=(?:du|de la|des|${nombre})\\s|de l')`, 'g'), (m, avant) =>
    new RegExp(`^(?:et|de|du|des|la|le|les|avec|sans|à|au|aux|pour|puis|${nombre})$`).test(avant) ? m : avant + ', ');
  return t.split(/[,;]|\.\s|\set\s|\spuis\s|\sainsi que\s/).map(x => x.trim().replace(/^(?:et|puis|aussi)\s+/, '').replace(/\.$/, '')).filter(x => mots(x).length);
}

// « cherche les yaourts » devient « yaourts ».
export const motCherche = t => String(t).toLowerCase().replace(/’/g, "'").trim().replace(/[.?!]+$/, '')
  .replace(/^(?:(?:stocky|je|cherche[rz]?|trouve[rz]?|montre[rz]?|moi|où est|où sont|est-ce qu'il (?:reste|y a)|il reste|j'ai)\s+)+/, '').replace(/^(?:(?:du|de la|des|les?|la|une?|mon|ma|mes)\s+|de l'|l')/, '').trim();

const nombres = t => ' ' + String(t).toLowerCase().replace(/’/g, "'").replace(/(\d)[\s\u00a0\u202f](\d{3})(?!\d)/g, '$1$2')
  .replace(/(\d+)\s*(?:€|euros?|balles?)\s*(?:et\s+)?(\d{2})(?!\d)(?!\s*(?:€|euros?))/g, '$1.$2 € ').replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, ' ').trim() + ' ';
const nettoyer = t => t.replace(/€|\beuros?\b|\bballes?\b|par mois/g, ' ').replace(/\s+/g, ' ').trim()
  .replace(/^(?:(?:et|puis|alors|euh|bon|j'ai|je|on a|paie|paye|payé|dépensé|mis|note[rz]?|ajoute[rz]?|une dépense|pour|en|de la|de l'|des|du|de|d'|chez|à|au|aux|les?|la|l'|mon|ma|mes|un|une|c'est|il y a|facture)(?:\s+|(?<='))|[,:;.]\s*)+/, '')
  .replace(/(?:\s+(?:et|puis|c'est|ça fait|coûte|à|de|pour|est|sont|:))+$|[,:;.\s]+$/g, '').trim();

// « 12 euros 50 de pharmacie hier »
export function lireDepense(texte, enveloppes) {
  let t = nombres(texte), jours = 0;
  t = t.replace(/\s(avant-hier|avant hier|hier|aujourd'hui)(?=\s|[,.])/, (_, q) => { jours = /avant/.test(q) ? 2 : q === 'hier' ? 1 : 0; return ' '; });
  const m = t.match(/(\d+(?:\.\d+)?)\s*(?:€|euros?|balles?)/) || t.match(/(\d+(?:\.\d+)?)/);
  return { montant: m ? +m[1] : null, enveloppe: enveloppeDe(texte, enveloppes), jours, quoi: nettoyer(nettoyer(m ? t.replace(m[0], ' ') : t).replace(/^(?:€|euros?)\s*/, '')) };
}
// « loyer 800, électricité 120 et eau 40 », ou « 800 euros de loyer et 120 euros d'électricité »
export function lireMontants(texte) {
  const t = nombres(texte), l = [], devant = /^\s*(?:(?:et|alors|euh|j'ai|je paie|je paye)\s+)*\d/.test(t), re = /(\d+(?:\.\d+)?)\s*(?:€|euros?|balles?)?/g;
  const trouves = [...t.matchAll(re)]; let fin = 0;
  trouves.forEach((m, i) => {
    const nom = nettoyer(devant ? t.slice(m.index + m[0].length, trouves[i + 1]?.index ?? t.length) : t.slice(fin, m.index)); fin = m.index + m[0].length;
    if (nom) l.push({ nom, montant: +m[1] });
  });
  return l;
}
