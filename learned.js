/* v9.0.0 (Renzio): what people know about your dead, and who holds it. It's always somebody or something real: the men who ran, a captain who stood, a book, a
   company that was trained for it. It belongs to a house, or to the Church. It covers only what was seen. It goes from people to people (an ally, a wife's family,
   a chapel), and it's lost with them: the old men die, the book burns, the company goes home when nobody pays it. There's no counting of generations anywhere, and no
   least number of years. v9.1.0: it adds up (r.ac: how much of a story they've got between them). One big battle that a lot of people walked home from is enough to
   start. The Church hears it from everybody. Then it takes money, and every year of putting it by is a year with fewer spears (r.sv). A family that hid is up against nobody.
   Three states, for an army and a kind of threat: 0 they don't know, 1 they've heard something, 2 they're ready. Being ready takes the right gear, and people who
   know how to use it. It makes your dead worth less. It never makes them worth nothing.
   s.kw = { v, H: { [house or "church"]: { k: { kind: [times, last turn] }, m: last turn anybody of theirs lived through it, c: { n, x, t, b } somebody who knows,
     b: { t, k: [kinds] } a book, w: { t, n, k: [kinds] } a trained company, ac: what all their stories add up to, sv: the share of the money they've put by, e: turn their gear is good until, f: a false cure, ft: since } }, hp: help on the road }
   In a battle: b.kh whose men they are, b.kw { kind: 1 or 2 } (only what isn't 0), b.kf their false cure. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, chance, chron, say, cap, fmt, ri, pick, gain } = X, E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const open = s => !!(s.crown && s.crown.revealed), W = (s, h) => s.realm && s.realm.houses[h], HN = h => h === "church" ? "the Church" : `House ${C.HOUSES[h].name}`, hm = id => C.HOLDINGS[id].name.replace(/^The /, "the "), men = side => side.units.reduce((a, u) => a + (u.hero ? 0 : u.men), 0), list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1], first = n => B.given ? B.given(n) : String(n).split(" ")[0], live = (s, h) => h === "church" || !!(W(s, h) && B.houseHoldings(s, h).length);
const K = B.wk = {};
/* ---------- what there is to know ---------- */
C.KNOWN = { sk: { n: "the dead", ready: "hammers, and oil to burn what's down", d: "They go for the knees, and burn what falls." }, dk: { n: "your death knights", ready: "nets, and hooks on long poles", d: "Four men to each of yours, with nets and hooks." }, fire: { n: "the fire", ready: "wet hides over the shields, and gaps in the line", d: "They stand further apart, under wet hides." }, wr: { n: "the Wraith Host", ready: "lanterns down the whole line, and drums", d: "Lanterns, and drums, so nobody's alone with it." }, ar: { n: "the fallen getting up", ready: "men told off to see to their own dead", d: "Somebody follows the line and sees to the fallen." }, fl: { n: "your dead champions", ready: "pikes, and nobody who'll take a challenge", d: "Pikes, and nobody rides out alone." }, beast: { ready: "long stakes, pitch, and big bows on wheels", d: "Stakes as long as wagons, and big bows on wheels." } };
// what people try when all they've got is a story
C.CURES = { bells: { n: "iron bells", front: "Every man in the front rank has a small iron bell sewn to his hat.", over: "the bells didn't seem to put anybody off" }, garlic: { n: "garlic", front: "You can smell them before you can see them. It's garlic. There's a great deal of it.", over: "it turns out the dead haven't got noses" }, salt: { n: "salt", front: "There's a line of salt poured along the whole of their front. It must have cost a fortune. It has rained on it.", over: "they walked across the salt" }, elbow: { n: "a saint's elbow", front: "They've got a saint's elbow in a box, on a pole. Two priests carry it, and a man with a stool.", over: "the saint did nothing, and one of the priests wants to know who's paying for the box" }, onions: { n: "blessed onions", front: "They've each been given an onion. A bishop has been over every one of them.", over: "a lot of people were found to have eaten the onion" }, coats: { n: "their coats on backwards", front: "They've all got their coats on backwards. It's so the dead won't know which way they're facing.", over: "nobody could get at his own buttons" } };
const BEAST = { basilisk: "the basilisk", wyvern: "the wyvern", ashdrake: "the ash drake", troll: "the troll", icetroll: "the troll", hornback: "the hornback", tusker: "the tusked giant", fangmother: "the wolf the size of a barn", bonegiant: "the giant made of bones", spirewalker: "the thing that walks as high as the towers", sandwyrm: "the wyrm", eelmother: "the eel", mereserpent: "the serpent" };
K.name = k => k.startsWith("b:") ? BEAST[k.slice(2)] || "the beast" : C.KNOWN[k].n; const REAL = k => C.KNOWN[k.startsWith("b:") ? "beast" : k];
const oneK = c => C.BEASTS && C.BEASTS[c.key] ? "b:" + c.key : /^sov_/.test(c.key) || c.fl || c.key === "fallenlegend" ? "fl" : "sk";
// everything of yours that could turn up in a battle today
K.kinds = s => { const H = s.hollow || {}, L = []; if (!s.origin) return L; if (H.skeleton || H.ghoul) L.push("sk"); if (H.deathknight) L.push("dk"); if (B.fireRank && B.fireRank(s) >= 1) L.push("fire"); if (B.canWraiths && B.canWraiths(s)) L.push("wr"); if (B.artRank(s) >= 3) L.push("ar"); for (const c of H.creatures || []) { const k = oneK(c); if (!L.includes(k)) L.push(k); } return L; };
// what of it they saw, this time
K.shown = (s, b) => { const L = [], q = b.summonSel || {}, add = k => L.includes(k) || L.push(k); if (b.summoned) { if (q.skeleton || q.ghoul) add("sk"); if (q.deathknight) add("dk"); for (const e of b.bst || []) add(oneK(typeof e === "object" && e.k ? { key: e.k, fl: e.fl } : e)); if (!L.length) add("sk"); } if (b.fire) add("fire"); if (b.wraiths) add("wr"); if (b.aro) add("ar"); if (b.eld) add("dk"); return L; };

