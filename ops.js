// v1.8.22 (Renzio: "small builds should help assassins and spies; my Pillars should carry out missions too"):
//   quiet missions (anything but talking) go better for small men: odds by build, and a slight agent slips away more often
//   a Pillar's blade work is loud: by the sword, in your colours. Surer than a hired knife, but everyone knows it was you
//   a Pillar can ride with an agent as escort: better odds, and a caught agent may be cut free (the house sees the colours)
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { chance, clamp, say, chron, cap } = X;
root.BLOPS = 1;
const his = p => p && p.sex === "f" ? "her" : "his", him = p => p && p.sex === "f" ? "her" : "him";
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;

const QUIET = { slight: 0.08, lean: 0.04, average: 0, broad: -0.03, huge: -0.08 };
const LOUD = { slight: -0.03, lean: 0, average: 0, broad: 0.03, huge: 0.06 };
const SLIP = { slight: 0.75, lean: 0.88, average: 1, broad: 1.08, huge: 1.2 };
BL.missionWho = function (s, ref) {
  const [k, v] = String(ref || "").split(":");
  if (k === "ag") return s.intr && s.intr.agents.find(a => a.id === +v);
  if (k === "wall") return BL.wallById(s, +v);
  if (k === "cou") return s.court && s.court.seats[v];
  if (k === "pup") return s.realm.hold[v] && s.realm.hold[v].lord;
  return null;
};
const isLoud = (type, ref) => String(ref).startsWith("wall:") && C.MISSIONS[type] && C.MISSIONS[type].kind === "blade";
BL.missionLoud = isLoud;
const bOf = p => p && BL.buildOf ? BL.buildOf(p) : "average";

/* ---------- escorts ---------- */
BL.escorts = (s, type, ref) => C.MISSIONS[type] && C.MISSIONS[type].kind !== "envoy" && s.court ? s.court.wall.filter(w => !w.away && !w.held && "wall:" + w.id !== ref && !(BL.hurt && BL.hurt(s, w))) : [];
BL.escortOk = (s, type, ref, esc) => BL.escorts(s, type, ref).some(w => w.id === +esc);
BL.escortGo = function (s, m) { const w = BL.wallById(s, +m.esc); if (w) w.away = m.id; };
BL.escortBonus = function (s, type, ref, esc) {
  const w = esc && BL.wallById(s, +esc); if (!w) return 0;
  return isLoud(type, ref) ? 0.04 + 0.03 * w.sword : 0.06 + 0.02 * w.sword - (bOf(w) === "huge" ? 0.04 : 0);
};

const _mo = BL.missionOdds;
BL.missionOdds = function (s, type, ref, key, esc) {
  let p = _mo(s, type, ref, key); if (!p) return p;
  const M = C.MISSIONS[type]; if (!M || M.kind === "envoy") return p;
  const who = BL.missionWho(s, ref), b = bOf(who);
  if (isLoud(type, ref)) p += 0.1 + LOUD[b]; else p += QUIET[b];
  if (esc != null) p += BL.escortBonus(s, type, ref, esc);
  return clamp(p, 0.05, 0.92);
};
BL.slipMult = function (s, m) { if (isLoud(m.type, m.ref)) return 1; return SLIP[bOf(BL.missionWho(s, m.ref))] || 1; };

const _ops = BL.operatives;
BL.operatives = function (s, type) {
  const out = _ops(s, type);
  for (const o of out) if (isLoud(type, o.ref)) o.desc = `A Pillar, sword ${C.RANKS[BL.wallById(s, +o.ref.slice(5)).sword]}. Loud: by the sword, in your colours. Surer, but everyone will know it was you.`;
  return out;
};

