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
      if (m.type === "assassinate") { s.infamy += 2; t += " +2 infamy."; if (!W.war && !BL.isAlly(s, h)) t += BL.declareWar(s, h); } }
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
    if (W) { W.op = clamp(W.op - M.blame, -100, 100); t += ` House ${HN(h)} knows your colours: -${M.blame}.`; if (m.type === "assassinate" && !W.war && !BL.isAlly(s, h)) t += BL.declareWar(s, h); }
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

if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