/* ---------- who holds it ---------- */
const Z = s => s.kw || (s.kw = old(s)), H = (s, h) => Z(s).H[h] || (Z(s).H[h] = { k: {} }), peek = (s, h) => s.kw && s.kw.H[h] || null, YEAR = 4, FADE = { m: 160, k: 60 }, rich = (s, h) => h === "church" || B.houseHoldings(s, h).reduce((a, id) => a + B.holdingGold(s, id), 0) >= 900;
// a save from before this: a house that has fought your dead knows what it met. Nothing else is made up
function old(s) { const z = { v: 1, H: {} }; if (!s.realm) return z; const put = (h, k, t, n) => { const r = z.H[h] || (z.H[h] = { k: {} }), x = r.k[k] || [0, t]; r.k[k] = [Math.min(9, x[0] + (n || 1)), Math.max(x[1], t)]; r.m = Math.max(r.m || 0, t); }, at = b => +(/^b(\d+)-/.exec(b.id || "") || [0, s.turn])[1];
  for (const b of s.battles || []) { const a = b.arts || []; if (!b.summoned && !a.some(e => /fire|wraith|arise/.test(e.k))) continue; if (b.night && !b.foe || /hollow|gloam/i.test(b.foe || "")) continue; const h = b.coats && C.HOUSES[b.coats.e] ? b.coats.e : Object.keys(C.HOUSES).find(h => new RegExp(`House ${C.HOUSES[h].name}\\b`).test(b.foe || "")); if (!h || !(b.end && b.end.them > 0)) continue; const d = b.dead || {}; if (d.sk || d.gh) put(h, "sk", at(b)); if (d.dk) put(h, "dk", at(b)); for (const e of a) { if (e.k === "beast" && e.key) put(h, oneK({ key: e.key }), at(b)); if (e.k === "fire") put(h, "fire", at(b)); if (e.k === "wraith") put(h, "wr", at(b)); if (e.k === "arise") put(h, "ar", at(b)); } }
  const q = s.bst; if (q && q.k) { const L = Object.keys(z.H).length ? Object.keys(z.H) : Object.keys(C.HOUSES).filter(h => W(s, h) && (W(s, h).war || W(s, h).last)); for (const h of L) for (const k in q.k) if (!(z.H[h] && z.H[h].k["b:" + k])) put(h, "b:" + k, q.t, Math.min(3, q.k[k])); } return z; }
