import { comprendre, enveloppeDe, lireDepense, lireMontants, listeDictee, motCherche, mots, norm, pas, proche, versUnite } from './parser.js';
import { listePdf } from './pdf.js';
import { lireTicket, deviner, cleTicket } from './ticket.js';
import { listeDeDepart, manquants } from './base.js';
import { RECETTES, GENRES, estPasCher, ALIMENTS, PASSE_DEPART, analyser, proposer, equilibre } from './repas.js';
import { COULEURS, COULEURS_PRO, EXPLICATION, cumul, joursAvant, direDate, aSurveiller, texteListe, numeroInternational, liensEnvoi, bilan, moisDernier } from './extras.js';
import { image } from './icones.js';

const CLE = 'stocky-v1';
const LIEUX = ['Frigo', 'Congélateur', 'Placard', 'Buanderie', 'Salle de bain'];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const eur = n => new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
const signe = n => n ? (n > 0 ? '+ ' : '− ') + eur(Math.abs(n)) : eur(0);
const num = n => new Intl.NumberFormat('fr-BE', { maximumFractionDigits: 3 }).format(n);
const net = n => Math.max(0, Math.round(n * 100) / 100);
const lireNombre = v => { const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const estJour = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const enJours = s => Date.parse(s + 'T00:00:00Z') / 864e5;
const court = s => `${s.slice(8)}/${s.slice(5, 7)}`;
const somme = l => l.reduce((t, x) => t + x, 0);

// Endroit proposé pour un produit nouveau, ou rangé dans l'ancien endroit « Armoire ».
const CUISINE = /aluminium|film alimentaire|papier cuisson|congelation/;
const lieuPour = (nom, rayon) => {
  const n = norm(nom), r = norm(rayon || '');
  if (CUISINE.test(n)) return 'Placard';
  if (/menag|entretien|nettoy|lessive|buanderie/.test(r) || /lessive|adoucissant|javel|eponge|nettoyant|detachant|serpilliere|lave-vaisselle|liquide vaisselle|sacs? poubelle|produit (pour le|de) sol|anti-calcaire/.test(n)) return 'Buanderie';
  if (/hygiene|maquillage|salle de bain/.test(r) || /shampoing|dentifrice|gel douche|deodorant|brosse a dent|papier (wc|toilette)|coton|serviettes? hygienique|tampon|rasoir/.test(n)) return 'Salle de bain';
  return 'Placard';
};

const neuf = () => ({
  version: 1, produits: [], depenses: [], panier: [], magasins: [], magasin: '', rayons: [], rayon: '', memoire: {}, plan: [], recettes: [], enfant: null, pourEnfant: false, reussites: [],
  budget: { revenus: 0, epargne: 0, factures: [], enveloppes: ['Courses alimentaires', 'Hygiène', 'Ménage', 'Essence et transport', 'Enfants', 'Loisirs et sorties', 'Imprévus'].map(nom => ({ nom, prevu: 0 })) }
});

/* ---------- données ---------- */
// L'ancienne enveloppe commune devient deux enveloppes qui se partagent son montant.
const COMMUNE = 'Hygiène et ménage';
const separer = l => l.some(e => e.nom === COMMUNE) && !l.some(e => e.nom === 'Hygiène' || e.nom === 'Ménage')
  ? l.flatMap(e => e.nom === COMMUNE ? [{ nom: 'Hygiène', prevu: Math.ceil(e.prevu / 2) }, { nom: 'Ménage', prevu: net(e.prevu - Math.ceil(e.prevu / 2)) }] : e) : l;
// Prix du ticket liés à la dépense : annuler une dépense retire ses prix.
function articlesValides(liste) {
  return Array.isArray(liste) ? liste.filter(l=>l && typeof l.produit==='string' && Number.isFinite(l.quantite) && l.quantite>0 && Number.isFinite(l.total) && l.total>0)
    .map(l=>({produit:l.produit,nom:String(l.nom||''),unite:String(l.unite||''),quantite:l.quantite,total:l.total})) : [];
}
function tarif(l) {
  const poids=['g','kg'].includes(l.unite);
  return {unite:poids?'kg':l.unite || 'unité',prix:l.total/(l.unite==='g'?l.quantite/1000:l.quantite)};
}
function prixConnus(depenses) {
  const index=new Map();
  for(const d of depenses) for(const l of d.articles||[]){
    const {prix,unite}=tarif(l),magasin=d.magasin||'Magasin non précisé', cle=norm(magasin)+'|'+unite;
    if(!index.has(l.produit))index.set(l.produit,new Map());
    const m=index.get(l.produit);
    if(!m.has(cle)||m.get(cle).date<=d.date)m.set(cle,{prix,unite,magasin,date:d.date,nom:l.nom});
  }
  return index;
}
function estimer(p,index,magasin,quantite) {
  const unite=p.unite==='g'?'kg':p.unite||'unité';
  const offres=[...(index.get(p.id)?.values()||[])].filter(x=>x.unite===unite).sort((a,b)=>b.date.localeCompare(a.date));
  const choisi=magasin||decouper(p.magasin||'')[0];
  const offre=choisi?offres.find(x=>norm(x.magasin)===norm(choisi)):offres[0];
  return {offres,cout:offre?Math.round(offre.prix*(p.unite==='g'?quantite/1000:quantite)*100)/100:null};
}
function prevision(liste){
  const index=prixConnus(db.depenses), lignes=new Map();let total=0,inconnus=0;
  for(const p of liste){
    const {offres,cout}=estimer(p,index,db.magasin,aPrendre(p));
    if(cout==null)inconnus++;else total+=cout;
    lignes.set(p.id,'<small class="prix-stocky">'+(cout==null?'Prix inconnu':esc(eur(cout))+' estimés')+'</small>'+offres.map(o=>'<small>'+esc(o.magasin)+' · '+esc(eur(o.prix))+' / '+esc(o.unite)+' · '+esc(o.date.split('-').reverse().join('/'))+'</small>').join(''));
  }
  const reste=db.budget.revenus?calcul().reste-total:null;
  const note=inconnus?' · '+inconnus+' sans prix, exclus du calcul.':'';
  const solde=reste==null?'':reste<-.004?'Dépassement de '+eur(-reste):'Budget restant après estimation : '+eur(Math.max(0,reste));
  const resume='<section class="bilan-prix" aria-live="polite"><b>'+ (inconnus?'Sous-total connu':'Liste estimée')+' · '+eur(total)+'</b><p>'+esc(solde)+esc(note)+'</p><small>Derniers prix relevés par magasin. Les promotions et les prix en rayon peuvent varier.</small></section>';
  return {resume,lignes};
}
function promos(mag){
 const lien=[['aldi','https://www.aldi.be/fr/offres.html'],['delhaize','https://www.delhaize.be/fr/promotions'],['carrefour','https://www.carrefour.be/fr/folders'],['colruyt','https://www.colruyt.be/fr/depliants?folder=depliant']].find(([nom])=>norm(mag||'').includes(nom));
 return lien?'<a target="_blank" rel="noopener noreferrer" href="'+lien[1]+'">Voir les promos de l’enseigne ↗</a>':'';
}
function historiquePrix(){
  const p=db.depenses.filter(d=>d.articles?.length).sort((a,b)=>b.date.localeCompare(a.date));
  if(!p.length)return '';
  return '<details class="bilan-prix"><summary>Tickets par magasin ('+p.length+')</summary>'+p.sort((a,b)=>(a.magasin||'').localeCompare(b.magasin||'')).map(d=>'<details><summary>'+esc(d.magasin||'Magasin non précisé')+' · '+esc(d.date.split('-').reverse().join('/'))+' · '+eur(d.montant)+'</summary>'+promos(d.magasin)+d.articles.map(l=>{
    const t=tarif(l);return '<p><b>'+esc(l.nom)+'</b> · '+num(l.quantite)+' '+esc(l.unite)+' · '+eur(l.total)+'<br>'+eur(t.prix)+' / '+esc(t.unite)+'</p>';
  }).join('')+'</details>').join('')+'</details>';
}

function valider(d) {
  if (!d || !Array.isArray(d.produits)) throw new Error('format');
  const b = d.budget || {}, base = neuf();
  const n = v => Number.isFinite(+v) ? +v : 0;
  return {
    version: 1,
    avant: d.avant && Array.isArray(d.avant.produits) ? valider({ ...d.avant, avant: null }) : null, // le vrai Stocky, mis de côté pendant l'exemple
    produits: d.produits.filter(p => p && p.nom).map(p => ({
      id: String(p.id || id()).replace(/[^\w-]/g, ''), nom: String(p.nom), q: p.q == null || !Number.isFinite(+p.q) ? null : p.unite === "kg" ? Math.max(0,Math.round(+p.q*1000)/1000) : net(+p.q), min: net(n(p.min)),
      unite: String(p.unite || ''), lieu: LIEUX.includes(p.lieu) ? p.lieu : lieuPour(p.nom, p.rayon), rayon: String(p.rayon || 'Divers'),
      magasin: String(p.magasin || ''), note: String(p.note || ''), dessin: String(p.dessin || '').slice(0, 16), perime: estJour(p.perime) ? p.perime : '', voulu: p.voulu ? Math.max(1, n(+p.voulu)) : 0, prendre: net(n(p.prendre)) })),
    depenses: (Array.isArray(d.depenses) ? d.depenses : []).map(x => ({ id: String(x.id || id()).replace(/[^\w-]/g, ''), date: String(x.date), montant: n(x.montant), enveloppe: x.enveloppe === COMMUNE ? 'Hygiène' : String(x.enveloppe), quoi: String(x.quoi || ''), magasin:String(x.magasin||''), articles:articlesValides(x.articles) })),
    panier: Array.isArray(d.panier) ? d.panier.map(String) : [],
    magasins: Array.isArray(d.magasins) ? d.magasins.map(String) : [], magasin: String(d.magasin || ''),
    rayons: Array.isArray(d.rayons) ? d.rayons.map(String) : [], rayon: String(d.rayon || ''),
    plan: (Array.isArray(d.plan) ? d.plan : []).filter(x => x && estJour(x.date)).map(x => ({ id: String(x.id || id()).replace(/[^\w-]/g, ''), date: x.date, r: String(x.r), e: !!x.e })),
    enfant: { passe: Array.isArray(d.enfant?.passe) ? d.enfant.passe.map(String) : [...PASSE_DEPART], viande: d.enfant ? !!d.enfant.viande : true }, pourEnfant: !!d.pourEnfant,
    reussites: (Array.isArray(d.reussites) ? d.reussites : []).filter(x => x && estJour(x.debut) && estJour(x.fin)).map(x => ({ debut: x.debut, fin: x.fin, reste: n(x.reste), ok: !!x.ok })),
    recettes: (Array.isArray(d.recettes) ? d.recettes : []).filter(x => x && x.nom).map(x => ({ id: String(x.id || id()).replace(/[^\w-]/g, ''), nom: String(x.nom), dessin: '🍽️', perso: true, ing: (x.ing || []).map(String).filter(Boolean), etapes: String(x.etapes || '') })),
    memoire: Object.fromEntries(Object.entries(d.memoire || {}).map(([k, v]) => [k, String(v)])),
    budget: {
      periode: estJour(b.periode?.debut) && estJour(b.periode?.fin) ? { debut: b.periode.debut, fin: b.periode.fin } : null,
      revenus: n(b.revenus), epargne: n(b.epargne),
      factures: (b.factures || []).map(f => ({ nom: String(f.nom), montant: n(f.montant) })),
      enveloppes: b.enveloppes?.length ? separer(b.enveloppes.map(e => ({ nom: String(e.nom), prevu: n(e.prevu) }))) : base.budget.enveloppes }
  };
}
const Reco = window.SpeechRecognition || window.webkitSpeechRecognition; // le micro
const VOIX = 'speechSynthesis' in window; // la lecture à voix haute
let numVoix = 0;
let db, vue = 'stock', lieu = 'Tout', filtre = '', attente = [];
const passe = [];
let style = 'fun';
try { if (localStorage.getItem('stocky-style') === 'carre') style = 'carre'; } catch { /* le style par défaut suffit */ }
// Chaque style garde sa propre couleur : on passe d'un monde à l'autre sans mélanger les palettes.
const couleurs = { fun: 'epicerie', carre: 'graphite' }, CLE_COULEUR = { fun: 'stocky-couleur', carre: 'stocky-couleur-pro' }, palette = () => style === 'carre' ? COULEURS_PRO : COULEURS;
try { const f = localStorage.getItem(CLE_COULEUR.fun), c = localStorage.getItem(CLE_COULEUR.carre); if (f in COULEURS) couleurs.fun = f; if (c in COULEURS_PRO) couleurs.carre = c; } catch { /* couleurs par défaut */ }
function colorer(c) {
  couleurs[style] = c; c === 'epicerie' ? delete document.body.dataset.couleur : document.body.dataset.couleur = c;
  $('meta[name=theme-color]').content = palette()[c][1];
  try { localStorage.setItem(CLE_COULEUR[style], c); } catch { /* non enregistré */ }
}
function habiller(s) {
  style = s; document.body.classList.toggle('carre', s === 'carre');
  for (const b of document.querySelectorAll('[data-style]')) b.setAttribute('aria-pressed', b.dataset.style === s);
  try { localStorage.setItem('stocky-style', s); } catch { /* non enregistré */ }
  colorer(couleurs[s]);
}
try { const s = localStorage.getItem(CLE); db = valider(s ? JSON.parse(s) : { produits: listeDeDepart() }); } catch { db = valider({ produits: listeDeDepart() }); }
const aCompter = () => db.produits.length > 0 && db.produits.every(p => p.q == null); // rien n'a encore été compté
function garder() {
  for (const p of db.produits) {
    if (p.q === 0) p.perime = ''; // plus de stock, plus de date
    if (!manque(p)) p.prendre = 0; // sorti de la liste, le choix de quantité est oublié
  }
  try { localStorage.setItem(CLE, JSON.stringify(db)); }
  catch { dire('Ton navigateur refuse d\'enregistrer. Quitte la navigation privée, puis réessaie.'); }
}
const photo = () => { passe.push(JSON.stringify(db)); if (passe.length > 20) passe.shift(); };
function annuler() {
  if (!passe.length) return;
  db = JSON.parse(passe.pop()); attente = []; garder(); dessiner(); dire('C\'est annulé.');
}
const noms = () => db.budget.enveloppes.map(e => e.nom);
const manque = p => p.voulu || (p.q != null && p.q < p.min);
// `voulu` est la quantité ajoutée à la main sur la liste de courses (0 : rien).
// `prendre` est la quantité choisie avec le sélecteur des courses : elle passe avant le calcul (0 : pas de choix).
const aPrendre = p => p.prendre || Math.max(pas(p), Number(p.voulu) || 0, p.unite === 'g' || p.unite === 'kg' ? net(p.min - (p.q ?? 0)) : Math.ceil(p.min - (p.q ?? 0)));
const accorder = (u, n) => !u || /^(k?g|[cm]?l|en cours)$/i.test(u) ? u : u.split(' ').map(m => {
  if (n < 2) return /aux$/.test(m) && !/eaux$/.test(m) ? m.replace(/aux$/, 'al') : m.replace(/(?<=..)[sx]$/, '');
  return /[sxz]$/.test(m) ? m : /al$/.test(m) ? m.replace(/al$/, 'aux') : /eau$/.test(m) ? m + 'x' : m + 's';
}).join(' ');
const avecUnite = (n, p) => `${num(n)}${p.unite && p.unite !== 'en cours' ? ' ' + accorder(p.unite, n) : ''}`;

/* ---------- magasins ---------- */
const SUGGESTIONS = ['Action', 'Albert Heijn', 'Aldi', 'Carrefour', 'Colruyt', 'Delhaize', 'Intermarché', 'Kruidvat', 'Lidl'];
const decouper = s => s.split(' / ').map(x => x.trim()).filter(Boolean);
const mesMagasins = () => [...new Set([...db.produits.flatMap(p => decouper(p.magasin)), ...db.magasins])].sort((x, y) => x.localeCompare(y, 'fr'));
const RAYONS = ['Boissons', 'Entretien et ménager', 'Épices et aromates', 'Fruits', 'Hygiène', 'Légumes frais', 'Pain', 'Poisson', 'Viande', 'Volaille'];
const mesRayons = () => [...new Set([...db.produits.map(p => p.rayon), ...db.rayons, ...RAYONS])].filter(x => x !== 'Divers').sort((x, y) => x.localeCompare(y, 'fr')).concat('Divers');
const aListe = () => db.produits.filter(p => manque(p) && (!db.rayon || p.rayon === db.rayon) && (!db.magasin || decouper(p.magasin).includes(db.magasin)));
function placer(p) { // un produit ajouté depuis la liste d'un magasin va dans ce magasin
  if (vue === 'courses' && db.magasin && !decouper(p.magasin).includes(db.magasin)) p.magasin = [...decouper(p.magasin), db.magasin].join(' / ');
  if (db.rayon && p.rayon !== db.rayon) db.rayon = ''; // sinon le produit ajouté resterait caché
  return `${p.nom} : sur la liste${vue === 'courses' && db.magasin ? ' ' + db.magasin : ''}`;
}

/* ---------- dessins ---------- */
const DESSINS = [
  [/(ciboulette|persil) hache/, '🌿'], [/(echalote|oignon)s?( \w+)? hache/, '🧅'], [/ail hache/, '🧄'], [/^vinaigre/, '🫙'], [/tomates? cerise/, '🍅'], [/^(fromage|ricotta)/, '🧀'], [/^cake/, '🍰'], [/^crepe/, '🥞'],
  [/creme (fraiche|liquide|entiere)/, '🥛'], [/papier (aluminium|cuisson)|film alimentaire/, '🍱'], [/goûter|pate a tartiner/, '🍫'],
  [/jus de pomme|bulles/, '🥤'], [/^epices/, '🌶️'], [/lave-vaisselle/, '🫧'], [/maretsu/, '🧀'], [/\bchips\b/, '🥨'],
  [/\bamande|noisette|\bnoix\b|cajou|pistache|fruits? secs?|\bpignon/, '🌰'], [/cacahuete|arachide/, '🥜'], [/noix de coco|\bcoco\b/, '🥥'], [/raisins? secs?/, '🍇'],
  [/croquettes? (pour )?(chat|chien)|\bchats?\b|\bchiens?\b|litiere/, '🐾'], [/couche|bebe/, '🍼'], [/bougie/, '🕯️'],
  [/citron/, '🍋'], [/\borange|clementine|mandarine/, '🍊'], [/ananas/, '🍍'], [/cerise/, '🍒'], [/kiwi/, '🥝'], [/melon/, '🍈'], [/pasteque/, '🍉'], [/mangue/, '🥭'], [/avocat/, '🥑'],
  [/salade|laitue|\broquette|\bmache\b/, '🥬'], [/champignon/, '🍄'], [/aubergine/, '🍆'], [/lentille/, '🫘'], [/gaufre/, '🧇'], [/croissant|viennoiserie/, '🥐'], [/glace/, '🍨'], [/bonbon/, '🍬'],
  [/merguez/, '🌭'], [/crevette|scampi|moules/, '🦐'], [/cordons? bleus?/, '🥩'], [/\bthe\b|tisane|infusion/, '🍵'], [/\bvin\b/, '🍷'], [/biere/, '🍺'], [/cereale|muesli|avoine/, '🥣'], [/moutarde/, '🫙'], [/origan|basilic|thym|laurier|menthe/, '🌿'],
  [/\boeufs?\b/, '🥚'], [/beurre/, '🧈'], [/pizza/, '🍕'], [/soupe|bouillon/, '🍲'], [/spaghetti|penne|pastine|bolo/, '🍝'], [/nouille/, '🍜'], [/\briz\b/, '🍚'],
  [/thon|sardine|maquereau|colin|saumon|fish|poisson/, '🐟'], [/fruits de mer/, '🦐'], [/poulet|dinde|nugget/, '🍗'], [/jambon|lardon|chorizo/, '🥓'],
  [/saucis|boudin|fricadelle/, '🌭'], [/hache|steak|porc|agneau|viande|paupiette|carbonade|cordon/, '🥩'],
  [/pommes? de terre|patate|croquette/, '🥔'], [/frites/, '🍟'], [/carotte/, '🥕'], [/brocoli|chou/, '🥦'], [/mais\b/, '🌽'], [/olive/, '🫒'],
  [/ketchup|tomate/, '🍅'], [/concombre|courgette|cornichon/, '🥒'], [/poivron/, '🫑'], [/oignon|echalote/, '🧅'], [/\bail\b/, '🧄'], [/epinard|poireau|celeri|navet|persil|ciboulette|herbe|estragon/, '🌿'],
  [/haricot|pois|flageolet/, '🫘'], [/banane/, '🍌'], [/fraise/, '🍓'], [/fruits des bois|myrtille/, '🫐'], [/peche|nectarine/, '🍑'], [/raisin/, '🍇'], [/poire/, '🍐'], [/pomme|pink lady/, '🍎'],
  [/vol-au-vent|croustillon|lumpia|aperitif/, '🥟'], [/petit pain|pain\b/, '🍞'], [/cookie|biscuit|oreo/, '🍪'], [/chocolat|nutella|cacao/, '🍫'], [/confiture|miel|agave/, '🍯'], [/crepe/, '🥞'], [/cake/, '🍰'],
  [/fromage|comte|gouda|gruyere|parmesan|ricotta|mozzarella/, '🧀'], [/yaourt|lait\b/, '🥛'], [/cafe/, '☕'], [/farine|semoule/, '🌾'], [/sucre|\bsel\b/, '🧂'],
  [/huile|vinaigre|sauce|mayonnaise|andalouse|samourai/, '🫙'], [/poivre|curcuma|paprika|cumin|cannelle|safran|epice|girofle|muscade|hanout|marocain/, '🌶️'],
  [/\beau\b/, '💧'], [/coca|fanta|jus|grenadine|cidre|bulles/, '🥤'], [/chips/, '🥔'],
  [/papier wc|toilette|essuie|mouchoir|rouleau/, '🧻'], [/dent/, '🪥'], [/rasoir/, '🪒'], [/shampoing|douche|cheveux|demaquill|creme|dissolvant|deodorant/, '🧴'],
  [/savon/, '🧼'], [/eponge/, '🧽'], [/lessive|adoucissant/, '🧺'], [/ampoule/, '💡'], [/pile/, '🔋'], [/sacs?\b/, '🛍️'], [/nettoyant|produit|javel|calcaire|lave-vaisselle|vaisselle|bicarbonate/, '🫧']
];
// Produit inconnu : on prend le dessin de sa catégorie, sinon un simple chariot.
const DESSINS_RAYON = [[/fruits secs|noix/, '🌰'], [/fruit/, '🍎'], [/legume/, '🥬'], [/epice|aromate|herbe/, '🌿'], [/volaille/, '🍗'], [/viande|boucherie/, '🥩'], [/charcuterie/, '🥓'], [/poisson/, '🐟'], [/fromage/, '🧀'], [/boisson/, '🥤'],
  [/pain|boulangerie/, '🍞'], [/gateau|dessert/, '🍪'], [/sauce/, '🫙'], [/pates|riz/, '🍝'], [/soupe/, '🍲'], [/conserve/, '🥫'], [/aperitif/, '🥨'], [/maquillage/, '💄'], [/hygiene/, '🧴'], [/entretien|menage/, '🧽'], [/anima/, '🐾'], [/frais/, '🥛'], [/surgele/, '🧊']];
const dessinAuto = p => { const n = norm(p.nom), r = norm(p.rayon); return (DESSINS.find(([re]) => re.test(n)) || DESSINS_RAYON.find(([re]) => re.test(r)))?.[1] || '🛒'; };
const dessin = p => esc(p.dessin) || dessinAuto(p);
const PALETTE = ('🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🫒 🥑 🍆 🥔 🥕 🌽 🌶️ 🫑 🥒 🥬 🥦 🧄 🧅 🍄 🥜 🫘 🌰 🌿 ' +
  '🍞 🥐 🥖 🥨 🥞 🧇 🧀 🍖 🍗 🥩 🥓 🍔 🍟 🍕 🌭 🥪 🌮 🥙 🥚 🍳 🍲 🥣 🥗 🧈 🧂 🥫 🍱 🍚 🍛 🍜 🍝 🍣 🍤 🥟 🐟 🦐 🦀 🌾 ' +
  '🍦 🍨 🍩 🍪 🎂 🍰 🍫 🍬 🍭 🍮 🍯 🍼 🥛 ☕ 🍵 🧃 🥤 💧 🍷 🍺 🥂 🧊 🫙 ' +
  '🧴 🧼 🪥 🪒 🧻 🧽 🪣 🧹 🧺 🫧 💄 💊 🩹 🕯️ 💡 🔋 🛍️ 🗑️ 🐾 🐱 🐶 🎁 ✏️ 🧸 🛒').split(' ');

/* ---------- budget ---------- */
function calcul() {
  // La période va d'une paie à la suivante. Sans paie notée, c'est le mois du calendrier.
  const b = db.budget, p = b.periode, mois = jour().slice(0, 7), d = db.depenses.filter(x => p ? x.date >= p.debut : x.date.startsWith(mois));
  const factures = somme(b.factures.map(f => f.montant)), vivre = b.revenus - factures - b.epargne, depense = somme(d.map(x => x.montant));
  const a = new Date(), jours = p ? Math.max(1, enJours(p.fin) - enJours(jour())) : new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate() - a.getDate() + 1;
  const quand = p ? `jusqu'à ta paie du ${court(p.fin)}` : 'ce mois-ci', retard = !!p && jour() >= p.fin;
  return { d, factures, vivre, depense, reste: vivre - depense, jours, quand, retard };
}
function humeur(hop) {
  const c = calcul(), part = c.vivre > 0 ? Math.min(1, Math.max(0, c.reste / c.vivre)) : db.produits.length ? .6 : .25;
  $('#niveau').setAttribute('y', 116 - part * 84);
  $('#argent').style.transform = `translateY(${part ? 112 - part * 72 : 140}px)`;
  $('#bouche').setAttribute('d', db.budget.revenus && c.reste < 0 ? 'M38 89 Q50 77 62 89' : part < .2 ? 'M39 85 L61 85' : 'M38 82 Q50 93 62 82');
  if (hop) { const b = $('#bocal'); b.classList.remove('hop'); b.getBoundingClientRect(); b.classList.add('hop'); }
}

/* ---------- Stocky parle ---------- */
let aVoix = false; // si on lui parle au micro en style Fun, Stocky répond à voix haute
function voixFr() { const note = v => (/^fr.BE/i.test(v.lang) ? 1 : 0) + (/natural|premium|enhanced|google|neural/i.test(v.name) ? 3 : 0); return speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang)).sort((x, y) => note(y) - note(x))[0]; }
function repondre(texte) { if (!VOIX) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texte), v = voixFr(); u.lang = v?.lang.replace('_', '-') || 'fr-FR'; if (v) u.voice = v; speechSynthesis.speak(u); }
/* ---------- installer l'appli ---------- */
let invite = null; const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; });
async function installer() {
  if (invite) { const i = invite; invite = null; i.prompt(); await i.userChoice; return; }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  ouvrir(`<h2>Mettre Stocky sur ton écran</h2><form><ol class="etapes">${(ios ? ['Ouvre cette page dans Safari.', 'Touche le bouton Partager, le carré avec une flèche vers le haut.', 'Choisis « Sur l\'écran d\'accueil », puis « Ajouter ».'] : ['Ouvre le menu du navigateur, les trois points.', 'Choisis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ».', 'Confirme.']).map(x => `<li>${x}</li>`).join('')}</ol><p>L'icône Stocky apparaît avec tes autres applis.</p><button type="button" class="plein" data-fermer>Compris</button></form>`, () => {});
}
function dire(texte, { lignes = [], annulable = false } = {}) {
  let h = `<p>${esc(texte)}</p>`;
  if (lignes.length) h += `<ul>${lignes.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`;
  const a = attente[0];
  if (a) h += `<p>${esc(a.question)}</p><div class="choix">${a.reponses.map((r, i) => `<button data-rep="${i}">${esc(r.texte)}</button>`).join('')}</div>`;
  if (annulable) h += '<button class="lien" data-annuler>Annuler</button>';
  $('#bulle').innerHTML = h; humeur(true);
  if (aVoix && style === 'fun') repondre([texte, ...lignes, a ? a.question : ''].filter(Boolean).map(x => x.replace(/\.$/, '')).join('. ')); // si on lui parle, Stocky répond à voix haute
}
function appliquer(p, faire, q) {
  const n = versUnite(q, p);
  if (faire === 'liste') { p.voulu = Math.max(1, n); p.prendre = 0; return placer(p); }
  if (faire === 'vide') { p.q = 0; return `${p.nom} : il n'y en a plus`; }
  if (faire === 'reste') { p.q = net(q.poids != null || p.unite === 'g' ? (q.poids != null ? n : q.n) : q.n); return `${p.nom} : ${avecUnite(p.q, p)}`; }
  if (faire === 'achat') { p.q = net((p.q ?? 0) + n); p.voulu = p.prendre = 0; return `${p.nom} : +${num(n)}, il y en a ${avecUnite(p.q, p)}`; }
  if (p.q == null) {
    attente.push({ question: `${p.nom} : il t'en reste combien ?`, reponses: [0, 1, 2, 3, 5].map(v => ({ texte: String(v), faire: () => { db.produits.find(x => x.id === p.id).q = v; return `${p.nom} : ${v}`; } })) });
    return null;
  }
  p.q = net(p.q - n);
  return `${p.nom} : ${p.q ? 'il en reste ' + avecUnite(p.q, p) : 'c\'était le dernier'}`;
}
const nommer = t => t.charAt(0).toUpperCase() + t.slice(1);
function nouveauSurListe(nom, n) {
  const rayon = vue === 'courses' && db.rayon || 'Divers';
  const p = { id: id(), nom: nommer(nom), q: 0, min: 0, unite: '', lieu: lieuPour(nom, rayon), rayon, magasin: '', note: '', voulu: n };
  db.produits.push(p); return placer(p);
}
function ajouterListe(texte) {
  const brut = texte.trim(), exact = db.produits.find(p => norm(p.nom) === norm(brut));
  if (exact) { attente = []; photo(); const choisi = exact.prendre, l = appliquer(exact, 'liste', { n: 1 }); exact.prendre = choisi; garder(); dessiner(); dire(l, { annulable: true }); }
  else ecouterPhrase('il faut ' + brut, brut.replace(/^(\d+|une?|du|de la|des|de l['’]|les?|la)\s*(?=\S)/i, m => /\s$|['’]$/.test(m) ? '' : m));
}
function ecouterPhrase(texte, brut, pourListe = false) {
  const r = comprendre(texte, db.produits, noms()), lignes = [], inconnus = [];
  attente = [];
  if (pourListe) for (const a of r.actions) a.faire = 'liste';
  if (brut && !r.actions.length) r.actions.push({ faire: 'liste', q: { n: 1 }, dit: brut, choix: [] });
  if (!r.actions.length && !r.depense) return dire('Je n\'ai pas compris. Essaie par exemple « j\'ai pris 2 boîtes de tomates » ou « j\'ai payé 30 € d\'essence ».');
  photo();
  for (const a of r.actions) {
    if (a.sur) { const l = appliquer(a.sur, a.faire, a.q); if (l) lignes.push(l); continue; }
    const nom = brut && r.actions.length === 1 ? brut : a.dit;
    if (a.faire === 'liste' && !a.choix.length) { lignes.push(nouveauSurListe(nom, a.q.n ?? 1)); continue; }
    if (a.choix.length) attente.push({ question: `« ${a.dit} », c'est lequel ?`, reponses: [
      ...a.choix.map(p => ({ texte: p.nom, faire: () => appliquer(db.produits.find(x => x.id === p.id), a.faire, a.q) })), a.faire === 'liste' ? { texte: `Autre : ${nom}`, faire: () => nouveauSurListe(nom, a.q.n ?? 1) } : { texte: 'Aucun', faire: () => null }] });
    else {
      inconnus.push(a.dit);
      const nom = nommer(a.dit);
      attente.push({ question: `Je ne connais pas « ${a.dit} ». Je l'ajoute ? Il est où ?`, reponses: [
        ...LIEUX.map(l => ({ texte: l, faire: () => { const q = a.faire === 'achat' || a.faire === 'reste' ? a.q.n ?? 1 : 0; db.produits.push({ id: id(), nom, q, min: 1, unite: '', lieu: l, rayon: 'Divers', magasin: '', note: '', voulu: 0 }); return `${nom} ajouté : ${num(q)}`; } })),
        { texte: 'Non', faire: () => null }] });
    }
  }
  if (r.depense) {
    db.depenses.push({ id: id(), date: jour(), montant: r.depense.montant, enveloppe: r.depense.enveloppe, quoi: texte });
    lignes.push(`${eur(r.depense.montant)} en ${r.depense.enveloppe}. ${db.budget.revenus ? `Il te reste ${eur(calcul().reste)} ${calcul().quand}.` : ''}`);
  }
  garder(); dessiner();
  dire(lignes.length ? 'C\'est noté.' : 'Une question avant de noter.', { lignes, annulable: lignes.length > 0 });
}

/* ---------- vues ---------- */
function choixUnite(u=''){
  return [...new Set(['','kg','g','bouteille','boîte','paquet','L','mL',u])].map(x=>'<option value="'+esc(x)+'" '+(x===u?'selected':'')+'>'+esc(x||'Unité (pièce)')+'</option>').join('');
}
function facteur(a,b){
  if(a===b)return 1;
  if(a==='kg'&&b==='g')return 1000;
  if(a==='g'&&b==='kg')return .001;
  return null;
}
function convertirChamp(champ,a,b){
  const k=facteur(a,b),q=lireNombre(champ.value);
  if(k&&q!=null)champ.value=String(Math.round(q*k*1000)/1000).replace('.',',');
}
function etiquettes(texte){
  const catalogue=[...db.produits,...manquants(db.produits)], resultat=new Map();
  for(const ligne of texte.split(/\n/)){
    const motsLus=' '+norm(ligne).replace(/[^a-z0-9]+/g,' ')+' ';
    const trouve=catalogue.filter(p=>norm(p.nom).length>=3&&motsLus.includes(' '+norm(p.nom).replace(/[^a-z0-9]+/g,' ')+' ')).sort((a,b)=>b.nom.length-a.nom.length)[0];
    if(trouve)resultat.set(norm(trouve.nom),trouve);
  }
  return [...resultat.values()];
}
function inventaire(){
  ouvrir(`<h2>Inventaire photo</h2><form><p>Photographie une étagère de près, noms bien visibles. Stocky lit les étiquettes connues sur cet appareil. Vérifie le nombre de produits et ajoute ceux sans étiquette.</p>
  <label>Où sont les produits ?<select name="endroit">${options(LIEUX,'Placard')}</select></label>
  <label>Prendre une photo<input type="file" capture="environment" accept="image/*" name="camera"></label>
  <label>Choisir une image<input type="file" accept="image/*" name="galerie"></label>
  <p id="etat" role="status"></p><ul class="ticket" id="releves"></ul><button type="button" class="second" id="plusInv">Ajouter une ligne</button>
  <p>Les quantités indiquées remplacent le stock des produits cochés. Aucun achat ne sera compté.</p>${pied('Enregistrer mon inventaire')}</form>`,(d,f)=>{
    const lignes=[],vus=new Set();
    for(const li of f.querySelectorAll('#releves li')){
      if(!li.querySelector('input').checked)continue;
      const [nomChamp,qChamp]=li.querySelectorAll('input:not([type=checkbox])'),[u,lieu]=li.querySelectorAll('select');
      const nom=nomChamp.value.trim(),q=lireNombre(qChamp.value),cle=norm(nom),p=db.produits.find(x=>norm(x.nom)===cle);
      const k=p?.unite?facteur(u.value,p.unite):1;
      if(!cle||vus.has(cle)||!(q>0)||!k){$('#etat').textContent='Vérifie les doublons, les quantités et les unités du stock existant.';nomChamp.focus();return false}
      vus.add(cle);
      const modele=listeDeDepart().find(x=>norm(x.nom)===cle);
      lignes.push({p,v:{nom,q:Math.round(q*k*1000)/1000,unite:p?.unite||u.value,lieu:lieu.value,rayon:p?.rayon||modele?.rayon||'Divers'}});
    }
    if(!lignes.length){$('#etat').textContent='Ajoute ou coche un produit.';return false}
    photo();
    for(const {p,v} of lignes)if(p)Object.assign(p,v);else db.produits.push({id:id(),min:0,magasin:'',dessin:'',note:'',voulu:0,...v});
    dire('Inventaire enregistré.',{annulable:true});
  });
  const f=boite.querySelector('form');
  function ligne(p={}){
    const li=document.createElement('li'),existe=db.produits.includes(p);
    li.innerHTML=`<label><input type="checkbox" checked> Ranger ${existe?'· stock actuel '+esc(String(p.q??'?'))+' '+esc(p.unite):''}</label><label>Produit<input value="${esc(p.nom||'')}"></label><div><label>Quantité<input inputmode="decimal" value="${p.unite==='g'||p.unite==='kg'?'':'1'}"></label><label>Unité<select>${choixUnite(p.unite)}</select></label></div><label>Endroit<select>${options(LIEUX,f.elements.endroit.value)}</select></label>`;
    $('#releves').append(li);
    const u=li.querySelector('select');let ancien=u.value;
    u.onchange=()=>{convertirChamp(li.querySelector('[inputmode]'),ancien,u.value);ancien=u.value};
  }
  $('#plusInv').onclick=()=>ligne();
  f.elements.camera.onchange=f.elements.galerie.onchange=e=>lirePhoto(e.target.files[0],texte=>{
    const candidats=etiquettes(texte);
    const connus=new Set([...f.querySelectorAll('#releves input:not([type]):not([inputmode])')].map(x=>norm(x.value)));
    const nouveaux=candidats.filter(p=>!connus.has(norm(p.nom)));
    nouveaux.forEach(ligne);
    $('#etat').textContent=nouveaux.length?nouveaux.length+' proposition(s). Vérifie les quantités.':'Aucune nouvelle étiquette connue. Essaie de plus près ou ajoute une ligne.';
  });
}
function vueStock() {
  if (!db.produits.length) return `<div class="vide"><h2 style="margin:0">Tes étagères sont vides</h2>
    <p>Pars d'une liste de produits courants, ajoute les tiens ou importe une sauvegarde.</p>
    <div class="rang"><button class="second" data-act="inventaire">Inventaire photo</button><button class="plein" data-act="base">Prendre la liste de départ</button><button class="lien" data-act="ajout">Ajouter un produit</button><button class="lien" data-act="import">Importer une sauvegarde</button><button class="lien" data-act="exemple">Voir un exemple</button></div></div>`;
  const f = norm(filtre.trim()).split(/\s+/).map(m => m.length > 3 ? m.replace(/[sx]$/, '') : m), l = db.produits.filter(p => { const n = norm(p.nom + ' ' + p.rayon); return (lieu === 'Tout' || p.lieu === lieu) && f.every(m => n.includes(m)); });
  const rayons = new Map(); for (const p of l) rayons.set(p.rayon, [...(rayons.get(p.rayon) || []), p]);
  const debut = aCompter() ? `<div class="vide debut"><h2>Organise ton stock comme bon te semble</h2><p>Cette liste est un point de départ. Appuie sur + pour ce que tu as, et sur − s'il n'y en a plus : le produit ira dans tes courses. Ajoute les aliments qui manquent, et touche un produit pour le modifier ou le supprimer.</p>${Reco ? '<p><b>Tu peux aussi parler.</b> Touche le micro en haut et dis par exemple « il me reste 6 œufs ».</p>' : ''}<div class="rang">${VOIX ? '<button class="plein" data-act="ecouter">Écouter l\'explication</button>' : '<button class="plein" data-act="aide">Comment ça marche</button>'}<button class="lien" data-act="import">Importer une sauvegarde</button><button class="lien" data-act="exemple">Voir un exemple rempli</button></div></div>` : '';
  // Tout en haut : la première chose qu'on voit.
  const accueil = `<div class="accueil"><button class="second" data-act="inventaire">Inventaire photo</button>${installee() ? '' : '<button class="plein" data-act="installer">Installer l\'appli</button>'}<button class="second" data-act="aide">Comment ça marche</button></div>`;
  return accueil + debut + bandeauDates() + `<div class="lieux">${['Tout', ...LIEUX].map(x => `<button data-lieu="${x}" aria-pressed="${x === lieu}">${x}</button>`).join('')}</div>
    <div class="outils"><input id="filtre" type="search" placeholder="Chercher un produit" aria-label="Chercher un produit" value="${esc(filtre)}"><button type="button" class="rond dicter" data-act="chercherVoix" aria-label="Chercher un produit à la voix">${MICRO}</button><button class="plein" data-act="ajout">Ajouter</button></div>
    <div id="rayons">${[...rayons].map(([r, ps]) => `<section><h2>${esc(r)}</h2><div class="etagere">${ps.map(tuile).join('')}</div></section>`).join('') || '<div class="vide"><p>Aucun produit ne correspond.</p></div>'}</div>
    <div class="rang">${manquants(db.produits).length ? '<button class="lien" data-act="completer">Ajouter les produits courants qui manquent</button>' : ''}<button class="lien" data-act="export">Télécharger ma sauvegarde</button><button class="lien" data-act="import">Importer une sauvegarde</button></div>`;
}
const dateCourte = p => { const n = joursAvant(p, jour()); return n == null ? '' : `<small class="${n <= 3 ? 'alerte' : ''}">${direDate(n, p.perime)}</small>`; };
function bandeauDates() {
  const { vite, depasses } = aSurveiller(db.produits, jour()), l = x => x.map(({ p, n }) => `<button class="lien" data-perime="${p.id}">${esc(p.nom)}</button> ${direDate(n, p.perime)}`).join(', ');
  return (vite.length || depasses.length) ? `<div class="vide debut dates">${vite.length ? `<h2>À manger vite</h2><p>${l(vite)}</p><button class="plein" data-vue="repas">Trouver un repas</button>` : ''}${depasses.length ? `<h2>Date dépassée</h2><p>${l(depasses)}. Vérifie-les, puis change la date ou retire-les du stock.</p>` : ''}</div>` : '';
}
const tuile = p => `<article class="produit ${manque(p) ? 'manque' : ''}" data-id="${p.id}">
  <button class="ouvrir" data-act="fiche"><span class="dessin" aria-hidden="true">${image(dessin(p))}</span><b>${esc(p.nom)}</b>${p.note ? `<small>${esc(p.note)}</small>` : ''}${dateCourte(p)}</button>
  <div class="compte"><button data-act="moins" aria-label="Retirer ${esc(p.nom)}">−</button><strong>${p.q == null ? '?' : num(p.q)}<span>${esc(p.q == null ? 'à compter' : accorder(p.unite, p.q))}</span></strong><button data-act="plus" aria-label="Ajouter ${esc(p.nom)}">+</button></div></article>`;

// Le sélecteur de quantité : − et +, ou on touche le nombre pour l'écrire.
const selecteur = p => { const n = aPrendre(p), u = p.unite === 'en cours' ? '' : accorder(p.unite, n);
  return `<div class="combien" role="group" aria-label="Quantité à acheter : ${esc(p.nom)}"><button type="button" data-combien="-1" data-pour="${p.id}" aria-label="Moins de ${esc(p.nom)}" ${n <= pas(p) ? 'disabled' : ''}>−</button><span><input data-quantite="${p.id}" inputmode="decimal" autocomplete="off" aria-label="Quantité de ${esc(p.nom)}" value="${num(n)}">${u ? `<small>${esc(u)}</small>` : ''}</span><button type="button" data-combien="1" data-pour="${p.id}" aria-label="Plus de ${esc(p.nom)}">+</button></div>`; };
function choisirQuantite(p, n) { photo(); p.prendre = net(n); garder(); dessiner(); }
const MICRO = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`;
function vueCourses() {
  const miens = mesMagasins(), opt = x => `<option ${x === db.magasin ? 'selected' : ''}>${esc(x)}</option>`;
  const l = aListe(), coches = l.filter(p => db.panier.includes(p.id));
  const ajout = `<div class="filtres"><label>Magasin<select id="magasin" class="champ"><option value="">Tous</option>${miens.length ? `<optgroup label="Mes magasins">${miens.map(opt).join('')}</optgroup>` : ''}<optgroup label="Autres magasins">${SUGGESTIONS.filter(x => !miens.includes(x)).map(opt).join('')}</optgroup><option value="+">Ajouter un magasin</option></select></label>
    <label>Catégorie<select id="rayon" class="champ"><option value="">Toutes</option>${options(mesRayons(), db.rayon)}<option value="+">Ajouter une catégorie</option></select></label></div>`
    + `<form class="outils" id="ajout-liste"><input name="x" list="connus" autocomplete="off" aria-label="Ajouter à la liste" placeholder="Écris ou dicte" required><button type="button" class="rond dicter" data-act="dicter" aria-label="Dicter ma liste de courses">${MICRO}</button><button class="plein">Ajouter</button></form><button class="plein large" data-act="ticket">Ajouter un ticket de caisse</button><datalist id="connus">${db.produits.map(p => `<option value="${esc(p.nom)}">`).join('')}</datalist>`;
  if (!l.length) return ajout + `<h2>${db.magasin || db.rayon ? 'Rien à racheter ici' : 'Rien à racheter'}</h2><p>Un produit arrive ici tout seul quand il passe sous son minimum.</p>`;
  const m = new Map(); for (const p of l) { m.set(p.rayon, [...(m.get(p.rayon) || []), p]); }
  const estimation=prevision(l);
  return ajout + estimation.resume + '<div class="rang" style="margin-top:6px"><button class="lien" data-act="partager">Envoyer la liste</button><button class="lien" data-act="pdf">Enregistrer en PDF</button></div>' + [...m].map(([k, ps]) => `<h2>${esc(k)}</h2><ul class="liste">${ps.map(p => { const c = db.panier.includes(p.id);
    return `<li class="${c ? 'pris' : ''}"><label><input type="checkbox" data-coche="${p.id}" ${c ? 'checked' : ''}><button type="button" class="mini" data-dessiner="${p.id}" aria-label="Changer le dessin de ${esc(p.nom)}">${image(dessin(p))}</button><span class="nom">${esc(p.nom)}${[db.magasin ? '' : p.magasin, p.note].filter(Boolean).map(x => `<small>${esc(x)}</small>`).join('')}${estimation.lignes.get(p.id)}</span></label>${selecteur(p)}${p.voulu && !(p.q != null && p.q < p.min) ? `<button class="croix" data-enlever="${p.id}" aria-label="Enlever ${esc(p.nom)} de la liste">×</button>` : ''}</li>`; }).join('')}</ul>`).join('')
    + (coches.length ? `<button class="plein fin" data-act="caisse">Ranger ${coches.length} produit${coches.length > 1 ? 's' : ''}</button>` : '');
}
// Les dépenses additionnées, face au rythme qui ferait durer le budget jusqu'au bout.
let courbe = null;
function graphique(c) {
  const p = db.budget.periode, m = jour().slice(0, 7), [an, mo] = m.split('-').map(Number), debut = p ? p.debut : m + '-01', fin = p && p.fin > jour() ? p.fin : p ? jour(new Date(Date.now() + 864e5)) : mo === 12 ? `${an + 1}-01-01` : `${an}-${String(mo + 1).padStart(2, '0')}-01`;
  if (c.vivre <= 0) return '';
  const { points, total } = cumul(c.d, debut, fin, jour()), L = 360, H = 196, g = 44, d = 10, h = 14, b = 26, haut = Math.max(c.vivre, points.at(-1).total) * 1.06;
  const X = j => g + j / total * (L - g - d), Y = v => h + (1 - v / haut) * (H - h - b), dern = points.at(-1), prevu = c.vivre * points.length / total, ecart = Math.round(prevu - dern.total);
  const brut = haut / 4, pas10 = 10 ** Math.floor(Math.log10(brut)), pasY = [1, 2, 2.5, 5, 10].map(k => k * pas10).find(v => v >= brut) || brut, grad = []; for (let v = 0; v <= haut; v += pasY) grad.push(v);
  const date = i => { const x = new Date(debut + 'T12:00'); x.setDate(x.getDate() + i); return court(jour(x)); }, trace = `M${X(0)} ${Y(0)}` + points.map(q => `L${X(q.i + 1).toFixed(1)} ${Y(q.total).toFixed(1)}`).join('');
  courbe = { points, X, Y, L, date, base: H - b };
  return `<h2>Mes dépenses jour après jour</h2><div class="courbe"><p id="lecture" role="status">${ecart >= 0 ? `Tu as dépensé ${eur(dern.total)}. C'est ${eur(ecart)} de moins que le rythme prévu.` : `Tu as dépensé ${eur(dern.total)}. C'est ${eur(-ecart)} de plus que le rythme prévu.`}</p>
    <svg id="courbe" viewBox="0 0 ${L} ${H}" role="img" aria-label="Dépenses additionnées : ${eur(dern.total)} sur ${eur(c.vivre)}, après ${points.length} jours sur ${total}"><defs><linearGradient id="fond-courbe" x1="0" y1="0" x2="0" y2="1"><stop class="f1"/><stop class="f2" offset="1"/></linearGradient></defs>
    ${grad.map(v => `<path class="grille" d="M${g} ${Y(v).toFixed(1)}H${L - d}"/><text x="${g - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${num(v)}</text>`).join('')}
    <text x="${g}" y="${H - 8}">${date(0)}</text><text x="${L - d}" y="${H - 8}" text-anchor="end">${date(total - 1)}</text><path class="prevu-l" d="M${X(0)} ${Y(0)}L${X(total)} ${Y(c.vivre).toFixed(1)}"/>
    <path fill="url(#fond-courbe)" d="${trace}L${X(points.length).toFixed(1)} ${Y(0)}Z"/><path class="reel" d="${trace}"/><g id="curseur"><path class="fil" d="M0 ${h}V${H - b}" visibility="hidden"/><circle r="5" cx="${X(points.length).toFixed(1)}" cy="${Y(dern.total).toFixed(1)}"/></g></svg>
    <p class="legende"><span><i class="l1"></i>Mes dépenses</span><span><i class="l2"></i>Rythme prévu</span></p></div>`;
}
function lireCourbe(e) { // on glisse le doigt ou la souris : la phrase du haut donne le jour touché
  const s = $('#courbe'); if (!s || !courbe) return; const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * courbe.L;
  const q = courbe.points.reduce((m, p) => Math.abs(courbe.X(p.i + 1) - x) < Math.abs(courbe.X(m.i + 1) - x) ? p : m), a = courbe.X(q.i + 1), f = s.querySelector('.fil'), c = s.querySelector('circle');
  f.setAttribute('visibility', 'visible'); f.setAttribute('transform', `translate(${a} 0)`); c.setAttribute('cx', a); c.setAttribute('cy', courbe.Y(q.total));
  $('#lecture').textContent = `Le ${courbe.date(q.i)} : ${q.du ? eur(q.du) + ' dépensés' : 'aucune dépense'}, ${eur(q.total)} en tout.`;
}
for (const t of ['pointerdown', 'pointermove']) document.addEventListener(t, e => { if (e.target.closest?.('#courbe')) lireCourbe(e); });
function vueBudget() {
  const b = db.budget, c = calcul();
  if (!b.revenus) return historiquePrix() + `<div class="vide"><h2 style="margin:0">Combien tu peux dépenser ?</h2><p>Écris ton salaire et tes factures fixes. Stocky calcule ce qu'il te reste.</p><div class="rang"><button class="plein" data-act="factures">Écrire mon salaire et mes factures</button><button class="lien" data-act="reglages">Tout régler</button></div></div>`;
  const noms_ = noms(), autres = somme(c.d.filter(x => !noms_.includes(x.enveloppe)).map(x => x.montant));
  const ligne = (t, n) => `<li><span class="nom">${t}</span><b class="${n > 0 ? 'entree' : ''}">${signe(n)}</b></li>`;
  const deLExemple = !db.avant && !ancienExemple() && budgetExemple() ? '<div class="vide debut exemple"><h2>Ces montants viennent de l\'exemple</h2><p>Les 2 000 €, le loyer et l\'énergie ne sont pas les tiens. Efface-les pour mettre ton budget.</p><button class="plein" data-act="viderBudget">Effacer et mettre mes montants</button></div>' : '';
  return historiquePrix() + `${deLExemple}<button class="plein large regler" data-act="reglages">Régler mon budget</button><div class="compte-haut"><section class="carte ${c.reste < 0 ? 'moins' : ''}"><i class="puce" aria-hidden="true"></i><svg class="ondes" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8q4 4 0 8M10 6q6 6 0 12M14 4q8 8 0 16"/></svg><span class="marque" aria-hidden="true">STOCKY</span><p>Il te reste ${c.quand}</p><p class="reste">${eur(Math.round(c.reste))}</p>
    <p>${c.reste >= 0 ? `Soit ${eur(Math.floor(c.reste / c.jours))} par jour, pendant ${c.jours} jour${c.jours > 1 ? 's' : ''}.` : 'Tu as dépassé ton budget.'}</p></section>
    <ul class="liste resume">${ligne('Revenus', b.revenus)}${ligne(`<button class="lien" data-act="factures">Factures fixes</button><small>${b.factures.length ? esc(b.factures.map(f => f.nom).join(', ')) : 'touche pour les écrire'}</small>`, -c.factures)}${ligne('Épargne', -b.epargne)}${ligne('Dépenses notées', -c.depense)}</ul></div>
    ${c.retard ? '<p class="alerte" style="margin-top:14px;font-weight:600">Ta paie devait arriver. Note-la pour repartir à zéro.</p>' : ''}
    <div class="rang"><button class="plein" data-act="depense">Noter une dépense</button><button class="lien" data-act="ticket">Ajouter un ticket</button><button class="lien" data-act="paie">J'ai reçu ma paie</button></div>
    ${db.reussites.some(x => x.ok) ? `<h2>Mes réussites</h2><ul class="badges">${db.reussites.filter(x => x.ok).slice(-6).reverse().map(x => `<li><span aria-hidden="true">${image('🏅')}</span><b>${esc(nomPeriode(x))}</b><small>${eur(x.reste)} de reste</small></li>`).join('')}</ul>` : ''}
    <h2>Mes factures fixes</h2><ul class="liste">${b.factures.map(f => `<li><span class="nom">${esc(f.nom)}</span><b>${signe(-f.montant)}</b></li>`).join('') || '<li><span class="nom">Aucune facture pour le moment</span></li>'}${b.factures.length ? `<li class="total-f"><span class="nom">Reste du salaire après les factures</span><b>${eur(b.revenus - c.factures)}</b></li>` : ''}</ul><div class="rang"><button class="plein" data-act="factures">${b.factures.length ? 'Modifier mes factures' : 'Ajouter mes factures'}</button></div>
    ${graphique(c)}
    <h2>Enveloppes</h2><div class="env">${b.enveloppes.map(e => { const d = somme(c.d.filter(x => x.enveloppe === e.nom).map(x => x.montant)), r = e.prevu - d;
      return `<div><p>${esc(e.nom)}<span>${r < 0 ? `${eur(-r)} de trop` : `reste ${eur(r)} sur ${eur(e.prevu)}`}</span></p><div class="jauge ${r < 0 ? 'moins' : ''}"><i style="width:${e.prevu ? Math.min(100, Math.max(0, r < 0 ? 100 : r / e.prevu * 100)) : 0}%"></i></div></div>`; }).join('')}${autres ? `<div><p>Autres<span>${eur(autres)}</span></p></div>` : ''}<div><p>Épargne<span>${b.epargne ? `${eur(b.epargne)} de côté ce mois-ci` : '<button class="lien" data-act="reglages">Choisir un montant</button>'}</span></p>${b.epargne ? '<div class="jauge"><i style="width:100%"></i></div>' : ''}</div></div>
    <h2>${b.periode ? `Dépenses depuis le ${court(b.periode.debut)}` : 'Dépenses du mois'}</h2>${c.d.length ? `<ul class="liste">${[...c.d].sort((x, y) => y.date.localeCompare(x.date)).map(x => `<li><span class="nom">${esc(x.quoi || x.enveloppe)}<small>${x.date.slice(8)}/${x.date.slice(5, 7)}, ${esc(x.enveloppe)}</small></span><b>${signe(-x.montant)}</b><button class="croix" data-suppr="${x.id}" aria-label="Supprimer cette dépense">×</button></li>`).join('')}</ul>` : '<p>Rien pour le moment.</p>'}`;
}
function dessiner() {
  document.body.classList.toggle('banque', vue === 'budget');
  $('#vue').innerHTML = bandeauExemple() + { stock: vueStock, courses: vueCourses, repas: vueRepas, budget: vueBudget }[vue]();
  for (const b of document.querySelectorAll('.bas button')) b.dataset.vue === vue ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  const actif = $('.lieux [aria-pressed=true]'); // l'onglet choisi reste visible
  if (actif) actif.parentElement.scrollLeft = actif.offsetLeft - (actif.parentElement.clientWidth - actif.offsetWidth) / 2;
  const n = db.produits.filter(manque).length; $('#nb').textContent = n || '';
  humeur();
}

