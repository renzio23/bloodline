/* v7.0.0 (Renzio, 23 Dec 2026): people stay who they are.
   A name isn't a person. A knight is dubbed "Ser", a legend's name grows "the Red Spear", a captain becomes a Pillar or a lord; and until now
   the weapon, the build, the height and the past were read off the name each time, so the same man had a sword in one chair and a hammer in the
   next. What belongs to somebody is settled once, here, and goes with them through every door: B.rename when the name changes, B.carry when the
   job does, B.anew when it's truly somebody else. No dice are thrown, so nothing in an old save moves by itself. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), { C } = B._, X = B._, { cap, chron, say } = X;
root.BLPEOPLE = 1;

/* ================= what's yours is yours ================= */
B.nameKey = p => p.nk || p.name;   // the name they had when their weapon and build were settled
// two of your Pillars can't both be Ser Berold Quill. If the name's taken by somebody you know of, the next first name along; no dice
const known = s => { const S = new Set(), add = p => { if (p && p.name) S.add(B.bareName(p.name)); }, K = s.court; add(s.hero); for (const c of s.companies || []) { add(c.captain); (c.lts || []).forEach(add); } if (s.realm) { (s.realm.standouts || []).forEach(add); for (const id in s.realm.hold) add(s.realm.hold[id].lord); for (const h in s.realm.houses) { for (const r in s.realm.houses[h].staff || {}) add(s.realm.houses[h].staff[r]); (s.realm.houses[h].fam || []).forEach(add); } }
  if (K) { (K.wall || []).concat(K.wallC || [], K.book || [], Object.values(K.seats || {}), Object.values(K.cands || {}).flat()).forEach(add); if (K.watch) add(K.watch.cmd); } if (s.intr) { add(s.intr.spouse); (s.intr.agents || []).concat(s.intr.recruits || []).forEach(add); } (s.legends || []).concat(s.kc && s.kc.wall || [], s.squires || [], B.listsRiders ? B.listsRiders(s) : []).forEach(add); return S; };
B.unlike = (s, name, sex, not) => { const S = not ? new Set([...known(s)].filter(n => !not.includes(n))) : known(s), b = B.bareName(name); if (!S.has(b)) return name; const f = b.split(" ")[0], rest = b.slice(f.length), N = C.NAMES[sex === "f" ? "f" : "m"], i = Math.max(0, N.indexOf(f)); for (let n = 1; n < N.length; n++) { const x = N[(i + n) % N.length]; if (!S.has(x + rest)) return name.replace(f, x); } return name; };
B.asTheyAre = p => { if (!p || !p.name) return p; if (B.armsOwn) B.armsOwn(p); if (B.buildOf) { B.buildOf(p); B.heightOf(p); } return p; };
B.rename = (p, name) => { if (!p || p.name === name) return p; B.asTheyAre(p); p.nk = B.nameKey(p); p.name = name; return p; };
const OWN = ["nk", "arms", "armour", "build", "cm", "before", "knighted", "sqId", "sibId", "f", "giftT", "ranks", "wounds"];
// from one job to the next: whatever the new place didn't set for itself comes along
B.carry = (from, to) => { if (!from || !to || from === to) return to; B.asTheyAre(from); to.nk = B.nameKey(from); for (const k of OWN) if (k !== "nk" && from[k] != null) to[k] = k === "arms" ? { ...from[k] } : from[k]; if (to.sex == null) to.sex = from.sex; return to; };
// a successor built on the old one's chair: the chair passes on, the body doesn't
B.anew = o => { const n = { ...o }; for (const k of OWN) delete n[k]; delete n.blade; delete n.born; delete n.die; return n; };