/* ---------- what follows a Pillar's work, or a caught agent ---------- */
BL.missionAfter = function (s, m, h, t, how) {
  if (!isLoud(m.type, m.ref)) return t;
  const M = C.MISSIONS[m.type], R = s.realm, W = h && R.houses[h], nm = m.who;
  if (how === "ok") {
    if (W) { const n = Math.round(M.blame * (m.type === "assassinate" ? 1 : 0.6)); W.op = clamp(W.op - n, -100, 100); t += ` No one doubts who did it: ${nm} wore your colours. House ${HN(h)} -${n}.`;
      if (m.type === "assassinate") { s.infamy += 2; t += " +2 infamy."; if (!W.war && !BL.isAlly(s, h)) t += BL.declareWar(s, h, 0, { k: "knife" }); } }
    else if (m.type === "assassinate" && m.key.startsWith("x:")) { for (const id of BL.sworn(s)) R.hold[id].lord.op = clamp(R.hold[id].lord.op - 5, 0, 100); t += " Your other lords saw what happens to a lord you're done with (-5 each)."; }
    return t;
  }
  if (W) { const n = Math.round(M.blame / 2); W.op = clamp(W.op - n, -100, 100); t += ` They saw ${his(BL.missionWho(s, m.ref) || {})} colours on the way out. House ${HN(h)} -${n}.`; }
  return t;
};
BL.onCaught = function (s, m, h, o) {
  const M = C.MISSIONS[m.type], R = s.realm, W = h && h !== "church" && R.houses[h], nm = m.who;
  if (isLoud(m.type, m.ref)) {
    const w = o; if (!w) return null;
    let t = `${nm} was cornered (${M.name.toLowerCase()}, ${m.tname}).`;
    if (W) { W.op = clamp(W.op - M.blame, -100, 100); t += ` House ${HN(h)} knows your colours: -${M.blame}.`; if (m.type === "assassinate" && !W.war && !BL.isAlly(s, h)) t += BL.declareWar(s, h, 0, { k: "knife" }); }
    if (BL.takeCaptive && W && chance(s, 0.6)) { t += " " + BL.takeCaptive(s, { kind: "wall", id: w.id, house: h }); return t; }
    if (chance(s, 0.35 + 0.08 * w.sword)) { w.away = null; w.hurt = s.turn + 4; t += ` ${nm} cut ${his(w)} way out and came home with wounds that will keep ${him(w)} from the yard a year.`; return t; }
    BL.wallFall(s, w, `fighting his way out of ${m.tname}`); return t + ` ${nm} died with ${his(w)} sword in ${his(w)} hand.`;
  }
  const e = m.esc && BL.wallById(s, +m.esc);
  if (e && chance(s, 0.45 + 0.08 * e.sword)) {
    if (o) o.away = null; e.away = null;
    let t = `${nm} was caught (${M.name.toLowerCase()}, ${m.tname}), but ${e.name} cut ${nm.split(" ")[0]} out before the questions started, and they rode home together.`;
    if (W) { const n = Math.round(M.blame / 2); W.op = clamp(W.op - n, -100, 100); t += ` House ${HN(h)} saw a Pillar's colours: -${n}.`; }
    return t;
  }
  return null;
};

/* ---------- a Pillar away isn't at your side, leading a company or in the yard ---------- */
const _sl = BL.seatLeader;
BL.seatLeader = function (s, by) {
  const K = s.court;
  if (K && by && by.startsWith("pillar:")) { const w = BL.wallById(s, +by.slice(7)); if (w && (w.away || w.held)) return null; }
  if (K && by === "keeper") { const w = (K.wall || []).find(x => x.keeper); if (w && (w.away || w.held)) return null; }
  return _sl(s, by);
};
const _cs = BL.courtSeason;
BL.courtSeason = function (s) {
  if (_cs) _cs(s);
  const K = s.court, I = s.intr; if (!K || !I) return;
  for (const w of K.wall) if (typeof w.away === "number" && !I.missions.some(m => m.id === w.away)) w.away = null;   // an escort comes home with the mission
};

