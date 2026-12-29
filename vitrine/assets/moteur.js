/* Calcul du bulletin, porté du moteur de paie WaSalaire (moteur_paie.py).
   Tout en nombres entiers : taux en millièmes, arrondi au franc, 0,5 vers le haut. */
export const REGLES = { smig: 52000, cnssSal: 36, pension: 64, famille: 90, atmp: 20, vps: 40,
  its: [[60000, 0], [150000, 100], [250000, 150], [500000, 190], [Infinity, 300]], ortb: { 3: 1000, 6: 3000 } };
const millieme = (n) => Math.floor((n + 500) / 1000);
export const tranchesIts = (base) => { let avant = 0; return REGLES.its.map(([haut, taux]) => { const part = Math.max(0, Math.min(base, haut) - avant); const t = { de: avant, a: haut, taux, part }; avant = haut; return t; }); };
export function bulletin({ base, prime = 0, transport = 0, mois = 12, atmp = REGLES.atmp }) {
  const brut = base + prime + transport, assiette = base + prime;
  const cnssSal = millieme(assiette * REGLES.cnssSal);
  let its = millieme(tranchesIts(brut).reduce((s, t) => s + t.part * t.taux, 0)), ortb = REGLES.ortb[mois] || 0;
  if (mois === 6 && brut <= 60000) ortb = 0;
  its += ortb;
  const cnssPat = millieme(assiette * (REGLES.famille + REGLES.pension + atmp)), vps = millieme(brut * REGLES.vps);
  return { base, prime, transport, brut, assiette, cnssSal, its, ortb, net: brut - cnssSal - its, cnssPat, vps, cout: brut + cnssPat + vps };
}
export const fcfa = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
