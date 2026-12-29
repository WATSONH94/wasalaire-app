import { bulletin, tranchesIts, fcfa, REGLES } from "./moteur.js";
import { ruban, BRANCHES } from "./ruban.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia("(prefers-reduced-motion:reduce)");
/* en-tête */
const tete = $("header.tete"), menu = $(".menu"), nav = $("#menu");
addEventListener("scroll", () => tete.classList.toggle("colle", scrollY > 8), { passive: true });
const bascule = (o) => { nav.classList.toggle("ouvert", o); menu.setAttribute("aria-expanded", o); };
menu.addEventListener("click", () => bascule(menu.getAttribute("aria-expanded") !== "true"));
addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { bascule(false); menu.focus(); } });
/* ruban calculateur */
const zone = $(".ruban");
if (zone) {
  const ids = ["base", "prime", "transport"], champs = Object.fromEntries(ids.map((i) => [i, $("#" + i)])), glisse = $("#base-glisse"), alerte = $("#smig"), dit = $("#dit");
  let vu = bulletin({ base: 150000, prime: 30000, transport: 20000 }), cible = vu, image = 0, annonce = 0;
  const lire = (i) => Math.min(3000000, parseInt(champs[i].value.replace(/\D/g, "") || "0", 10));
  const peindre = (b) => {
    const v = innerWidth <= 760, L = v ? zone.clientWidth : zone.clientWidth, H = v ? 640 : 246;
    const r = ruban(b, { L, H, vertical: v }); $(v ? ".toile.v" : ".toile.h").innerHTML = r.svg;
    BRANCHES.forEach((x) => { const li = $(`[data-etiq=${x.cle}]`); li.style.setProperty("--x", Math.max(96, r.etiquettes[x.cle]) + "px"); li.style.setProperty("--y", r.etiquettes[x.cle] + "px"); li.style.setProperty("--g", Math.min(150, L * .38) + 58 + "px"); $(".m", li).textContent = fcfa(b[x.cle]) + "\u00a0F"; });
    $$("[data-v]").forEach((e) => { const k = e.dataset.v; e.textContent = fcfa(k === "cnss" ? b.cnssPat + b.cnssSal : k === "impots" ? b.its + b.vps : b[k]); });
  };
  const detail = (b) => $$("[data-tranche]").forEach((li, i) => { const t = tranchesIts(b.brut)[i], plein = t.a === Infinity ? 500000 : t.a - t.de; $("i", li).style.setProperty("--r", Math.min(100, t.part / plein * 100) + "%"); $("b", li).textContent = fcfa(t.part * t.taux / 1000) + "\u00a0F"; });
  const aller = () => {
    cible = bulletin({ base: lire("base"), prime: lire("prime"), transport: lire("transport") }); glisse.value = cible.base; glisse.style.setProperty("--p", (Math.min(600000, cible.base) - 52000) / 5480 + "%");
    alerte.hidden = cible.base >= REGLES.smig; detail(cible); cancelAnimationFrame(image);
    clearTimeout(annonce); annonce = setTimeout(() => dit.textContent = `Net à payer ${fcfa(cible.net)} francs, coût pour l'entreprise ${fcfa(cible.cout)} francs.`, 700);
    if (!cible.cout) return (vu = cible, peindre(cible));
    const de = vu, t0 = performance.now(), dur = calme.matches ? 1 : 260;
    const pas = (t) => { const p = Math.min(1, (t - t0) / dur), q = 1 - (1 - p) ** 3, m = {}; for (const k in cible) m[k] = p === 1 ? cible[k] : Math.round(de[k] + (cible[k] - de[k]) * q); vu = m; peindre(m); if (p < 1) image = requestAnimationFrame(pas); };
    image = requestAnimationFrame(pas);
  };
  ids.forEach((i) => { champs[i].addEventListener("input", aller); champs[i].addEventListener("blur", () => { champs[i].value = fcfa(lire(i)); aller(); }); });
  glisse.addEventListener("input", () => { champs.base.value = fcfa(+glisse.value); aller(); });
  let l = 0; new ResizeObserver(() => { if (zone.clientWidth !== l) { l = zone.clientWidth; peindre(vu); } }).observe(zone);
  detail(vu); zone.classList.add("pret"); setTimeout(() => zone.classList.remove("pret"), 2400);
  $$(".etiq a").forEach((a) => { const tr = $(a.getAttribute("href")); a.addEventListener("click", () => { $$("tr.vu").forEach((x) => x.classList.remove("vu")); tr.classList.add("vu"); }); });
}
/* le mois : la scène suit la lecture */
const gestes = $$(".mois .geste"), scene = $(".scene");
if (scene) {
  gestes.forEach((g) => { const m = $(".ecran,.msg", g).cloneNode(true); m.setAttribute("aria-hidden", "true"); $$("img", m).concat(m.matches("img") ? [m] : []).forEach((i) => i.alt = ""); scene.append(m); });
  const montrer = (i) => { gestes.forEach((g, k) => g.classList.toggle("actif", k === i)); [...scene.children].forEach((g, k) => g.classList.toggle("actif", k === i)); }; montrer(0);
  const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && montrer(gestes.indexOf(e.target))), { rootMargin: "-45% 0px -50% 0px" }); gestes.forEach((g) => o.observe(g));
}
/* sommaire des fonctionnalités */
const som = $$(".modules>nav a");
if (som.length) { const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && som.forEach((a) => a.classList.toggle("ici", a.hash === "#" + e.target.id))), { rootMargin: "-30% 0px -60% 0px" }); $$(".module").forEach((m) => o.observe(m)); }
/* tarif */
const nbs = $("#nb");
if (nbs) { const maj = () => { const n = +nbs.value, cab = $("#cabinet")?.checked, u = cab ? 700 : 900, tot = !cab && n <= 3 ? 0 : n * u; $("#nb-dit").textContent = n + (n > 1 ? " salariés" : " salarié"); $("#prix").textContent = fcfa(tot) + "\u00a0F"; $("#prix-detail").textContent = tot ? `par mois, soit ${u} F par salarié` : "par mois, jusqu’à 3 salariés"; nbs.style.setProperty("--p", (n - 1) / (nbs.max - 1) * 100 + "%"); }; nbs.addEventListener("input", maj); $$("[name=profil]").forEach((r) => r.addEventListener("change", maj)); maj(); }
/* questions */
const q = $("#cherche");
if (q) { const plat = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").toLowerCase(); let th = ""; const maj = () => { let n = 0; $$("details[data-th]").forEach((d) => { const ok = (!th || d.dataset.th === th) && plat(d.textContent).includes(plat(q.value.trim())); d.hidden = !ok; n += ok; }); $("#trouve").textContent = n ? n + (n > 1 ? " réponses" : " réponse") : "Aucune réponse. Essayez un autre mot, ou écrivez-nous."; }; q.addEventListener("input", maj); $$(".filtres button").forEach((b) => b.addEventListener("click", () => { th = b.dataset.f; $$(".filtres button").forEach((x) => x.setAttribute("aria-pressed", x === b)); maj(); })); }
/* demande : prépare un e-mail, n'annonce jamais un envoi */
const f = $("#demande");
if (f) f.addEventListener("submit", (e) => {
  e.preventDefault(); let premier;
  $$("[required]", f).forEach((c) => { const err = $("#" + c.id + "-err"), vide = !c.value.trim(), faux = c.id === "tel" && !vide && c.value.replace(/\D/g, "").length < 8; c.setAttribute("aria-invalid", vide || faux); err.textContent = vide ? c.dataset.vide : faux ? "Ce numéro semble trop court." : ""; if ((vide || faux) && !premier) premier = c; });
  if (premier) return premier.focus();
  const v = (i) => $("#" + i).value.trim(), corps = `Bonjour,\n\nJe souhaite une démonstration de WaSalaire.\n\nNom : ${v("nom")}\nEntreprise ou cabinet : ${v("ent")}\nTéléphone : ${v("tel")}\nProfil : ${v("profil")}\nSalariés : ${v("sal")}\n\n${v("mot")}`.trim();
  $("#resume pre").textContent = corps; $("#ecrire").href = `mailto:${f.dataset.a}?subject=${encodeURIComponent("Demande de démonstration, " + v("ent"))}&body=${encodeURIComponent(corps)}`;
  $("#resume").hidden = false; $("#resume h2").focus(); });
$("#copier")?.addEventListener("click", async (e) => { try { await navigator.clipboard.writeText($("#resume pre").textContent); e.target.textContent = "Message copié"; } catch { getSelection().selectAllChildren($("#resume pre")); e.target.textContent = "Texte sélectionné, copiez-le"; } });
