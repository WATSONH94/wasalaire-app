/* Le ruban : une seule bande dont chaque épaisseur est un montant réel.
   Même géométrie à l’horizontale (ordinateur) et à la verticale (téléphone). */
import { fcfa } from "./moteur.js";
const C = { indigo: "#1E2A78", teal: "#2EC4B6", sable: "#F4D7B0", encre: "#0F172A" };
export const BRANCHES = [
  { cle: "cnssPat", nom: "CNSS, part de l’entreprise", texte: "Loi 98-019", couleur: C.teal },
  { cle: "vps", nom: "Versement patronal (VPS)", texte: "CGI, art. 193 et 194", couleur: C.sable },
  { cle: "cnssSal", nom: "CNSS, part du salarié", texte: "Loi 98-019, art. 24 et 25", couleur: C.teal },
  { cle: "its", nom: "Impôt sur le salaire (ITS)", texte: "CGI, art. 122 à 125", couleur: C.sable },
];
export function ruban(b, { L, H, vertical = false }) {
  const S = vertical ? H : L, T = vertical ? Math.min(150, L * 0.38) : Math.min(150, L * 0.12), u = T / (b.cout || 1);
  const x1 = S * (vertical ? .27 : .3), x2 = S * (vertical ? .67 : .66), P = x2 - x1, k = 2 * Math.PI / P;
  const A = Math.min(34, 1 / (1.75 * T * k * k)), t0 = vertical ? 20 + A : 22 + A;
  const debut = x1 - P / 2, fin = x2 + P / 2;
  const haut = (s) => (s < debut || s > fin ? t0 - A : t0 + A * Math.cos(k * (s - x1)));
  const pente = (s) => (s < debut || s > fin ? 0 : -A * k * Math.sin(k * (s - x1)));
  const pt = (s, d) => { const a = Math.atan(pente(s)); return [s - Math.sin(a) * d, haut(s) + Math.cos(a) * d]; };
  const e = vertical ? [.17, .33, .56, .73] : [.23, .39, .59, .75], sortie = { cnssPat: S * e[0], vps: S * e[1], cnssSal: S * e[2], its: S * e[3] };
  const bas = vertical ? T + 58 : H, xy = ([s, t]) => { const p = vertical ? [t, s] : [s, t]; return p[0].toFixed(1) + " " + p[1].toFixed(1); };
  const poly = (pts) => "M" + pts.map(xy).join("L") + "Z";
  let d = 0; const bandes = [], etiquettes = {};
  for (const [cle, couleur] of [["net", C.indigo], ["its", C.sable], ["cnssSal", C.teal], ["vps", C.sable], ["cnssPat", C.teal]]) {
    const ep = Math.max(b[cle] * u, b[cle] > 0 ? 2 : 0), s1 = sortie[cle] ?? S + 30, ha = [], ba = [];
    for (let s = -30; s <= s1; s += 6) { ha.push(pt(s, d)); ba.push(pt(s, d + ep)); }
    if (cle !== "net") {
      const a = Math.atan(pente(s1)), r = 16, [px, py] = pt(s1, d), cx = px - Math.sin(a) * (r + ep), cy = py + Math.cos(a) * (r + ep);
      for (let i = 0; i <= 14; i++) { const g = a + (Math.PI / 2 - a) * i / 14; ha.push([cx + Math.sin(g) * (r + ep), cy - Math.cos(g) * (r + ep)]); ba.push([cx + Math.sin(g) * r, cy - Math.cos(g) * r]); }
      ha.push([cx + r + ep, bas]); ba.push([cx + r, bas]); etiquettes[cle] = cx + r + ep / 2;
    }
    bandes.push(`<path data-bande="${cle}" d="${poly([...ha, ...ba.reverse()])}" fill="${couleur}"/>`); d += ep;
  }
  const epNet = b.net * u, fil = (f) => { const p = []; for (let s = -30; s <= S + 30; s += 8) p.push(pt(s, epNet * f)); return "M" + p.map(xy).join("L"); };
  const fils = [.12, .88].map((f, i) => `<path class="fil fil-${i}" d="${fil(f)}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="2" stroke-linecap="round" stroke-dasharray="46 260"/>`).join("");
  const t = (s, f, nom, val, ancre) => { const [a, c] = pt(s, epNet * .5), [x, y] = vertical ? [c, a] : [a, c]; return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${ancre}" fill="#fff"><tspan x="${x.toFixed(1)}" dy="-6" font-size="${vertical ? 13 : 15}" font-weight="600">${nom}</tspan><tspan x="${x.toFixed(1)}" dy="${vertical ? 21 : 28}" font-size="${vertical ? 18 : 26}" font-weight="800">${fcfa(val)}</tspan></text>`; };
  const mots = vertical ? t(S * .06, 0, "Coût total", b.cout, "middle") + t(S * .47, 0, "Brut", b.brut, "middle") + t(S * .92, 0, "Net", b.net, "middle")
    : t(Math.max(24, (L - 1240) / 2), 0, "Coût pour l’entreprise", b.cout, "start") + t((x1 + x2) / 2, 0, "Salaire brut", b.brut, "middle") + t(L - Math.max(24, (L - 1240) / 2), 0, "Net à payer", b.net, "end");
  return { svg: `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" aria-hidden="true" focusable="false">${bandes.join("")}${fils}${mots}</svg>`, etiquettes };
}