/* ================= legends: one weapon, that fits the name, the deed and how they fight ================= */
const SPEAR = /spear|lance/i, SWORD = /sword|falchion/i, HAL = l => !!l.halloran || /\bHalloran\b/.test(l.name || "");
B.armsFit = (l, kind) => { const e = String(l.epithet || ""); return HAL(l) ? SWORD.test(kind) : /\blance\b/i.test(e) ? /lance/i.test(kind) : /spear/i.test(e) || /with a spear/.test(l.deed || "") ? /spear/i.test(kind) : /blade|sword/i.test(e) ? SWORD.test(kind) : l.spear ? SPEAR.test(kind) : true; };
const ghost = l => ({ name: B.nameKey(l), sex: l.sex, sword: l.sword, legend: l.key || l.id, ...(HAL(l) ? { banner: "Halloran" } : {}) }), pickOf = (l, L) => L[[...B.nameKey(l)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % L.length];
function forged(l) {
  const a = { ...B.armsOwn(ghost(l)) }, e = String(l.epithet || ""); if (C.LEGEND_ARMS[l.key]) return a;
  if (!B.armsFit(l, a.kind)) a.kind = /\blance\b/i.test(e) ? "lance and arming sword" : HAL(l) || /blade|sword/i.test(e) ? pickOf(l, C.SWORDS) : "spear and shield";
  else if (/broken arm/.test(l.deed || "") && /two-handed|greatsword|warhammer/.test(a.kind)) a.kind = pickOf(l, ["one-handed longsword", "falchion", "morningstar"]);
  return a;
}
// a gift from your purse: a name nobody's own smith would have given it
B.armsGiven = (w, l) => { const a = w && w.arms; if (!a || a.q !== "master" || !a.name) return false; const N = [B.nameKey(w), w.name, l && l.name, l && `${l.name}, ${l.epithet}`].filter(Boolean); return !N.some(name => { const n = B.armsOwn({ name, sword: 5, ...(l && l.key ? { legend: l.key } : {}) }); return n.name === a.name; }); };
// the realm's page and your Pillar's page are about one person. w: the Pillar, if they're yours
B.legendKit = function (s, l, w) {
  if (!l || l.at === "hero") return l;
  if (w && w.arms && (B.armsGiven(w, l) || B.armsFit(l, w.arms.kind))) l.arms = { ...w.arms }; else if (!l.arms || !B.armsFit(l, l.arms.kind)) l.arms = forged(l);
  l.spear = SPEAR.test(l.arms.kind) ? 1 : 0; const g = w && w.build && !l.key ? w : ghost(l); B.buildOf(g); B.heightOf(g); if (!l.build) { l.build = g.build; l.cm = g.cm; }
  if (w) { w.nk = B.nameKey(l); w.arms = { ...l.arms }; w.build = l.build; w.cm = l.cm; bearer(s, l, w); } return l;
};
// what they carry, as any page should show it
B.legendLook = (s, l) => ({ ...ghost(l), nk: B.nameKey(l), arms: l.arms, build: l.build, cm: l.cm, ...(() => { const w = l.at === "you" && s.court && s.court.wall.concat(s.court.wallC || []).find(w => w.poolId === l.id || w.id === l.wallId); if (w && (w.blade || s.court.wall.includes(w))) return w.blade ? { blade: w.blade } : {}; return l.epithet === "the Starbearer" && s.crown && (s.crown.blades.embertide || {}).at === "starcrest" ? { blade: "embertide" } : {}; })() });
// the Starbearer brings Embertide, and it's Starcrest's: when they're gone from your side, so is it
function bearer(s, l, w) { const E = s.crown && s.crown.blades && s.crown.blades.embertide; if (l.epithet !== "the Starbearer" || !E || E.at !== "starcrest" || w.blade || ((s.court || {}).wallC || []).includes(w)) return; E.at = "pil:" + w.id; E.own = "starcrest"; w.blade = "embertide"; }
const KEEPS = b => `${B.bladeName(b)} is Starcrest's. It came with its Starbearer, and it goes when they go.`;
const _tb = B.takeBlade; B.takeBlade = function (s, b) { const E = s.crown && s.crown.blades[b]; return E && E.own && /^pil:/.test(E.at) ? KEEPS(b) : _tb.apply(this, arguments); };
B.bladeKept = (s, b) => { const E = s.crown && s.crown.blades[b]; return E && E.own && /^pil:/.test(E.at) ? KEEPS(b) : ""; };
// whoever carried it is gone: it goes where it belongs, that day and not next season
B.bladesHome = function (s) {
  if (!s.crown || !s.crown.blades) return; for (const b in s.crown.blades) { const E = s.crown.blades[b], at = String(E.at || ""); if (!/^(pil|cap):/.test(at)) { delete E.own; delete E.who; continue; }
    const id = at.slice(4), w = at[0] === "p" ? s.court && (s.court.wall || []).find(w => String(w.id) === id) : [...own(s).values()].map(o => o.p).find(p => String(p.id) === id); if (w && (w.blade === b || !w.blade)) { w.blade = b; E.who = bare(w.name); continue; }
    // a new job, not a grave: a captain who swore to the Pillars wears it there, and anybody else hands it in
    const P = E.who && s.court && (s.court.wall || []).find(w => bare(w.name) === E.who && !w.blade); if (P) { E.at = `pil:${P.id}`; P.blade = b; continue; }
    const now = E.who && !E.own && (B.household(s).find(H => bare(H.p.name) === E.who) || Object.values((s.realm && s.realm.hold) || {}).map(r => ({ p: r.lord })).find(H => H.p && bare(H.p.name) === E.who)); delete E.who; if (now) { E.at = "you"; delete now.p.blade; const t = `${now.p.name} handed ${B.bladeName(b)} back to your armoury.`; say(s, t); chron(s, t); continue; }
    if (E.own) { E.at = E.own; delete E.own; say(s, `${B.bladeName(b)} went home to Starcrest.`); chron(s, `${B.bladeName(b)} went home to Starcrest.`, true); } else { E.at = "you"; say(s, `${B.bladeName(b)} came home to your armoury.`); chron(s, `${B.bladeName(b)} came home to your armoury: whoever carried it is gone.`); } }
};
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); B.onePerson(s); return r; };
for (const fn of ["onBattleEnd", "captainsAfterBattle", "realmSeason", "choose", "giveBlade", "givePillarBlade", "swear", "appoint", "grantLand"]) { const f = B[fn]; if (f) B[fn] = function (s) { const r = f.apply(this, arguments); B.bladesHome(s); return r; }; }