/* ================= v1.8.23: your people taken, and getting them back =================
   Renzio: rescue missions. Captains and Pillars can be taken after a lost battle against a great house (or a Pillar caught on a
   loud job), a house at war can snatch a child or your spouse, and a ward becomes a hostage when their house goes to war with you.
   Four ways home: pay the ransom; a quiet rescue (an agent: small builds help); the Pillars storm the cells (loud: war);
   or take the keep they're held in. Peace sends most of them home in time. */
const hm = id => BL.holdName ? BL.holdName(id) : (C.HOLDINGS && C.HOLDINGS[id] ? C.HOLDINGS[id].name : id);
const H = s => (s.held = s.held || []);
const live = (s, h) => C.HOUSES[h] && BL.houseHoldings(s, h).length > 0;
function captainById(s, id) { for (const c of s.companies) if (c.captain && c.captain.id === id) return c.captain; return null; }
BL.heldWho = function (s, c) {
  if (c.kind === "cap") return captainById(s, c.pid);
  if (c.kind === "wall") return BL.wallById(s, c.pid);
  if (c.kind === "kid") { const k = BL.kidById && BL.kidById(s, c.pid); return k && k.alive ? k : null; }
  if (c.kind === "spouse") { const p = s.intr && s.intr.spouse; return p && p.name === c.name && !p.dead ? p : null; }
  return null;
};
BL.heldOf = (s, p) => p && p.held ? H(s).find(c => c.id === p.held) : null;
BL.heldBy = (s, p) => { const c = BL.heldOf(s, p); return c ? `Held by House ${HN(c.house)} at ${hm(c.at)}` : ""; };
function prisonOf(s, h) { const seat = C.HOUSES[h] && C.HOUSES[h].seat; if (seat && s.realm.hold[seat] && s.realm.hold[seat].liege === h) return seat; return BL.houseHoldings(s, h)[0] || null; }
const KIND = (s, c) => c.kind === "cap" ? "Captain" : c.kind === "wall" ? "Pillar" : c.kind === "spouse" ? (c.sex === "f" ? "Your wife" : "Your husband") : (c.sex === "f" ? "Your daughter" : "Your son");
BL.takeCaptive = function (s, o) {
  const h = o.house; if (!live(s, h)) return "";
  const p = o.kind === "cap" ? captainById(s, o.id) : o.kind === "wall" ? BL.wallById(s, o.id) : o.kind === "kid" ? BL.kidById(s, o.id) : o.kind === "spouse" ? s.intr && s.intr.spouse : null;
  if (!p || p.held) return "";
  const at = prisonOf(s, h); if (!at) return "";
  s.nextHeld = (s.nextHeld || 0) + 1;
  const c = { id: s.nextHeld, kind: o.kind, pid: o.kind === "spouse" ? 0 : o.id, name: p.name, sex: p.sex, house: h, at, since: s.turn, hard: at === "kingsreach" ? 0.1 : 0 };
  H(s).push(c); p.held = c.id; if (o.kind === "wall") p.away = "held";
  chron(s, `${p.name} was taken by House ${HN(h)}.`, true);
  return `${p.name} is in House ${HN(h)}'s cells at ${hm(at)}. Pay, send someone quiet, send the Pillars, or take the keep.`;
};
BL.freeCaptive = function (s, c, why) {
  const p = BL.heldWho(s, c); s.held = H(s).filter(x => x !== c);
  if (!p) return ""; p.held = null; if (c.kind === "wall") p.away = null;
  if (c.kind === "kid") p.love = clamp((p.love || 60) + 6, 0, 100);
  chron(s, `${p.name} came home from House ${HN(c.house)}'s cells${why ? ` (${why})` : ""}.`);
  return `${p.name} is home.`;
};
BL.ransomCost = function (s, c) {
  const p = BL.heldWho(s, c), W = s.realm.houses[c.house];
  const base = c.kind === "cap" ? 120 + 40 * ((BL.cmdOf ? BL.cmdOf(p || {}) : (p && p.skill)) || 3) : c.kind === "wall" ? 300 + 120 * ((p && p.sword) || 2) : c.kind === "kid" ? 500 : 650;
  return Math.round(base * (W && W.war ? 1.5 : 1) * (s.title >= 6 ? 2 : 1) / 10) * 10;
};
BL.canRecover = (s,c) => !!(c && live(s,c.house) && BL.heldWho(s,c)?.held === c.id);
BL.exchangeOffers = function (s, cid) {
  const c = (s.held || []).find(x => x.id === +cid);
  if (!c || !s.court || s.pending || !BL.canRecover(s,c)) return [];
  const ransom = BL.ransomCost(s,c);
  return s.court.prisoners.filter(p => p.house === c.house && p.val > 0 && p.id !== s.tbcAsk?.pid && p.id !== s.tbc?.pid)
    .map(p => ({ id:p.id, name:p.name, value:p.val, cost:Math.max(0,ransom-p.val) }))
    .sort((a,b)=>a.cost-b.cost || a.value-b.value);
};
BL.exchangeCaptive = function (s,cid,pid) {
  const offer=BL.exchangeOffers(s,cid).find(o=>o.id===+pid);
  if (!offer || s.gold<offer.cost) return "";
  const c=s.held.find(x=>x.id===+cid), person=BL.heldWho(s,c);
  if (!BL.judge(s,offer.id,"exchange")) return "";
  s.gold-=offer.cost;
  BL.freeCaptive(s,c,`exchanged for ${offer.name}`);
  if (c.kind==="wall") BL.bookDeed(s,person,`Came home from ${hm(c.at)} in exchange for ${offer.name}.`);
  const war=s.realm.houses[c.house].war;
  if (war) s.realm.houses[c.house].whiteFlag={cid:c.id,at:c.at,name:c.name,other:offer.name,until:s.turn+4};
  const line=`Outside the gates of ${hm(c.at)}, ${c.name} and ${offer.name} passed one another under a white flag.${offer.cost?` House ${HN(c.house)} took ${X.fmt(offer.cost)} gold as well.`:""}`;
  chron(s,line,true);
  return line+(war?" For four seasons you can sue for peace under that flag at a quarter off the price if both sides empty their cells.":"");
};
BL.ransom = function (s, cid) {
  const c = (s.held||[]).find(x => x.id === +cid); if (!BL.canRecover(s,c)) return "";
  const cost = BL.ransomCost(s, c); if (s.gold < cost) return `They want ${X.fmt(cost)} gold.`;
  s.gold -= cost; const W = s.realm.houses[c.house]; if (W) W.op = clamp(W.op + 5, -100, 100);
  const nm = c.name; BL.freeCaptive(s, c, "ransomed");
  return `You paid House ${HN(c.house)} ${X.fmt(cost)} gold. ${nm} rides home.`;
};