/* 0, 1 or 2: what one house (or the Church) can do about one kind of thing */
K.state = (s, h, k) => { if (!h) return 0; const r = peek(s, h), t = s.turn; if (!r) return open(s) && k === "sk" && heard(s) ? 1 : 0; const knows = L => L && L.includes(k); if (r.w && knows(r.w.k) && r.w.n >= 40) return 2; if (r.e > t && (r.b && knows(r.b.k) || (r.c || r.ac >= C.READY.sure) && r.k[k])) return 2; if (r.k[k] || r.b && knows(r.b.k)) return 1; return open(s) && k === "sk" && heard(s) ? 1 : 0; };
// once it's out, it takes a year for the whole realm to have heard there are dead men walking. Nobody hears what they're like
const heard = s => !!(s.kn && s.kn.at != null && s.turn - s.kn.at >= 4) || open(s) && !s.kn;
K.house = (s, b) => { const w = b.war || {}; if (/crusade|holy|church/.test(w.kind || "")) return "church"; const h = w.house || w.h || (w.id && s.realm ? b._liege || (s.realm.hold[w.id] || {}).liege : null); return C.HOUSES[h] ? h : null; };
const people = b => !b.gloam && !b.soulless && !b.hollowHost;
// how ready the men in front of you are. A small lord's own men are never better than frightened, unless help reached them
K.at = (s, b, k) => b.kF != null ? b.kF : (b.kw && b.kw[k]) || 0; K.force = (b, n) => { b.kF = n; };
K.worst = (s, b, L) => L.reduce((a, k) => Math.max(a, K.at(s, b, k)), 0);
const alone = (s, b) => { const w = b.war || {}, id = w.id, r = id && s.realm && s.realm.hold[id]; return !!(r && r.lord && !C.HOLDINGS[id].seat && men(b.them) < 0.2 * Math.max(1, B.houseStrength(s, r.liege))); };
const _obs = B.onBattleStart; B.onBattleStart = function (s, b) { const r = _obs ? _obs.apply(this, arguments) : undefined; if (!b || !s.origin || !people(b)) return r; const h = K.house(s, b), V = {}; if (h) { b.kh = h; const z = Z(s), hp = z.hp, id = b.war && b.war.id, solo = alone(s, b) && !(hp && hp.to === id && hp.st === "in"); for (const k of K.kinds(s)) { const v = Math.min(solo ? 1 : 2, K.state(s, h, k)); if (v) V[k] = v; } const x = peek(s, h); if (x && x.f && V.sk === 1) b.kf = x.f; } else if (open(s) && heard(s) && /host|knights|lev/.test(b.ekind || "")) V.sk = 1;
  if (Object.keys(V).length) b.kw = V; const aw = h ? K.afraidOf(s, h) : 0; if (aw && V.sk !== 2) b.morale.them -= 4 * aw; if (b.kf) b.log.push(C.CURES[b.kf].front); return r; };