/* v7.0.0 (Renzio, 24 Dec 2026: the Red Spear in his own save): a legend who gave you their hand and is waiting for a seat isn't gone, whatever the
   legends' page was told. They're alive, they're yours, they carry what they always carried, and the Chronicle has the day they said so */
function waiter(s, l) {
  const K = s.court, w = K && (K.wallC || []).find(w => w.poolId === l.id || w.legend === "p" + l.id || l.key && w.legend === l.key); if (!w) return null;
  if (l.at !== "you" || !l.alive) { l.at = "you"; l.alive = 1; l.wallId = w.id; const own = /^(your own|once of)/.test(w.src || ""); if (!own) w.vow = 1;
    if (!(s.chronicle || []).some(c => c && c.n >= w.since && String(c.t).includes(l.name) && /(waits? for a seat|swore to your|swore to the)/.test(c.t))) { const t = `${l.name}, ${l.epithet}, gave you ${l.sex === "f" ? "her" : "his"} word, and waits for a seat among your Pillars.`, L = s.chronicle; let i = -1; for (let n = L.length - 1; n >= 0; n--) if (L[n] && L[n].n === w.since) { i = n; if (String(L[n].t).includes(l.name)) break; }
      const beat = L.findIndex(c => c && c.n === w.since && String(c.t).includes(l.name)); if (beat >= 0) i = beat; if (i >= 0) L.splice(i + 1, 0, { ...L[i], t, big: 1 }); else chron(s, t, true); } }
  w.poolId = l.id; return w;
}
// one person, two pages: rank, wits and years are the same on both. Once at a load, then every season
B.onePerson = function (s) {
  const K = s.court; for (const l of s.legends || []) { let w = l.at === "you" && K ? K.wall.find(w => w.poolId === l.id || w.legend === l.id || l.wallId != null && w.id === l.wallId) : null; if (!w && l.at !== "hero") w = waiter(s, l); if (w) l.alive = 1; if (!l.alive || l.at === "hero") continue;
    if (w) { B.asTheyAre(w); w.poolId = l.id; if (w.sword) l.sword = w.sword; if (w.skill) l.skill = w.skill; if (w.con) l.con = w.con; if (w.flaw) l.flaw = w.flaw; if (w.age) l.born = s.year - w.age; l.wallId = w.id; } B.legendKit(s, l, w); }
};
const _sw = B.swear; B.swear = function (s, id) { const w = (s.court.wallC || []).find(x => x.id === +id), t = _sw.apply(this, arguments), l = w && w.poolId != null && s.court.wall.includes(w) && (s.legends || []).find(l => l.id === w.poolId); if (l) B.legendKit(s, l, w); return t; };
const _mg = B.migrate; B.migrate = function (s) { const r = _mg.apply(this, arguments); try { if (B.lordless) B.lordless(s); } catch (e) { /* never breaks a load */ } try { B.onePerson(s); } catch (e) { /* never breaks a load */ } try { B.sameFolk(s); } catch (e) { /* never breaks a load */ } return r; };