C.MISSIONS.rescue = { cost: 60, name: "Rescue", kind: "spy", base: 0.45, left: 2, tgt: "held", blame: 15, desc: "Get one of yours out of a great house's cells, quietly. Small men do this best." };
C.MISSIONS.storm = { cost: 30, name: "Storm the cells", kind: "blade", base: 0.42, left: 1, tgt: "held", blame: 25, desc: "Pillars go in with swords drawn and come out with your people. Only Pillars go. Loud: it means war." };
const _mt = BL.missionTargets;
BL.missionTargets = function (s, type) {
  const M = C.MISSIONS[type]; if (!M || M.tgt !== "held") return _mt(s, type);
  return (s.held||[]).filter(c => BL.canRecover(s,c)).map(c => ({ key: `h:${c.house}:${c.id}`, name: `${c.name}, at ${hm(c.at)}`, house: c.house, hard: c.hard || 0 }));
};
const _op2 = BL.operatives;
BL.operatives = function (s, type) { const out = _op2(s, type); return type === "storm" ? out.filter(o => o.ref.startsWith("wall:")) : out; };
const _mo2 = BL.missionOdds;
BL.missionOdds = function (s, type, ref, key, esc) {
  let p = _mo2(s, type, ref, key, esc); if (!p || !C.MISSIONS[type] || C.MISSIONS[type].tgt !== "held") return p;
  const t = BL.missionTargets(s, type).find(x => x.key === key); return clamp(p - (t ? t.hard : 0), 0.05, 0.92);
};
const cOfKey = (s, key) => H(s).find(c => c.id === +String(key).split(":")[2]);
const _me = BL.missionEffect;
BL.missionEffect = function (s, m, h, nm) {
  if (m.type !== "rescue" && m.type !== "storm") return _me ? _me(s, m, h, nm) : "";
  const c = cOfKey(s, m.key); if (!c) return `${nm} found the cell empty: they'd already gone.`;
  const who = c.name; BL.freeCaptive(s, c, m.type === "storm" ? "the Pillars broke them out" : "got out quietly");
  return m.type === "storm" ? `${nm} went over the wall at ${hm(c.at)} and came back with ${who}.` : `${nm} bribed a turnkey at ${hm(c.at)} and walked ${who} out through the kitchens.`;
};
const _ma = BL.missionAfter;
BL.missionAfter = function (s, m, h, t, how) {
  if ((m.type === "rescue" || m.type === "storm") && how !== "ok") { const c = cOfKey(s, m.key); if (c) c.hard = Math.min(0.3, (c.hard || 0) + 0.1); }
  t = _ma(s, m, h, t, how);
  if (m.type === "storm" && how === "ok" && h && s.realm.houses[h] && !s.realm.houses[h].war && !BL.isAlly(s, h)) t += BL.declareWar(s, h, 1);
  return t;
};
const _oc = BL.onCaught;
BL.onCaught = function (s, m, h, o) { if (m.type === "rescue" || m.type === "storm") { const c = cOfKey(s, m.key); if (c) c.hard = Math.min(0.3, (c.hard || 0) + 0.1); } return _oc(s, m, h, o); };