/* ---------- repas ---------- */
let tour = 0; // quel groupe de trois idées on montre
const acceptes = e => e ? db.enfant.passe : null, enfantOuNon = () => db.pourEnfant ? db.enfant : null;
let genre = '', source = 'stock'; // source : « stock » (tout est là) ou « pascher » (quelques courses à faire)
const presse = () => new Set(aSurveiller(db.produits, jour()).vite.map(x => x.p.id));
function idees3(g = genre) { // les repas faisables qui utilisent ce qui périme bientôt passent devant
  const l = proposer(toutes().filter(GENRES[g][1]), db.produits, enfantOuNon(), enJours(jour())), s = presse(), utile = a => !a.manquent && a.lignes.some(x => x.etat === 'ok' && s.has(x.produit.id));
  return s.size ? [...l.filter(utile), ...l.filter(a => !utile(a))] : l;
}
const ideesOnglet = (g = genre) => idees3(g).filter(a => source === 'stock' ? !a.manquent : estPasCher(a.recette));
// La même toute la journée, parmi les repas faisables.
function recetteDuJour() {
  const l = idees3(''), prets = l.filter(a => !a.manquent && !a.inconnus), choix = (prets.length ? prets : l.slice(0, 6)).sort((x, y) => x.recette.id < y.recette.id ? -1 : 1);
  return choix[enJours(jour()) % choix.length];
}
// La recette du jour est déjà affichée : une autre, prise plus loin parmi les repas aussi faciles à faire, la remplace.
function sansDuJour(l, duJour) {
  const i = l.findIndex(a => a.recette === duJour?.recette); if (i < 0) return l;
  const [vu] = l.splice(i, 1); if (i > 2) return l;
  const pareils = l.slice(3).filter(a => a.manquent === vu.manquent && !a.inconnus === !vu.inconnus), autre = pareils[pareils.length >> 1];
  if (autre) { l.splice(l.indexOf(autre), 1); l.splice(i, 0, autre); }
  return l;
}
function remplirSemaine() {
  photo(); const pris = new Set(db.plan.filter(x => joursSemaine().includes(x.date)).map(x => x.r)), l = idees3('').filter(a => !pris.has(a.recette.id)); let n = 0;
  for (const d of joursSemaine()) if (l.length && !db.plan.some(x => x.date === d && recette(x.r))) { db.plan.push({ id: id(), date: d, r: l.shift().recette.id, e: db.pourEnfant }); n++; }
  garder(); dessiner(); dire(n ? `${n} repas ajouté${n > 1 ? 's' : ''} à ta semaine. Change ceux qui ne te plaisent pas.` : 'Ta semaine est déjà remplie.', { annulable: n > 0 });
}
const toutes = () => [...db.recettes, ...RECETTES], recette = x => toutes().find(r => r.id === x);
const nomJour = d => { const n = enJours(d) - enJours(jour()); return n === 0 ? 'Aujourd\'hui' : n === 1 ? 'Demain' : new Date(d + 'T12:00:00').toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric' }); };
const joursSemaine = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + i); return jour(d); });
const liste = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l.at(-1)}`;
function etatRepas(a) {
  const m = a.lignes.filter(l => !l.facultatif && l.etat === 'manque').map(l => l.nom), c = a.lignes.filter(l => !l.facultatif && l.etat === 'compter').map(l => l.nom);
  return m.length ? `<span class="alerte">À acheter : ${esc(liste(m))}</span>` : c.length ? `Regarde s\'il te reste : ${esc(liste(c))}` : 'Tout est dans ton stock';
}
function carteRepas(a) { const s = presse(), vite = [...new Set(a.lignes.filter(x => x.etat === 'ok' && s.has(x.produit.id)).map(x => x.produit.nom))]; const q = equilibre(a, db.produits, acceptes(db.pourEnfant));
      return `<button class="idee" data-recette="${a.recette.id}" data-enfant="${db.pourEnfant ? 1 : 0}"><span class="dessin" aria-hidden="true">${image(a.recette.dessin)}</span><span><b>${esc(a.recette.nom)}</b><small>${a.recette.temps ? `${a.recette.temps} min` : 'Mon repas'}${q.contient.length ? `, avec ${esc(liste(q.contient))}` : ''}</small>${q.ajout ? `<small>Pour compléter : ${esc(q.ajout.charAt(0).toLowerCase() + q.ajout.slice(1))}</small>` : ''}<small>${etatRepas(a)}</small>${vite.length ? `<small class="alerte">À manger vite : ${esc(liste(vite))}</small>` : ''}</span></button>`; }
