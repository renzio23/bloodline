/* v7.11.0 (Renzio, 26 Dec 2026: "I want to ask, like Robb Stark and the Riverrun levies"): ask for swords.
   Family by marriage, a house that likes you or owes you, and a lesser lord who likes you, even one sworn to somebody else, can be asked to march. The page says
   first who might come, about how many, what they'd want and how likely it is. Somebody real leads them, and can be hurt, taken or killed.
   What comes without asking (in-laws 8%, your child's 4%, a favour called 6%) is still the least a house sends: asking tops it up, and never counts it twice.
   Family (your marriage, a child's) up to half of your own men and sworn banners, other friends a third, and never over half together (v7.12.1).
   k: "h:talbrook" for a great house, "l:highgate" for the lord of a keep. Looking never rolls and never changes anything.
   s.al = { on: [{ k, h, id, n (who they are), m (men now), m0, at, until, foe, war (it has begun), want: {k, g, id}, lead: {uid, name, sex, rel}, fights, won, lost, hard, seen, camp }],
     rec: { k: { asked, n (times they came), won, grief (when they lost many), part, broke, help (you promised, until), called } },
     held: [{ h, uid, name, sex, by, at }], sent: [{ co, h, foe, back, m0 }], call (when anybody last asked you) }. houses[h].lentBy = { h, until, m }. All optional. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, ri, pick, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); }, arg = (s, i = 0) => (s.evArg || [])[i];
const HD = id => C.HOLDINGS[id], hm = id => HD(id) ? HD(id).name.replace(/^The /, "the ") : "", HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, W = (s, h) => s.realm.houses[h], hold = (s, id) => s.realm.hold[id];
const he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him", first = n => B.given(n);
const news = (s, t) => B.news && B.news(s, t), hist = (s, h, t) => B.houseHist && B.houseHist(s, h, t), pl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const hash = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ h >>> 13) >>> 0; };
const NONE = { on: [], rec: {}, held: [], sent: [] }, Z0 = s => s.al || NONE, Z = s => s.al || (s.al = { on: [], rec: {}, held: [], sent: [] });
const rec0 = (s, k) => Z0(s).rec[k] || {}, rec = (s, k) => { const z = Z(s); return z.rec[k] || (z.rec[k] = {}); }, fam = (s, h) => (W(s, h) || {}).fam || [], age = (s, p) => B.ageNow(s, p.born);
C.ASK_SWORDS = { family: [0.08, 0.18, 0.25], child: [0.06, 0.12, 0.18], friend: [0.05, 0.12, 0.12], lesser: [0.2, 0.5, 0.5], like: 40, lord: 50, war: 12, year: 4, most: +(typeof process !== "undefined" && process.env && process.env.SWMOST) || 0.33, kin: 0.5, base: 0.2 };
const TOP = C.ASK_SWORDS;

/* ================= who they are ================= */
const great = k => k.startsWith("h:"), of = k => k.slice(2);
// the keep a house's men come from: its seat while it has it, else the biggest it has left
B.swordKeep = (s, h) => { const st = C.HOUSES[h].seat; return hold(s, st) && hold(s, st).liege === h ? st : B.houseHoldings(s, h).sort((a, b) => hold(s, b).levy - hold(s, a).levy)[0] || st; };
const lordOf = (s, id) => { const r = hold(s, id); return r && r.liege !== "you" && C.HOUSES[r.liege] && !HD(id).seat && r.lord && !r.lord.head && !B.isFallen(s, id) ? r.lord : null; };
const headOf = (s, h) => { const p = (B.speaker && B.speaker(s, h)) || B.houseHeadP(s, h), n = p ? p.name : C.HOUSES[h].head, sex = p && p.sex || (/^(Lady|Queen) /.test(n) ? "f" : "m"); return { name: /^(Lord|Lady|King|Queen|Prince|Princess|Ser|Dame) /.test(n) ? n : `${sex === "f" ? "Lady" : "Lord"} ${n}`, sex }; };
const kinOf = (s, h) => B.spouseHouse(s) === h ? 2 : s.dyn && (s.dyn.ties || []).includes(h) ? 1 : 0;
const kinWord = (s, h) => { const n = kinOf(s, h), p = B.spouse(s); return n === 2 ? `your ${p.sex === "f" ? "wife" : "husband"}'s family` : n ? "family by marriage" : ""; };
const owes = (s, h) => (s.dep ? s.dep.ledger : []).find(e => e.kind === "favour" && e.house === h && !e.used) || null;
const wars = (s, h) => s.realm.aiwars.filter(w => w.includes(h)).map(w => w[0] === h ? w[1] : w[0]);
const foesOf = (s, foe) => foe ? [foe] : B.atWar(s), shares = (s, h, foe) => foesOf(s, foe).some(f => f !== h && (wars(s, h).includes(f) || (s.realm.lostk || []).some(l => l.h === h && l.to === f)));
const danger = (s, h, foe) => { const F = foesOf(s, foe), w = wars(s, h).find(x => !F.includes(x)), x = B.risings(s).find(x => x.house === h); return w ? `House ${HN(w)} is at my own door` : x ? `${x.lord} has risen against me, ten miles from my kitchen` : ""; };
// whose side they'd be on: nobody marches against their own lord, their family or their friends
const lieges = (s, k) => great(k) ? [of(k)] : [hold(s, of(k)).liege], against = (s, k, foe) => !foe ? "" : lieges(s, k).includes(foe) ? "lord" : lieges(s, k).some(h => (B.alliesOf(s, h) || []).includes(foe)) || great(k) && fam(s, of(k)).some(p => !p.dead && p.wed === foe) ? "friend" : "";
const houseIn = n => { const m = /^House ([A-Z]\S*)/.exec(n || ""), w = m && m[1].replace(/['’]s$/, ""); return w ? Object.keys(C.HOUSES).find(h => HN(h) === w) || null : null; };
B.headTitled = headOf;
const tied = (s, k) => k && !great(k) && B.friendOf ? B.friendOf(s, of(k)) : null, top0 = (s, h) => { const n = kinOf(s, h); return n === 2 ? 70 : n ? 80 : 90; }; B.wantsNothing = top0;   // v8.1.0: friends (friends.js), and where a house is fully your friend
const pactAt = (s, k) => Z0(s).on.find(p => p.k === k) || null; B.swordsOn = s => s.realm ? Z0(s).on : [];
B.swordsWith = pactAt;

/* somebody of theirs to ride in front: grown, free, at home, and really on the family's page. The heir only when it's a great part of the house; the head only when there's nobody else */
function leader(s, h, big, F) {
  const out = B.kinAway(s), ok = (F || fam(s, h)).filter(p => !p.dead && /^(child|heir|head)$/.test(p.role) && !p.kept && !p.ours && !p.withYou && !p.king && !(p.fate && p.fate !== "free") && age(s, p) >= 18 && age(s, p) < 62 && !B.atTable(s, p) && (p.role === "head" ? !B.headHeld(s, h) : !out(p)));
  const w = p => p.role === "head" ? 9 : p.role === "heir" ? big ? 0 : 3 : 1; return ok.sort((a, b) => w(a) - w(b) || a.born - b.born)[0] || null;
}
B.swordLeads = s => !s.realm ? [] : Z0(s).on.filter(p => p.h && p.lead && p.lead.uid != null).concat(Z0(s).held.map(q => ({ h: q.h, lead: q }))).map(p => { const f = fam(s, p.h).find(f => f.uid === p.lead.uid && !f.dead); return f && f.role !== "head" ? { p: f, h: p.h } : null; }).filter(Boolean);

/* ================= what they'd say ================= */
const round = n => n < 100 ? Math.round(n) : n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 50) * 50;
function share(s, k, foe) {
  const r = rec0(s, k), won = Math.min(3, r.won || 0) * 0.01, sad = r.grief != null && s.turn - r.grief < 12 ? 1 - 0.6 * Math.min(1, r.part || 0) * (1 - (s.turn - r.grief) / 12) : 1;
  if (!great(k)) { const L = lordOf(s, of(k)), F = tied(s, k); if (F) return clamp(((F.k === "mind" ? 0.9 : F.k === "afraid" ? 0.4 : 0.6 + 0.3 * clamp((L.op - 40) / 30, 0, 1)) + won) * sad, 0.05, 0.9); const q = clamp((L.op - TOP.lord) / (100 - TOP.lord), 0, 1); return clamp((TOP.lesser[0] + (TOP.lesser[1] - TOP.lesser[0]) * q + won * 2) * sad, 0.05, TOP.lesser[2]); }
  const h = of(k), n = kinOf(s, h), T = n === 2 ? TOP.family : n ? TOP.child : TOP.friend, lo = n ? 50 : TOP.like, q = clamp((W(s, h).op - lo) / (100 - lo), 0, 1);
  return clamp((T[0] + (T[1] - T[0]) * q + won + (owes(s, h) ? 0.02 : 0)) * (shares(s, h, foe) ? 1.4 : 1) * (danger(s, h, foe) ? 0.6 : 1) * sad, 0.02, T[2]);
}
const strength = (s, k) => great(k) ? B.houseStrength(s, of(k)) : hold(s, of(k)).levy;
const nearKeep = (s, h, foe) => { const P = new Set(B.houseHoldings(s, h).flatMap(id => [HD(id).prov].concat(C.PROVINCES[HD(id).prov].adj))); return B.warTargets(s).filter(id => hold(s, id).liege === foe && !HD(id).seat && P.has(HD(id).prov) && hold(s, id).lord).sort((a, b) => (HD(b).liege === h) - (HD(a).liege === h) || HD(a).levy - HD(b).levy)[0] || null; };
function wants(s, k, men, foe) {
  const g = Math.max(60, Math.round(men * 0.06) * 10), z = hash(`${k}|${s.year}|want`), r = rec0(s, k); if (great(k)) {
    const h = of(k), op = W(s, h).op, n = kinOf(s, h); if (owes(s, h)) return { k: "owed" }; if (op >= top0(s, h)) return { k: "none" };
    const id = foe && nearKeep(s, h, foe), L = ["favour", "gold", "spoils", "help"].concat(id ? ["keep"] : []).filter(x => x !== "help" || !(r.help > s.turn)), w = L[z % L.length]; return w === "keep" ? { k: w, id, g } : { k: w, g };
  }
  const L = lordOf(s, of(k)); return L.op >= 80 || tied(s, k) ? { k: "none" } : { k: z % 2 ? "gold" : "spoils", g };
}
B.swordWant = (s, w) => ({ none: "Nothing", owed: "It's what they owe you", favour: "A favour, owed", gold: `${fmt(w.g)} gold now`, spoils: `${fmt(w.g)} gold, if you win`, keep: w.id ? `${cap(hm(w.id))}, if you take it` : "", help: "Your help in their next war" })[w.k];
// friends never outnumber your own: what's left under that for one more of them, on top of what they'd send unasked
const num = m => m.full != null ? m.full : m.men || 0;
// v7.12.1 (Renzio): family by your marriage or your child's may bring up to half of your own, other friends a third between them, and all of them together never over half
const famOf = (s, h, k) => !!h && kinOf(s, h) > 0 || !!tied(s, k);   // v8.1.0: a lord who'd swear to you if he could counts with the family
const room = (s, h, k) => { const M = B.muster(s), own = B.men(s) + M.reduce((a, m) => a + (m.ally ? 0 : num(m)), 0), sum = f => M.reduce((a, m) => a + (m.ally && !(h && m.h === h) && f(m) ? num(m) : 0), 0), all = own * Math.max(TOP.kin, TOP.most) - sum(() => true); return Math.max(0, famOf(s, h, k) ? all : Math.min(all, own * TOP.most - sum(m => !famOf(s, m.h, m.pact)))); };
B.swordRoom = room;
/* everything about asking one of them: { k, h, id, name, by, kin, op, lo, hi, p, want, gold, lead, risk, no, on }, or null when there's nobody to ask */
B.swordCard = function (s, k, foe) {
  if (!s.realm || s.title < 4 || s.dead || !k) return null; const g = great(k), x = of(k), on = pactAt(s, k), r = rec0(s, k); let c;
  if (g) { const w = C.HOUSES[x] && W(s, x); if (!w || B.houseStand(s, x) !== "free" || C.HOUSES[x].crown || B.crownHouse(s, x)) return null; const kin = kinOf(s, x); if (!on && !kin && w.op < TOP.like && !owes(s, x)) return null;
    const by = headOf(s, x); c = { k, h: x, id: B.swordKeep(s, x), name: `House ${HN(x)}`, by, op: Math.round(w.op), kin: kinWord(s, x), arms: C.HOUSES[x].banner, no: w.war ? "At war with you." : "" }; }
  else { const L = lordOf(s, x), F = L && tied(s, k); if (!L || !on && !F && (L.op || 0) < TOP.lord) return null; const l = hold(s, x).liege; c = { k, h: null, id: x, liege: l, name: L.name, by: L, op: Math.round(L.op), kin: "", arms: B.lordArms ? B.lordArms(L, s) : L.banner, risk: F ? F.known != null ? `House ${HN(l)} knows, and won't like it.` : `House ${HN(l)} may hear of it.` : `Sworn to House ${HN(l)}, who won't like it.`, no: F && F.host ? `House ${HN(l)} has ${F.host.n}.` : W(s, l) && W(s, l).war ? `${cap(his(L))} own lord is at war with you.` : L.born != null && age(s, L) < 18 ? "Not of age yet." : hold(s, x).trouble || B.risingAt(s, x) ? "Trouble at home." : "" }; }
  if (on) return { ...c, on, no: "", lo: on.m, hi: on.m, p: 1, want: on.want, lead: on.lead };
  const str = strength(s, k), top = room(s, c.h, k), all = str * share(s, k, foe), men = Math.min(all, top / 1.12), a = against(s, k, foe), dg = g ? danger(s, x, foe) : "", kin = g ? kinOf(s, x) : 0; c.lo = round(men * 0.88); c.hi = round(men * 1.12); c.top = all > men ? 1 : 0; c.want = wants(s, k, men, foe); c.gold = /favour|spoils|help|keep/.test(c.want.k) ? c.want.g : 0;
  if (!c.no) c.no = a === "lord" ? g ? "You'd be asking them to fight themselves." : `Never against ${his(c.by)} own lord.` : a ? `House ${HN(foe)} are their friends.` : r.broke > s.turn - 12 ? "You broke your word to them. They remember." : r.asked != null && s.turn - r.asked < 4 ? `You've asked this year. Again in ${pl(4 - (s.turn - r.asked), "season")}.` : r.grief != null && s.turn - r.grief < 4 ? "They're still burying the last ones." : men < 40 ? all >= 40 ? "Your friends already match your own men." : "They've nobody to spare." : "";
  const F = g ? fam(s, x) : null, q = g ? leader(s, x, men / Math.max(1, str) >= 0.15) : null; if (g && F.length && !q && !c.no) c.no = "They've nobody of age to lead them.";
  c.lead = g ? q ? { name: q.name, sex: q.sex, rel: q.role === "head" ? "" : B.greatRel(F, B.houseHeadP(s, x), q) } : null : { name: c.by.name, sex: c.by.sex, rel: "" };
  c.p = g ? owes(s, x) ? 0.95 : TOP.base + (c.op - TOP.like) / 100 + kin * 0.15 + (shares(s, x, foe) ? 0.15 : 0) - (dg ? 0.2 : 0) + Math.min(0.15, 0.05 * (r.won || 0)) : TOP.base + (c.op - TOP.lord) / 80 + ((c.by.opL != null ? c.by.opL : 60) < 40 ? 0.15 : 0);
  { const F = tied(s, k); if (F) c.p = F.k === "mind" ? 1 : F.k === "afraid" ? 0.85 : c.op >= 40 ? 0.95 : 0.7; else if (c.want.k === "none" && !dg) c.p = Math.max(c.p, 0.95); }   // v8.1.0: a true friend comes when you ask
  c.p = clamp(c.p - (s.season === 2 ? 0.05 : 0), 0.05, 0.95); c.dg = dg; return c;
};
// everybody worth writing to, the likeliest and largest first. Lesser lords only where your name reaches
B.swordCards = function (s, foe) {
  if (!s.realm || s.title < 4) return []; const L = Object.keys(C.HOUSES).map(h => "h:" + h), P = new Set(B.mineAll(s).flatMap(id => [HD(id).prov].concat(C.PROVINCES[HD(id).prov].adj)));
  for (const id in s.realm.hold) if (P.has(HD(id).prov) || pactAt(s, "l:" + id)) L.push("l:" + id); return L.map(k => B.swordCard(s, k, foe)).filter(Boolean).sort((a, b) => !!b.on - !!a.on || !!a.no - !!b.no || b.p * b.hi - a.p * a.hi);
};

/* ================= asking ================= */
// why not: whatever's really in the way, in their own words
function refusal(s, c, foe) {
  if (c.dg) return `"${c.dg}," ${c.by.name} writes. "I'd be sending you the lock off my own gate."`;
  if (!great(c.k)) return c.by.opL >= 60 ? `"I like you," ${c.by.name} writes. "I'm sworn to somebody else. I'd hoped you wouldn't ask."` : `"If I lose, you go home," ${c.by.name} writes, "and I've a lord two days' ride away who can count."`;
  if (s.season === 2) return `"The wheat's standing," ${c.by.name} writes. "Ask me when it's in, and there's somebody to ask."`;
  const F = foesOf(s, foe), big = F.find(f => B.houseStrength(s, f) > B.yourStrength(s) * 1.3); if (big) return `"We've counted House ${HN(big)}'s men," ${c.by.name} writes, "and then we counted yours. We went back and did it again."`;
  if (rec0(s, c.k).grief != null) return `"I wrote to the families last time myself," ${c.by.name} writes. "I'm not ready to buy more paper."`;
  if (c.op < 60) return `"We think well of you," ${c.by.name} writes. "It isn't the same as dying for you. Come to dinner first."`;
  return `"No," ${c.by.name} writes. "Not this year. I'd rather say it plainly than send you forty boys and a cook."`;
}
B.askSwords = function (s, k, foe, how) {
  const c = B.swordCard(s, k, foe); if (!c) return { ok: 0, t: "There's nobody there to ask." }; if (c.on) return { ok: 0, t: "They're with you already." }; if (c.no) return { ok: 0, t: c.no };
  const w = how === "gold" && c.gold ? { k: "gold", g: c.gold } : c.want; if (w.k === "gold" && s.gold < w.g) return { ok: 0, t: `They want ${fmt(w.g)} gold.` };
  const h = c.h, r = rec(s, k); r.asked = s.turn; if (h) B.houseFamily(s, h);
  if (!chance(s, c.p)) { const t = refusal(s, c, foe); say(s, `You asked ${c.name} for swords. ${t}`); return { ok: 0, no: 1, t }; }
  const str = strength(s, k), men = Math.max(20, Math.round(Math.min(str * share(s, k, foe), room(s, h, k) / 1.12) * X.rf(s, 0.88, 1.12))), q = h ? leader(s, h, men / Math.max(1, str) >= 0.15) : c.by; if (!q) { return { ok: 0, no: 1, t: `"I'd send them," ${c.by.name} writes, "and there's nobody of age here to put in front of them."` }; }
  if (w.k === "gold") s.gold -= w.g; if (w.k === "owed") { const e = owes(s, h); if (e) { e.used = 1; s.dep.st.called++; } } if (w.k === "favour" && s.dep) B.ledger(s, { kind: "debt", house: h, desc: `House ${HN(h)} sent you swords when you asked.` }); if (w.k === "help") r.help = s.turn + 40;
  const rel = h && q.role !== "head" ? B.greatRel(fam(s, h), B.houseHeadP(s, h), q) : "", p = { k, h, id: h ? null : c.id, n: c.name, m: men, m0: men, at: s.turn, until: s.turn + (foe ? TOP.war : TOP.year), foe: foe || null, war: foe && W(s, foe).war ? 1 : 0, want: w, lead: { uid: B.uid(q), name: h && q.role === "head" ? c.by.name : q.name, sex: q.sex, rel }, fights: 0, won: 0, lost: 0, hard: 0 };
  Z(s).on.push(p); r.n = (r.n || 0) + 1; const tail = blame(s, p);
  chron(s, `${c.name} sent ${fmt(men)} men to march with you, under ${p.lead.name}.`, true); if (h) hist(s, h, `Sent ${p.lead.name} and ${fmt(men)} men to march with ${B.heroName(s)}.`); news(s, `${c.name} has lent ${B.heroName(s)} swords.`);
  const t = `${h ? `${fmt(men)} men come in by the ford, two and two, with ${p.lead.name} in front${rel ? `, ${c.by.name}'s ${rel}` : ""}.` : `${p.lead.name} comes ${himself(p.lead)}, with ${fmt(men)} men and ${his(p.lead)} own bread.`} ${foe ? `They're yours until this war's over.` : "They're yours for a year."}${tail}`; say(s, t); return { ok: 1, t, p };
};
const himself = p => p.sex === "f" ? "herself" : "himself";
// it isn't only you they're holding it against
function blame(s, p) {
  const foe = p.foe; let t = ""; if (p.id) { const L = hold(s, p.id).lord, l = hold(s, p.id).liege, F = tied(s, p.k); if (F) { if (chance(s, F.known != null ? 1 : F.k === "mind" ? 0.25 : 0.4)) t = B.courtFound(s, l, p.id, 8); } else { if (L.opL != null) L.opL = clamp(L.opL - 15, 0, 100); if (W(s, l)) W(s, l).op = clamp(W(s, l).op - 8, -100, 100); t = ` House ${HN(l)} has heard (−8).`; } }
  if (foe && W(s, foe)) { W(s, foe).op = clamp(W(s, foe).op - 5, -100, 100); if (p.h && !wars(s, p.h).includes(foe) && B.houseStand(s, foe) === "free" && !(B.realmPeace && B.realmPeace(s)) && !(B.alliesOf(s, foe) || []).includes(p.h) && s.realm.aiwars.length < 4 && chance(s, 0.25)) { s.realm.aiwars.push([foe, p.h, ri(s, 4, 8), { k: "ally", t: `the men it lent ${B.heroName(s)}`, by: foe }]); news(s, `House ${HN(foe)} is at war with House ${HN(p.h)}, over the men it lent ${B.heroName(s)}.`); t += ` House ${HN(foe)} has gone to war with them over it.`; } }
  return t;
}
/* home: with your thanks, or because it's over. What they went through is what they'll remember */
function home(s, p, how) {
  const z = Z(s), r = rec(s, p.k), part = p.lost / Math.max(1, p.m0), L = p.id && hold(s, p.id) && hold(s, p.id).lord, w = p.h && W(s, p.h), like = n => { if (w) w.op = clamp(w.op + n, -100, 100); else if (L) L.op = clamp((L.op || 0) + n, 0, 100); };
  z.on = z.on.filter(x => x !== p); const from = p.h ? B.swordKeep(s, p.h) : p.id; if (s.siege && (s.siege.levies || []).some(u => u.from === from)) { B.siegeSendHome(s, from); }
  let n = (p.won && part < 0.3 ? 6 : 0) + (how === "thanks" && p.fights ? 3 : 0) - (part >= 0.5 ? 14 : part >= 0.3 ? 8 : 0); if (p.won) { r.won = (r.won || 0) + 1; } if (part >= 0.3) { r.grief = s.turn; r.part = part; } if (how === "war") n = 0; like(n);
  const due = p.want.k === "spoils" && p.won && how !== "war" && how !== "gone"; if (due && !s.queue.some(q => q === `sw_due:${p.k}:${p.want.g}`)) s.queue.push(`sw_due:${p.k}:${p.want.g}`);
  if (how === "gone") return ""; const them = p.h ? `House ${HN(p.h)}'s men` : `${p.lead.name}'s men`;
  return how === "war" ? `${them} have gone home. Next time they'll be on the other side.` : `${them} go home${p.lost ? `, ${fmt(p.m)} of the ${fmt(p.m0)} who came` : ", every one of them"}.${n > 0 ? ` ${p.won ? "You won together, and they'll say so" : "They'll remember being thanked"} (+${n}).` : n < 0 ? ` There'll be a lot of doors to knock on (${n}). They'll send fewer if you ask again soon.` : ""}`;
}
B.thankSwords = function (s, k) { const p = pactAt(s, k); if (!p) return "They've gone already."; if (s.pending) return "Not now."; const t = home(s, p, "thanks"); say(s, t); return t; };

/* ================= in the muster ================= */
const _mu = B.muster;
B.muster = function (s) {
  const M = _mu(s); if (!s.realm) return M; const by = {}, out = [], camp = f => !!s.siege && (s.siege.levies || []).some(u => u.from === f);
  for (const m of M) { const h = m.ally ? houseIn(m.name) : null; if (!h) { out.push(m); continue; } m.h = h; m.from = B.swordKeep(s, h); if (by[h]) { by[h].men += m.men; by[h].full = num(by[h]) + num(m); continue; } by[h] = m; out.push(m); }   // two reasons to come, one body of men
  const own = B.men(s) + out.reduce((a, m) => a + (m.ally ? 0 : m.men), 0), auto = out.reduce((a, m) => a + (m.ally ? m.men : 0), 0), more = [];
  for (const p of Z0(s).on) { if (p.h ? !W(s, p.h) || W(s, p.h).war || B.houseStand(s, p.h) !== "free" : !lordOf(s, p.id)) continue; const m = p.h && by[p.h], n = Math.min(p.m, Math.round(strength(s, p.k))) - (m ? m.men : 0); if (n > 0) more.push({ p, m, n }); else if (m) name(m, p); }
  const fit = (L, top) => { const sum = L.reduce((a, x) => a + x.n, 0), k = sum ? Math.min(1, Math.max(0, top) / sum) : 1; for (const x of L) x.n = Math.floor(x.n * k); };   // v7.12.1: friends to a third first, then everybody to a half
  fit(more.filter(x => !famOf(s, x.p.h, x.p.k)), own * TOP.most - out.reduce((a, m) => a + (m.ally && !famOf(s, m.h, m.pact) ? m.men : 0), 0)); fit(more, own * Math.max(TOP.kin, TOP.most) - auto);
  for (const { p, m, n: x } of more) { if (m) { m.men += x; m.full = num(m) + x; name(m, p); } else if (x > 0) out.push(name({ from: p.h ? B.swordKeep(s, p.h) : p.id, h: p.h || undefined, lord: null, men: x, full: x, q: p.h ? C.HOUSES[p.h].q || 1 : HD(p.id).q || 1, op: 100, answer: "comes", cost: 0, turn: 0, harvest: false, ally: 1 }, p)); }
  for (const m of out) if (m.ally && camp(m.from)) { m.men = 0; m.answer = "away"; }   // they're at your siege already
  return out;
};
const name = (m, p) => { m.name = p.h ? `House ${HN(p.h)}'s men` : `${p.lead.name}'s men`; m.pact = p.k; return m; };
// who'd stay in camp rather than march against this house
B.swordsStay = (s, foe) => !foe || !s.realm || foe === "you" ? [] : B.muster(s).filter(m => m.ally && (m.h ? against(s, "h:" + m.h, foe) : m.pact && against(s, m.pact, foe))).map(m => m.from);
// a friend of theirs has sent them men for the year
const _df = B.defenders; B.defenders = function (s, id) { const D = _df.apply(this, arguments), l = s.realm.hold[id].liege, w = W(s, l), q = w && w.lentBy; if (q && q.until > s.turn && D.field > 0) { D.lent = q.m; D.lentBy = q.h; D.field += q.m; } return D; };
const _ac = B.awayCompanies; B.awayCompanies = s => { const L = Z0(s).sent; return L.length ? _ac(s).concat(L.map(x => x.co)) : _ac(s); };

/* ================= on the field ================= */
const mineOf = (s, u) => u.ally && Z0(s).on.find(p => (p.h ? B.swordKeep(s, p.h) : p.id) === u.from && (p.h ? houseIn(u.name) === p.h : 1)) || null;
const person = (s, p) => p.h ? fam(s, p.h).find(f => f.uid === p.lead.uid && !f.dead) || null : (hold(s, p.id) || {}).lord || null;
const _fw = B.fieldWho; if (_fw) B.fieldWho = function (s, b) {
  const L = _fw.apply(this, arguments), foot = b.you.units.filter(u => !u.hero); foot.forEach((u, i) => { const p = mineOf(s, u), q = p && person(s, p); if (!q || L.some(e => e.n === p.lead.name)) return; const a = B.fieldPerson ? B.fieldPerson(q) : {}, at = L.findIndex(e => e.them), e = { r: "cap", n: p.lead.name, ...a, u: i, al: p.h ? `House ${HN(p.h)}` : "", ...(p.h ? { h: p.h } : q.banner && q.banner.field ? { h: { ...q.banner } } : {}) }; if (at < 0) L.push(e); else L.splice(at, 0, e); }); return L; };
const _obe = B.onBattleEnd;
B.onBattleEnd = function (s, b) {
  const r = _obe ? _obe.apply(this, arguments) : undefined; if (!s.realm || b.result === "declined") return r; const won = b.result === "won", me = b.you.units.filter(u => !u.ally && !u.hero), gone = L => L.reduce((a, u) => a + Math.max(0, (u.m0 || u.men) - u.men), 0), had = L => L.reduce((a, u) => a + (u.m0 || u.men), 0), mine = gone(me) / Math.max(1, had(me));
  for (const u of b.you.units) { const p = mineOf(s, u); if (!p) continue; const lost = Math.max(0, (u.m0 || u.men) - u.men), rate = lost / Math.max(1, u.m0 || u.men); p.m = Math.max(0, p.m - lost); p.lost += lost; p.fights++; if (won) p.won++; if (b.chain === "storm" || rate > 0.12 && rate > mine * 1.4) p.hard++;
    const q = person(s, p); if (!q || p.lead.hurt > s.turn) continue; if (won && rate > 0.03 && chance(s, 0.25)) { p.lead.glory = (p.lead.glory || 0) + 1; say(s, `${p.lead.name} was first into it, and people saw. They're singing something about it already, with the wrong name in the second verse.`); s.renown += 1; }
    if (!chance(s, 0.03 + rate * 0.35 + (won ? 0 : 0.07))) continue; const d = X.rf(s, 0, 1), foe = b.war && (b.war.house || b.war.id && hold(s, b.war.id) && hold(s, b.war.id).liege), taken = !won && C.HOUSES[foe] && p.h && q.role !== "head", how = d < 0.3 ? "dead" : d < 0.6 && taken ? "taken" : "hurt", e = (b.there || []).find(e => e.n === p.lead.name && !e.them); if (e) e.out = how === "hurt" ? "hurt" : "fell";
    fate(s, p, q, how, foe, b); }
  return r; };
function fate(s, p, q, how, foe, b) {
  const n = p.lead.name, where = b && b.name ? b.name.replace(/^The /, "the ") : "a fight"; if (how === "hurt") { p.lead.hurt = s.turn + 3; say(s, `${n} was carried off the field, swearing. ${cap(he(q))}'ll be on a stick until ${B.dateIn ? B.dateIn(s, 3) : "the year turns"}.`); return; }
  if (how === "taken") { Z(s).held.push({ h: p.h, uid: q.uid, name: n, sex: q.sex, by: foe, at: s.turn }); p.lead.gone = 1; chron(s, `${n} of House ${HN(p.h)} was taken at ${where}, fighting for you.`, true); hist(s, p.h, `${n} was taken by House ${HN(foe)}, fighting for ${B.heroName(s)}.`); s.queue.push(`sw_taken:${p.h}:${q.uid}`); like(s, p.h, -6); return; }
  p.lead.gone = 1; chron(s, `${n} was killed at ${where}, fighting for you.`, true); if (!p.h) { like1(s, p.id, 0); B.lordDies ? B.lordDies(s, p.id, "in your war") : 0; s.queue.push(`sw_fell:${p.k}:${n}`); return; }
  // a death counts in the line like any other; and somebody who kept putting them in front is somebody people can count about
  const c = B.claimIn && B.claimIn(s, p.h), i = c && c.line.findIndex(x => x.p === q); B.famDies(s, p.h, q, `${n} was killed at ${where}, fighting for ${B.heroName(s)}.`); if (c && i >= 0 && i < c.i && p.hard >= 2 && B._claim) { const z = B._claim.Z(s); z.h[p.h] = z.h[p.h] || {}; z.h[p.h].n = (z.h[p.h].n || 0) + 1; z.h[p.h].at = s.turn; }
  like(s, p.h, p.hard >= 2 ? -18 : -8); const sp = B.spouse(s); if (sp && sp.house === p.h && !sp.gone) { sp.bond = clamp((sp.bond || 0) - (p.hard >= 2 ? 15 : 5), 0, 100); } s.queue.push(`sw_fell:${p.k}:${n}`);
}
const like = (s, h, n) => { const w = W(s, h); if (w) w.op = clamp(w.op + n, -100, 100); }, like1 = (s, id, n) => { const r = hold(s, id); if (r && r.lord) r.lord.op = clamp((r.lord.op || 0) + n, 0, 100); }, kLike = (s, k, n) => great(k) ? like(s, of(k), n) : like1(s, of(k), n);
const broke = (s, k) => { rec(s, k).broke = s.turn; for (const h of B.voices(s)) if (k !== "h:" + h) like(s, h, -3); };

/* ================= scenes ================= */
const letter = (s, k) => great(k) ? headOf(s, of(k)) : (hold(s, of(k)) || {}).lord || { name: "The lord", sex: "m" }, nameOf = (s, k) => great(k) ? `House ${HN(of(k))}` : letter(s, k).name, up = (s, k) => great(k) ? B.houseVoice(s, of(k)) : !!(hold(s, of(k)) && hold(s, of(k)).lord);
const kk = s => `${arg(s, 0)}:${arg(s, 1)}`, bondOf = c => c.bond || 0, capt = s => s.companies.filter(c => c.captain && B.ownCo(c) && !c.captain.acting && !(B.hurt && B.hurt(s, c.captain)) && !B.awayCompanies(s).includes(c.id));
ev({ id: "sw_due", valid: s => up(s, kk(s)), title: "What you said they'd have", text: s => `A clerk comes from ${letter(s, kk(s)).name}, with very clean cuffs. You'd said ${fmt(+arg(s, 2))} gold, if you won. You won.\n\nHe doesn't say anything else. He's brought a chest, and it's empty, and he's left the lid open.`,
  choices: s => { const k = kk(s), g = +arg(s, 2); return [{ t: `Pay it · ${fmt(g)} gold`, hint: "Your word's good (+4).", req: s2 => s2.gold < g ? "Not enough gold." : null, go: s2 => { s2.gold -= g; kLike(s2, k, 4); return `It takes four men to lift. The clerk signs for it, and then, for the first time, he smiles.`; } },
    { t: "Tell them the war ate it", hint: `A broken promise: −20, and the other houses hear (−3). ${nameOf(s, k)} won't come again for three years.`, go: s2 => { kLike(s2, k, -20); broke(s2, k); return `The clerk shuts the lid himself. He does it quietly. You'd have preferred the other thing.`; } }]; } });
ev({ id: "sw_keep", valid: s => up(s, "h:" + arg(s, 0)) && hold(s, arg(s, 1)) && hold(s, arg(s, 1)).liege === "you" && !hold(s, arg(s, 1)).lord, title: s => `${cap(hm(arg(s, 1)))} was promised`, text: s => { const L = letter(s, "h:" + arg(s, 0)); return `You said that if you took ${hm(arg(s, 1))}, House ${HN(arg(s, 0))} would have it. You've taken it. ${L.name} hasn't written to remind you. ${cap(he(L))}'s sent somebody to measure the windows.`; },
  choices: s => { const h = arg(s, 0), id = arg(s, 1); return [{ t: "Give it to them", hint: `It's theirs, with its levies. House ${HN(h)} +15.`, go: s2 => { const r = hold(s2, id); r.liege = h; r.cast = null; r.trouble = null; r.lord = B.genLord(s2, id, HD(id)); r.lord.op = Math.max(r.lord.op || 0, 45); if (s2.cz && s2.cz.own) s2.cz.own = s2.cz.own.filter(x => x !== id); like(s2, h, 15); chron(s2, `Gave ${hm(id)} to House ${HN(h)}, as promised.`, true); return `You hand over the keys in the yard, in the rain. ${r.lord.name} has them in ${his(r.lord)} pocket before anybody can make a speech.`; } },
    { t: "Keep it", hint: `A broken promise: −25, and the other houses hear (−3). They won't come again for three years.`, go: s2 => { like(s2, h, -25); broke(s2, "h:" + h); return `The man who was measuring the windows rolls up his string. "I'll tell them," he says. "I'll tell them the light was good."`; } }]; } });
const heldOf = s => Z0(s).held.find(q => q.h === arg(s, 0) && q.uid === +arg(s, 1));
ev({ id: "sw_taken", valid: s => { const q = heldOf(s); return !!q && !!fam(s, q.h).find(f => f.uid === q.uid && !f.dead); }, title: s => `They have ${first(heldOf(s).name)}`, text: s => { const q = heldOf(s); return `${q.name} was last seen on foot, with ${his(q)} back against a cart, telling six of House ${HN(q.by)}'s men to get on with it. They got on with it. ${cap(he(q))}'s alive. There's a letter, and there's a price in it.`; },
  choices: s => { const q = heldOf(s), g = 250 + Math.round(B.houseStrength(s, q.h) * 0.02 / 10) * 10; return [{ t: `Pay the ransom · ${fmt(g)} gold`, hint: `${first(q.name)} is home in a month. House ${HN(q.h)} +14.`, req: s2 => s2.gold < g ? "Not enough gold." : null, go: s2 => { const q2 = heldOf(s2); s2.gold -= g; free(s2, q2); like(s2, q2.h, 14); return `${q2.name} comes back on a borrowed horse, thinner, with somebody else's boots on. "I'd have paid less," ${he(q2)} says.`; } },
    { t: "It's for their family to pay", hint: `House ${HN(q.h)} −10. ${first(q.name)} goes home when the war with House ${HN(q.by)} is over.`, go: s2 => { like(s2, q.h, -10); return `You send the letter on. You put a note in with it. It takes you three tries, and it's still a bad note.`; } }]; } });
const free = (s, q) => { const z = Z(s); z.held = z.held.filter(x => x !== q); };
ev({ id: "sw_fell", valid: s => up(s, kk(s)), title: s => `${arg(s, 2)} is dead`, text: s => { const k = kk(s), n = arg(s, 2), sp = B.spouse(s), kin = great(k) && sp && !sp.gone && sp.house === of(k) && !B.absent(sp); return `They bring ${n} in on a door. Somebody's closed the eyes, and somebody's cleaned the face and stopped at the ears.\n\n${great(k) ? `${letter(s, k).name} doesn't know yet. You're the one who has to say.` : `At ${hm(of(k))} they're still setting a place.`}${kin ? `\n\n${sp.name} has come out without a cloak. ${cap(he(sp))} stands and looks for a long time. ${older(s, sp, k, n) ? `"I taught ${n.split(" ")[0]} to whistle,"` : `"${n.split(" ")[0]} taught me to whistle,"`} ${he(sp)} says, and goes back in.` : ""}`; },
  choices: s => { const k = kk(s), n = arg(s, 2), who = nameOf(s, k); return [{ t: "Take the body home yourself", hint: `Nine days on the road, and 60 gold. ${who} +10.`, req: s2 => s2.gold < 60 ? "Not enough gold." : null, go: s2 => { s2.gold -= 60; kLike(s2, k, 10); return `It's nine days. At the gate they all come out, and nobody says anything about whose war it was. ${letter(s2, k).name} takes the bridle out of your hand and leads the horse in ${himself(letter(s2, k))}.`; } },
    { t: "Write, and say how it was", hint: `${who} +3.`, go: s2 => { kLike(s2, k, 3); return `You write that ${n.replace(/^(Lord|Lady|Ser) /, "").split(" ")[0]} was brave, and that it was quick. One of those is true. You seal it before you can look at it again.`; } },
    { t: "Send the sword back, with a purse", hint: `200 gold, and no letter. ${who} −4.`, req: s2 => s2.gold < 200 ? "Not enough gold." : null, go: s2 => { s2.gold -= 200; kLike(s2, k, -4); return `The purse comes back by the same rider, with the seal not broken. They've kept the sword.`; } }]; } });
const older = (s, sp, k, n) => { const f = great(k) && fam(s, of(k)).find(f => f.name === n && f.dead) || {}; return f.born == null || B.spouseAge ? !(B.spouseAge && f.born != null && B.spouseAge(s) < age(s, f)) : (sp.born != null ? sp.born <= f.born : true); };
const P1 = s => pactAt(s, kk(s));
ev({ id: "sw_notice", valid: s => !!P1(s), title: "Whose turn it is", text: s => { const p = P1(s), L = letter(s, p.k), sp = B.spouse(s); return `${p.h ? `A letter from ${L.name}, short, with the corners square.` : `${L.name} is outside your tent, and has been for some time.`} ${fmt(p.lost)} of the ${fmt(p.m0)} are dead. "I notice it's always ours on the ladder," ${he(L)} ${p.h ? "writes" : "says"}. "I expect there's a reason. I'd like to hear it from you before I hear it from somebody else."${p.h && sp && !sp.gone && sp.house === p.h ? `\n\n${sp.name} has read it. It was open when it got to you.` : ""}`; },
  choices: s => { const k = kk(s), who = nameOf(s, k); return [{ t: "Send them home, with thanks", hint: "They go tonight. It ends well enough.", go: s2 => { const p = P1(s2); kLike(s2, k, 6); return home(s2, p, "thanks"); } },
    { t: `"They'll have the baggage from now on."`, hint: `${who} +4. If you storm a wall with them again it's a broken promise.`, go: s2 => { P1(s2).word = 1; kLike(s2, k, 4); return `You ${P1(s2).h ? "read it out to their officers before you send it" : "say it where their officers can hear"}. One of them sits down on a barrel.`; } },
    { t: `"It's a war."`, hint: `${who} −12.`, go: s2 => { kLike(s2, k, -12); return P1(s2).h ? `It's a very short letter. You've signed it before you notice that you've left out a word.` : `It's a very short talk. ${letter(s2, k).name} thanks you for it, which is worse.`; } }]; } });
const cam = s => { const c = s.companies.find(c => c.captain && c.captain.id === +arg(s, 2)); return c && c.captain; };
ev({ id: "sw_camp", valid: s => !!P1(s) && !P1(s).lead.gone && !!cam(s), title: s => `${first(P1(s).lead.name)} and ${first(cam(s).name)}`, text: s => { const p = P1(s), c = cam(s), l = p.lead; return arg(s, 3) === "row" ? `${l.name} says ${his(l)} men had the left. ${c.name} says nobody had the left, and that's why there's a hole in it. It's gone from there. Somebody's horse has come into it, and somebody's mother.\n\nThey're both looking at you.` : `${l.name} and ${c.name} have been seen sharing a bottle, and then a blanket roll of maps, and last night a song that neither of them knew. This morning ${c.name} wants to know if they could ride together, next time. ${l.name} is standing behind ${him(c)}, pretending to look at a horse.`; },
  choices: s => { const p = P1(s), k = p.k, l = p.lead, c = cam(s), who = nameOf(s, k); return arg(s, 3) === "row" ? [
    { t: `${first(l.name)} has it right`, hint: `${who} +5. ${first(c.name)}'s bond −8.`, go: s2 => { kLike(s2, k, 5); const x = cam(s2); x.bond = clamp(bondOf(x) - 8, 0, 100); return `${c.name} nods, once, the way you'd nod at a bill. ${l.name} has the sense not to smile until ${he(l)}'s outside.`; } },
    { t: `${first(c.name)} has it right`, hint: `${first(c.name)}'s bond +6. ${who} −6.`, go: s2 => { kLike(s2, k, -6); const x = cam(s2); x.bond = clamp(bondOf(x) + 6, 0, 100); return `${l.name} goes the colour of brick. "I'll remember that you said so," ${he(l)} says, and it's in the next letter home.`; } },
    { t: "Make them share a tent", hint: `Your Presence: about ${Math.round(tent(s) * 100)}% they end up friends (${who} +5, bond +5). Otherwise both think less of you (−4).`, go: s2 => { const x = cam(s2), ok = chance(s2, tent(s2)); kLike(s2, k, ok ? 5 : -4); x.bond = clamp(bondOf(x) + (ok ? 5 : -4), 0, 100); return ok ? `There's shouting until midnight, and then there isn't. In the morning they've drawn it out in the dirt with a stick, and it turns out there were two lefts.` : `There's shouting until midnight, and then there's shouting until dawn. The rest of the camp would like you to know that it didn't sleep either.`; } }] : [
    { t: "Let them ride together", hint: `${first(c.name)}'s bond +6. ${who} +4.`, go: s2 => { kLike(s2, k, 4); const x = cam(s2); x.bond = clamp(bondOf(x) + 6, 0, 100); return `They're gone before you've finished saying it. You can hear the song all the way down to the river, and it hasn't improved.`; } },
    { t: "Two songs are enough. Keep them apart.", hint: `Your captains hear you don't play favourites. Renown +1.`, go: s2 => { s2.renown += 1; return `"Right," says ${c.name}, and ${l.name} finds that there's nothing the matter with the horse after all.`; } }]; } });
const tent = s => clamp(0.35 + s.hero.stats.presence * 0.03, 0.4, 0.85);

/* ================= they'll ask you too ================= */
const callG = (s, h) => clamp(Math.round(B.houseStrength(s, h) * 0.03 / 10) * 10, 100, 900), callFoe = s => arg(s, 1), sendOdds = 0.6;
ev({ id: "sw_call", valid: s => { const h = arg(s, 0); return C.HOUSES[h] && B.houseStand(s, h) === "free" && !W(s, h).war && wars(s, h).includes(arg(s, 1)); }, title: s => `House ${HN(arg(s, 0))} asks you back`, text: s => { const h = arg(s, 0), L = headOf(s, h), r = rec0(s, "h:" + h); return `"I sent you mine when you asked," ${L.name} writes. "I've House ${HN(callFoe(s))} in my barley now, and I'm asking."${r.help > s.turn ? `\n\nYou promised. ${cap(he(L))} doesn't mention that. ${cap(he(L))}'s only written the date you said it at the top, where the date goes.` : ""}`; },
  choices: s => { const h = arg(s, 0), foe = callFoe(s), k = "h:" + h, g = callG(s, h), prom = rec0(s, k).help > s.turn, cs = capt(s).filter(c => c.men >= 40 && B.freeCos(s).includes(c)).sort((a, b) => b.men - a.men), own = B.men(s), done = s2 => { const r = rec(s2, k); delete r.help; };
    const war = foe && W(s, foe) && !W(s, foe).war ? ` House ${HN(foe)} −10.` : ""; return [
    ...cs.slice(0, 2).map(c => ({ t: `Send ${c.captain.name}`, hint: `${fmt(c.men)} men of ${c.name.replace(/^The /, "the ")}, away for two seasons. One in ten or more won't come back. House ${HN(h)} +12.${war}`, go: s2 => { done(s2); Z(s2).sent.push({ co: c.id, h, foe, back: s2.turn + 2, m0: c.men }); like(s2, h, 12); cross(s2, foe, 10); return `${c.captain.name} asks how far it is, and then how far it really is. They're gone by noon, with the good wagon.`; } })),
    { t: "Go yourself", hint: `A battle beside them, against House ${HN(foe)}'s host. Win, and House ${HN(h)} +18.${war.replace("10", "20")}`, req: s2 => s2.siege ? "Your army is at a siege." : own < 50 ? "You need 50 men of your own." : B.minor(s2) ? "Not until you're of age." : null, go: (s2, H) => { done(s2); like(s2, h, 6); cross(s2, foe, 20); const mine = B.men(s2), th = Math.round(clamp(B.houseStrength(s2, h) * 0.1, 60, Math.max(60, mine))), n = Math.round(clamp(B.houseStrength(s2, foe) * 0.16, 80, (mine + th) * 1.1)), e = H.enemy(s2, "host", n), id = B.swordKeep(s2, h); e.q = C.HOUSES[foe].q || 1;
        H.battle(s2, { name: `The barley at ${hm(id)}`, place: B.placeOf(id), att: "them", enemy: e, enemyName: `House ${HN(foe)}'s host`, allies: [{ name: `House ${HN(h)}'s men`, type: "host", men: th, q: C.HOUSES[h].q || 1, from: id, turn: 0 }], chain: "friend", big: n >= 3000 ? 1 : 0, war: { kind: "friend", house: foe, h }, intro: `${headOf(s2, h).name} is on the wall when you come over the hill. ${cap(he(headOf(s2, h)))} takes ${his(headOf(s2, h))} hat off.` }); return `You ride for ${hm(id)}.`; } },
    { t: `Send gold · ${fmt(g)}`, hint: `House ${HN(h)} +6.${prom ? " It'll do, for the promise." : ""}`, req: s2 => s2.gold < g ? "Not enough gold." : null, go: s2 => { s2.gold -= g; done(s2); like(s2, h, 6); return `It buys spears. ${headOf(s2, h).name} writes to thank you, and says that the spears are very good, and that ${he(headOf(s2, h))}'d hoped for somebody on the other end of them.`; } },
    { t: "Not this time", hint: prom ? `A broken promise: House ${HN(h)} −25, and the other houses hear (−3). They won't come again for three years.` : `House ${HN(h)} −8.`, go: s2 => { done(s2); like(s2, h, prom ? -25 : -8); if (prom) broke(s2, k); return prom ? `You write that it's a hard year. It is. It was a hard year for them when you asked.` : `You write a kind letter. It's a page and a half, and it takes ${headOf(s2, h).name} as long as the first line to see what's in it.`; } }]; } });
const cross = (s, foe, n) => { if (W(s, foe) && !W(s, foe).war) { like(s, foe, -n); if (n >= 10 && B.dragIn) B.dragIn(s, foe, arg(s, 0)); } };   // v7.12.0: they may not leave it there (sparks.js)
if (X.CHAIN) X.CHAIN.friend = function (s, res, b) { const w = b.war || {}, h = w.h; if (!W(s, h)) return; const id = B.swordKeep(s, h), u = b.you.units.find(u => u.ally), won = res === "won"; if (u && hold(s, id)) hold(s, id).levy = Math.max(0, hold(s, id).levy);
  like(s, h, won ? 12 : 2); const f = C.HOUSES[w.house] && B.houseStand(s, w.house) === "free" && hold(s, B.swordKeep(s, w.house)); if (f) f.levy = Math.round(f.levy * (won ? 0.85 : 0.95)); if (won) { const x = s.realm.aiwars.find(x => x.includes(h) && x.includes(w.house)); if (x) x[2] = Math.min(x[2], 2); s.renown += 4; chron(s, `Rode to House ${HN(h)}'s help, and won.`, true); hist(s, h, `${B.heroName(s)} came when asked, and won the field.`); say(s, `House ${HN(h)} won't forget who came over that hill. Their war's nearly done.`); } else say(s, `It went badly at ${hm(id)}. House ${HN(h)} saw that you came.`); };

/* ================= each season ================= */
B.swordSeason = function (s) {
  if (!s.realm || s.dead) return; if (s.title < 4) return; const T = s.turn, q = t => { if (!s.queue.includes(t)) s.queue.push(t); };
  friends(s); if (!s.al) return; const z = s.al;
  for (const p of z.on.slice()) {
    const u = s.siege && (s.siege.levies || []).find(u => mineOf(s, { ...u, ally: 1 }) === p); if (u && u.men < p.m) { p.lost += p.m - u.men; p.m = u.men; }
    const w = p.h && W(s, p.h), L = p.id && lordOf(s, p.id); if (p.foe && W(s, p.foe) && W(s, p.foe).war) p.war = 1;
    if (p.h && (!w || w.war)) { say(s, home(s, p, "war")); continue; } if (p.h ? B.houseStand(s, p.h) !== "free" : !L || L.uid !== p.lead.uid && !p.lead.gone) { home(s, p, "gone"); continue; }
    if (p.id && W(s, hold(s, p.id).liege).war) { say(s, `${L.name} can't be in your camp and in ${his(L)} own lord's at once. ${home(s, p, "over")}`); continue; }
    if (p.foe && p.war && !W(s, p.foe).war) { say(s, `The war's over. ${home(s, p, "over")}`); continue; }
    if (T >= p.until || p.foe && !p.war && T - p.at >= 4) { say(s, `${p.foe && !p.war ? "There's been no war. " : p.foe ? "Three years is a long time to sleep in somebody else's field. " : "The year's up. "}${home(s, p, "over")}`); continue; }
    if (p.m < Math.max(15, p.m0 * 0.15)) { say(s, `There aren't enough of them left to call it a company. ${home(s, p, "over")}`); continue; }
    if (p.lead.gone && p.h) { const n = leader(s, p.h, 0); if (n) { p.lead = { uid: B.uid(n), name: n.name, sex: n.sex, rel: n.role === "head" ? "" : B.greatRel(fam(s, p.h), B.houseHeadP(s, p.h), n) }; say(s, `${n.name} has come to lead House ${HN(p.h)}'s men.`); } else { say(s, `There's nobody left at home to lead them. ${home(s, p, "over")}`); continue; } }
    if (p.lead.hurt && p.lead.hurt <= T) delete p.lead.hurt;
    if (p.word && s.siege === null && p.stormed) delete p.stormed;
    if (p.want.k === "keep" && !p.given && hold(s, p.want.id) && hold(s, p.want.id).liege === "you" && !hold(s, p.want.id).lord) { p.given = 1; q(`sw_keep:${p.h}:${p.want.id}`); }
    if (p.word ? p.hard > p.wordAt : p.hard >= 2 && !p.seen) { if (p.word) { kLike(s, p.k, -15); broke(s, p.k); say(s, `You'd said they'd have the baggage, and they had the wall again. ${home(s, p, "over")} That's a promise broken (−15), and the other houses hear (−3).`); continue; } p.seen = 1; q(`sw_notice:${p.k}`); }
    if (p.word && p.wordAt == null) p.wordAt = p.hard;
    if (p.fights && !p.camp && !p.lead.gone) { const c = capt(s).filter(c => c.captain.id != null).sort((a, b) => b.men - a.men)[0]; if (c) { p.camp = 1; if (chance(s, 0.6)) q(`sw_camp:${p.k}:${c.captain.id}:${hash(p.k + p.at) % 2 ? "row" : "song"}`); } }
  }
  z.held = z.held.filter(h => { const f = fam(s, h.h).find(f => f.uid === h.uid && !f.dead); if (!f) return false; if (W(s, h.by) && W(s, h.by).war && B.houseStand(s, h.by) === "free") return true; say(s, `The war with House ${HN(h.by)} is over, and ${h.name} has gone home to House ${HN(h.h)}.`); return false; });
  z.sent = z.sent.filter(x => { const c = s.companies.find(c => c.id === x.co); if (!c) return false; if (T < x.back) return true; const ok = chance(s, sendOdds), n = Math.round(c.men * X.rf(s, 0.08, ok ? 0.16 : 0.28)); c.men = Math.max(1, c.men - n); if (c.captain) c.captain.bond = clamp((c.captain.bond || 0) + 3, 0, 100); const w = s.realm.aiwars.find(w => w.includes(x.h) && w.includes(x.foe)); if (ok && w) w[2] = Math.max(1, w[2] - 2);
    if (ok) like(s, x.h, 3); say(s, `${c.captain ? c.captain.name : c.name} is back from House ${HN(x.h)}'s war, ${pl(n, "man").replace(/mans$/, "men")} short. ${ok ? `It went well. House ${HN(x.h)} says so, twice (+3).` : "It went the way those things go."}`); return false; });
  // a house that came for you, and has a war of its own. Once a year at the very most, and only one of them
  if (T - (z.call == null ? -99 : z.call) >= 4 && !s.queue.some(t => /^sw_call/.test(t))) for (const k in z.rec) { const r = z.rec[k], h = of(k); if (!great(k) || !r.n || !C.HOUSES[h] || B.houseStand(s, h) !== "free" || W(s, h).war) continue; const foe = wars(s, h).find(f => B.houseStand(s, f) === "free" && kinOf(s, f) === 0 && s.realm.liege !== f && !B.crownHouse(s, f)); if (!foe || r.told === foe + "|" + h && T - (r.called || -99) < 12) continue; if (r.help > T || chance(s, 0.3)) { z.call = r.called = T; r.told = foe + "|" + h; q(`sw_call:${h}:${foe}`); break; } }
  for (const k in z.rec) if (z.rec[k].help <= T) delete z.rec[k].help;
};
// the same thing, the other way about: a house at war with you writes to its friends, and now and then men come instead of a whole war
function friends(s) {
  for (const h in s.realm.houses) { const w = W(s, h); if (w.lentBy && (w.lentBy.until <= s.turn || !w.war)) delete w.lentBy; if (!w.war || w.lentBy || B.houseStand(s, h) !== "free") continue; const al = (B.alliesOf(s, h) || []).find(a => W(s, a) && !W(s, a).war && B.houseStand(s, a) === "free" && !B.isAlly(s, a) && !B.bound(s, a) && s.realm.liege !== a); if (!al || !chance(s, Z0(s).on.some(p => !p.foe || p.foe === h) ? 0.12 : 0.03)) continue;   // you've brought yours: they send for theirs
    const m = Math.round(B.houseStrength(s, al) * 0.08); if (m < 60) continue; w.lentBy = { h: al, until: s.turn + 4, m }; like(s, al, -5); say(s, `House ${HN(h)} has asked its friends for swords. House ${HN(al)} has sent ${fmt(m)}, for a year.`); news(s, `House ${HN(al)} has lent House ${HN(h)} ${fmt(m)} men.`); }
}
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead) B.swordSeason(s); return r; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