// held people can't lead, spar, guard or go on missions
const _hurt = BL.hurt; BL.hurt = (s, k) => _hurt(s, k) || !!(k && k.held);

// taken after a lost battle against a great house
const _cab = BL.captainsAfterBattle;
BL.captainsAfterBattle = function (s, b) {
  if (_cab) _cab(s, b);
  if (!b || b.result === "won" || b.result === "declined" || b.hollowHost || s.title < 4 || !s.realm) return;
  const h = b.war && (b.war.house || (b.war.id && s.realm.hold[b.war.id] && s.realm.hold[b.war.id].liege)); if (!h || h === "you" || !live(s, h)) return;
  const rout = b.start && b.start.you > 0 && X.sumMen(b.you) < b.start.you * 0.7, P = rout ? 0.12 : 0.06, msgs = [];
  for (const c of s.companies) { const k = c.captain; if (!k || k.held || k.since === s.turn || !b.you.units.some(u => u.co === c.id)) continue;
    if (chance(s, P)) { const t = BL.takeCaptive(s, { kind: "cap", id: k.id, house: h }); if (t) msgs.push(`${k.name}, captain of ${c.name}, was taken in the rout.`); } }
  for (const m of b.cmdrs || []) { const w = m.by && (m.by === "keeper" ? (s.court && s.court.wall.find(x => x.keeper)) : m.by.startsWith("pillar:") ? BL.wallById(s, +m.by.slice(7)) : null);
    if (w && !w.held && chance(s, P * 0.8)) { const t = BL.takeCaptive(s, { kind: "wall", id: w.id, house: h }); if (t) msgs.push(`${w.name} of the Pillars was dragged down and taken.`); } }
  if (msgs.length) say(s, msgs.join(" ") + ` House ${HN(h)} holds them. See Your people held, in the Court.`);
};