// En « Repas pas chers », la liste des ingrédients et le bouton pour les courses sont visibles tout de suite.
const cartePasCher = a => `<div class="avec-courses">${carteRepas(a)}${a.recette.quantites ? `<p><b>${esc(a.recette.pour || 'Pour 4 personnes')} :</b> ${esc(a.recette.quantites)}</p>` : ''}${a.manquent ? `<button class="second" data-achats="${a.recette.id}">Ajouter ce qui manque aux courses</button>` : ""}</div>`;
function vueRepas() {
  const duJour = recetteDuJour();
  const prevus = db.plan.filter(x => recette(x.r)), jours = joursSemaine(), idees = source === 'stock' ? sansDuJour(ideesOnglet(), duJour) : ideesOnglet();
  if (tour * 3 >= idees.length) tour = 0;
  const manquants = prevus.filter(x => jours.includes(x.date)).some(x => analyser(recette(x.r), db.produits, acceptes(x.e)).manquent);
  const semaine = `<h2>Ma semaine</h2><button class="lien" data-act="remplirSemaine">Remplir ma semaine</button><ul class="liste semaine">${jours.map(d => { const l = prevus.filter(x => x.date === d);
    return `<li><b class="jour">${nomJour(d)}</b><div class="nom">${l.map(x => { const t = recette(x.r); return `<div class="prevu"><button class="titre" data-recette="${t.id}" data-plan="${x.id}" data-enfant="${x.e ? 1 : 0}"><span class="mini-d" aria-hidden="true">${image(t.dessin)}</span>${esc(t.nom)}<small>${x.e ? 'Pour l\'enfant. ' : ''}${etatRepas(analyser(t, db.produits, acceptes(x.e)))}</small></button><button class="croix" data-deplanifier="${x.id}" aria-label="Enlever ${esc(t.nom)}">×</button></div>`; }).join('')}<button class="lien" data-choisir="${d}">${l.length ? 'Ajouter' : 'Choisir un repas'}</button></div></li>`; }).join('')}</ul>
    ${manquants ? '<button class="plein large" style="margin-top:12px" data-act="repasCourses">Mettre ce qui manque dans les courses</button>' : ''}`;
  const haut = `<h2 style="margin-top:4px">On mange quoi ?</h2><p>Des idées de repas selon ce que tu as dans ton stock. Elles changent chaque jour.</p>
    <div class="qui" role="group" aria-label="Pour qui ?"><button data-qui="" aria-pressed="${!db.pourEnfant}">Tout le monde</button><button data-qui="1" aria-pressed="${db.pourEnfant}">Enfant difficile</button></div>
    ${db.pourEnfant ? '<button class="lien" data-act="gouts">Choisir ce qui passe et ce qui ne passe pas</button>' : ''}
    ${aCompter() || !db.produits.length ? '<p>Compte d\'abord quelques produits dans Stock, et les idées seront triées pour toi.</p>' : ''}
    ${duJour ? `<h2>Recette du jour</h2><div class="idees">${carteRepas(duJour)}</div>` : ''}
    <h2>Des idées de repas</h2>
    <div class="qui sources" role="group" aria-label="Quelles idées ?"><button data-source="stock" aria-pressed="${source === 'stock'}">Avec mon stock</button><button data-source="pascher" aria-pressed="${source === 'pascher'}">Repas pas chers</button></div>
    <p class="note">${source === 'stock' ? 'Rien à acheter, d\'après ton stock.' : 'Toutes les idées économiques, même si tu as déjà les ingrédients.'}</p>
    <div class="lieux genres">${Object.entries(GENRES).map(([k, [n]]) => `<button data-genre="${k}" aria-pressed="${k === genre}">${n} <i>${ideesOnglet(k).length}</i></button>`).join('')}</div>
    <div class="idees">${idees.slice(tour * 3, tour * 3 + 3).map(source === 'stock' ? carteRepas : cartePasCher).join('') || (source === 'stock' ? '<div class="vide"><p>Ton stock ne suffit pas pour ce type de repas.</p><button class="plein" data-source="pascher">Voir les idées pas chères</button></div>' : '<p>Aucune idée ici. Essaie un autre type de repas.</p>')}</div>
    <div class="rang">${idees.length > 3 ? '<button class="plein" data-act="autresRepas">Trois autres idées</button>' : ''}<button class="lien" data-act="monRepas">Ajouter mon propre repas</button></div>`;
  return haut + semaine;
}
const choixJour = (d = jour()) => `<select name="jour">${joursSemaine().map(x => `<option value="${x}" ${x === d ? 'selected' : ''}>${nomJour(x)}</option>`).join('')}</select>`;
function planifier(t, d, e) { photo(); db.plan = db.plan.filter(x => enJours(x.date) > enJours(jour()) - 30); db.plan.push({ id: id(), date: d, r: t.id, e: !!e }); dire(`${t.nom} : prévu ${nomJour(d).toLowerCase()}.`, { annulable: true }); }
// Une étape par phrase ou par ligne.
const etapes = t => t.etapes.split(/(?<=[.!?])\s+(?=\p{Lu})|\n+/u).map(x => x.trim()).filter(Boolean);
function ficheRepas(t, planId, e) {
  const a = analyser(t, db.produits, acceptes(e)), q = equilibre(a, db.produits, acceptes(e)), etats = { ok: 'en stock', compter: 'il t\'en reste ?', manque: 'à acheter' };
  ouvrir(`<h2>${esc(t.nom)}</h2><form><ul class="ingredients">${a.lignes.map(l => `<li class="${l.etat}"><b>${esc(l.etat === 'manque' || !l.produit ? nommer(l.nom) : l.produit.nom)}</b><span>${l.etat === 'manque' && l.facultatif ? 'facultatif' : etats[l.etat] + (l.cache ? ', à mixer' : '')}${l.etat === 'compter' ? ` <button type="button" data-reste="1" data-id="${l.produit.id}">Oui</button><button type="button" data-reste="0" data-id="${l.produit.id}">Non</button>` : ''}${l.etat === 'manque' && !l.refuse ? ` <button type="button" data-jenai="${a.lignes.indexOf(l)}">J\'en ai</button>` : ''}</span></li>`).join('')}</ul>
    ${q.ajout ? `<p>Pour compléter : ${esc(q.ajout.charAt(0).toLowerCase() + q.ajout.slice(1))}.</p>` : ''}
    ${t.quantites ? `<h3>${esc(t.pour || 'Pour 4 personnes')}</h3><ul class="quantites">${t.quantites.split(/, (?=\d|une? |8 )/).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${t.epices ? `<p><b>Pour le goût :</b> ${esc(t.epices)}.</p>` : ''}
    ${t.etapes ? `<h3>Les étapes</h3><ol class="etapes">${etapes(t).map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}<label>Prévoir pour${choixJour()}</label>
    <div class="rang"><button class="plein">Planifier</button><button type="button" class="plein" data-cuisine>Je l'ai cuisiné</button></div>
    <div class="rang" style="margin-top:0">${a.manquent ? '<button type="button" class="lien" data-manque>Ajouter ce qui manque aux courses</button>' : ''}${t.perso ? '<button type="button" class="lien alerte" data-oublier>Supprimer ce repas</button>' : ''}<button type="button" class="lien" data-fermer>Fermer</button></div></form>`, d => planifier(t, d.get('jour'), e));
  const titre = boite.querySelector('h2'); titre.tabIndex = -1; titre.focus(); boite.scrollTop = 0; // la fiche s'ouvre en haut, pas sur le choix du jour
  // « Il t'en reste ? » : la réponse met aussi le stock à jour.
  for (const b of boite.querySelectorAll('[data-reste]')) b.onclick = () => { photo(); db.produits.find(p => p.id === b.dataset.id).q = +b.dataset.reste; garder(); dessiner(); boite.close(); ficheRepas(t, planId, e); };
  // « J'en ai » : le produit est à la maison, mais Stocky ne le savait pas.
  for (const b of boite.querySelectorAll('[data-jenai]')) b.onclick = () => {
    photo(); const l = a.lignes[+b.dataset.jenai]; let p = l.produit || db.produits.find(x => norm(x.nom) === norm(l.aAcheter));
    if (!p) { nouveauSurListe(l.aAcheter, 1); p = db.produits.find(x => norm(x.nom) === norm(l.aAcheter)); }
    p.q = 1; p.voulu = 0; garder(); dessiner(); boite.close(); ficheRepas(t, planId, e); dire(`${p.nom} : c'est noté, tu en as. Corrige la quantité dans Stock.`, { annulable: true });
  };
  boite.querySelector('[data-cuisine]').onclick = () => { boite.close(); cuisiner(t, planId, e); };
  const m = boite.querySelector('[data-manque]'), o = boite.querySelector('[data-oublier]');
  if (m) m.onclick = () => { boite.close(); versCourses([[t, e]]); };
  if (o) o.onclick = () => { photo(); db.recettes = db.recettes.filter(x => x.id !== t.id); db.plan = db.plan.filter(x => x.r !== t.id); boite.close(); garder(); dessiner(); dire(`${t.nom} : supprimé.`, { annulable: true }); };
}
function cuisiner(t, planId, e) {
  const vus = new Set(), l = analyser(t, db.produits, acceptes(e)).lignes.filter(x => x.etat === 'ok' && !vus.has(x.produit.id) && vus.add(x.produit.id));
  ouvrir(`<h2>Qu'est-ce que tu as utilisé ?</h2><form><p>Corrige les quantités. Mets 0 s'il en reste encore.</p>${l.map((x, i) => `<label class="ligne utilise"><span>${esc(x.produit.nom)}<small>tu as ${esc(avecUnite(x.produit.q, x.produit))}</small></span><input name="u${i}" inputmode="decimal" value="${num(x.q)}"></label>`).join('') || '<p>Aucun produit de ton stock à retirer.</p>'}${pied('Retirer du stock')}</form>`, d => {
    photo(); l.forEach((x, i) => { x.produit.q = net(x.produit.q - Math.max(0, lireNombre(d.get('u' + i)) ?? 0)); });
    if (planId) db.plan = db.plan.filter(x => x.id !== planId);
    dire(`Bon appétit ! ${t.nom} : ton stock est à jour.`, { annulable: true });
  });
}
function versCourses(repas) {
  photo(); const mis = new Set();
  for (const [t, e] of repas) for (const l of analyser(t, db.produits, acceptes(e)).lignes) {
    if (l.facultatif || l.etat !== 'manque') continue;
    const p = l.produit || db.produits.find(x => norm(x.nom) === norm(l.aAcheter));
    if (p) p.voulu = p.voulu || 1; else nouveauSurListe(l.aAcheter, 1);
    mis.add(p ? p.nom : nommer(l.aAcheter));
  }
  garder(); dessiner(); dire(mis.size ? `Dans tes courses : ${liste([...mis])}.` : 'Il ne manque rien.', { annulable: mis.size > 0 });
}
function choisirRepas(d) {
  const l = idees3(''), opt = a => `<option value="${a.recette.id}">${esc(a.recette.nom)}</option>`, g = (t, f) => { const x = l.filter(f); return x.length ? `<optgroup label="${t}">${x.map(opt).join('')}</optgroup>` : ''; };
  ouvrir(`<h2>${nommer(nomJour(d))}</h2><form>${db.pourEnfant ? '<p>Repas adaptés à l\'enfant difficile.</p>' : ''}<label>Repas<select name="r">${g('Tout est dans ton stock', a => !a.manquent && !a.inconnus)}${g('Stock à compter', a => !a.manquent && a.inconnus)}${g('Il manque quelque chose', a => a.manquent)}</select></label>${pied('Planifier')}</form>`, f => { const t = recette(f.get('r')); if (!t) return false; planifier(t, d, db.pourEnfant); });
}
function gouts() {
  ouvrir(`<h2>Qu'est-ce qui passe ?</h2><form><p>Coche ce que l'enfant accepte de manger. Pour une allergie, vérifie toujours les étiquettes toi-même.</p><label class="ligne"><input type="checkbox" name="viande" ${db.enfant.viande ? 'checked' : ''}>Il lui faut de la viande à chaque repas</label>
    ${ALIMENTS.map(([t, o]) => `<fieldset><legend>${t}</legend>${Object.entries(o).map(([k, n]) => `<label class="ligne"><input type="checkbox" name="ok" value="${k}" ${db.enfant.passe.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</fieldset>`).join('')}${pied('Enregistrer')}</form>`, d => {
    photo(); db.enfant = { passe: d.getAll('ok'), viande: d.has('viande') }; tour = 0; dire('C\'est noté. Les idées tiennent compte de ses goûts.', { annulable: true });
  });
}
function monRepas() {
  ouvrir(`<h2>Ajouter mon repas</h2><form><label>Nom du repas${vocal('<input name="n" required>')}</label><label>Ingrédients, séparés par des virgules${vocal('<input name="i" required placeholder="riz, thon, maïs">')}</label><label>Recette ou remarque${vocal('<textarea name="e" rows="3"></textarea>')}</label>${pied('Ajouter')}</form>`, d => {
    const ing = d.get('i').split(',').map(x => x.trim()).filter(Boolean), nom = d.get('n').trim(); if (!nom || !ing.length) return false;
    photo(); db.recettes.push({ id: 'r' + id(), nom: nommer(nom), dessin: '🍽️', perso: true, ing, etapes: d.get('e').trim() }); dire(`${nommer(nom)} : ajouté à tes repas.`, { annulable: true });
  });
}

/* ---------- fenêtres ---------- */
const boite = $('#boite');
function ouvrir(html, valide) {
  boite.innerHTML = html; const f = boite.querySelector('form');
  f.onsubmit = e => { e.preventDefault(); if (valide(new FormData(f), f) === false) return; boite.close(); garder(); dessiner(); };
  boite.showModal();
}
// Dans une fenêtre : un micro à côté d'un champ, ou un bouton qui remplit tout.
const vocal = champ => `<span class="vocal">${champ}<button type="button" class="rond dicter" data-dicte="champ" aria-label="Dicter">${MICRO}</button></span>`;
const dictee = (quoi, exemple) => `<button type="button" class="second dictee" data-dicte="${quoi}">${MICRO}<span>Dicter</span></button><p class="note" id="dicte" role="status">Par exemple : « ${exemple} »</p>`;
function dicterFenetre(b) {
  const f = boite.querySelector('form'), etat = $('#dicte'), dis = t => { if (etat && f.isConnected) etat.textContent = t; }, quoi = b.dataset.dicte;
  if (quoi === 'champ') {
    const c = b.parentElement.querySelector('input,textarea'), avant = c.value.trim();
    return ecouter(b, c, '', t => { t = t.trim(); c.value = c.name === 'i' ? [avant, ...listeDictee(t).map(x => x.replace(/^(?:du|de la|de l'|des|les?|la|une?) ?/, ''))].filter(Boolean).join(', ') : c.tagName === 'TEXTAREA' && avant ? `${avant} ${t}` : nommer(t); }, t => { if (t) c.placeholder = t; });
  }
  ecouter(b, { set value(t) { dis(t); } }, 'Je t\'écoute.', t => {
    if (quoi === 'depense') {
      const x = lireDepense(t, noms()); if (x.montant) f.m.value = num(x.montant); if (x.enveloppe) f.e.value = x.enveloppe; if (x.quoi) f.q.value = nommer(x.quoi);
      if (x.jours) f.d.value = jour(new Date(Date.now() - x.jours * 864e5));
      return dis(x.montant ? 'C\'est rempli. Vérifie, puis touche Noter.' : 'Je n\'ai pas entendu le montant. Dis par exemple « 12 euros de pharmacie ».');
    }
    const l = lireMontants(t), mis = [], remplies = new Set(), precis = (n, nom) => / ou /.test(n) ? nommer(nom) : n; // « Loyer ou crédit » devient « Loyer » ou « Crédit voiture »
    for (const { nom, montant: m } of l) {
      const mm = mots(nom), champ = (c, n) => { c.value = num(m); mis.push(n); };
      if (/salaire|revenu|paie|paye|gagne/.test(norm(nom))) { champ(f.r, 'salaire'); continue; }
      if (f.s && /cote|epargne/.test(norm(nom))) { champ(f.s, 'épargne'); continue; }
      const proches = x => { const y = mots(x); return mm.some(q => y.some(z => proche(q, z))); };
      const lignes = [...f.querySelectorAll('.facture')], ligne = lignes.find(x => !remplies.has(x) && proches(x.querySelector('[name=fn]').value));
      if (ligne) { const c = ligne.querySelector('[name=fn]'); c.value = precis(c.value, nom); remplies.add(ligne); champ(ligne.querySelector('[name=fm]'), c.value); continue; }
      const env = f.e0 ? enveloppeDe(nom, noms()) : null, connue = FACTURES.find(proches);
      if (env && !connue) { champ(f[`e${noms().indexOf(env)}`], env); continue; }
      const n = connue ? precis(connue, nom) : nommer(nom); $('#lf').insertAdjacentHTML('beforeend', ligneFacture(n, m)); remplies.add($('#lf').lastElementChild); mis.push(n);
      for (const q of f.querySelectorAll('[data-facture]')) if (q.dataset.facture === n) q.remove();
    }
    f.dispatchEvent(new Event('input', { bubbles: true }));
    dis(mis.length ? `Noté : ${mis.join(', ')}. Vérifie, puis touche Enregistrer.` : 'Je n\'ai pas compris. Dis par exemple « loyer 800, électricité 120 ».');
  }, dis);
}
const options = (l, v) => l.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
const pied = (t, extra = '') => `<div class="rang"><button class="plein">${t}</button><button type="button" class="lien" data-fermer>Fermer</button>${extra}</div>`;
function fiche(p, choisirDessin = false) {
  const n = p || { nom: '', q: 1, min: 1, unite: '', lieu: lieu === 'Tout' ? 'Placard' : lieu, rayon: '', magasin: '', note: '' };
  const rayons = [...new Set(db.produits.map(x => x.rayon))];
  ouvrir(`<h2>${p ? 'Modifier' : 'Ajouter un produit'}</h2><form><label>Nom${vocal(`<input name="nom" required value="${esc(n.nom)}">`)}</label>
    <details class="palette" ${choisirDessin ? 'open' : ''}><summary><span id="apercu">${p ? dessin(p) : '🛒'}</span><u>Changer le dessin</u></summary>
      <div class="emojis"><button type="button" data-emoji="" class="auto">Laisser Stocky choisir</button>${PALETTE.map(e => `<button type="button" data-emoji="${e}" aria-label="Dessin ${e}">${e}</button>`).join('')}</div></details>
    <input type="hidden" name="dessin" value="${esc(n.dessin || '')}">
    <div class="deux"><label>Il en reste<input name="q" inputmode="decimal" value="${n.q == null ? '' : num(n.q)}"></label><label>Minimum<input name="min" inputmode="decimal" value="${num(n.min)}"></label></div>
    <div class="deux"><label>Unité<select name="unite">${choixUnite(n.unite)}<option value="@">Autre…</option></select><input name="autre" hidden placeholder="Mon unité"></label><label>Endroit<select name="lieu">${options(LIEUX, n.lieu)}</select></label></div>
    <div class="deux"><label>Catégorie<input name="rayon" list="lr" value="${esc(n.rayon)}"></label><label>Magasin<input name="magasin" list="lm" value="${esc(n.magasin)}"></label></div><datalist id="lr">${options(rayons)}</datalist><datalist id="lm">${options([...new Set([...mesMagasins(), ...SUGGESTIONS])])}</datalist>
    <label>À consommer jusqu'au<input type="date" name="perime" value="${esc(n.perime || '')}"></label>
    <label>Remarque<input name="note" value="${esc(n.note)}"></label>
    <label class="ligne"><input type="checkbox" name="voulu" ${n.voulu ? 'checked' : ''}>Mettre sur la liste de courses</label>
    ${pied(p ? 'Enregistrer' : 'Ajouter', p ? '<button type="button" class="lien alerte" data-effacer>Supprimer</button>' : '')}</form>`, d => {
    photo();
    const q = lireNombre(d.get('q')), v = { nom: d.get('nom').trim(), q: q == null ? null : d.get('unite')==='kg'?Math.round(q*1000)/1000:net(q), min: net(lireNombre(d.get('min')) ?? 0), unite: d.get('unite')==='@'?d.get('autre').trim():d.get('unite'), lieu: d.get('lieu'), rayon: d.get('rayon').trim() || 'Divers', magasin: d.get('magasin').trim(), note: d.get('note').trim(), dessin: d.get('dessin'), perime: estJour(d.get('perime')) ? d.get('perime') : '', voulu: d.has('voulu') ? n.voulu || 1 : 0 };
    if (!v.nom) return false;
    p ? Object.assign(p, v) : db.produits.push({ id: id(), ...v });
    dire(`${v.nom} : c'est ${p ? 'modifié' : 'ajouté'}.`, { annulable: true });
  });
  const champs=boite.querySelector('form').elements;
  let precedent=champs.unite.value;
  champs.unite.onchange=()=>{
    const u=champs.unite.value;
    champs.autre.hidden=u!=='@';champs.autre.required=u==='@';
    for(const c of [champs.q,champs.min])convertirChamp(c,precedent,u);
    precedent=u;
  };
  const e = boite.querySelector('[data-effacer]');
  if (e) e.onclick = () => { photo(); db.produits = db.produits.filter(x => x !== p); boite.close(); garder(); dessiner(); dire(`${p.nom} : supprimé.`, { annulable: true }); };
}
function depense() {
  ouvrir(`<h2>Noter une dépense</h2><form>${dictee('depense', '12 euros de pharmacie')}<label>Montant en euros<input name="m" inputmode="decimal" placeholder="0" required></label><label>Enveloppe<select name="e">${options(noms())}</select></label>
    <label>C'était quoi<input name="q"></label><label>Date<input type="date" name="d" required value="${jour()}"></label>${pied('Noter')}</form>`, d => {
    const m = lireNombre(d.get('m')); if (!(m > 0)) return false;
    photo(); db.depenses.push({ id: id(), date: d.get('d'), montant: m, enveloppe: d.get('e'), quoi: d.get('q').trim() });
    dire(`${eur(m)} en ${d.get('e')}, c'est noté.`, { annulable: true });
  });
}
// Juge une période terminée, une seule fois. Renvoie la phrase à dire si le budget a tenu.
function juger(debut, fin) {
  if (db.reussites.some(x => x.debut === debut)) return '';
  const b = db.budget, r = bilan(db.depenses, b.revenus - somme(b.factures.map(f => f.montant)) - b.epargne, debut, fin);
  if (!r.compte) return '';
  db.reussites.push({ debut, fin, reste: r.reste, ok: r.reussi });
  return r.reussi ? `Budget tenu ! Il te restait ${eur(r.reste)}.` : '';
}
const nomPeriode = x => x.debut.endsWith('-01') && x.fin.endsWith('-01') ? nommer(new Date(x.debut + 'T12:00:00').toLocaleDateString('fr-BE', { month: 'long', year: 'numeric' })) : `Du ${court(x.debut)} au ${court(x.fin)}`;
function paie() {
  const b = db.budget, a = new Date(), fin = jour(new Date(a.getFullYear(), a.getMonth() + (a.getDate() > 15 ? 2 : 1), 0));
  ouvrir(`<h2>J'ai reçu ma paie</h2><form><p>Les compteurs repartent à zéro à partir de ce jour.</p><label>Montant reçu, en euros<input name="r" inputmode="decimal" placeholder="0" required value="${montant(b.revenus)}"></label>
    <label>Reçue le<input type="date" name="d" required max="${jour()}" value="${jour()}"></label><label>Prochaine paie vers le<input type="date" name="f" required value="${fin}"></label>${pied('Repartir à zéro')}</form>`, (d, f) => {
    const r = lireNombre(d.get('r')), debut = d.get('d'), fin = d.get('f');
    if (!(r > 0)) return false;
    if (fin <= debut) { f.f.setCustomValidity('La prochaine paie doit être après celle-ci.'); f.reportValidity(); f.f.oninput = () => f.f.setCustomValidity(''); return false; }
    photo(); const bravo = b.periode && debut > b.periode.debut ? juger(b.periode.debut, debut) : '';
    b.revenus = r; b.periode = { debut, fin };
    const c = calcul(); dire(`${bravo} C'est reparti. ${eur(c.reste)} pour ${c.jours} jours, ${c.quand}.`, { annulable: true });
  });
}
function nouveauRayon() {
  ouvrir(`<h2>Ajouter une catégorie</h2><form><label>Nom de la catégorie<input name="n" required></label>${pied('Ajouter')}</form>`, d => {
    const n = nommer(d.get('n').trim()); if (!n) return false;
    const connu = mesRayons().find(x => norm(x) === norm(n));
    photo(); if (!connu) db.rayons.push(n); db.rayon = connu || n; attente = [];
    dire(`Catégorie ${db.rayon} choisie. Les nouveaux produits y seront rangés.`, { annulable: true });
  });
}
function nouveauMagasin() {
  ouvrir(`<h2>Ajouter un magasin</h2><form><label>Nom du magasin<input name="n" required></label>${pied('Ajouter')}</form>`, d => {
    const n = d.get('n').replace(/\s*\/\s*/g, ' ').trim(); if (!n) return false;
    const connu = [...mesMagasins(), ...SUGGESTIONS].find(x => norm(x) === norm(n));
    photo(); if (!connu) db.magasins.push(n); db.magasin = connu || n; attente = [];
    dire(`${db.magasin} est choisi. Ce que tu ajoutes va dans sa liste.`, { annulable: true });
  });
}
/* ---------- ticket de caisse ---------- */
const LECTEUR = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
let lecture = 0; // change quand on ferme : une lecture abandonnée n'ouvre plus rien
function choisirTicket() {
  lecture++;
  ouvrir(`<h2>Ajouter un ticket de caisse</h2><form><p>Pose le ticket bien à plat, sur un fond foncé, avec de la lumière. La photo reste sur ton appareil.</p>
    <div class="rang" style="margin:0"><button type="button" class="plein tactile" data-ticket="photo">Prendre une photo</button><button type="button" class="plein" data-ticket="fichier">Choisir une image</button></div>
    <p class="souris">Sur ordinateur, tu peux aussi glisser l'image ici ou la coller avec Ctrl + V.</p>
    <p id="etat" role="status"></p>
    <details><summary>Coller le texte du ticket</summary><textarea name="t" rows="6" aria-label="Texte du ticket" placeholder="Lait 1,09&#10;2 x Thon 1,78&#10;TOTAL 2,87"></textarea><button class="plein">Lire ce texte</button></details>
    <button type="button" class="lien" data-fermer>Fermer</button></form>`, d => { const t = d.get('t').trim(); if (t) verifierTicket(t); return false; });
}
async function preparer(fichier) { // agrandit, passe en gris et renforce le contraste
  const img = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  const k = Math.min(3, Math.max(img.width, img.height) > 2600 ? 2600 / Math.max(img.width, img.height) : Math.max(1, 1400 / img.width));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, h = new Uint32Array(256);
  for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = g; h[g]++; }
  const seuil = f => { let s = 0; for (let g = 0; g < 256; g++) if ((s += h[g]) >= f * c.width * c.height) return g; return 255; };
  const bas = seuil(.01), haut = Math.max(bas + 1, seuil(.97));
  for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = Math.max(0, Math.min(255, (p[i] - bas) * 255 / (haut - bas)));
  x.putImageData(d, 0, 0); return c;
}
const chargerLecteur = () => window.Tesseract ? Promise.resolve() : new Promise((ok, non) => {
  const s = document.createElement('script'); s.src = LECTEUR; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { s.remove(); non(new Error('reseau')); }; document.head.append(s);
});
async function lirePhoto(fichier, suite=verifierTicket) {
  const moi = ++lecture, etat = t => { if (moi === lecture && $('#etat')) $('#etat').textContent = t; };
  if (!fichier) return;
  let ouvrier;
  try {
    if (!/^image\//.test(fichier.type)) throw new Error('image');
    etat('Je prépare l\'image.');
    const image = await preparer(fichier).catch(() => { throw new Error('image'); });
    etat('Je charge le lecteur. La première fois, ça peut prendre un moment.');
    await chargerLecteur();
    ouvrier = await window.Tesseract.createWorker('fra', 1, { logger: m => { if (m.status === 'recognizing text') etat(`Je lis la photo : ${Math.round(m.progress * 100)} %`); } }).catch(() => { throw new Error('reseau'); });
    await ouvrier.setParameters({ tessedit_pageseg_mode: suite===verifierTicket?'6':'11' });
    const { data } = await ouvrier.recognize(image);
    if (moi === lecture && boite.open) suite(data.text);
  } catch (e) {
    etat(e.message === 'image' ? 'Je ne peux pas ouvrir ce fichier. Choisis une photo en JPG ou en PNG.'
      : e.message === 'reseau' ? 'Je n\'ai pas pu charger le lecteur. Vérifie ta connexion Internet, puis réessaie.' : 'Je n\'ai pas réussi à lire cette photo. Essaie avec une photo plus nette.');
  } finally { ouvrier?.terminate(); }
}
function verifierTicket(texte) {
  const t = lireTicket(texte, jour()), e = $('#etat');
  if (!t.lignes.length && t.total == null) { if (e) e.textContent = 'Je ne trouve ni produit ni prix. Reprends la photo de plus près, bien droite.'; return; }
  const tri = [...db.produits].sort((x, y) => x.nom.localeCompare(y.nom, 'fr')), lu = somme(t.lignes.map(l => l.prix));
  const liste = tri.map(p => `<option value="${p.id}">${esc(p.nom)}</option>`).join('');
  const total = t.total ?? Math.round(lu * 100) / 100, date = t.date || jour();
  const env = noms().includes('Courses alimentaires') ? 'Courses alimentaires' : noms()[0];
  const alertes = [];
  if (t.total == null) alertes.push('Je n\'ai pas trouvé le total : j\'ai additionné les prix lus.');
  else if (t.lignes.length && Math.abs(lu - t.total) > .02) alertes.push(`Les produits lus font ${eur(lu)}, le total est de ${eur(t.total)}. Il y a peut-être une remise, ou une ligne mal lue.`);
  if (db.depenses.some(x => x.date === date && Math.abs(x.montant - total) < .005)) alertes.push('Une dépense du même montant est déjà notée ce jour-là. Vérifie que ce n\'est pas le même ticket.');
  const noterTicket = msg => {const e=boite.querySelector('[data-erreur-ticket]');e.textContent=msg;e.scrollIntoView({block:'nearest'})};
  const devines = t.lignes.map(l => deviner(l.nom, db.produits, db.memoire));
  const qte = (l,p) => l.q.poids && (!p || p.unite==='g') ? l.q.poids : l.q.poids && p?.unite==='kg' ? String(l.q.poids/1000).replace('.',',') : p ? num(net(versUnite(l.q,p))) : l.q.n ?? 1;
  boite.close();
  ouvrir(`<h2>Vérifie ton ticket</h2><form><p>${t.lignes.length} ligne${t.lignes.length > 1 ? 's' : ''} lue${t.lignes.length > 1 ? 's' : ''}. Vérifie les quantités et le total de chaque ligne. Les remises globales ne sont pas réparties entre les articles.</p>${alertes.map(x => `<p class="alerte">${esc(x)}</p>`).join('')}
    <ul class="ticket">${t.lignes.map((l, i) => { const g = devines[i];
      return `<li class="${g.certain ? '' : 'doute'}"><label>Article<input name="nom${i}" value="${esc(l.nom)}"></label>
        <div><label>Va dans<select name="p${i}" data-ligne="${i}"><option value="+" ${!g.produit && !g.ignorer ? 'selected' : ''}>Nouveau produit</option><option value="-" ${g.ignorer ? 'selected' : ''}>Ne pas ranger</option><optgroup label="Mon stock">${g.produit ? liste.replace(`value="${g.produit.id}"`, `value="${g.produit.id}" selected`) : liste}</optgroup></select></label>
        <label>Total ligne (€)<input name="prix${i}" inputmode="decimal" value="${num(l.prix)}" required></label></div><div><label>Quantité<span class="qte"><input name="q${i}" inputmode="decimal" value="${qte(l, g.produit)}"></span></label><label>Unité<select name="unite${i}">${choixUnite(g.produit?.unite||(!g.produit&&l.q.poids?"g":""))}</select></label></div><div><output class="tarif-ticket" id="prixLigne${i}"></output></div></li>`; }).join('')}</ul>
    <div class="deux"><label>Total payé<input name="m" inputmode="decimal" placeholder="0" value="${montant(total)}"></label><label>Date<input type="date" name="d" required value="${date}"></label></div>
    <div class="deux"><label>Enveloppe<select name="e">${options(noms(), env)}</select></label><label>Magasin<input name="mag" list="lmt" value="${esc(t.magasin && mesMagasins().find(x => norm(x).startsWith(norm(t.magasin))) || t.magasin)}"></label></div><datalist id="lmt">${options([...new Set([...mesMagasins(), ...SUGGESTIONS])])}</datalist>
    <p data-erreur-ticket class="alerte" role="alert"></p>${pied('Ranger et noter')}</form>`, d => {
    const mag=d.get('mag').trim(), articles=[], m=lireNombre(d.get('m'));
    const invalide = t.lignes.some((l,i)=>d.get('p'+i)!=='-' && (!(lireNombre(d.get('q'+i))>0) || !(lireNombre(d.get('prix'+i))>=0) || !d.get('nom'+i).trim()));
    if(invalide || !(m>0)){ noterTicket('Vérifie les quantités, les noms et les prix. Le total payé doit être positif.');return false; }
    const unites=new Map();
    for(let i=0;i<t.lignes.length;i++){
      const choix=d.get('p'+i);if(choix==='-')continue;
      const cle=norm(d.get('nom'+i).trim()),p=db.produits.find(x=>choix==='+'?norm(x.nom)===cle:x.id===choix);
      const u=d.get('unite'+i),key=p?.id||'+'+cle,avant=unites.get(key)??(p?.unite||u);
      if(!facteur(u,avant)){noterTicket('Ligne '+(i+1)+' : choisis une unité compatible avec '+avant+' ou modifie la fiche produit.');return false}
      unites.set(key,avant);
    }
    photo();let ranges=0;
    t.lignes.forEach((l, i) => {
      const choix = d.get('p' + i), nom = d.get('nom' + i).trim(), unite=d.get('unite'+i); let q = lireNombre(d.get('q' + i)) ?? 0;
      if (choix === '-') { db.memoire[cleTicket(l.nom)] = '-'; return; }
      let p = choix === '+' ? null : db.produits.find(x => x.id === choix);
      if (!p) {
        if (!nom) return;
        const propre = nom === nom.toUpperCase() ? nommer(nom.toLowerCase()) : nommer(nom);
        p = db.produits.find(x => norm(x.nom) === norm(propre)); // deux fois le même nouveau produit sur le ticket
        if (!p) { p = { id: id(), nom: propre, q: 0, min: 0, unite, lieu: lieuPour(propre), rayon: 'Divers', magasin: mag, note: '', dessin: '', voulu: 0 }; db.produits.push(p); }
      }
      if(!p.unite)p.unite=unite; q*=facteur(unite,p.unite); p.q = p.unite==='kg'?Math.round(((p.q??0)+q)*1000)/1000:net((p.q ?? 0) + q); p.voulu = p.prendre = 0; db.panier = db.panier.filter(x => x !== p.id); ranges++;
      if(mag&&!p.magasin)p.magasin=mag;
      const montant=lireNombre(d.get('prix'+i));
      if(montant>0)articles.push({produit:p.id,nom:p.nom,unite:p.unite||'',quantite:q,total:montant});
      db.memoire[cleTicket(l.nom)] = p.id;
    });
    if(mag&&!mesMagasins().some(x=>norm(x)===norm(mag)))db.magasins.push(mag);
    db.depenses.push({ id: id(), date: d.get('d'), montant: m, magasin:mag, articles, enveloppe: d.get('e'), quoi: `Ticket ${mag || 'de caisse'}` });
    attente = [];
    dire(`Ticket enregistré. ${ranges} produit${ranges > 1 ? 's' : ''} rangé${ranges > 1 ? 's' : ''}${m > 0 ? `, ${eur(m)} notés. ${db.budget.revenus ? `Il te reste ${eur(calcul().reste)} ${calcul().quand}.` : ''}` : '.'}`, { annulable: true });
  });
  const form=boite.querySelector('form');
  const afficher=i=>{
    const f=key=>form.elements.namedItem(key+i), p=db.produits.find(x=>x.id===f('p').value);
    const quantite=lireNombre(f('q').value),total=lireNombre(f('prix').value), unite=f('unite').value;
    const out=$('#prixLigne'+i), ignore=f('p').value==='-';
    f('prix').disabled=ignore;
    f('unite').dataset.avant=unite;
    const tarifLigne=tarif({total,quantite,unite});
    out.textContent=ignore?'Non rangé':quantite>0&&total!=null?eur(tarifLigne.prix)+' / '+tarifLigne.unite:'Prix à vérifier';
  };
  t.lignes.forEach((l,i)=>afficher(i));
  form.addEventListener('input',e=>{const match=e.target.name.match(/^(?:prix|q)(\d+)$/);if(match)afficher(+match[1])});
  form.addEventListener('change',e=>{
    const u=e.target,m=u.name.match(/^unite(\d+)$/);
    if(m){convertirChamp(form.elements.namedItem('q'+m[1]),u.dataset.avant,u.value);afficher(+m[1]);return}
    if(e.target.dataset.ligne===undefined)return;
    const i=+e.target.dataset.ligne,p=db.produits.find(x=>x.id===e.target.value);
    form.elements.namedItem('unite'+i).innerHTML=choixUnite(p?.unite||(!p&&t.lignes[i].q.poids?'g':''));form.elements.namedItem('q'+i).value=qte(t.lignes[i],p);afficher(i);
  });
  boite.scrollTop = 0;
}
$('#photo').onchange = $('#image').onchange = e => { const f = e.target.files[0]; e.target.value = ''; lirePhoto(f); };
boite.addEventListener('close', () => { if ($('#etat')) lecture++; });
boite.addEventListener('dragover', e => { if ($('#etat')) e.preventDefault(); });
boite.addEventListener('drop', e => { if ($('#etat') && !$('#releves')) { e.preventDefault(); lirePhoto(e.dataTransfer.files[0]); } });
document.addEventListener('paste', e => { const f = $('#etat') && boite.open && [...(e.clipboardData?.files || [])].find(x => /^image\//.test(x.type)); if (f) { e.preventDefault(); lirePhoto(f); } });
function caisse() {
  const l = aListe().filter(p => db.panier.includes(p.id));
  ouvrir(`<h2>Ranger les courses</h2><form><p>${l.length} produit${l.length > 1 ? 's vont' : ' va'} rejoindre ton stock.</p><label>Total payé, en euros<input name="m" inputmode="decimal" placeholder="Laisse vide si tu ne sais pas"></label>
    <label>Enveloppe<select name="e">${options(noms())}</select></label>${pied('Ranger')}</form>`, d => {
    photo(); const m = lireNombre(d.get('m'));
    for (const p of l) { p.q = net((p.q ?? 0) + aPrendre(p)); p.voulu = p.prendre = 0; }
    db.panier = db.panier.filter(x => !l.some(p => p.id === x));
    if (m > 0) db.depenses.push({ id: id(), date: jour(), montant: m, enveloppe: d.get('e'), quoi: 'Courses' });
    dire(`Courses rangées.${m > 0 ? ` ${eur(m)} notés.` : ''}`, { annulable: true });
  });
}
// Un champ vide plutôt qu'un 0 à effacer avant d'écrire.
const montant = n => n ? num(n) : '';
const FACTURES = ['Loyer ou crédit', 'Électricité', 'Gaz', 'Eau', 'Internet et téléphone', 'Assurances', 'Mutuelle', 'Abonnements', 'Crèche ou école', 'Impôts'];
const ligneFacture = (nom = '', m = 0) => `<div class="facture"><input name="fn" aria-label="Nom de la facture" placeholder="Nom" value="${esc(nom)}"><input name="fm" aria-label="Montant par mois" inputmode="decimal" placeholder="0" value="${montant(m)}"><button type="button" class="croix" data-retire aria-label="Retirer cette facture">×</button></div>`;
const champFactures = () => { const f = db.budget.factures; return `<div id="lf" style="display:grid;gap:6px">${f.length ? f.map(x => ligneFacture(x.nom, x.montant)).join('') : FACTURES.slice(0, 7).map(x => ligneFacture(x)).join('')}</div><div class="rang puces">${FACTURES.filter(x => f.length ? !f.some(y => norm(y.nom) === norm(x)) : !FACTURES.slice(0, 7).includes(x)).map(x => `<button type="button" class="lien" data-facture="${esc(x)}">+ ${esc(x)}</button>`).join('')}<button type="button" class="lien" data-facture="">+ Autre facture</button></div>`; };
// Une ligne sans montant proposée par Stocky n'est pas gardée ; une facture déjà connue, si.
const lireFactures = d => { const m = d.getAll('fm'), avant = db.budget.factures.map(f => norm(f.nom)); return d.getAll('fn').map((nom, i) => ({ nom: nom.trim(), montant: lireNombre(m[i]) ?? 0 })).filter(f => f.montant > 0 || (f.nom && avant.includes(norm(f.nom)))).map(f => ({ ...f, nom: f.nom || 'Facture' })); };
const COMPTE = '<p class="compte-vif" id="vif" role="status"></p>';
function suivreCompte() { // le calcul bouge pendant qu'on écrit
  const f = boite.querySelector('form'), n = x => lireNombre(x) ?? 0;
  const calc = () => { const d = new FormData(f), r = n(d.get('r')), t = somme(d.getAll('fm').map(n)), c = d.has('s') ? n(d.get('s')) : db.budget.epargne, reste = r - t - c; $('#vif').innerHTML = `<span>Salaire <b>${eur(r)}</b></span><span>Factures <b>− ${eur(t)}</b></span>${c ? `<span>Épargne <b>− ${eur(c)}</b></span>` : ''}<span class="total">Il te reste <b>${eur(reste)}</b></span>`; $('#vif').classList.toggle('moins', reste < 0); };
  f.addEventListener('input', calc); calc();
  f.addEventListener('click', e => { const q = e.target.closest('[data-facture]'); if (q) { $('#lf').insertAdjacentHTML('beforeend', ligneFacture(q.dataset.facture)); if (q.dataset.facture) q.remove(); const l = $('#lf').lastElementChild.querySelectorAll('input'); l[l[0].value ? 1 : 0].focus(); } if (e.target.closest('[data-retire]')) setTimeout(calc); });
}
function factures() {
  const b = db.budget;
  ouvrir(`<h2>Mes factures fixes</h2><form>${dictee('factures', 'loyer 800, électricité 120 et eau 40')}<label>Ton salaire, ou tes revenus par mois<input name="r" inputmode="decimal" placeholder="0" required value="${montant(b.revenus)}"></label><b>Tes factures, par mois</b>${champFactures()}${COMPTE}${pied('Enregistrer')}</form>`, d => {
    photo(); b.revenus = lireNombre(d.get('r')) ?? 0; b.factures = lireFactures(d); const c = calcul();
    dire(`Factures enregistrées : ${eur(c.factures)} par mois. Il te reste ${eur(c.reste)} ${c.quand}.`, { annulable: true });
  }); suivreCompte();
}
function reglages() {
  const b = db.budget;
  ouvrir(`<h2>Mon budget</h2><form>${dictee('budget', 'salaire 2000, loyer 800, courses 400, épargne 50')}<label>Revenus par mois<input name="r" inputmode="decimal" placeholder="0" required value="${montant(b.revenus)}"></label>
    <b>Factures fixes, par mois</b>${champFactures()}${COMPTE}
    <b>Enveloppes par mois</b>${b.enveloppes.map((e, i) => `<label class="ligne" style="justify-content:space-between">${esc(e.nom)}<input name="e${i}" inputmode="decimal" placeholder="0" value="${montant(e.prevu)}" style="width:104px;height:auto"></label>`).join('')}<label class="ligne" style="justify-content:space-between">Épargne<input name="s" inputmode="decimal" placeholder="0" value="${montant(b.epargne)}" style="width:104px;height:auto"></label>${pied('Enregistrer')}</form>`, d => {
    photo(); b.revenus = lireNombre(d.get('r')) ?? 0; b.epargne = lireNombre(d.get('s')) ?? 0; b.factures = lireFactures(d);
    b.enveloppes.forEach((e, i) => { e.prevu = lireNombre(d.get('e' + i)) ?? 0; });
    const ecart = calcul().vivre - somme(b.enveloppes.map(e => e.prevu));
    dire(Math.abs(ecart) < .01 ? 'Budget enregistré, tout est réparti.' : ecart > 0 ? `Budget enregistré. Il reste ${eur(ecart)} à répartir.` : `Budget enregistré, mais tes enveloppes dépassent de ${eur(-ecart)}.`, { annulable: true });
  }); suivreCompte();
}
// Toucher un montant le sélectionne : on écrit par-dessus, sans rien effacer.
document.addEventListener('focusin', e => { const c = e.target; if (c.matches?.('input[inputmode=decimal]')) setTimeout(() => { if (document.activeElement === c) c.select(); }); });
function telecharger(contenu, type, nom) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contenu], { type }));
  a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const exporter = () => telecharger(JSON.stringify(db, null, 1), 'application/json', `stocky-sauvegarde-${jour()}.json`);
function partager() {
  const m = new Map(); for (const p of aListe().filter(p => !db.panier.includes(p.id))) m.set(p.rayon, [...(m.get(p.rayon) || []), `${p.nom} : ${avecUnite(aPrendre(p), p)}`]);
  if (!m.size) return dire('Tout est déjà coché, il n\'y a rien à envoyer.');
  const text = texteListe(`Liste de courses${db.magasin ? ' ' + db.magasin : ''}`, [...m]);
  let tel = ''; try { tel = localStorage.getItem('stocky-tel') || ''; } catch { /* aucun numéro retenu */ }
  ouvrir(`<h2>Envoyer la liste</h2><form><label>Numéro de téléphone (facultatif)<input name="tel" type="tel" inputmode="tel" autocomplete="off" placeholder="0470 12 34 56" value="${esc(tel)}"></label>
    <p id="aide-tel" role="status">Sans numéro, tu choisis le contact ensuite. Le numéro reste dans ton téléphone.</p>
    <div class="rang envoi"><a class="plein" data-envoi="whatsapp" target="_blank" rel="noopener">WhatsApp</a><a class="plein" data-envoi="sms">SMS</a></div>
    <div class="rang" style="margin-top:0"><button type="button" class="lien" data-autre>Autre appli ou copier</button><button type="button" class="lien" data-fermer>Fermer</button></div></form>`, () => false);
  const champ = boite.querySelector('[name=tel]'), boutons = boite.querySelectorAll('[data-envoi]');
  const lier = () => { const n = champ.value.trim() ? numeroInternational(champ.value) : '', l = liensEnvoi(text, n || ''); for (const b of boutons) b.href = l[b.dataset.envoi]; return n; };
  const aide = $('#aide-tel'), consigne = aide.textContent;
  champ.oninput = () => { lier(); aide.textContent = consigne; aide.className = ''; }; lier();
  for (const b of boutons) b.onclick = e => {
    if (lier() === null) { e.preventDefault(); aide.textContent = 'Ce numéro semble incomplet. Vérifie-le, ou efface-le pour choisir le contact ensuite.'; aide.className = 'alerte'; champ.focus(); return; }
    try { champ.value.trim() ? localStorage.setItem('stocky-tel', champ.value.trim()) : localStorage.removeItem('stocky-tel'); } catch { /* non retenu */ }
    setTimeout(() => { boite.close(); dire('La liste est prête dans ton message. Il te reste à appuyer sur Envoyer.'); }, 300);
  };
  boite.querySelector('[data-autre]').onclick = () => { boite.close(); autreEnvoi(text); };
}
async function autreEnvoi(text) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ title: 'Liste de courses', text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text); dire('La liste est copiée. Colle-la dans un message.'); }
  catch { ouvrir(`<h2>Ta liste</h2><form><p>Copie ce texte et colle-le dans un message.</p><textarea rows="10" readonly aria-label="Liste de courses">${esc(text)}</textarea><button type="button" class="plein" data-fermer>Terminé</button></form>`, () => {}); boite.querySelector('textarea').select(); }
}
function coursesPdf() {
  const l = aListe(), m = new Map(), compte = new Map();
  for (const p of l) { m.set(p.rayon, [...(m.get(p.rayon) || []), p]); if (p.magasin) compte.set(p.magasin, (compte.get(p.magasin) || 0) + 1); }
  // Sans magasin choisi, on écrit le plus fréquent une seule fois en haut, et les autres sous chaque produit.
  const principal = db.magasin || [...compte].sort((x, y) => y[1] - x[1])[0]?.[0] || '';
  const date = new Date().toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });
  const ctx = document.createElement('canvas').getContext('2d');
  const largeur = (s, t, gras) => { ctx.font = `${gras ? 'bold ' : ''}${t}px Helvetica, Arial, sans-serif`; return ctx.measureText(s).width; };
  const octets = listePdf({
    titre: 'Liste de courses',
    sousTitre: `${date}${principal ? `, ${db.magasin || compte.size < 2 ? principal : principal + ' sauf si un autre magasin est indiqué'}` : ''}`,
    groupes: [...m].map(([titre, ps]) => ({ titre, lignes: ps.map(p => ({ nom: p.nom, quantite: avecUnite(aPrendre(p), p), coche: db.panier.includes(p.id),
      detail: [!db.magasin && p.magasin !== principal ? p.magasin : '', p.note].filter(Boolean).join(', ') })) }))
  }, largeur);
  telecharger(octets, 'application/pdf', `Courses ${db.magasin ? db.magasin.replace(/[^\p{L}\d ]/gu, '') + ' ' : ''}${jour()}.pdf`);
  dire(`Ta liste est enregistrée en PDF, dans tes téléchargements. Elle contient ${l.length} produit${l.length > 1 ? 's' : ''}.`);
}
$('#fichier').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = valider(JSON.parse(await f.text()));
    if (((db.produits.length && !aCompter()) || db.depenses.length) && !confirm('Remplacer tout ce qui est dans Stocky par cette sauvegarde ?')) return;
    photo(); db = d; lieu = 'Tout'; filtre = ''; garder(); dessiner(); dire(`${db.produits.length} produits rangés sur les étagères.`, { annulable: true });
  } catch { dire('Ce fichier n\'est pas une sauvegarde Stocky. Choisis un fichier .json téléchargé depuis l\'appli.'); }
};
// L'exemple met le vrai Stocky de côté dans `db.avant`, et le bandeau permet d'y revenir.
// Avant cette version, il n'était pas mis de côté : on reconnaît l'ancien exemple à ses produits.
const PRODUITS_EXEMPLE = 'Beurre,Brocoli,Café,Comté,Dentifrice,Lait,Lessive,Papier toilette,Pizzas,Riz basmati,Spaghetti,Thon,Œufs';
const ancienExemple = () => !db.avant && db.produits.length === 13 && db.produits.every(p => p.magasin === 'Supermarché') && PRODUITS_EXEMPLE.split(',').every(n => db.produits.some(p => p.nom === n));
const bandeauExemple = () => db.avant || ancienExemple() ? `<div class="vide debut exemple"><h2>Tu regardes un exemple</h2><p>Ces produits et ces montants ne sont pas les tiens. ${db.avant ? 'Ton Stocky est gardé de côté. Ce que tu changes ici ne sera pas gardé.' : 'Reviens à ton Stocky pour mettre les tiens.'}</p><button class="plein" data-act="quitterExemple">Revenir à mon Stocky</button></div>` : '';
const budgetExemple = () => { const b = db.budget, f = b.factures; return b.revenus === 2000 && f.length === 2 && f[0].nom === 'Loyer' && f[0].montant === 800 && f[1].nom === 'Énergie' && f[1].montant === 200; };
// Le stock a changé, mais le budget est resté celui de l'exemple : on repart d'un budget vide, sans toucher au reste.
function viderBudget() {
  photo(); db.budget = { ...neuf().budget, enveloppes: db.budget.enveloppes.map(e => ({ nom: e.nom, prevu: 0 })), periode: db.budget.periode };
  garder(); dessiner(); dire('Les montants de l\'exemple sont effacés. Mets les tiens.', { annulable: true }); reglages();
}
function quitterExemple() {
  const garde = db.avant, b = db.budget, touche = !budgetExemple();
  photo(); attente = [];
  // Ancien exemple : on repart de la liste de départ, en gardant le budget s'il a été modifié et les dépenses notées.
  db = garde || valider({ ...db, produits: listeDeDepart(), panier: [], budget: touche ? b : neuf().budget });
  garder(); dessiner(); scrollTo(0, 0);
  dire(garde ? 'Te revoilà dans ton Stocky.' : 'Te revoilà dans ton Stocky. Compte ce que tu as, puis écris ton budget.', { annulable: true });
}
function exemple() {
  const avant = db.avant || db;
  const P = (nom, q, min, unite, lieu, rayon) => ({ nom, q, min, unite, lieu, rayon, magasin: 'Supermarché' });
  photo();
  db = valider({ avant, produits: [P('Œufs', 6, 4, '', 'Frigo', 'Frais'), P('Beurre', 0, 1, '', 'Frigo', 'Frais'), P('Lait', 1, 2, 'bouteilles', 'Frigo', 'Frais'), P('Comté', 1, 1, '', 'Frigo', 'Frais'),
    P('Pizzas', 3, 1, '', 'Congélateur', 'Surgelés'), P('Brocoli', 400, 100, 'g', 'Congélateur', 'Surgelés'), P('Thon', 5, 2, 'boîtes', 'Placard', 'Épicerie'), P('Riz basmati', 2, 1, 'paquets', 'Placard', 'Épicerie'),
    P('Spaghetti', 3, 1, 'paquets', 'Placard', 'Épicerie'), P('Café', 0, 1, 'paquets', 'Placard', 'Épicerie'), P('Lessive', 1, 1, 'bidon', 'Buanderie', 'Ménage'), P('Dentifrice', 1, 1, '', 'Salle de bain', 'Hygiène'), P('Papier toilette', 4, 6, 'rouleaux', 'Salle de bain', 'Hygiène')],
  budget: { revenus: 2000, epargne: 100, factures: [{ nom: 'Loyer', montant: 800 }, { nom: 'Énergie', montant: 200 }], enveloppes: neuf().budget.enveloppes.map((e, i) => ({ nom: e.nom, prevu: [400, 35, 25, 150, 100, 100, 90][i] })) } });
  garder(); dessiner(); dire('Voici un exemple. Ton Stocky est gardé de côté : touche « Revenir à mon Stocky » quand tu as fini.', { annulable: true });
}