/* ---------- what you're told ---------- */
// can anybody of yours say? Scouts on the day, a spymaster, somebody placed in their hall, or a book of theirs you've read
K.eyes = (s, h, b) => !!(b && (b.known || b.scouted) || h && s.intr && (s.intr.net && s.intr.net[h] || s.intr.intel && s.intr.intel[h] > s.turn) || s.court && s.court.seats && s.court.seats.spymaster);
const gist = L => L.includes(2) ? "They're ready for you." : L.includes(1) ? "They've heard something." : "They don't know.";
K.line = (s, b) => { if (!s.origin || !people(b)) return null; const L = K.kinds(s); if (!L.length) return null; if (!K.eyes(s, b.kh, b)) return { t: "Nobody can say what they know about you.", v: null, L: [] }; const V = L.map(k => K.at(s, b, k)), R = L.filter(k => K.at(s, b, k) === 2), Y = L.filter(k => K.at(s, b, k) === 1), out = []; for (const k of R) out.push(`${cap(K.name(k))}: ${REAL(k).ready}.`); if (Y.length) out.push(`They've heard about ${list(Y.map(K.name))}.${b.kf ? ` They've brought ${C.CURES[b.kf].n}.` : ""}`); return { t: gist(V), v: Math.max(0, ...V), L: out }; };
// the same for a house, when you aren't in front of it
K.about = (s, h) => { if (!s.origin || !s.realm || !live(s, h) || !K.eyes(s, h)) return null; const r = peek(s, h), L = K.kinds(s), V = L.map(k => K.state(s, h, k)), got = []; if (r && r.b) got.push({ k: "b", t: `a book about it, written in year ${yr(r.b.t)}` }); if (r && r.c) got.push({ k: "c", t: `${r.c.n}, who was there` }); if (r && r.w) got.push({ k: "w", t: `${fmt(r.w.n)} men trained for it` }); else if (r && r.e > s.turn) got.push({ k: "e", t: "a store of the right gear" }); if (r && r.f) got.push({ k: "f", t: C.CURES[r.f].n }); return { v: Math.max(0, ...V), t: gist(V), got, L: L.filter(k => K.state(s, h, k)).map(k => ({ k, n: K.name(k), v: K.state(s, h, k) })) }; };
const yr = t => Math.floor(t / 4) + 1;

/* ---------- how it's learned: somebody lived ---------- */
// n of them got away having seen these. A house that has seen it often has people who can teach it
K.saw = function (s, h, L, n) { if (!h || !L.length || n < 1 || !s.realm) return; const r = H(s, h); add(r, clamp(n / 300, 0.4, 2.5)); for (const k of L) { const x = r.k[k] || [0, 0]; r.k[k] = [Math.min(9, x[0] + 1), s.turn]; } r.m = s.turn;
  if (!r.c && h !== "church" && n >= 60 && chance(s, clamp(0.08 + n / 5000, 0.08, 0.3))) { const x = chance(s, 0.2) ? "f" : "m"; r.c = { n: B.unlike ? B.unlike(s, `${x === "f" ? "Dame" : "Ser"} ${pick(s, C.NAMES[x])} ${pick(s, C.MINOR_SURNAMES)}`, x) : `Ser ${pick(s, C.NAMES.m)}`, x, t: s.turn, b: s.turn - 4 * ri(s, 20, 38) }; }
  if (r.f && L.includes("sk") && chance(s, 0.4)) { const f = r.f; delete r.f; delete r.ft; r.nf = f; say(s, `${cap(HN(h))} has stopped buying ${C.CURES[f].n}. According to the men who got home, ${C.CURES[f].over}.`); } };
const add = (r, n) => { r.ac = Math.round(Math.min(12, (r.ac || 0) + n) * 100) / 100; };
const hear = (s, h, L, w) => { if (!L.length) return 0; const r = H(s, h); add(r, w == null ? 0.3 : w); let n = 0; for (const k of L) if (!r.k[k]) { r.k[k] = [0, s.turn]; n++; } return n; };
K.tell = hear;
// how frightened they are of you, for two years or so: one man's story does more than a thousand
K.awe = (s, h, n) => { const r = H(s, h), a = r.a && r.a[1] > s.turn - 8 ? r.a[0] : 0; r.a = [Math.min(3, Math.max(a, n)), s.turn]; }; K.afraidOf = (s, h) => { const r = peek(s, h); return r && r.a && r.a[1] > s.turn - 8 ? r.a[0] : 0; };
// a false cure: it costs them real money, and while they're paying for it they aren't paying for anything that works
K.cure = (s, h, f) => { const r = H(s, h); r.f = f || pick(s, Object.keys(C.CURES).filter(x => x !== r.nf)); r.ft = s.turn; delete r.e; return r.f; };

/* ---------- a year of it ---------- */
// what their stories have to add up to: before anybody writes it down, before old soldiers know what to buy without a book, before anybody trains for nothing else
C.READY = { book: 1.8, sure: 3, men: 4 };
// what it costs to be ready (gear for the front of a whole host), and what a house can put by in a year. A house at war with somebody else, or with half its men gone, has other things to buy
K.price = (s, h) => h === "church" ? 26000 : Math.round(5000 + 0.6 * B.houseStrength(s, h)); K.puts = (s, h) => { if (h === "church") return 6000; const I = B.houseHoldings(s, h).reduce((a, id) => a + B.holdingGold(s, id), 0), L = B.houseHoldings(s, h), full = L.reduce((a, id) => a + C.HOLDINGS[id].levy, 0), busy = (s.realm.aiwars || []).some(w => w.includes(h)) || B.houseStrength(s, h) < full * 0.55; return Math.round(4 * I * (busy ? 0.03 : 0.09)); };
const YEARLY = s => { if (!s.realm || !s.origin && !s.kw) return; const z = Z(s), now = s.turn, was = {}; for (const h in z.H) was[h] = Object.keys(z.H[h].k).slice();
  for (const h in z.H) { const r = z.H[h]; if (!live(s, h)) { delete z.H[h]; continue; }
    // lost with the people who had it
    if (r.c && now - r.c.b > 4 * 62 && chance(s, 0.2)) delete r.c; if (r.b && chance(s, 0.004)) delete r.b;
    for (const k in r.k) if (now - r.k[k][1] > (r.k[k][0] ? FADE.m : FADE.k) && !(r.c && r.c.t <= r.k[k][1] + 4)) delete r.k[k];
    const seen = Object.keys(r.k).filter(k => r.k[k][0]), w = W(s, h), foe = h === "church" ? open(s) && s.crown.church.op < -20 : !!w && (w.war || w.op < 0) && !B.bound(s, h), money = rich(s, h), lately = Object.keys(r.k).some(k => now - r.k[k][1] < 80);
    // written down: once there's enough of it to fill a book, in a house with a clerk. The Church has a great many clerks
    if (r.ac) r.ac = Math.round(r.ac * 97) / 100;
    if (!r.b && (r.ac || 0) >= C.READY.book && money && chance(s, clamp((h === "church" ? 0.09 : 0.045) * r.ac / 2, 0, 0.3))) { r.b = { t: now, k: Object.keys(r.k) }; if (K.eyes(s, h)) say(s, `Somebody at ${h === "church" ? C.CHURCH.seat : hm(C.HOUSES[h].seat)} is writing it all down.`); }
    else if (r.b && foe && Object.keys(r.k).some(k => !r.b.k.includes(k)) && chance(s, 0.15)) r.b.k = [...new Set(r.b.k.concat(Object.keys(r.k)))];
    // the wrong thing: anybody who's only heard
    if (!r.f && !r.b && !(r.e > now) && !(r.sv > 0) && r.k.sk && foe && !(r.nft > now) && chance(s, 0.2)) { K.cure(s, h); for (const id of h === "church" ? [] : B.houseHoldings(s, h)) { const q = s.realm.hold[id]; q.levy = Math.round(q.levy * 0.98); } if (K.eyes(s, h)) say(s, `${cap(HN(h))} has spent a great deal of money on ${C.CURES[r.f].n}.`); }
    if (r.f && now - r.ft > 32) delete r.f;
    // the right thing: somebody who knows, a reason, and the money. It's put by a year at a time, and it's a year with fewer spears in it
    const sure = r.b || r.c || (r.ac || 0) >= C.READY.sure;
    if (foe && sure && !r.f && !(r.no > now) && !(r.e > now + 4)) { const v = r.sv || 0; r.sv = Math.round((v + K.puts(s, h) / K.price(s, h)) * 100) / 100; if (h !== "church") for (const id of B.houseHoldings(s, h)) { const q = s.realm.hold[id]; q.levy = Math.round(q.levy * 0.975); }
      if (!v && K.eyes(s, h)) say(s, `${cap(HN(h))} is putting money by, and hiring fewer men. Somebody's asking what nets cost.`); if (r.sv >= 1) { r.e = now + 16; r.sv = 0; if (K.eyes(s, h)) say(s, `There's a long shed behind ${h === "church" ? C.CHURCH.seat : hm(C.HOUSES[h].seat)}, and nobody's allowed in it. ${cap(HN(h))} has got ready for your dead.`); } }
    else if (r.sv && !foe) delete r.sv;
    // men who do nothing else: they've got the book, the gear and a long list of stories, and somebody pays them every year
    if (!r.w && foe && r.b && r.e > now && (r.ac || 0) >= C.READY.men && lately && !(r.no > now) && chance(s, 0.08)) { r.w = { t: now, n: h === "church" ? 400 : clamp(Math.round(B.houseStrength(s, h) * 0.02 / 10) * 10, 60, 900), k: r.b.k.slice() }; if (K.eyes(s, h)) say(s, `${cap(HN(h))} has ${fmt(r.w.n)} men who don't do anything now except practise for your dead.`); }
    else if (r.w && (!money || !lately && chance(s, 0.12) || !foe && chance(s, 0.25))) delete r.w;
    if (!Object.keys(r.k).length && !r.b && !r.c && !r.w) delete z.H[h]; }
  // and it goes to whoever they'd tell
  for (const h in was) { const L = was[h]; if (!L.length || !z.H[h]) continue; const r = z.H[h], full = L.filter(k => z.H[h].k[k]); if (h !== "church") { for (const a of B.alliesOf ? B.alliesOf(s, h) : []) if (C.HOUSES[a] && live(s, a) && chance(s, 0.25) && (r.ac || 0) > (peek(s, a) && peek(s, a).ac || 0)) hear(s, a, full, 0.4); if (chance(s, open(s) ? 0.3 : 0.12)) hear(s, "church", full, clamp((r.ac || 0) / 6, 0.1, 0.6)); }
    else if (open(s) && s.crown.church.op < 0) for (const a in C.HOUSES) if (live(s, a) && W(s, a).war && chance(s, 0.12)) { hear(s, a, full); if (r.b && !(H(s, a).b) && chance(s, 0.25)) H(s, a).b = { t: now, k: r.b.k.slice(), copy: 1 }; } } };
K.year = YEARLY;
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (s.realm && s.season === 0) YEARLY(s); if (s.realm && s.kw && s.kw.hp) road(s); return r; };

/* ================= doing something about it: your spymaster's work ================= */
Object.assign(C.MISSIONS, {
  kgear: { cost: 80, name: "Burn what they've got ready", kind: "blade", base: 0.5, left: 1, tgt: "known", need: "e", blame: 15, desc: "The gear a house has laid in against your dead. It takes them years and a fortune to buy it again." },
  kbook: { cost: 100, name: "Take their book", kind: "spy", base: 0.42, left: 2, tgt: "known", need: "b", blame: 12, desc: "What they've written down about you. Without it they'll forget." },
  kman: { cost: 180, name: "See to whoever knows", kind: "envoy", base: 0.45, left: 1, tgt: "known", need: "c", blame: 15, desc: "One person taught them what they know. Everybody has a price, or a staircase." },
  kcure: { cost: 60, name: "Spread a cure", kind: "spy", base: 0.7, left: 1, tgt: "known", need: "k", blame: 4, desc: "Something that doesn't work, from somebody they trust. They'll spend the money on that instead, for years." }
});
const HAS = { e: (s, r) => r.e > s.turn || r.w, b: (s, r) => r.b, c: (s, r) => r.c, k: (s, r) => r.k.sk && !r.f };
const _mt = B.missionTargets; B.missionTargets = function (s, type) { const M = C.MISSIONS[type]; if (!M || M.tgt !== "known") return _mt.apply(this, arguments); return Object.keys((s.kw || { H: {} }).H).filter(h => live(s, h) && h !== "church" && K.eyes(s, h) && HAS[M.need](s, s.kw.H[h]) && !(B.houseSworn && B.houseSworn(s, h))).map(h => { const r = s.kw.H[h]; return { key: "h:" + h, name: M.need === "c" ? `${r.c.n}, at ${HN(h)}` : HN(h), house: h }; }); };
const _me = B.missionEffect; B.missionEffect = function (s, m, h, nm) { const M = C.MISSIONS[m.type]; if (!M || M.tgt !== "known") return _me ? _me.apply(this, arguments) : ""; const r = H(s, h);
  if (m.type === "kgear") { const w = r.w; delete r.e; delete r.w; r.no = s.turn + 12; return `${nm} burned the long shed behind ${hm(C.HOUSES[h].seat)}. Nets, hooks, oil, all of it.${w ? ` The ${fmt(w.n)} men who'd trained with it have been sent home until somebody finds the money.` : " It went up very well, because of the oil."}`; }
  if (m.type === "kbook") { delete r.b; if (r.e) r.e = Math.min(r.e, s.turn + 4); return `${nm} has brought you their book. It's mostly right. Somebody has drawn you in the margin, and they've been unkind about the nose.`; }
  if (m.type === "kman") { const c = r.c; delete r.c; if (!c) return ""; if (s.infamy >= 40 || chance(s, 0.35)) { s.infamy += 2; return `${c.n} fell down some stairs at ${hm(C.HOUSES[h].seat)}. ${nm} was at the top of them. +2 infamy.`; } return `${nm} found out what ${c.n} wanted, and it was a small farm a long way from here. It'll do well. It's got a stream.`; }
  if (m.type === "kcure") { const f = K.cure(s, h); return `${nm} knows a man who sells ${C.CURES[f].n}. By the end of the season ${HN(h)} has bought all of ${f === "elbow" ? "it" : f === "garlic" || f === "salt" ? "it, and sent for more" : "them"}.`; }
  return ""; };
const _mc = B.missionShown; B.missionShown = (s, type) => C.MISSIONS[type] && C.MISSIONS[type].tgt === "known" ? !!s.origin && B.missionTargets(s, type).length > 0 : _mc ? _mc(s, type) : true;

/* ================= a small lord, when the dead are coming to him ================= */
// who's in front of you, and what he'd do about it: open the gate, run, send for his lord, or stand. Asked once, when you march
const fear = (s, id) => { const L = s.realm.hold[id].lord, T = L.traits || [], r = Math.max(1, B.defenders(s, id).field), k = clamp(Math.log((B.yourStrength(s) + 2 * B.hollowPower(s)) / r) / 2.2, 0, 1.2); return clamp(0.35 + 0.4 * k + 0.07 * K.afraidOf(s, s.realm.hold[id].liege) + (T.includes("coward") ? 0.35 : 0) - (T.includes("brave") || T.includes("glory") ? 0.35 : 0) - (T.includes("proud") ? 0.15 : 0) - (T.includes("loyal") ? 0.1 : 0) - (T.includes("pious") ? 0.05 : 0), 0.05, 0.95); };
K.afraid = (s, id) => { const r = s.realm && s.realm.hold[id]; return !!(s.origin && r && r.lord && !C.HOLDINGS[id].seat && C.HOUSES[r.liege] && !r.fled && K.state(s, r.liege, "sk") >= 1 && B.hollowCount(s) >= 25 && !(s.kw && s.kw.hp && s.kw.hp.to === id)); };
K.small = fear;
const _war = X.ACT.war; X.ACT.war = function (s, o) { const id = o && o.target; if (!id || !K.afraid(s, id)) return _war.apply(this, arguments); const h = s.realm.hold[id].liege, L = s.realm.hold[id].lord, p = fear(s, id), T = L.traits || [];
  if (s.realm.houses[h].war || !B.bound(s, h)) { const u = X.rf(s, 0, 1); if (u < p * 0.45) return gate(s, o, id, h, L); if (u < p * 0.7) { s.realm.hold[id].fled = 1; say(s, `${L.name} left ${hm(id)} the night before you got there, by the kitchen door, with the silver. ${T.includes("proud") ? "There's a note. It says it's strategy." : "He's left the dog."}`.replace("He's", L.sex === "f" ? "She's" : "He's")); return _war.apply(this, arguments); }
    if (u < p * 0.95 && help(s, id, h, o)) return; if (p < 0.35) say(s, `${L.name} has heard about your dead, and has come out all the same.`); }
  return _war.apply(this, arguments); };
// the gate's open. It's the same as terms: he keeps his house, and he's yours
function gate(s, o, id, h, L) { const t = s.realm.houses[h].war ? "" : B.declareWar(s, h, 1); const P = L.sex === "f" ? ["she", "her"] : ["he", "his"]; say(s, `The gate at ${hm(id)} is already open when you get there. ${L.name} is standing in it, in ${P[1]} good coat. "I'd sooner not," ${P[0]} says, looking past you.${t}`); s.siege = { target: id, gar: 0, food: 0, seasons: 0, levies: [], supply: "haul", mor: 0 }; s.pendingTerms = { id, kind: "generous" }; chron(s, `${hm(id).replace(/^./, c => c.toUpperCase())} opened its gates before anybody had asked.`, true); B.siegeFall(s, id, "terms"); }
/* help from his lord: it has to travel, so it can be seen, and stopped */
function help(s, id, h, o) { const z = Z(s), r = peek(s, h) || { k: {} }, able = B.houseStrength(s, h) > 3000; if (!able || z.hp) return false; const know = !!(r.e > s.turn || r.w || r.c), n = clamp(Math.round(B.houseStrength(s, h) * 0.06 / 50) * 50, 200, 2500); if (!s.realm.houses[h].war) B.declareWar(s, h, 1); z.hp = { to: id, h, n, at: s.turn, st: "road", know: know ? 1 : 0, o: JSON.parse(JSON.stringify(o || { target: id })) }; s.queue.push("kw_road"); return true; }
const HP = s => s.kw && s.kw.hp && s.kw.hp.st === "road" && s.realm.hold[s.kw.hp.to] && s.realm.hold[s.kw.hp.to].liege === s.kw.hp.h ? s.kw.hp : null;
function road(s) { const p = s.kw.hp; if (p.st === "road" && s.turn > p.at) arrive(s, p); if (p.st !== "road" && s.turn - p.at > 8) delete s.kw.hp; }
const arrive = (s, p) => { if (p.st !== "road") return; p.st = "in"; const q = s.realm.hold[p.to]; if (!q || q.liege !== p.h) { delete s.kw.hp; return; } q.levy += p.n; say(s, `${HN(p.h)}'s wagons got to ${hm(p.to)}: ${fmt(p.n)} men${p.know ? ", and the right gear, and somebody to show them which end" : ""}.`); };
ev({ id: "kw_road", valid: s => !!HP(s), title: "Wagons on the road",
  text: s => { const p = HP(s), L = s.realm.hold[p.to].lord; return `${L ? L.name : "The lord"} of ${hm(p.to)} has written to somebody bigger.\n\n${HN(p.h)} is sending ${fmt(p.n)} men.${p.know ? " There are nine wagons, covered over, and somebody riding in front who has seen your dead before." : " They've got a drum."} They're two days off, on the low road. ${cap(hm(p.to))} is one.`; },
  choices: s => { const p = HP(s), dead = B.hollowCount(s) >= 60 && s.hero.mana >= 10, q = clamp(0.35 + (s.hero.stats.cunning || 5) * 0.02 + (p.n < B.men(s) / 4 ? 0.2 : 0), 0.3, 0.85), g = Math.round(p.n * 0.5 / 10) * 10; return [
    { t: "Stop them on the road", hint: `${Math.round(q * 100)}% you turn them round. If not, they get through, and you lose about ${fmt(Math.round(B.men(s) * 0.03))} men.`, req: s2 => B.men(s2) < 60 ? "You'd need 60 men." : null, go: (s2, x) => { if (x.chance(s2, q)) { delete s2.kw.hp; const r = H(s2, p.h); if (p.know) { r.e = 0; } s2.gold += g; return `They're strung out between two woods, and it's raining. The wagons are yours, and so is the drum.${p.know ? " It's all nets." : ""} +${fmt(g)} gold.\n\n${cap(hm(p.to))} can still be taken, and nobody's coming.`; } for (const c of s2.companies) c.men = Math.max(1, Math.round(c.men * 0.97)); arrive(s2, p); return "They'd thought of the woods. It's a bad hour, and then they're past you."; } },
    { t: "Send the dead to sit on the road", hint: `10 mana. They go home. ${open(s) ? "Everybody hears." : `${fmt(Math.round(p.n / 8))} of them will talk (suspicion +12).`}`, show: () => dead, go: s2 => { s2.hero.mana -= 10; delete s2.kw.hp; K.saw(s2, p.h, ["sk"], p.n); return `They come round the bend in the evening, and there are some people sitting on the road. They don't get up. Nobody can think of a reason to go first. In the morning there are nine wagons and no horses.${open(s2) ? "" : ` ${gain(s2, { suspicion: 12 })}.`}`; } },
    { t: `Get to ${hm(p.to)} first`, hint: `You march now, and they get in too: +${fmt(p.n)} men inside.`, go: s2 => { const o = p.o || { target: p.to }; arrive(s2, p); delete p.o; say(s2, "You go straight by. You can hear the drum, over the hill, for most of the afternoon."); _war(s2, o); return s2.pending && s2.pending.type === "battle" ? "" : `You go straight by. You can hear the drum, over the hill, for most of the afternoon. They're in before you are, by the back, and somebody on the wall waves at you with it.`; } },
    { t: "Leave it for this year", hint: "You don't march. They eat, and go home.", go: s2 => { delete s2.kw.hp; return `They're there for a season. ${cap(hm(p.to))} feeds them. You hear it was mostly turnips, and that ${L0(s2, p)} is sorry now ${s2.realm.hold[p.to].lord && s2.realm.hold[p.to].lord.sex === "f" ? "she" : "he"} asked.`; } }]; } });
// how much a house knows about any of yours: nothing, what to expect, or what to do about it
B.houseKnows = (s, h) => !s.origin || !s.realm ? 0 : K.kinds(s).reduce((a, k) => Math.max(a, K.state(s, h, k)), 0);
const L0 = (s, p) => { const L = s.realm.hold[p.to].lord; return L ? L.name : "somebody"; };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