/* ================= your own men, waiting to be Pillars: read from the men themselves, never from an old copy ================= */
const own = s => { const M = new Map(); for (const c of s.companies || []) { if (c.captain && c.captain.id != null) M.set(c.captain.id, { p: c.captain, k: "cap", c }); for (const l of c.lts || []) if (l.id != null) M.set(l.id, { p: l, k: "lt", c }); } for (const v of (s.realm && s.realm.standouts) || []) if (v.id != null) M.set(v.id, { p: v, k: "vet" }); return M; };
B.ownMan = (s, id) => own(s).get(id);
B.candSync = function (s) {
  const K = s.court; if (!K || !K.wallC) return; const M = own(s);
  K.wallC = K.wallC.filter(w => { const id = w.capId != null ? w.capId : w.ownId; if (id == null || id < 0) return true; const o = M.get(id); if (!o || K.wall.some(x => x.ownId === id)) return false;
    const p = o.p; w.name = p.name; w.sex = p.sex; if (p.sword != null) w.sword = p.sword; if (p.skill != null) w.skill = p.skill; if (p.age) w.age = p.age; if (p.bond != null) w.bond = p.bond; B.carry(p, w);
    if (o.k === "cap") { w.capId = id; w.src = `captain of ${o.c.name}`; delete w.ownId; delete w.ownKind; delete w.ownCo; } else { w.capId = null; w.ownId = id; w.ownKind = o.k; if (o.k === "lt") { w.ownCo = o.c.id; w.src = `your lieutenant in ${o.c.name}`; } else { delete w.ownCo; w.src = "a veteran who stood out in your service"; } } return true; });
};
const _wcs = B.wallCapSync; B.wallCapSync = function (s) { B.candSync(s); _wcs(s); B.candSync(s); };

/* ================= nobody goes without a word, and the word is written down =================
   s.crew: who was yours when we last looked, by post. When somebody isn't anywhere any more, the Chronicle has a line about it: the one you were
   told, or, if nobody told you anything, that they're gone. s.crew is only names, so an old save simply starts looking now */
const bare = B.bareName = n => String(n || "").replace(/,.*$/, "").replace(/^((Ser|Dame|Lord|Lady|King|Queen|Prince|Princess|Captain) )+/, "").trim(), POST = { w: "of the Pillars", c: "of your council", o: "an officer of yours", a: "in your pay", s: "your spouse" };
const crew = s => { const L = {}, add = (k, p) => { if (p && p.name) { const n = bare(p.name); if (!L[n]) L[n] = k; } }, K = s.court; if (s.intr && s.intr.spouse && !s.intr.spouse.dead) add("s", s.intr.spouse); if (K) { K.wall.forEach(w => add("w", w)); for (const k in K.seats) if (K.seats[k] && !K.seats[k].companion) add("c", K.seats[k]); }
  for (const c of s.companies || []) if (B.ownCo(c)) { add("o", c.captain); (c.lts || []).forEach(l => add("o", l)); } ((s.realm && s.realm.standouts) || []).forEach(v => add("o", v)); ((s.intr && s.intr.agents) || []).forEach(a => add("a", a)); return L; };