function prendreBase() { photo(); db.produits = valider({ produits: listeDeDepart() }).produits; garder(); dessiner(); dire('Voici des produits courants. Compte ce que tu as.', { annulable: true }); }

// Ajoute les produits courants absents du stock, sans toucher à ceux qui y sont déjà.
function completer() {
  const l = manquants(db.produits); if (!l.length) return;
  photo(); db.produits.push(...valider({ produits: l.map(p => ({ ...p, id: id() })) }).produits); garder(); dessiner(); scrollTo(0, 0);
  dire(`${l.length} produit${l.length > 1 ? 's ajoutés' : ' ajouté'}. Supprime ceux qui ne te servent pas.`, { annulable: true });
}

/* ---------- explication, à lire ou à écouter ---------- */
const boutonVoix = () => boite.querySelector('[data-voix]');
function taire() { if (!VOIX) return; numVoix++; speechSynthesis.cancel(); const b = boutonVoix(); if (b) b.textContent = 'Écouter l\'explication'; }
function parler() {
  const voix = speechSynthesis.getVoices(), v = voixFr(), etat = $('#etat-voix');
  if (voix.length && !v) { etat.textContent = 'Ton appareil n\'a pas de voix française. Tu peux lire le texte.'; return; }
  taire(); const tour = numVoix; etat.textContent = ''; boutonVoix().textContent = 'Arrêter';
  // Une phrase à la fois : certains navigateurs coupent les textes longs.
  EXPLICATION.forEach((t, i) => {
    const u = new SpeechSynthesisUtterance(t); u.lang = v?.lang.replace('_', '-') || 'fr-FR'; if (v) u.voice = v;
    u.onend = () => { if (tour === numVoix && i === EXPLICATION.length - 1) taire(); };
    u.onerror = () => { if (tour !== numVoix) return; taire(); etat.textContent = 'La voix ne marche pas ici. Tu peux lire le texte.'; };
    speechSynthesis.speak(u);
  });
}
function aide(ecouter) {
  ouvrir(`<h2>Comment ça marche</h2><form>${EXPLICATION.map(t => `<p>${esc(t)}</p>`).join('')}<p id="etat-voix" class="alerte" role="status"></p>
    <div class="rang">${VOIX ? '<button type="button" class="plein" data-voix>Écouter l\'explication</button>' : ''}<button type="button" class="lien" data-fermer>Fermer</button></div></form>`, () => {});
  if (ecouter) parler();
}
boite.addEventListener('close', () => { taire(); oreille?.abort?.(); });
addEventListener('pagehide', taire);

