// v7.0.0 (Renzio, 23 Dec 2026): does the realm agree with itself? Plays many lives, or plays on from old saves, and after every season looks at
// everybody you know, every named blade and every office, and asks:
//   A a crown, an oath, a chair or a marriage that belongs to somebody who no longer holds it
//   B somebody whose sex, build, height, weapon or sword changed when their job did; a blade in two places, or in the hand of somebody who's gone
//   C the same person known by a longer name and suddenly a different shape
//   D somebody of yours who's gone and nobody said so, or nobody wrote it down; the same for anybody who said yes to you, or was put forward, and is waiting
//   N two living people with one name, wherever they are; one named weapon in two hands
//   Z somebody dead in your cells, in an office, on a wall, at the head of a company, in a keep or in your bed
//   R somebody you know renamed, by a season or by opening the save again (every eighth season it's saved, opened and compared); "two people answered to" one name
//   P one person in two places among your Pillars and those asking to be one
//   U one person (one number, p.uid) who isn't the same in two jobs, or changed when the job did: name, sex, weapon, years. T somebody new with a name you knew already
//   G two pages about the same person that say different things
// usage: node tools/truthcheck.js [lives 12] [seasons 160]      LORD=1, FROM=n, SALT=n; SAVES=saves plays every save in a folder on for [seasons]
//        ROOT=dir another copy of the game. TOP=n how many of each kind to print, KIND=D only that kind. Exit 1 if anything's wrong
const fs = require("fs"), path = require("path"), zlib = require("zlib"), argv = process.argv.slice(); process.argv = process.argv.slice(0, 2);
const ROOT = path.resolve(process.env.ROOT || path.join(__dirname, "..")), BL = require(ROOT + "/engine.js"), P = require(ROOT + "/tools/play.js"); process.argv = argv; const X = BL._, C = X.C;
const core = n => String(n || "").replace(/,.*$/, "").replace(/^((Ser|Dame|Lord|Lady|King|Queen|Prince|Princess|Brother|Sister|Mother|Father|Captain) )+/, "").trim();
/* ---- everybody you know, and what a page would say about them ---- */
const look = p => ({ sex: p.sex || null, arms: BL.armsOf ? BL.armsText(BL.armsOf(p)).toLowerCase() : "", body: BL.buildText ? BL.buildText(p) : "", armour: BL.armourOf ? BL.armourOf(p) : 0 });
function people(s) {
  const L = [], K = s.court, add = (role, id, p, o = {}) => { if (p && p.name) L.push({ role, id, p, n: p.name, c: core(p.name), yours: 1, sword: p.sword, age: p.age, ...o }); };
  for (const c of s.companies || []) { if (BL.beastCo && BL.beastCo(c)) continue; const own = BL.ownCo(c); add("captain", "cap" + (c.captain && c.captain.id), c.captain, { yours: own, co: c.name }); (c.lts || []).forEach(l => add("lieutenant", "cap" + l.id, l, { yours: own, co: c.name })); }
  for (const v of (s.realm && s.realm.standouts) || []) add("officer", "cap" + v.id, v);
  if (K) { for (const w of K.wall) add("pillar", "w" + w.id, w); for (const w of K.wallC) add("candidate", "w" + w.id, w, { yours: 0 }); for (const k in K.seats) if (K.seats[k] && !K.seats[k].companion) add("councillor", "c" + K.seats[k].id, K.seats[k], { seat: k }); for (const k in K.cands || {}) for (const w of K.cands[k] || []) add("hopeful", "h" + w.id, w, { yours: 0, seat: k }); }
  if (s.intr) { if (s.intr.spouse && !s.intr.spouse.dead) add("spouse", "sp", s.intr.spouse); for (const a of s.intr.agents || []) add("agent", "a" + a.id, a); }
  if (s.dyn) { for (const k of s.dyn.kids || []) if (k.alive) add("child", "k" + k.id, k); }
  for (const l of s.legends || []) if (l.alive && l.at !== "hero") add("legend", "l" + l.id, l, { yours: l.at === "you", at: l.at, ep: l.epithet });
  for (const q of s.squires || []) if (!q.done) add("squire", "q" + q.id, q);
  if (K && K.watch && K.watch.cmd && BL.watchOn(s)) add("watch", "watch", K.watch.cmd);
  return L;
}
/* ---- what was said and written this season ---- */
let heard = [], written = []; const text = t => typeof t === "string" ? t : Array.isArray(t) ? t.map(text).join(" ") : t && typeof t === "object" ? Object.values(t).filter(v => typeof v === "string").join(" ") : "";
const wrapAll = () => { for (const k in BL) { const f = BL[k]; if (typeof f !== "function" || f.__t || /^(htext|load|serialize|date|buildText|armsText|armsOf|buildOf|heightOf|armourOf|placeName|home|titleName|styledName|heroName|_)$/.test(k)) continue; const g = function () { const r = f.apply(this, arguments); if (typeof r === "string" && r.length > 12 && /[A-Z][a-z]/.test(r)) heard.push(r); return r; }; g.__t = 1; BL[k] = Object.assign(g, f); } };
/* ---- one look ---- */
// said yes, or was put forward: worked out here, not asked of the game
// (the captain of a company you only hired is on the list while they're hired, and goes when they go)
const promised = (s, w) => !(w.capId != null && !(s.companies || []).some(c => BL.ownCo(c) && [c.captain].concat(c.lts || []).some(k => k && k.id === w.capId)) && !((s.realm || {}).standouts || []).some(v => v.id === w.capId)) && ["vow", "legend", "poolId", "kin", "sibId", "back", "squire", "champ", "fromLord", "ownId", "capId", "ward"].some(k => w[k] != null && w[k] !== 0);
const ROLE_OK = new Set(["captain", "lieutenant", "officer", "pillar", "councillor", "spouse", "child", "agent", "squire", "watch"]);
function now(s) {
  const L = people(s); for (const x of L) x.look = look(x.role === "legend" ? BL.legendLook(s, x.p) : x.p); const blades = {}; for (const b in (s.crown && s.crown.blades) || {}) blades[b] = s.crown.blades[b].at;
  return { L, blades, king: s.title >= 6 && s.crown && s.crown.house === "you", hero: s.hero.name, turn: s.turn, by: new Map(L.map(x => [x.role + x.id, x])) };
}
/* ---- who's who: everybody you know, wherever they are, by the record's own number and not by name ---- */
const plain = n => core(String(n || "").replace(/ "[^"]*"/, "")), KNOWN = new Set(["captain", "lieutenant", "officer", "Pillar", "councillor", "lord", "legend", "prisoner", "rival", "spouse", "agent", "squire", "watch commander", "would-be Pillar"]);
const folk = s => { const L = []; if (!BL.everyone) return L; for (const x of BL.everyone(s)) if (KNOWN.has(x.k) && !(x.k === "would-be Pillar" && !(BL.waits && BL.waits(x.p))) && !(x.k === "legend" && x.p.at === "hero")) { const p = x.k === "legend" ? BL.legendLook(s, x.p) : x.p, a = p.arms || p.sword != null && BL.armsOwn({ ...p, blade: null }); L.push({ k: x.k, x, uid: x.p.uid, key: `${x.k}:${x.p.id != null ? x.p.id : x.k === "lord" ? Object.keys(s.realm.hold).find(h => s.realm.hold[h].lord === x.p) + `:${x.p.born}:${x.p.die}:${x.p.sex}:${x.p.gen}` : ""}`, n: plain(x.full || x.p.name), sex: x.p.sex, age: x.age, arms: a ? `${a.kind} ${a.name || ""}` : null, blade: x.p.blade, giftT: x.p.giftT }); } return L; };
const newName = (a, b) => a !== b && !b.startsWith(a + " ") && !a.startsWith(b + " ") || / the (Younger|Elder)$/.test(b) && a !== b;   // (a nickname earned is still the name; "the Younger" never is)
const keys = w => [["w", w.id], ["u", w.uid], ["c", w.capId], ["c", w.ownId], ["q", w.sqId], ["k", w.sibId], ["l", w.poolId]].filter(x => x[1] != null).map(x => x.join(":"));
const doubles = (s, how) => { const W = s.court ? s.court.wall.concat(s.court.wallC) : []; for (let i = 0; i < W.length; i++) for (let j = 0; j < i; j++) if (keys(W[i]).some(k => keys(W[j]).includes(k))) bad("P", "one person in two places among your Pillars", `${W[j].name} / ${W[i].name}${how}`); };
function who(s, A) {   // A: the same look a season ago
  const F = folk(s), by = new Map(F.map(x => [x.key, x])), said = heard.concat(written).join("\n"), U = {}; doubles(s, "");
  for (const x of F) if (x.uid != null) (U[x.uid] = U[x.uid] || []).push(x);
  for (const u in U) { const G = U[u], a = G[0]; for (const b of G.slice(1)) { if (newName(a.n, b.n) && newName(b.n, a.n)) bad("U", "one person, two names", `${a.k} ${a.n} / ${b.k} ${b.n}`); if (a.sex && b.sex && a.sex !== b.sex) bad("U", "one person, two sexes", `${a.k} / ${b.k} ${b.n}`); if (a.arms && b.arms && a.arms !== b.arms) bad("U", "one person, two weapons", `${a.k} ${a.n}: ${a.arms} / ${b.k}: ${b.arms}`); if (a.age != null && b.age != null && Math.abs(a.age - b.age) > 1) bad("U", "one person, two ages", `${a.k} ${a.n}: ${a.age} / ${b.k}: ${b.age}`); } }
  if (A) { for (const [k, x] of by) { const o = A.by.get(k); if (o && newName(o.n, x.n) && (o.uid == null || o.uid === x.uid)) bad("R", "somebody you know has another name", `${k} ${o.n} → ${x.n}`); }
    for (const u in U) { const o = A.U[u] && A.U[u][0], x = U[u][0]; if (!o || o.k === x.k) continue; if (newName(o.n, x.n)) bad("U", "another name in another job", `${o.k} ${o.n} → ${x.k} ${x.n}`); if (o.arms && x.arms && o.arms !== x.arms && o.giftT === x.giftT && !o.blade && !x.blade) bad("U", "another weapon in another job", `${o.k} ${o.n}: ${o.arms} → ${x.k}: ${x.arms}`); if (o.age != null && x.age != null && Math.abs(o.age - x.age) > 1) bad("U", "another age in another job", `${o.k} ${o.n}: ${o.age} → ${x.k}: ${x.age}`); }
    for (const x of F) if (!A.by.has(x.key) && x.uid == null | !A.U[x.uid] && ["prisoner", "rival", "captain", "officer", "agent"].includes(x.k) && / /.test(x.n) && !NAMED.has(x.n) && A.F.some(o => o.n === x.n) && !F.some(o => o !== x && BL.sameOne(o.x, x.x)) && F.some(o => o !== x && o.n === x.n)) bad("T", "somebody new with a name you knew", `${x.k} ${x.n}`); }
  if (/answered to/.test(said)) bad("R", "the book says two people answered to one name", (said.match(/[^\n]*answered to[^\n]*/) || [""])[0].slice(0, 160));
  if (s.turn % 8 === 0) { const t = BL.load(BL.serialize(s)), G = new Map(folk(t).map(x => [x.key, x])); for (const x of F) { const y = G.get(x.key); if (y && newName(x.n, y.n)) bad("R", "somebody you know has another name when the save's opened", `${x.key} ${x.n} → ${y.n}`); } doubles(t, " (the save opened again)"); if (t.chronicle.slice(s.chronicle.length).some(c => /answered to/.test(c.t))) bad("R", "opening the save makes two people of one", t.chronicle.slice(-1)[0].t); if (BL.teachHeads) BL.teachHeads(s); }
  return { F, by, U };
}
const finds = [], KINDS = {}; let where = "";
let NAMED = new Set(), TWINS = new Set();   // two real people who already had one name when an old save was opened: nothing says which should change it, so they keep it, and nobody here mixes them up
const twins = s => { const by = {}; TWINS = new Set(); for (const x of people(s)) { const id = x.role === "candidate" && x.p.capId != null ? "cap" + x.p.capId : x.role === "candidate" && x.p.ownId != null ? "cap" + x.p.ownId : x.role === "legend" ? "p" + x.p.id : x.p.poolId != null ? "p" + x.p.poolId : x.id; (by[x.c] = by[x.c] || new Set()).add(id); } for (const c in by) if (by[c].size > 1) TWINS.add(c);
  NAMED = new Set(); if (BL.everyone) { const E = BL.everyone(s), m = new Map(); for (const x of E) { const n = core(x.full || x.p.name); m.set(n, (m.get(n) || []).concat(x)); } for (const [n, G] of m) if (G.some(x => G.some(y => y !== x && !BL.sameOne(x, y)))) NAMED.add(n); } };   // (24 Dec 2026: nobody known is renamed, so two people an old save opened with, with one name between them, go on having it)
const once = new Set(), bad = (k, what, more) => { const id = `${k}${what}${more.replace(/[\d.]+/g, "")}${where.replace(/ t\d+$/, "")}`; if (once.has(id)) return; once.add(id); KINDS[k] = (KINDS[k] || 0) + 1; finds.push([k, what, `${more} [${where}]`]); };
function still(s, N) {   // one season, by itself
  const K = s.court, B = (s.crown && s.crown.blades) || {}, L = N.L, by = {}; for (const x of L) (by[x.c] = by[x.c] || []).push(x);
  // A
  if (N.king && !((s.queue || []).includes("kw_kneel") || s.pending && s.pending.id === "kw_kneel")) { for (const l of s.legends || []) if (l.alive && l.at === "king") bad("A", "a legend in the old King's Crownguard while you're crowned", `${l.name}`); if (s.kc && s.kc.wall.length) bad("A", "the old King's Crownguard still stands while you're crowned", `${s.kc.wall.length} of them`); if (s.crown.king && !s.crown.king.dead && s.crown.king.name && s.title >= 6 && s.crown.king.alive) bad("A", "a living king besides you", s.crown.king.name); }
  if (s.realm) { for (const id in s.realm.hold) { const r = s.realm.hold[id]; if (r.liege !== "you" && C.HOUSES[r.liege] == null && r.liege !== "crown" && r.liege != null && r.liege !== "gloam" && r.liege !== "none") bad("A", "a keep sworn to nobody there is", `${id}: ${r.liege}`); } }
  if (s.intr && s.intr.spouse && s.intr.spouse.house && !C.HOUSES[s.intr.spouse.house]) bad("A", "married into a house there isn't", s.intr.spouse.house);
  for (const l of s.legends || []) if (l.alive) { const m = /^h:(.+)$/.exec(l.at); if (m && BL.houseHoldings(s, m[1]).length === 0) bad("A", "a legend serving a house with no land", `${l.name}: ${m[1]}`); if (/^m:/.test(l.at) && s.realm && !s.realm.hold[l.at.slice(2)]) bad("A", "a legend serving a keep there isn't", l.at); if (l.at === "you" && K && !K.wall.concat(K.wallC).some(w => w.poolId === l.id || w.legend === l.id)) bad("B", "a legend said to be yours who isn't among your Pillars", `${l.name}`); }
  if (K) for (const w of K.wall) { const l = w.poolId != null && (s.legends || []).find(l => l.id === w.poolId); if (w.poolId != null && l && (!l.alive || l.at !== "you")) bad("B", "a Pillar the legends' page has somewhere else", `${w.name}: ${l.at}, alive ${l.alive}`); }
  // G, B: one person on two pages
  for (const c in by) { const G = by[c]; if (G.length < 2 || TWINS.has(c)) continue; for (let i = 1; i < G.length; i++) { const a = G[0], b = G[i], same = a.p === b.p || a.role === "legend" && (b.p.poolId === a.p.id || b.p.legend === a.p.id) || b.role === "legend" && (a.p.poolId === b.p.id || a.p.legend === b.p.id) || b.p.capId != null && a.id === "cap" + b.p.capId || b.p.ownId != null && a.id === "cap" + b.p.ownId || a.p.capId != null && b.id === "cap" + a.p.capId || a.p.ownId != null && b.id === "cap" + a.p.ownId;
    if (!same) { if (ROLE_OK.has(a.role) && ROLE_OK.has(b.role) && !(a.role === "child" || b.role === "child" || a.role === "squire" || b.role === "squire")) bad("B", "two of your people with one name", `${a.role} ${a.n} / ${b.role} ${b.n}`); continue; }
    for (const k of ["sex", "arms", "body"]) if (a.look[k] !== b.look[k]) bad("G", `${k} differs between two pages`, `${a.role} ${a.n}: ${a.look[k]} / ${b.role} ${b.n}: ${b.look[k]}`); if (a.sword != null && b.sword != null && Math.abs(a.sword - b.sword) > 0.01) bad("G", "sword rank differs between two pages", `${a.role} ${a.n}: ${a.sword} / ${b.role} ${b.n}: ${b.sword}`);
    const age = x => x.role === "legend" ? BL.legendAge(s, x.p) : x.age; if (age(a) != null && age(b) != null && Math.abs(age(a) - age(b)) > 1) bad("G", "age differs between two pages", `${a.role} ${a.n}: ${age(a)} / ${b.role} ${b.n}: ${age(b)}`); } }
  // B: blades
  const hands = {}; const hold = (b, who) => (hands[b] = hands[b] || []).push(who); if (s.hero.blade) hold(s.hero.blade, "you"); for (const x of L) if (x.p.blade) hold(x.p.blade, `${x.role} ${x.n}`);
  for (const b in hands) { const W = [...new Set(hands[b])]; if (W.length > 1) bad("B", "a blade in two hands", `${b}: ${W.join(" / ")}`); if (!B[b] && !(C.BLADES[b])) bad("B", "a blade nobody's heard of", b); const at = B[b] && B[b].at; if (at && !/^(you|cap:|pil:)/.test(at)) bad("B", "a blade in somebody's hand that the armoury has elsewhere", `${b}: ${W[0]}, but ${at}`); }
  for (const b in B) { const at = String(B[b].at || ""); let m; if ((m = /^pil:(.+)$/.exec(at))) { const w = K && K.wall.find(w => String(w.id) === m[1]); if (!w) bad("B", "a blade with a Pillar who's gone", `${b}`); else if (w.blade !== b) bad("G", "a Pillar's blade that their page doesn't show", `${b}: ${w.name}`); } if ((m = /^cap:(.+)$/.exec(at)) && !L.some(x => x.p.blade === b)) bad("B", "a blade with a captain who isn't there", `${b}: ${at}`); }
  // N: names and named weapons, over everybody alive. People who are one person in two places are let through (BL.sameOne), unless their sex or their years say they can't be
  if (BL.everyone) { const E = BL.everyone(s), by2 = {}, arm = {}, one = (a, b) => BL.sameOne(a, b) && !(a.p.sex && b.p.sex && a.p.sex !== b.p.sex) && !(a.age != null && b.age != null && Math.abs(a.age - b.age) > 3), sort = (a, b) => a.r - b.r;
    for (const x of E) { const n = core(x.full || x.p.name); if (/ /.test(n)) (by2[n] = by2[n] || []).push(x); const a = x.p.arms || x.p.sword != null && x.k !== "you" && BL.armsOwn({ ...x.p, ...(x.k === "legend" ? BL.legendLook(s, x.p) : {}), blade: null }); if (a && a.name) (arm[a.name] = arm[a.name] || []).push(x); }
    for (const n in by2) { if (NAMED.has(n)) continue; const G = by2[n].sort(sort); for (let i = 1; i < G.length; i++) if (!(G[i].k === "child" && G[0].k === "child") && !G.slice(0, i).some(y => one(y, G[i]))) bad("N", "two living people with one name", `${G[0].k} ${G[0].p.name} / ${G[i].k} ${G[i].p.name}`); }
    for (const w in arm) { const G = arm[w].sort(sort); for (let i = 1; i < G.length; i++) if (!G.slice(0, i).some(y => one(y, G[i]))) bad("N", "one named weapon in two hands", `${w}: ${G[0].k} ${G[0].p.name} / ${G[i].k} ${G[i].p.name}`); } }
  // Z: the dead hold nothing. A house's own family record says who's dead, by the year they were born; so does yours
  const H = (s.realm && s.realm.houses) || {}, FP = (s.fam && s.fam.p) || {}, gone = p => p && (p.dead || p.alive === false || p.f != null && FP[p.f] && FP[p.f].d != null && FP[p.f].d < s.turn), inFam = (h, p) => { const F = (H[h] && H[h].fam || []).filter(f => core(f.name) === core(p.name) || p.headBorn != null && f.born === p.headBorn); return F.length > 0 && F.every(f => f.dead); };
  if (K) for (const P of K.prisoners || []) if (gone(P) || P.house && inFam(P.house, P)) bad("Z", "somebody dead in your cells", P.name);
  for (const x of L) if (x.role !== "legend" && x.role !== "candidate" && x.role !== "hopeful" && gone(x.p)) bad("Z", `a dead ${x.role}`, `${x.n}${x.seat ? " " + x.seat : ""}`);
  for (const h in (s.realm && s.realm.hold) || {}) { const p = s.realm.hold[h].lord; if (p && gone(p)) bad("Z", "a dead lord in a keep", `${h}: ${p.name}`); }
  for (const h in H) { const hd = (H[h].fam || []).filter(f => f.role === "head"); if (hd.length && hd.every(f => f.dead) && BL.houseHoldings(s, h).length) bad("Z", "a great house with a dead man at its head", `${h}: ${hd[0].name}`); if (hd.filter(f => !f.dead).length > 1) bad("Z", "a great house with two heads", h); }
  if (K && s.realm) for (const k in K.wardens || {}) { const w = K.wardens[k]; if (w && typeof w === "object" && gone(w)) bad("Z", "a dead warden", `${k}: ${w.name}`); }
  // famous arms carried by two people, or by somebody and the armoury
  const famous = {}; for (const x of L) { const a = x.p.arms; if (a && a.q === "starfall" && a.name) (famous[a.name.toLowerCase()] = famous[a.name.toLowerCase()] || new Set()).add(x.c); } for (const f in famous) { if (famous[f].size > 1) bad("B", "one famous weapon, two people", `${f}: ${[...famous[f]].join(" / ")}`); const b = Object.keys(B).find(b => BL.bladeName(b).toLowerCase() === f); if (b && !/^(pil:|cap:)/.test(B[b].at)) bad("G", "a named blade in somebody's hand and somewhere else on the armoury page", `${f}: ${[...famous[f]][0]}, but ${B[b].at}`); }
  // C: the weapon fits the name, the deed and how they fight
  for (const l of s.legends || []) if (l.alive && l.at !== "hero") { const w = K && l.at === "you" && K.wall.find(w => w.poolId === l.id || w.legend === l.id), a = BL.armsOwn(w || l), t = `${a.kind} ${a.name || ""}`, spear = /spear|lance/i.test(a.kind); if (/spear/i.test(l.epithet) && !/spear/i.test(a.kind) || /\blance\b/i.test(l.epithet) && !/lance/i.test(a.kind) || /blade|sword/i.test(l.epithet) && !/sword|falchion|sabre|blade/i.test(a.kind) || /with a spear/.test(l.deed || "") && !spear) bad("C", "a weapon that isn't in the name", `${l.name}, ${l.epithet}: ${t}`); if (!!l.spear !== spear) bad("C", "fights with one thing and carries another", `${l.name}, ${l.epithet}: ${t}, spear ${l.spear}`); }
}
let LATER = [];   // the season after, it has to be written down
function between(s, A, N) {   // a season against the one before
  const said = heard.join(" \n "), wrote = written.join(" \n ") + (s.court ? (s.court.book || []).filter(p => p.end).map(p => p.name + " " + p.end.t).join(" \n ") : ""), byC = {}; for (const x of N.L) (byC[x.c] = byC[x.c] || []).push(x);
  const heir = A.hero !== N.hero, late = LATER.splice(0), fl = n => n.split(" ")[0];
  for (const x of A.L) {
    if (TWINS.has(x.c)) continue;
    const same = N.by.get(x.role + x.id), Y = same && core(same.n) === x.c ? [same] : byC[x.c] || []; const y = Y[0]; if (y && (x.role === "candidate" || x.role === "hopeful") && y.id !== x.id && !(x.prom && !/^[wh]/.test(y.id)) && x.p.capId == null && x.p.ownId == null && !(y.role === "legend" && x.p.poolId === y.p.id)) continue;   // somebody else, who came later
    if (y) { const gift = new RegExp(`${x.c.replace(/[^\w ]/g, ".")}[^.]*(carries|given|fitted|master)`, "i").test(said) || y.p.giftT === s.turn || y.p.giftT === s.turn - 1;
      if (x.look.sex && y.look.sex && x.look.sex !== y.look.sex) bad("B", "changed sex", `${x.role} ${x.n} → ${y.role} ${y.n}`); if (x.look.body !== y.look.body && !(x.role === "child" || y.role === "child" || x.role === "squire")) bad(x.n === y.n ? "B" : "C", "changed shape", `${x.role} ${x.n} ${x.look.body} → ${y.role} ${y.n} ${y.look.body}`);
      if (x.look.arms !== y.look.arms && !gift && !Object.keys(A.blades).some(b => A.blades[b] !== N.blades[b] && `${x.look.arms} ${y.look.arms}`.includes(BL.bladeName(b).toLowerCase())) && !(x.role === "child" || y.role === "child" || x.role === "squire")) bad(x.n === y.n ? "B" : "C", "changed weapon", `${x.role} ${x.n} ${x.look.arms} → ${y.role} ${y.n} ${y.look.arms}`); if (x.look.armour > y.look.armour) bad("B", "lost their armour", `${x.role} ${x.n} ${x.look.armour} → ${y.role} ${y.n} ${y.look.armour}`);
      if (x.sword != null && y.sword != null && y.sword < Math.floor(x.sword) && x.role !== "child" && y.role !== "child") bad("B", "lost a sword rank", `${x.role} ${x.n} ${x.sword} → ${y.role} ${y.n} ${y.sword}`); if (x.age != null && y.age != null && (y.age < x.age || y.age > x.age + 1)) bad("B", "changed age", `${x.role} ${x.n} ${x.age} → ${y.role} ${y.n} ${y.age}`);
      if (x.p.traits && y.p.traits && x.role !== "child" && y.role !== "child" && x.role !== "squire") for (const t of x.tr || []) if (!y.p.traits.includes(t)) bad("B", "lost a trait", `${x.role} ${x.n} ${t} → ${y.role} ${y.n}`); if (x.fx && !y.p.f && x.role !== "child") bad("B", "lost their place in the family record", `${x.role} ${x.n} → ${y.role}`); continue; }
    // D
    if (!x.yours && x.role !== "legend" && !x.prom) continue; if (heir && x.role === "child") continue; const re = new RegExp(`\\b${fl(x.c)}\\b`), told = re.test(said), kept = re.test(wrote) || (s.fam && Object.values(s.fam.p).some(p => core(p.n) === x.c && p.d != null)); if (!told) bad("D", `a ${x.role} is gone and nobody said so`, `${x.n}${x.at ? " " + x.at : ""}`); else if (!kept) LATER.push([re, x, where]);
  }
  for (const [re, x, w] of late) if (!re.test(wrote)) { const w0 = where; where = w; bad("D2", `a ${x.role} is gone, told once, and nowhere to find it later`, `${x.n}${x.at ? " " + x.at : ""}`); where = w0; }
  for (const b in A.blades) if (/^(you|cap:|pil:)/.test(A.blades[b]) && !/^(you|cap:|pil:)/.test(N.blades[b] || "")) { const nm = C.BLADES[b] ? BL.bladeName(b) : b; if (!said.includes(nm)) bad("D", "a blade of yours is gone and nobody said so", `${nm}: ${A.blades[b]} → ${N.blades[b]}`); }
}
function watch(s) {
  if (!s || !s.hero) return; let A = null, W2 = null; const chronN = () => (s.chronicle || []).length; let cn = 0;
  return { tick() { if (s.dead) return; const N = now(s); for (const x of N.L) { x.tr = (x.p.traits || []).slice(); x.fx = x.p.f; x.prom = (x.role === "candidate" || x.role === "hopeful") && promised(s, x.p); } const last = (s.chronicle || []).slice(-60); written = last.filter(e => e && e.n >= s.turn - 2).map(text); heard = heard.concat((s.report || []).map(text), (s.sys || []).map(text), ((s.realm && s.realm.news) || []).map(text), written); const w0 = where; where += ` t${s.turn}`; still(s, N); W2 = who(s, W2); if (A) between(s, A, N); where = w0; A = N; heard = heard.slice(-400).filter(() => true); HOLD = heard; heard = []; cn = chronN(); } };
}
let HOLD = [];
module.exports = { core, people, look, now, still, finds, text };
if (require.main !== module) return;
wrapAll(); const _ch = X.openEvent; X.openEvent = function (s, id) { const r = _ch.apply(this, arguments), p = s.pending; if (p && p.type === "event") heard.push(`${p.title} ${p.text}`); return r; };
const _co = BL.choose; BL.choose = function (s) { const r = _co.apply(this, arguments), p = s.pending; if (p && p.result) heard.push(String(p.result)); return r; };
let W = null, WS = null; const _et = BL.endTurn; BL.endTurn = function (s) { if (WS !== s) { WS = s; W = watch(s); W.tick(); } const r = _et.apply(this, arguments); return r; };
const _step = BL.actions; let seen = -1; BL.actions = function (s) { if (WS === s && s.flow === "act" && !s.pending && !s.dead && seen !== s.turn) { seen = s.turn; W.tick(); } return _step.apply(this, arguments); };
const [, , nA = "12", tA = "160"] = argv, FROM = +(process.env.FROM || 0), SALT = +(process.env.SALT || 7), dice = n => { let a = (n * 7919 + SALT) >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
let n = 0; const life = (seed, smart, start) => { WS = null; seen = -1; heard = []; try { const r = P.life(seed, smart, +tA, start); n++; return r; } catch (e) { bad("E", "crashed", String(e.stack).slice(0, 300)); } };
if (process.env.SAVES) { const D = process.env.SAVES, F = fs.readdirSync(D).filter(f => /\.json(\.gz)?$/.test(f)); F.slice(FROM, FROM + +nA).forEach((f, i) => { const b = fs.readFileSync(path.join(D, f)), s = BL.load((/gz$/.test(f) ? zlib.gunzipSync(b) : b).toString()); LATER = []; where = f.replace(".json.gz", ""); dice(i + FROM); twins(s); life(1, i % 2 === 0, s); }); }
else for (let i = FROM; i < FROM + +nA; i++) { LATER = []; TWINS = new Set(); NAMED = new Set(); where = `life ${i}`; dice(i); life(9000 + i, i % 2 === 0); }
const G = {}; for (const [k, w, m] of finds) { if (process.env.KIND && k !== process.env.KIND) continue; const g = G[`${k}  ${w}`] = G[`${k}  ${w}`] || []; g.push(m); }
const TOP = +(process.env.TOP || 3); for (const k of Object.keys(G).sort()) { console.log(`${k}: ${G[k].length}`); for (const m of G[k].slice(0, TOP)) console.log(`     ${m}`); }
console.log(`truthcheck: ${n} lives, ${finds.length} finds`); process.exit(finds.length ? 1 : 0);