// still about somewhere, in another chair: a lord of a keep, one of the family, your cells
const about = (s, n, k) => { const K = s.court, has = p => p && bare(p.name) === n || p && p.name && n.split(" ")[0] === bare(p.name).split(" ")[0] && p.kin; return !!(k !== "a" && s.realm && Object.values(s.realm.hold).some(r => has(r.lord) || has(r.cast)) || s.dyn && (s.dyn.kids || []).concat(s.dyn.sibs || []).some(has) || bare(s.hero.name) === n || (K && K.prisoners || []).some(has)); };
const HEARD = new WeakMap(), hear = (s, t) => { if (typeof t !== "string" || t.length < 12) return; const L = HEARD.get(s) || []; L.push(t); if (L.length > 60) L.shift(); HEARD.set(s, L); };
const plain = t => String(t).replace(/<[^>]*>/g, "").replace(/ ?\((?:[+−-]|\d+% it was)[^)]*\)/g, "").trim();
B.whoLeft = function (s) {
  if (!s || !s.hero || s.dead) return; const was = s.crew, now = crew(s); if (was) for (const n in was) {
    if (now[n] || about(s, n, was[n])) continue; const f = n.split(" ")[0], re = new RegExp("(^|[^\\w])" + f.replace(/[^\w' -]/g, ".") + "([^\\w]|$)"), recent = (s.chronicle || []).slice(-40).filter(e => e && e.n >= s.turn - 1);
    if (recent.some(e => re.test(e.t))) continue; const said = (s.report || []).filter(t => typeof t === "string").concat(HEARD.get(s) || []).map(plain).filter(t => re.test(t)).pop();
    if (said) { const S = said.replace(/\n+/g, " ").match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g) || [said], i = S.findIndex(x => re.test(x)); let t = S.slice(i, i + 2).join("").trim(); if (t.length > 190) t = S[i].trim(); chron(s, t.slice(0, 220)); }
    else { say(s, `${n}, ${POST[was[n]]}, is gone from your service.`); chron(s, `${n}, ${POST[was[n]]}, left your service.`); }
  }
  s.crew = now;
};
/* a dubbing changes a name, and some things are still kept by name: who's married to whom, who was there, who beat whom in the yard. Everything
   kept under the old name moves to the new one, once. "Cerys the Fair" was married; "Dame Cerys the Fair" was free, and her husband wed again */
B.sameFolk = function (s) {
  const now = new Map(), K = s.court || {}, add = p => { if (p && p.name) now.set(bare(p.name), now.has(bare(p.name)) && now.get(bare(p.name)) !== p.name ? null : p.name); };
  for (const c of s.companies || []) { add(c.captain); (c.lts || []).forEach(add); } ((s.realm && s.realm.standouts) || []).forEach(add); (K.wall || []).forEach(add); Object.values(K.seats || {}).forEach(add); (s.squires || []).forEach(add);
  const to = n => { const x = now.get(bare(n)); return x && x !== n && !/^(King|Queen|Lord|Lady) /.test(n) ? x : null; };
  for (const M of [s.hh && s.hh.mates, s.ty && s.ty.mem, s.yard && s.yard.rec]) if (M) for (const k of Object.keys(M)) { const x = to(k); if (x) { if (M[x] === undefined) M[x] = M[k]; delete M[k]; } if (M === (s.hh && s.hh.mates)) { const y = x || k; if (M[y]) { const z = to(M[y]); if (z) M[y] = z; } } }
};
// (and a keep can change hands after the legends were asked who they serve)
const _et = B.endTurn; B.endTurn = function (s) { B.sameFolk(s); B.whoLeft(s); const r = _et.apply(this, arguments); if (s.legends && s.realm && !s.dead && B.lordless) B.lordless(s); B.whoLeft(s); return r; };
const _ch = B.choose; B.choose = function (s) { const r = _ch.apply(this, arguments); if (s && s.pending && s.pending.result) hear(s, String(s.pending.result)); if (s && s.crew) { if (s.legends && s.realm && !s.dead) B.lordless(s); B.whoLeft(s); if (s.legends) B.legendsLeft(s); } return r; };
const _rl = B.release; B.release = function (s) { const r = _rl.apply(this, arguments); B.bladesHome(s); if (s.legends) B.legendsLeft(s); return r; };

if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
