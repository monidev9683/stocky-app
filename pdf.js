// Fabrique un PDF simple (A4, deux colonnes, polices Helvetica) sans bibliothèque.

const SPECIAUX = { 'œ': 0x9c, 'Œ': 0x8c, '€': 0x80, '’': 0x92, '‘': 0x91, '–': 0x96, '—': 0x97, '…': 0x85, '“': 0x93, '”': 0x94 };
const coder = s => [...s.replace(/[  ]/g, ' ')].map(c => {
  const n = c.charCodeAt(0), v = SPECIAUX[c] ?? (c.length === 1 && n < 256 && !(n > 126 && n < 160) ? n : 63);
  return v === 40 || v === 41 || v === 92 ? '\\' + String.fromCharCode(v) : String.fromCharCode(v);
}).join('');

// groupes : [{ titre, lignes: [{ nom, quantite, detail, coche }] }]
export function listePdf({ titre, sousTitre, groupes }, largeurTexte) {
  const L = 595, H = 842, M = 42, COL = 244, pages = [];
  let flux, colonne, y;
  const texte = (s, x, yy, t = 11, gras = false, gris = 0) => { flux += `BT /${gras ? 'F2' : 'F1'} ${t} Tf ${gris} g ${x.toFixed(1)} ${yy.toFixed(1)} Td (${coder(s)}) Tj ET\n`; };
  const couper = (s, max, t, gras) => {
    if (largeurTexte(s, t, gras) <= max) return s;
    while (s.length > 1 && largeurTexte(s + '…', t, gras) > max) s = s.slice(0, -1);
    return s.trimEnd() + '…';
  };
  const page = () => {
    flux = ''; pages.push(null); colonne = 0;
    if (pages.length === 1) { texte(titre, M, H - 62, 24, true); texte(couper(sousTitre, L - 2 * M, 10.5), M, H - 80, 10.5, false, 0.35); }
    y = haut();
  };
  const haut = () => pages.length === 1 ? H - 112 : H - 56;
  const fermer = () => { pages[pages.length - 1] = flux; };
  const place = h => {
    if (y - h >= 46) return;
    if (colonne === 0) { colonne = 1; y = haut(); } else { fermer(); page(); }
  };
  page();
  for (const g of groupes) {
    place(48);
    const entete = suite => {
      const x = M + colonne * (COL + 23);
      texte(couper(g.titre + (suite ? ' (suite)' : ''), COL, 12.5, true), x, y, 12.5, true);
      flux += `0.75 G 0.8 w ${x} ${y - 6} m ${x + COL} ${y - 6} l S\n`; y -= 24;
    };
    entete(false);
    for (const l of g.lignes) {
      const h = l.detail ? 29 : 20, avant = `${pages.length}-${colonne}`;
      place(h); if (avant !== `${pages.length}-${colonne}`) entete(true);
      const x = M + colonne * (COL + 23), q = largeurTexte(l.quantite, 11, true);
      flux += `0.2 G 1 w ${x} ${y - 1.5} 10 10 re S\n`;
      if (l.coche) flux += `1.6 w ${x + 2} ${y + 3} m ${x + 4.4} ${y + 0.6} l ${x + 8.4} ${y + 6.4} l S\n`;
      texte(couper(l.nom, COL - 18 - q - 10, 11), x + 18, y); texte(l.quantite, x + COL - q, y, 11, true);
      if (l.detail) texte(couper(l.detail, COL - 18, 8.5), x + 18, y - 10.5, 8.5, false, 0.4);
      y -= h;
    }
    y -= 12;
  }
  fermer();
  const n = pages.length, objets = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${n} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] >>`,
    ...['Helvetica', 'Helvetica-Bold'].map(f => `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`),
    ...pages.flatMap((f, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${L} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
      `<< /Length ${f.length} >>\nstream\n${f}endstream`])];
  let sortie = '%PDF-1.4\n'; const positions = [];
  objets.forEach((o, i) => { positions.push(sortie.length); sortie += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = sortie.length;
  sortie += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${positions.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Uint8Array.from(sortie, c => c.charCodeAt(0));
}