/* ---------- gestes ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.vue || d.act) { attente = []; aVoix = false; }
  if (d.vue) { vue = d.vue; dessiner(); scrollTo(0, 0); }
  else if (d.recette) { const t = recette(d.recette); if (t) ficheRepas(t, d.plan, d.enfant === '1'); }
  else if ('genre' in d) { genre = d.genre; tour = 0; const y = scrollY; dessiner(); scrollTo(0, y); }
  else if ('source' in d) { source = d.source; tour = 0; const y = scrollY; dessiner(); scrollTo(0, y); }
  else if ('achats' in d) versCourses([[recette(d.achats), db.pourEnfant]]);
  else if ('qui' in d) { db.pourEnfant = !!d.qui; tour = 0; garder(); dessiner(); }
  else if (d.choisir) choisirRepas(d.choisir);
  else if (d.deplanifier) { photo(); db.plan = db.plan.filter(x => x.id !== d.deplanifier); garder(); dessiner(); dire('Repas enlevé.', { annulable: true }); }
  else if (d.ticket) $(d.ticket === 'photo' ? '#photo' : '#image').click();
  else if (d.perime) fiche(db.produits.find(x => x.id === d.perime));
  else if (d.dessiner) { e.preventDefault(); fiche(db.produits.find(x => x.id === d.dessiner), true); }
  else if ('emoji' in d) {
    const f = boite.querySelector('form'); f.dessin.value = d.emoji;
    $('#apercu').textContent = d.emoji || dessinAuto({ nom: f.nom.value, rayon: f.rayon.value });
    boite.querySelector('.palette').open = false; boite.querySelector('.palette summary').focus();
  }
  else if ('couleurs' in d) ouvrir(`<h2>Choisis tes couleurs</h2><form><div class="couleurs">${Object.entries(palette()).map(([k, [n, x, y, m]]) => `<button type="button" data-couleur-choix="${k}" aria-pressed="${k === couleurs[style]}"><i style="background:${m ? `linear-gradient(${m},${m}) 0 100%/100% 5px no-repeat,linear-gradient(135deg,${x},${y})` : `linear-gradient(90deg,${x} 62%,${y} 62%)`}"></i>${n}</button>`).join('')}</div><button type="button" class="plein" data-fermer>Terminé</button></form>`, () => {});
  else if (d.couleurChoix) { colorer(d.couleurChoix); for (const x of boite.querySelectorAll('[data-couleur-choix]')) x.setAttribute('aria-pressed', x === b); }
  else if (d.style) habiller(d.style);
  else if (d.lieu) { lieu = d.lieu; dessiner(); }
  else if ('annuler' in d) annuler();
  else if ('voix' in d) b.textContent === 'Arrêter' ? taire() : parler();
  else if ('fermer' in d) boite.close();
  else if ('retire' in d) b.parentElement.remove();
  else if (d.rep) {
    const a = attente.shift(); photo(); const l = a.reponses[+d.rep].faire(); garder(); dessiner();
    dire(l ? 'C\'est noté.' : attente.length ? 'D\'accord.' : 'D\'accord, je ne change rien.', { lignes: l ? [l] : [], annulable: !!l }); if (!attente.length) aVoix = false;
  }
  else if (d.dicte) { e.preventDefault(); dicterFenetre(b); }
  else if (d.combien) {
    const p = db.produits.find(x => x.id === d.pour); choisirQuantite(p, Math.max(pas(p), aPrendre(p) + d.combien * pas(p)));
    const f = s => document.querySelector(`[data-pour="${p.id}"][data-combien="${s}"]`), x = f(d.combien); (x.disabled ? f(1) : x).focus({ preventScroll: true });
  }
  else if (d.enlever) { photo(); const p = db.produits.find(x => x.id === d.enlever); p.voulu = 0; db.panier = db.panier.filter(x => x !== p.id); garder(); dessiner(); dire(`${p.nom} : enlevé de la liste.`, { annulable: true }); }
  else if (d.suppr) { photo(); db.depenses = db.depenses.filter(x => x.id !== d.suppr); garder(); dessiner(); dire('Dépense supprimée.', { annulable: true }); }
  else if (d.act) {
    const t = b.closest('.produit'), p = t && db.produits.find(x => x.id === t.dataset.id);
    if (d.act === 'fiche') fiche(p);
    else if (d.act === 'plus' || d.act === 'moins') {
      const premier = aCompter();
      photo(); p.q = net((p.q ?? 0) + (d.act === 'plus' ? 1 : -1) * pas(p)); garder();
      if (premier) dessiner(); // le mode d'emploi disparaît dès le premier produit compté
      const focus = d.act; if (!premier) t.outerHTML = tuile(p);
      const n = document.querySelector(`[data-id="${p.id}"]`); n.classList.add('bouge'); n.querySelector(`[data-act=${focus}]`).focus({ preventScroll: true });
      const k = db.produits.filter(manque).length; $('#nb').textContent = k || '';
    }
    else ({ ajout: () => fiche(), aide: () => aide(), ecouter: () => aide(true), completer, import: () => $('#fichier').click(), export: exporter, inventaire, base: prendreBase, pdf: coursesPdf, partager, ticket: choisirTicket, exemple, quitterExemple, viderBudget, chercherVoix: () => ecouter(b, $('#filtre'), 'Je t\'écoute. Quel produit tu cherches ?', t => {
        filtre = motCherche(t); lieu = 'Tout'; dessiner(); const n = document.querySelectorAll('#rayons .produit').length;
        dire(n ? `${filtre} : ${n} produit${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''}.` : `Je ne trouve pas « ${filtre} » dans ton stock.`);
      }), dicter: () => ecouter(b, $('#ajout-liste input'), 'Je t\'écoute. Dis ce qu\'il faut acheter.', dicterListe), caisse, depense, paie, reglages, factures, installer, monRepas, gouts, remplirSemaine, autresRepas: () => { tour++; dessiner(); },
      repasCourses: () => versCourses(db.plan.filter(x => joursSemaine().includes(x.date) && recette(x.r)).map(x => [recette(x.r), x.e])) })[d.act]?.();
  }
});
document.addEventListener('change', e => {
  if (e.target.dataset.ligne) {
    const p = db.produits.find(x => x.id === e.target.value), i = e.target.dataset.ligne;
    e.target.closest('li').classList.remove('doute'); return;
  }
  if (e.target.id === 'rayon') {
    if (e.target.value === '+') { e.target.value = db.rayon; return nouveauRayon(); }
    db.rayon = e.target.value; attente = []; garder(); dessiner(); $('#rayon').focus({ preventScroll: true });
    return dire(db.rayon ? `Catégorie ${db.rayon} choisie. Les nouveaux produits y seront rangés.` : 'Voici toutes les catégories.');
  }
  if (e.target.id === 'magasin') {
    if (e.target.value === '+') { e.target.value = db.magasin; return nouveauMagasin(); }
    db.magasin = e.target.value; attente = []; garder(); dessiner(); $('#magasin').focus({ preventScroll: true });
    return dire(db.magasin ? `${db.magasin} est choisi. Ce que tu ajoutes va dans sa liste.` : 'Voici la liste de tous tes magasins.');
  }
  if (e.target.dataset.quantite) {
    const p = db.produits.find(x => x.id === e.target.dataset.quantite), n = net(lireNombre(e.target.value) ?? 0);
    if (n > 0) choisirQuantite(p, n); else e.target.value = num(aPrendre(p)); // vide ou illisible : on remet le nombre d'avant
    return;
  }
  const c = e.target.dataset.coche; if (!c) return;
  db.panier = e.target.checked ? [...db.panier, c] : db.panier.filter(x => x !== c); garder(); dessiner(); document.querySelector(`[data-coche="${c}"]`)?.focus();
});
document.addEventListener('input', e => {
  if (e.target.id !== 'filtre') return;
  filtre = e.target.value; const t = document.createElement('div'); t.innerHTML = vueStock(); $('#rayons').replaceWith(t.querySelector('#rayons'));
});
$('#dire').onsubmit = e => { e.preventDefault(); const i = $('#phrase'), t = i.value.trim(); if (t) { i.value = ''; ecouterPhrase(t); } };

document.addEventListener('submit', e => {
  if (e.target.id !== 'ajout-liste') return;
  e.preventDefault(); const t = e.target.x.value.trim(); if (!t) return;
  ajouterListe(t); if (attente.length) scrollTo(0, 0); else $('#ajout-liste input').focus({ preventScroll: true });
});

// Un seul micro à la fois : celui du haut, ou celui de la liste de courses.
let oreille = null;
function ecouter(bouton, champ, invitation, faire, dit = dire) {
  if (oreille) return oreille.stop();
  if (!Reco) return dit('Ce navigateur ne sait pas écouter. Ouvre Stocky dans Chrome, Edge ou Safari, ou écris.');
  taire(); // pour que le micro n'entende pas Stocky
  const r = oreille = new Reco(); r.lang = 'fr-FR'; r.interimResults = true;
  r.onstart = () => { bouton.classList.add('ecoute'); dit(invitation); };
  r.onresult = ev => { const x = ev.results[ev.results.length - 1], t = x[0].transcript; champ.value = t; if (x.isFinal) { champ.value = ''; aVoix = true; faire(t); aVoix = attente.length > 0; } };
  r.onerror = ev => dit(ev.error === 'not-allowed' ? 'Le micro est bloqué. Autorise-le dans les réglages du site, ou écris ta phrase.' : 'Je n\'ai rien entendu. Réessaie ou écris ta phrase.');
  r.onend = () => { oreille = null; bouton.classList.remove('ecoute'); };
  r.start();
}
{ const m = $('#micro'); m.hidden = false; m.onclick = () => ecouter(m, $('#phrase'), 'Je t\'écoute.', t => ecouterPhrase(t)); }
// « du lait, 6 œufs et du pain » : tout part dans la liste de courses, avec les quantités.
function dicterListe(texte) {
  const l = listeDictee(texte); if (!l.length) return dire('Je n\'ai pas compris. Dis par exemple « du lait, 6 œufs et du pain ».');
  if (l.length === 1) ajouterListe(l[0]); else ecouterPhrase('il faut ' + l.join(', '), '', true);
  if (attente.length) scrollTo(0, 0);
}

habiller(style);
dessiner();
const mois = moisDernier(jour()), bravo = db.budget.revenus && !db.budget.periode ? juger(mois.debut, mois.fin) : '';
if (bravo) { garder(); dessiner(); }
dire(bravo ? `${nomPeriode(mois)} : ${bravo}` : aCompter() || !db.produits.length ? 'Salut, moi c\'est Stocky. Je compte ce qu\'il y a dans tes placards.' : 'Dis-moi ce que tu as pris ou acheté.');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