// kidnappings, hostages, and the slow way home
const _cs2 = BL.courtSeason;
BL.courtSeason = function (s) {
  if (_cs2) _cs2(s);
  if (!s.realm || s.title < 4) return;
  const R = s.realm, war = Object.keys(C.HOUSES).filter(h => R.houses[h] && R.houses[h].war && live(s, h));
  // a ward at a house that goes to war with you is a hostage now
  if (s.dyn) for (const k of BL.kids(s)) if (k.ward && R.houses[k.ward] && R.houses[k.ward].war) { const h = k.ward; k.ward = null; const t = BL.takeCaptive(s, { kind: "kid", id: k.id, house: h }); if (t) say(s, `House ${HN(h)} won't send ${k.name} home now. Your ward is their hostage. ${t}`); }
  // a snatch at your gates
  for (const h of war) {
    if (!chance(s, 0.008)) continue;
    const kids = s.dyn ? BL.kids(s).filter(k => !k.held && !k.ward && !k.out && BL.kidAge(s, k) >= 2 && BL.kidAge(s, k) < C.ADULT) : [], sp = s.intr && s.intr.spouse && !s.intr.spouse.held && !s.intr.spouse.dead ? s.intr.spouse : null;
    const who = sp && (!kids.length || chance(s, 0.25)) ? { kind: "spouse", id: 0, p: sp } : kids.length ? (k => ({ kind: "kid", id: k.id, p: k }))(X.pick(s, kids)) : null; if (!who) continue;
    const g = BL.guardOdds ? BL.guardOdds(s, "family") : 0;
    if (g && chance(s, g)) { const L = BL.onPost(s, "family"); say(s, `Men of House ${HN(h)} came over the wall at night for ${who.p.name}. ${L[0] ? L[0].name : "Your Pillars"} met them on the stair. None of them went home.`); chron(s, `The Pillars stopped House ${HN(h)} taking ${who.p.name}.`); continue; }
    const t = BL.takeCaptive(s, { kind: who.kind, id: who.id, house: h }); if (t) say(s, `House ${HN(h)} took ${who.p.name} from under your roof. ${t}`);
  }
  for (const c of H(s).slice()) {
    const p = BL.heldWho(s, c); if (!p) { s.held = H(s).filter(x => x !== c); continue; }
    if (!live(s, c.house)) { const sw = BL.houseSworn(s, c.house); say(s, BL.freeCaptive(s, c, sw ? "their house knelt" : "their house fell") + (sw ? ` House ${HN(c.house)} kneels to you now, and its cells are open.` : ` House ${HN(c.house)} is gone, and its cells with it.`)); continue; }
    const r = R.hold[c.at];
    if (!r || r.liege !== c.house) {
      if (r && r.liege === "you") { say(s, `You hold ${hm(c.at)} now. ` + BL.freeCaptive(s, c, "you took the keep")); continue; }
      const nx = prisonOf(s, c.house); if (!nx) { say(s, BL.freeCaptive(s, c, "the keep changed hands")); continue; } c.at = nx;
    }
    const W = R.houses[c.house];
    if (!W.war && W.op >= -30 && chance(s, 0.2)) { say(s, `House ${HN(c.house)} sends ${c.name} home with the peace. ` + BL.freeCaptive(s, c, "sent home with the peace")); continue; }
    if (W.war && (c.kind === "cap" || c.kind === "wall") && chance(s, 0.01)) { s.held = H(s).filter(x => x !== c); p.held = null;
      if (c.kind === "wall") BL.wallFall(s, p, `in House ${HN(c.house)}'s cells`); else { const co = s.companies.find(x => x.captain === p); if (co) { co.captain = null; co.raise = 1; if (BL.officerFell) BL.officerFell(s, co, p, `in House ${HN(c.house)}'s cells`); } chron(s, `${p.name} died in House ${HN(c.house)}'s cells.`, true); }
      say(s, `${p.name} died in House ${HN(c.house)}'s cells at ${hm(c.at)}.`); }
  }
};
// your heir comes home to be crowned
const _od2 = BL.onDeath;
if (_od2) BL.onDeath = function (s) { const k = BL.nextInLine ? BL.nextInLine(s) : null, c = k && BL.heldOf(s, k); if (c) BL.freeCaptive(s, c, "ransomed by the realm to be crowned"); return _od2.apply(this, arguments); };

if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
