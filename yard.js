/* v3.2.0 (Renzio, 20 Dec): the proving ground.
   "Captains and Pillars, or even shadows among their ranks, spar with each other to train ... and I should be able to put
   them against each other to see who would win, to make the hierarchy clear." Plus: a summary of every bout, and a whole
   tourney when he wants to see how they all fare. Wounds only: nobody dies in the yard.
   - Fighters: your Pillars, captains and lieutenants, your marshal, and your thinking dead (death knights, wights,
     revenants, fallen legends, sovereigns). The dead fight the dead; the living only if they know (v7.9.0, below); and never you.
   - A bout: exchanges until one can't go on. Rating = sword rank, weapon, build, traits (the dead: their rank).
     The summary: the moments that mattered, and what it showed about each fighter (honour, grit, temper, head).
   - Practice bouts: once a season each. The loser learns most; a small chance of a wound (out a season or two).
   - A tourney: you pick the field (3 to 16), a bracket, once a year. The champion's name goes on the ladder.
   - The ladder: wins, losses and a rating for every fighter, by group; rivals (3+ bouts between two) push each other.
   State: s.yard = { rec: { name: { w, l, elo, champ, tags } }, riv: { "a|b": n }, last, tour, tY }. People: p.yardT (last
   season fought), p.hurt (wounds, as everywhere). */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, say, chron } = X;
root.BLYARD = 1;
const YD = s => s.yard || (s.yard = { rec: {}, riv: {}, last: null, tour: null, tY: -99 });
const first = n => /^the /i.test(n || "") ? String(n).replace(/^The /, "the ") : BL.given(n);   // v7.0.0: "The yard has The at 88%"
const heS = p => p && p.sex === "f" ? "she" : "he", hisS = p => p && p.sex === "f" ? "her" : "his", himS = p => p && p.sex === "f" ? "her" : "him";
const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);

/* ---------- who can fight ---------- */
const wclass = kind => { const k = String(kind || "").toLowerCase(); return /great|two-handed axe|warhammer|maul/.test(k) ? "heavy" : /shield/.test(k) ? "shield" : /spear|lance|glaive|halberd/.test(k) ? "spear" : /axe|hammer|morningstar|mace/.test(k) ? "axe" : "sword"; };
function living(s, H) {
  const p = H.p, A = BL.armsOf ? BL.armsOf(p) : null, b = BL.buildOf ? BL.buildOf(p) : "average", B = C.BUILDS ? C.BUILDS[b] : { hp: 1, hit: 1, taken: 1 };
  const T = (p.traits || []), sw = p.sword != null ? p.sword : 1;
  let r = 10 + 12 * sw + (A && A.q === "starfall" ? 8 : A && A.q === "master" ? 4 : 0) + (p.legend ? 3 : 0) + (T.includes("strong") ? 3 : 0) + (T.includes("quick") ? 2 : 0) + (T.includes("veteran") ? 2 : 0);
  const grp = H.ref.startsWith("wall") ? "pillar" : "captain";
  return { ref: H.ref, name: p.name, p, grp, dead: 0, r, hpM: (B.hp || 1) * (T.includes("hardy") ? 1.08 : 1), hitM: B.hit || 1, takenM: (B.taken || 1) * (C.KIT_ARMOUR && BL.armourOf ? C.KIT_ARMOUR[BL.armourOf(p)].taken : 1),
    wc: wclass(A && A.kind), arms: A ? (BL.armsText ? BL.armsText(A) : A.kind) : "", build: b, rank: C.RANKS[Math.min(5, sw)], post: H.post };
}
function deadOne(s, ref, name, kind, rank, r, extra) { return Object.assign({ ref, name, p: null, grp: "dead", dead: 1, r, hpM: 1.1, hitM: 1, takenM: 1, wc: "sword", arms: "", build: "", rank, post: kind }, extra || {}); }
BL.yardFighters = function (s) {
  const out = [], seen = new Set();
  for (const H of BL.household ? BL.household(s) : []) {
    if (!(H.ref.startsWith("wall") || H.ref.startsWith("cap") || H.ref.startsWith("lt") || H.ref === "cou:marshal")) continue;
    if (!H.p || !H.p.name || seen.has(H.p.name)) continue; seen.add(H.p.name); out.push(living(s, H));
  }
  const Hh = s.origin && s.hollow;
  if (Hh) {
    (Hh.dkNames || []).forEach((n, i) => { const rk = BL.ubRank ? BL.ubRank((Hh.dkXp || [])[i] || 0) : 0; out.push(deadOne(s, "ud:dk:" + n, n, "death knight", C.UB_RANKS ? C.UB_RANKS[rk][1] : "Raised", 34 + 8 * rk)); });
    for (const c of Hh.creatures || []) {
      if (!c.name) continue;
      if (c.fl) { const rk = BL.flRank ? BL.flRank(c) : 0; out.push(deadOne(s, "ud:cr:" + c.name, c.name, "fallen legend", BL.flRankName ? BL.flRankName(c) : "Risen", 10 + 12 * Math.min(5, c.sword || 4) + 4 * rk + (c.dark ? 8 : 0), { cr: c })); }   // v3.3.1 (Renzio: an S legend lost the Marshal's fight to an A one): in the yard a risen legend fights with the sword they had alive, plus their time risen and a dark blade; their strength (command) leads the dead
      else if (c.sov) out.push(deadOne(s, "ud:cr:" + c.name, c.name, "sovereign", BL.sovRankName ? BL.sovRankName(s, c.sov) : "Sovereign", 72, { cr: c }));
      else if (c.key === "revenant") out.push(deadOne(s, "ud:cr:" + c.name, c.name, "revenant", "Revenant", 44 + Math.min(10, 2 * (c.cmd || 0)), { cr: c }));
      else if (c.key === "wight") out.push(deadOne(s, "ud:cr:" + c.name, c.name, "wight", "Wight", 36, { cr: c }));
    }
  }
  // v3.2.2: you, against any of your living (the dead never test you)
  if (s.hero && !s.dead) { const h = s.hero, sr = BL.swordRank(s), B = C.BUILDS ? C.BUILDS[(BL.heroBuildOf && BL.heroBuildOf(s)) || "average"] : { hp: 1, hit: 1, taken: 1 }, Bl = h.blade && C.BLADES[h.blade];
    out.unshift({ ref: "you", name: h.name, p: h, you: 1, grp: "you", dead: 0, r: 10 + 12 * sr + (Bl ? 8 : 0) + ((h.traits || []).includes("strong") ? 3 : 0), hpM: B.hp || 1, hitM: B.hit || 1, takenM: B.taken || 1,
      wc: Bl ? (Bl.great ? "heavy" : Bl.axe ? "axe" : Bl.spear ? "spear" : "sword") : "sword", arms: Bl ? `${Bl.name} (starfall)` : "your own sword", build: (BL.heroBuildOf && BL.heroBuildOf(s)) || "", rank: C.RANKS[sr], post: "you" }); }
  const R = YD(s).rec, away = BL.deadAway ? BL.deadAway(s) : [];
  for (const f of out) {
    const rc = R[f.name]; f.rec = rc || { w: 0, l: 0, elo: 1000 };
    f.why = f.you ? "" : f.dead ? (away.includes(f.ref) ? "Out on an errand" : f.cr && BL.creHurt && BL.creHurt(s, f.cr) ? "Hurt" : "")
      : f.p && f.p.held && !(f.p.hurt > s.turn) ? "Held captive" : BL.hurt && BL.hurt(s, f.p) ? `Wounded (${Math.max(1, f.p.hurt - s.turn)} season${f.p.hurt - s.turn > 1 ? "s" : ""})` : f.grp === "pillar" && BL.postOf && BL.postOf(s, f.p) === "away" ? "Away" : "";
    f.fought = !!(rc && rc.t === s.turn);
  }
  return out;
};
const byRef = (s, ref) => BL.yardFighters(s).find(f => f.ref === ref);
BL.yardFighter = byRef;
BL.yardCan = (s, ref) => { const f = byRef(s, ref); return !f ? "Not here." : f.why ? f.why + "." : f.fought ? "Has fought this season." : ""; };

/* ---------- v7.9.0 (Renzio, 28 Dec: "the living and the dead don't mix"): who can face whom ----------
   The living fight in the yard and the dead down in the Hollow. Somebody living faces the dead only if they know what you are, or once the whole realm does;
   and somebody who isn't brave may say no, in their own words (the same answer all year). Lives without the art have no dead here at all. */
const openS = s => !!(s.crown && s.crown.revealed);
BL.yardKnows = (s, p) => !!p && (openS(s) || !!p.knows || !!p.companion);
const bold = p => (p.traits || []).some(t => /^(brave|bold|proud|ambitious|veteran|cruel|butcher)$/.test(t)) || !!p.legend || p.con === "ruthless";
const NO = {
  honourable: ["\"I'll follow you anywhere on top of the ground,\" {n} says. \"I won't raise a sword at somebody's father.\"", "{n} looks at it for a while, and hands back the practice sword, handle first. \"No. Sorry. No.\""],
  ruthless: ["\"What do I get if I win?\" {n} asks. You think about it. \"Exactly,\" says {n}."],
  bitter: ["\"You've others you like better,\" {n} says. \"Ask one of them.\""],
  plain: ["\"Does it know when to stop?\" {n} asks. You take too long to answer.", "{n} says yes, and goes to fetch a helmet, and doesn't come back.", "\"My knee,\" says {n}, and picks one."] };
BL.yardRefuse = (s, p, dead) => { if (!p || bold(p)) return ""; const h = hash(p.name + "|" + s.year); if (h % 100 >= 55) return ""; const L = NO[p.flaw === "bitter" ? "bitter" : p.con] || NO.plain, A = L.concat(L === NO.plain ? [] : NO.plain); return A[(h >>> 8) % A.length].replace(/\{n\}/g, first(p.name)); };
// "" if they can meet; "x" if they should never be offered each other; otherwise the reason somebody gives you
BL.yardFace = function (s, A, B) {
  if (!A || !B || !!A.dead === !!B.dead) return ""; const L = A.dead ? B : A, D = A.dead ? A : B;
  if (L.you) return "x"; if (!BL.yardKnows(s, L.p)) return "x"; return BL.yardRefuse(s, L.p, D);
};
BL.yardFoes = (s, ref, F) => { F = F || BL.yardFighters(s); const A = F.find(f => f.ref === ref); return A ? F.filter(f => f !== A && BL.yardFace(s, A, f) !== "x") : F; };
// a field for a tourney: anybody in it could be drawn against anybody else
BL.yardMix = function (s, refs, F) { F = F || BL.yardFighters(s); const L = refs.map(r => F.find(f => f.ref === r)).filter(Boolean), dead = L.find(f => f.dead); if (!dead) return ""; for (const f of L) if (!f.dead) { const w = BL.yardFace(s, f, dead); if (w === "x") return "The living and the dead don't share a field."; if (w) return w; } return ""; };

/* ---------- the bout ---------- */
// rand: a 0..1 source. The real bout uses the game's dice; the odds use a private one, so looking never changes a game.
function core(A, B, rand, living2) {
  const hp = { a: 100 * A.hpM, b: 100 * B.hpM }, F = { a: A, b: B }, ev = [];
  const nerve = (x, y) => x.dead || !y.dead ? 0 : (x.p && ((x.p.traits || []).includes("brave") || x.p.knows)) ? 0 : 4;   // the living facing the dead
  const ra = A.r - nerve(A, B), rb = B.r - nerve(B, A);
  let ex = 0, downs = { a: 0, b: 0 }, lead = null, swing = 0, firstBlood = null;
  while (hp.a > 0 && hp.b > 0 && ex < 40) {
    ex++;
    const pA = 1 / (1 + Math.exp(-(ra - rb) / 30));
    if (rand() < 0.24 + (A.wc === "shield" || B.wc === "shield" ? 0.06 : 0)) { if (ex === 1 || rand() < 0.15) ev.push({ k: "bind", ex }); continue; }
    const w = rand() < pA ? "a" : "b", l = w === "a" ? "b" : "a", W = F[w], L = F[l];
    const heavy = W.wc === "heavy" || W.wc === "axe", clean = rand() < 0.1;
    let d = (10 + rand() * 12) * (heavy ? 1.12 : 1) * W.hitM / L.takenM * (clean ? 1.6 : 1);
    if (W.wc === "spear" && ex <= 2) d *= 1.15;
    hp[l] -= d;
    if (!firstBlood) { firstBlood = w; ev.push({ k: "first", w, ex, clean }); }
    else if (clean) ev.push({ k: "clean", w, ex });
    if (d >= 19 && hp[l] > 0 && rand() < 0.4) { downs[l]++; ev.push({ k: "down", w, l, ex, n: downs[l] }); }
    const now = hp.a > hp.b ? "a" : "b"; if (lead && now !== lead && Math.abs(hp.a - hp.b) > 8 && Math.min(hp.a, hp.b) < 60) { swing++; ev.push({ k: "turn", w: now, ex }); } lead = now;
    // grit: a living fighter nearly done who won't yield; caution: one who yields while still standing
    if (hp[l] > 0 && hp[l] < 22 && living2 && !L.dead) {
      const T = (L.p.traits || []), stub = T.includes("brave") || T.includes("proud") || T.includes("bold") || T.includes("ambitious") || L.p.flaw === "bitter";
      if (T.includes("cautious") && rand() < 0.5) { ev.push({ k: "yieldEarly", l, ex }); hp[l] = 0; break; }
      if (stub && !ev.some(e => e.k === "grit" && e.l === l)) { ev.push({ k: "grit", l, ex }); hp[l] += 6; }
    }
  }
  const win = hp.a > 0 ? "a" : "b";
  return { win, ex, hp: { a: Math.max(0, Math.round(hp.a / A.hpM)), b: Math.max(0, Math.round(hp.b / B.hpM)) }, ev, downs, swing };
}
function priv(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(str) { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
BL.yardOdds = function (s, refA, refB) {
  const F = BL.yardFighters(s), A = F.find(f => f.ref === refA), B = F.find(f => f.ref === refB); if (!A || !B) return null;
  const r = priv(hash(A.name + "|" + B.name + "|" + s.turn)); let w = 0; const N = 300;
  for (let i = 0; i < N; i++) if (core(A, B, r, true).win === "a") w++;
  return Math.round(w / N * 100);
};

/* ---------- the summary: what happened, and what it showed ---------- */
const VERB = {
  heavy: ["brings the big blade down and drives {l} to a knee", "swings like a woodsman, and {l}'s guard folds", "catches {l} on the shoulder with a blow you hear from the wall"],
  axe: ["hooks {l}'s guard aside and hammers in", "takes {l} across the ribs with the haft, then the head", "batters through {l}'s guard"],
  spear: ["keeps {l} at the spear's length and stings {lh} twice", "thrusts low, then high, and {l} is too slow for the second", "sweeps {l}'s legs with the butt"],
  shield: ["rams {l} with the shield and cuts behind it", "takes the blow on the shield and answers it", "shield-bashes {l} off balance"],
  sword: ["slips a cut inside {l}'s guard", "binds {l}'s blade and cuts down it", "feints high and takes {l} low"],
  dead: ["comes on without a sound and cuts {l} down to a knee", "takes a blow that would stop a man and cuts back through it", "presses on, blow after blow, and {l} gives ground"]
};
function tell(s, A, B, R) {
  const N = { a: A, b: B }, same = first(A.name) === first(B.name), nm = f => same ? String(f.name).replace(/^(Ser|Dame|Lord|Lady) /, "").split(",")[0] : first(f.name), fn = k => nm(N[k]), lines = [], who = k => N[k], other = k => k === "a" ? "b" : "a", used = new Set();
  let turns = 0;
  const v = (k, l) => { const L = VERB[N[k].dead ? "dead" : N[k].wc] || VERB.sword, fresh = L.filter(x => !used.has(x)), x = pick(s, fresh.length ? fresh : L); used.add(x);
    return x.replace("{l}", fn(l)).replace("{lh}", N[l].dead ? "it" : himS(N[l].p)); };
  const kit = f => f.dead ? `${f.post}, ${f.rank.toLowerCase()}` : (f.arms ? f.arms.replace(/^.*\((.*)\)$/, "$1").toLowerCase() : "sword");
  lines.push(`${fn("a")} (${kit(A)}) against ${fn("b")} (${kit(B)}).`);
  let lastEx = 0;
  for (const e of R.ev) {
    if (lines.length >= 7) break;
    if (e.k !== "bind" && e.ex - lastEx >= 5 && lines.length < 6) lines.push(pick(s, ["They trade blows for a long while, and neither gives ground.", A.dead && B.dead ? "Steel rings on steel, a long way down, where nobody's listening." : "Steel rings on steel; the yard goes quiet to watch.", A.dead && B.dead ? "Neither of them is breathing hard. Neither of them is breathing." : "Both are breathing hard now, and the blows come slower."]));
    if (e.k !== "bind") lastEx = e.ex;
    if (e.k === "bind" && e.ex === 1) lines.push(`They circle and test each other's steel, and give nothing away.`);
    else if (e.k === "first") lines.push(`First blood to ${fn(e.w)}, who ${v(e.w, other(e.w))}.`);
    else if (e.k === "clean") lines.push(`${cap1(fn(e.w))} ${v(e.w, other(e.w))}.`);
    else if (e.k === "down") lines.push(`${cap1(fn(e.l))} goes down${e.n > 1 ? " again" : ""}, and ${who(e.l).dead ? "rises as if nothing happened" : "gets up"}.`);
    else if (e.k === "turn") { if (turns++ < 1) lines.push(`The fight turns: ${fn(e.w)} takes it back.`); else if (turns === 2) lines.push(`It swings back and forth; neither can put the other away.`); }
    else if (e.k === "grit") lines.push(`${cap1(fn(e.l))} is bleeding and beaten, and won't yield. ${cap1(heS(who(e.l).p))} keeps coming.`);
    else if (e.k === "yieldEarly") lines.push(`${cap1(fn(e.l))} steps back and yields while still on ${hisS(who(e.l).p)} feet.`);
  }
  if (lines.length < 3) lines.push(`${cap1(fn(R.win))} ${v(R.win, other(R.win))}.`);
  const W = N[R.win], L = N[other(R.win)];
  lines.push(L.dead ? `${nm(L)} can't stand any longer; it stops, and waits for your word. ${nm(W)} wins.` : W.dead ? `${nm(L)} is down and doesn't get up. ${nm(W)} stands over ${himS(L.p)}, and stops when you say so.` : `${nm(L)} yields. ${nm(W)} wins${R.ex <= 5 ? ", and quickly" : R.hp[R.win] < 25 ? ", barely" : ""}.`);
  return lines;
}
// what the bout showed about the people in it: honour, grit, temper, head; the dead show nothing
function character(s, A, B, R) {
  const N = { a: A, b: B }, w = R.win, l = w === "a" ? "b" : "a", W = N[w], L = N[l], out = [], tags = { [w]: [], [l]: [] };
  const tp = x => x.dead ? null : (BL.temper ? BL.temper(x.p) : null), T = x => x.dead ? [] : (x.p.traits || []);
  if (!W.dead) {
    if (tp(W) === "ruthless" && !L.dead && chance(s, 0.3)) { out.push(`${first(W.name)} struck once more after ${first(L.name)} yielded. The yard saw it.`); tags[w].push("foul"); R.foul = 1; }
    else if (tp(W) === "honourable" && !L.dead) { out.push(`${first(W.name)} offered ${hisS(W.p)} hand to help ${first(L.name)} up.`); tags[w].push("fair"); }
    else if (T(W).includes("butcher") || T(W).includes("cruel")) { out.push(`${first(W.name)} mocked ${L.dead ? "the dead thing" : first(L.name)} as ${L.dead ? "it" : heS(L.p)} went down.`); tags[w].push("cruel"); }
    if (R.ev.some(e => e.k === "turn" && e.w === w) && out.length < 2) { out.push(`${first(W.name)} was losing and didn't panic.`); tags[w].push("cool"); }
    if ((T(W).includes("shrewd") || T(W).includes("scout") || W.wc === "sword") && W.r < L.r - 6 && out.length < 2) { out.push(`${first(W.name)} won it with ${hisS(W.p)} head, against the better sword.`); tags[w].push("clever"); }
  }
  if (!L.dead) {
    const sore = L.p.flaw === "bitter" || T(L).includes("proud") || T(L).includes("ambitious");
    if (R.ev.some(e => e.k === "grit" && e.l === l)) tags[l].push("grit");
    if (R.ev.some(e => e.k === "yieldEarly" && e.l === l)) { out.push(`${first(L.name)} knew the fight was lost, and said so. Some call that wisdom.`); tags[l].push("wise"); }
    if (sore) { out.push(`${first(L.name)} threw down ${hisS(L.p)} helm and walked off without a word.`); tags[l].push("sore"); }
    else if (tp(L) === "honourable" || T(L).includes("loyal") || T(L).includes("steady")) { out.push(`${first(L.name)} clasped ${first(W.name)}'s arm and laughed it off.`); tags[l].push("gracious"); }
    if (W.dead && !T(L).includes("brave") && !L.p.knows) { out.push(`${first(L.name)} could not look at the thing ${heS(L.p)} fought, after.`); }
  }
  if (W.dead && L.dead) out.push(`Your other dead stood in silence and watched. They know the order among them a little better now.`);
  return { lines: out.slice(0, 3), tags };
}

/* ---------- after: the record, learning, wounds, rivals ---------- */
const SPAR_NEED = r => 60 + r * 40;
function settle(s, A, B, R, o) {
  const Y = YD(s), N = { a: A, b: B }, w = R.win, l = w === "a" ? "b" : "a", W = N[w], L = N[l], after = [];
  const rec = f => Y.rec[f.name] || (Y.rec[f.name] = { w: 0, l: 0, elo: 1000, champ: 0, tags: {} });
  const rw = rec(W), rl = rec(L), ex = 1 / (1 + Math.pow(10, (rl.elo - rw.elo) / 400)), K = 24;
  rw.w++; rl.l++; rw.elo = Math.round(rw.elo + K * (1 - ex)); rl.elo = Math.round(rl.elo - K * (1 - ex));
  rw.streak = (rw.streak > 0 ? rw.streak : 0) + 1; rl.streak = (rl.streak < 0 ? rl.streak : 0) - 1;
  if (!o.tourney) { rw.t = s.turn; rl.t = s.turn; }
  for (const k of ["a", "b"]) for (const t of (o.tags[k] || [])) { const r = rec(N[k]); r.tags = r.tags || {}; r.tags[t] = (r.tags[t] || 0) + 1; }
  const key = [A.name, B.name].sort().join("|"), n = Y.riv[key] = (Y.riv[key] || 0) + 1, rivals = n >= 3;
  if (n === 3) after.push(`${first(A.name)} and ${first(B.name)} have met three times now. They're rivals, and they push each other: they learn more when they meet.`);
  // learning: the living learn from a better sword; rivals push each other past their own rank
  for (const k of ["a", "b"]) {
    const f = N[k], o2 = N[k === "a" ? "b" : "a"]; if (f.dead || !f.p) continue;
    if (f.you) { const x = Math.round((k === l ? 30 : 15) * (1 + Math.max(0, (o2.p && !o2.you && o2.p.sword || 0) - BL.swordRank(s)) * 0.5)); if (X.addSword) X.addSword(s, x); else s.hero.sword += x; continue; }
    const mine = f.p.sword != null ? f.p.sword : 1, theirs = o2.dead ? Math.round((o2.r - 10) / 12) : o2.you ? BL.swordRank(s) : (o2.p.sword != null ? o2.p.sword : 1);
    let pts = (k === l ? 8 : 4) + 6 * Math.max(0, theirs - mine); if (rivals) pts = Math.round(pts * 1.5);
    const capR = Math.min(5, Math.max(theirs, rivals ? mine + 1 : mine));
    if (mine >= capR) continue;
    f.p.spx = (f.p.spx || 0) + pts;
    if (f.p.spx >= SPAR_NEED(mine)) { f.p.spx = 0; f.p.sword = mine + 1; after.push(`${first(f.name)} has learned enough in the yard: sword ${C.RANKS[f.p.sword]} now.`); chron(s, `${f.name} reached ${C.RANKS[f.p.sword]} with the sword in the yard.`); }
  }
  // wounds: the living only, and rarely; more if struck after yielding
  for (const k of ["a", "b"]) {
    const f = N[k]; if (f.dead || !f.p || f.you) continue;
    const p = (k === l ? 0.05 : 0.02) + (k === l && R.foul ? 0.12 : 0) + (N[k === "a" ? "b" : "a"].wc === "heavy" ? 0.02 : 0) + (o.seat ? 0.05 : 0);
    if (chance(s, p)) { const n2 = ri(s, 1, 2); f.p.hurt = Math.max(f.p.hurt || 0, s.turn + n2); after.push(`${first(f.name)} took ${pick(s, ["a cracked rib", "a split brow that needs stitching", "a wrenched knee", "a broken finger", "a bad knock to the head"])}: out ${n2 === 1 ? "a season" : "two seasons"}.`); }
  }
  // you in the yard: the men watch their lord fight one of their own
  if ((A.you || B.you) && !o.heir) { const Pp = s.pop || (s.pop = { fav: 50, bond: 0, table: "some", spoils: "fair", disc: "flog", ls: 0 }), other = A.you ? B : A, H = (BL.household(s) || []).find(h => h.ref === other.ref);
    if (W.you) { Pp.bond = clamp((Pp.bond || 0) + 2, -100, 100); after.push("The men saw their lord win, and they'll talk of it round the fires. Their love grows."); }
    else { Pp.bond = clamp((Pp.bond || 0) + 1, -100, 100); after.push(`The men saw you beaten fair by one of their own, and laughed with you. They like you better for it.`); }
    if (H) { H.p[H.key] = clamp((H.p[H.key] || 0) + 4, 0, 100); after.push(`${first(other.name)}'s bond with you +4.`); } }
  if (!o.tourney && W.p && !W.dead && !W.you) after.push(`${first(W.name)}: ${rw.w}–${rw.l} in the yard.`);
  return after;
}

BL.yardBout = function (s, refA, refB, o) {
  o = o || {};
  if (refA === refB) return { err: "Pick two different fighters." };
  const F = BL.yardFighters(s), A = F.find(f => f.ref === refA), B = F.find(f => f.ref === refB);
  if (!A || !B) return { err: "Not here." };
  if ((A.you && B.dead) || (B.you && A.dead)) return { err: "Your dead never face you in the yard." };
  { const w = BL.yardFace(s, A, B); if (w) return { err: w === "x" ? "The living don't fight the dead here." : w }; }
  for (const f of [A, B]) { if (f.why) return { err: `${f.name}: ${f.why}.` }; if (f.fought && !o.tourney && !o.seat && !o.heir) return { err: `${f.name} has fought this season already.` }; }
  if (o.seat) { const S2 = BL.yardSeat(s, o.seat); if (!S2 || !S2.cands.includes(A.ref) || !S2.cands.includes(B.ref)) return { err: "They can't fight for that seat." }; }
  const odds = o.tourney ? null : BL.yardOdds(s, refA, refB);
  const R = core(A, B, () => X.rnd(s), true), lines = tell(s, A, B, R), ch = character(s, A, B, R);
  const after = settle(s, A, B, R, { tourney: o.tourney, tags: ch.tags, seat: o.seat, heir: o.heir });
  const W = R.win === "a" ? A : B, L = R.win === "a" ? B : A;
  if (o.seat && !o.tourney) after.unshift(...seatAfter(s, o.seat, W, L, o.claim));
  const b = { a: { name: A.name, ref: A.ref, grp: A.grp, dead: A.dead, rank: A.rank, arms: A.arms, hp: R.hp.a }, b: { name: B.name, ref: B.ref, grp: B.grp, dead: B.dead, rank: B.rank, arms: B.arms, hp: R.hp.b },
    win: R.win, ex: R.ex, odds, lines, char: ch.lines, after, turn: s.turn, seat: o.seat ? seatName(s, o.seat) : null };
  if (!o.tourney) { YD(s).last = b; if (odds != null && ((R.win === "a" && odds <= 30) || (R.win === "b" && odds >= 70))) chron(s, `In the ${W.dead && L.dead ? "Hollow" : "yard"}, ${W.name} beat ${L.name} against the odds.`); }
  return b;
};

/* ---------- v3.2.1: seats. A seat is fought for only if you allow it, and the winner takes it. ----------
   First Pillar (any two Pillars), captain of a company (its captain and lieutenants), Grand Marshal of your dead (death knights,
   fallen legends, commanding revenants, warrior sovereigns). A beaten claimant is humbled and won't ask again, unless proud,
   bitter or ambitious (then not for three years). */
const stubborn = p => !!p && (p.flaw === "bitter" || (p.traits || []).some(x => x === "proud" || x === "ambitious" || x === "bold"));
function seatName(s, key) {
  if (key === "keeper") return "First Pillar";
  if (key === "marshal") return `Marshal of ${BL.armyName ? BL.armyName(s) : C.ARMY_NAME}`;
  const c = s.companies.find(x => "cap:" + x.id === key); return c ? `captain of ${c.name}` : "a captaincy";
}
BL.yardSeatName = seatName;
BL.yardSeats = function (s) {
  const F = BL.yardFighters(s), out = [], K = s.court;
  if (K && K.wall && K.wall.length >= 2) { const kp = K.wall.find(w => w.keeper); out.push({ key: "keeper", name: "First Pillar", holder: kp ? "wall:" + kp.id : null, cands: F.filter(f => f.grp === "pillar" && f.ref.startsWith("wall")).map(f => f.ref) }); }
  for (const c of s.companies) { if (!BL.ownCo(c) || !c.men || !(c.lts || []).length) continue;
    const cands = [c.captain ? "cap:" + c.id : null].concat(c.lts.map((l, i) => `lt:${c.id}:${i}`)).filter(r => r && F.some(f => f.ref === r));
    if (cands.length >= 2) out.push({ key: "cap:" + c.id, name: seatName(s, "cap:" + c.id), holder: c.captain ? "cap:" + c.id : null, cands }); }
  if (s.origin && s.hollow) { const Hh = s.hollow, mc = BL.marshalCands ? BL.marshalCands(s) : [], m = BL.marshal ? BL.marshal(s) : null;
    const cands = F.filter(f => f.dead && (f.ref.startsWith("ud:dk:") || mc.some(c => "ud:cr:" + c.name === f.ref))).map(f => f.ref);
    if (cands.length >= 2) out.push({ key: "marshal", name: seatName(s, "marshal"), holder: m ? ((Hh.dkNames || []).includes(m) ? "ud:dk:" + m : "ud:cr:" + m) : null, cands }); }
  return out.filter(x => x.cands.length >= 2);
};
BL.yardSeat = (s, key) => BL.yardSeats(s).find(x => x.key === key);
BL.yardSeatsFor = (s, refs) => BL.yardSeats(s).filter(x => refs.every(r => x.cands.includes(r)));
function giveSeat(s, key, ref) {
  if (key === "keeper") { const id = +ref.split(":")[1]; return BL.makeKeeper ? BL.makeKeeper(s, id) : ""; }
  if (key === "marshal") { const [, k, n] = ref.split(":"); return k === "dk" ? BL.setMarshal(s, n) : BL.setFlMarshal ? BL.setFlMarshal(s, n) : ""; }
  const c = s.companies.find(x => "cap:" + x.id === key); if (!c) return "";
  if (ref.startsWith("lt:")) { const i = +ref.split(":")[2]; return BL.promoteLt(s, c.id, i); }
  return "";
}
function seatAfter(s, key, W, L, claim) {
  const S2 = { holder: null }, out = [], nm = seatName(s, key);
  // who held it before the bout: the holder is whoever the seat says now
  const cur = BL.yardSeat(s, key); const holder = cur ? cur.holder : null;
  if (holder === W.ref) out.push(`${W.name} keeps the seat: still ${nm}.`);
  else { giveSeat(s, key, W.ref); out.push(`${W.name} is ${nm} now.`); chron(s, `${W.name} won the seat of ${nm} in the yard${L ? `, over ${L.name}` : ""}.`, true); }
  // the loser: humbled, or not
  if (!L.dead && L.p) {
    const wasHolder = holder === L.ref, T = (L.p.traits || []);
    if (wasHolder) { if (stubborn(L.p)) { L.p.bond = clamp((L.p.bond || 0) - 10, 0, 100); out.push(`${first(L.name)} lost the seat and won't forgive it soon (bond −10).`); L.p.claimT = s.turn + 12; }
      else out.push(`${first(L.name)} gives up the seat with good grace, and serves under ${first(W.name)}.`); }
    else if (stubborn(L.p)) { L.p.claimT = s.turn + 12; out.push(`${first(L.name)} is beaten, not humbled: ${heS(L.p)}'ll want another try, in a few years.`); }
    else { L.p.humbled = 1; out.push(`${first(L.name)} is humbled, and won't ask for the seat again.`); }
  } else if (L.dead && L.cr) { L.cr.claimT = s.turn + 12; }
  else if (L.dead) { YD(s).dclaim = YD(s).dclaim || {}; YD(s).dclaim[L.name] = s.turn + 12; }
  return out;
}

/* claimants: now and then someone wants a seat and asks you for the right to fight for it (Beru and Bellion). */
function claimant(s) {
  const F = BL.yardFighters(s).filter(f => !f.why && !f.you), Y = YD(s), out = [];
  for (const S2 of BL.yardSeats(s)) {
    if (!S2.holder) continue; const H = F.find(f => f.ref === S2.holder); if (!H) continue;
    for (const ref of S2.cands) { if (ref === S2.holder) continue; const f = F.find(x => x.ref === ref); if (!f) continue;
      if (f.dead) { const cd = (f.cr && f.cr.claimT) || ((Y.dclaim || {})[f.name]) || 0; if (cd > s.turn) continue; if (f.r >= H.r + 4) out.push([S2, f, H]); continue; }
      const p = f.p; if (p.humbled || (p.claimT || 0) > s.turn) continue;
      if ((stubborn(p) || (p.legend && f.r > H.r)) && f.r >= H.r - 4) out.push([S2, f, H]); }
  }
  return out.length ? pick(s, out) : null;
}
function claimSeason(s) {
  const Y = YD(s); if (s.dead || s.turn - (Y.claimAt || -99) < 6 || !chance(s, 0.18)) return;
  if (s.queue.some(q => /^yard_/.test(q))) return;
  const c = claimant(s); if (!c) return;
  Y.claimAt = s.turn; s.queue.push(`yard_claim:${c[0].key.replace(/:/g, "~")}:${c[1].ref.replace(/:/g, "~")}`);
}
const Ev = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; Ev.push(o); };
const argS = s => ((s.evArg || [])[0] || "").replace(/~/g, ":"), argR = s => ((s.evArg || [])[1] || "").replace(/~/g, ":");
const cl = s => { const S2 = BL.yardSeat(s, argS(s)), F = BL.yardFighters(s); if (!S2 || !S2.holder) return null; const a = F.find(f => f.ref === argR(s)), h = F.find(f => f.ref === S2.holder); return a && h && !a.why && !h.why && a !== h ? { S2, a, h } : null; };
const outcome = b => b.err ? b.err : `${b.lines[b.lines.length - 1]} ${b.after.slice(0, 3).join(" ")}${b.char.length ? " " + b.char[0] : ""}`;
ev({ id: "yard_claim", valid: s => !!cl(s),
  title: s => { const c = cl(s); return c && c.a.dead ? "Something stirs in the ranks" : "A claim to a seat"; },
  text: s => { const c = cl(s); if (!c) return ""; const { S2, a, h } = c;
    return a.dead ? `${a.name} has stood a long time in the grey behind ${h.name}, and tonight it doesn't stand behind. It turns its empty face to you and waits. It wants to be ${S2.name}, and it means to take it from ${h.name}, if you let it. (The yard has ${first(a.name)} at ${BL.yardOdds(s, a.ref, h.ref)}%.)`
      : `${BL.voice(s, "yard_claim", [`${a.name} comes to you in private. ${cap1(heS(a.p))} thinks ${heS(a.p)} should be ${S2.name}, and asks the right to fight ${h.name} for it in the yard, blunted steel, before witnesses.`, `${a.name} has written it down, so as not to say it wrong, and then says it wrong. It comes to this: ${heS(a.p)} would make a better ${S2.name.replace(/^the /, "")} than ${h.name}, and would like to prove it in the yard, with blunted steel.`, `"It isn't that I don't like ${h.name}," says ${a.name}. "Everybody likes ${h.name}." You wait. ${cap1(heS(a.p))} wants to be ${S2.name}. ${cap1(heS(a.p))} wants to fight for it, in the yard, where people can see.`, `${h.name} held the door for ${a.name} this morning, and that was the last straw. ${a.name} asks to fight ${h.name} in the yard, blunted steel, to be ${S2.name}.`, `${a.name} has been practising behind the stables since the spring. You've all heard it. Now ${heS(a.p)}'s in front of you, asking to try for ${S2.name}, against ${h.name}, in the yard.`])} (The yard has ${first(a.name)} at ${BL.yardOdds(s, a.ref, h.ref)}%.)`; },
  choices: [
    { t: "Let them fight for it", hint: "The winner takes the seat. Wounds happen; nobody dies.", go(s) { const c = cl(s); if (!c) return ""; const b = BL.yardBout(s, c.a.ref, c.h.ref, { seat: c.S2.key, claim: 1 }); if (!b.err) YD(s).last = b; return outcome(b); } },
    { t: "Refuse", hint: s => { const c = cl(s); return c && !c.a.dead && stubborn(c.a.p) ? "Proud ones take it badly." : "The seat stays where it is."; },
      go(s) { const c = cl(s); if (!c) return ""; const a = c.a;
        if (a.dead) { if (a.cr) a.cr.claimT = s.turn + 8; else { const Y = YD(s); Y.dclaim = Y.dclaim || {}; Y.dclaim[a.name] = s.turn + 8; } return `${first(a.name)} bows its head and goes back into the grey. It will wait. The dead are good at waiting.`; }
        a.p.claimT = s.turn + 8; if (stubborn(a.p)) { a.p.bond = clamp((a.p.bond || 0) - 6, 0, 100); return `${a.name} says nothing, and that says enough. Bond −6.`; }
        return `${a.name} nods. ${cap1(heS(a.p))} asked, and you answered.`; } }
  ] });

/* ---------- v3.2.2: your heir asks to cross swords with you ---------- */
const him2 = k => k && k.sex === "f" ? "her" : "him";
const heirOk = s => { const k = BL.heir && BL.heir(s); if (!k || !k.alive || k.out || k.ward || !BL.kidAge) return null; const a = BL.kidAge(s, k); return a >= 15 && a <= 32 ? k : null; };
const kidRank = k => { let r = 0; C.SWORD_XP.forEach((x, i) => { if ((k.sword || 0) >= x) r = i; }); return r; };
function heirFighter(s, k) { return { ref: "heir", name: k.name, p: k, grp: "heir", dead: 0, r: 10 + 12 * kidRank(k) + ((k.traits || []).includes("strong") ? 3 : 0) + ((k.pot && k.pot.might || 10) - 10) * 0.6, hpM: 1, hitM: 1, takenM: 1, wc: "sword", arms: "a practice sword", build: k.build || "", rank: C.RANKS[kidRank(k)], post: "your heir", rec: { w: 0, l: 0, elo: 1000 } }; }
function heirSeason(s) {
  const Y = YD(s), k = heirOk(s); if (!k || s.dead || s.turn - (Y.heirAt || -99) < 12 || !chance(s, 0.08)) return;
  if (!((k.traits || []).some(x => x === "brave" || x === "strong" || x === "ambitious") || (k.hand && k.hand.yard >= 2) || kidRank(k) >= 2)) return;
  Y.heirAt = s.turn; s.queue.push("yard_heir");
}
ev({ id: "yard_heir", valid: s => !!heirOk(s) && !!s.hero, title: "Your heir in the yard",
  text: s => { const k = heirOk(s); return `${k.name} is waiting for you in the yard with two practice swords, and half the household has found a reason to be there. "${pick(s, ["Teach me something I don't know,", "I've been practising,", "They say you were the best of your day,"])}" ${heS(k)} says, and tosses you one.`; },
  choices: [
    { t: "Take up the sword", hint: "A bout, before the household. Win or lose, they'll talk of it.", go(s) { const k = heirOk(s); if (!k) return "";
      const F = BL.yardFighters(s), me = F.find(f => f.you), kid = heirFighter(s, k), R = core(me, kid, () => X.rnd(s), true), won = R.win === "a", fk = first(k.name), he2 = heS(k), dk = R.downs.b, dm = R.downs.a;
      k.love = clamp((k.love || 0) + 5, 0, 100); k.sword = (k.sword || 0) + (won ? 40 : 25);
      // told to you, about you (v3.2.2: the yard's narrator spoke of you by name)
      let t = won ? `${fk} comes at you hard and fast${R.ev.some(e => e.k === "first" && e.w === "b") ? `, and draws first blood` : ""}. ${dk ? `You put ${him2(k)} down${dk > 1 ? " twice" : ""}; ${he2} gets up${dk > 1 ? " both times" : ""}.` : `You give ground, then take it back.`} In the end ${he2} yields, breathing hard.`
        : `${fk} is faster than you remember. ${dm ? `You go down${dm > 1 ? " twice" : ""}${R.ev.some(e => e.k === "turn") ? ", come back," : ""} and` : "You"} hold on as long as you can, and then you can't. You yield.`;
      if (won) t += ` ${k.name} hands back the sword, grinning through a split lip, and asks for another lesson tomorrow.`;
      else { t += ` The household goes quiet, then roars. You laugh, and clasp ${k.name}'s arm: the lords will hear of this, and they'll take your heir seriously now.`; s.renown += 2; chron(s, `${k.name} beat you in the yard, before the household.`, true); }
      return t + ` ${k.name}'s love +5.`; } },
    { t: "Not today", hint: "They wanted this. It stings a little.", go(s) { const k = heirOk(s); if (!k) return ""; k.love = clamp((k.love || 0) - 3, 0, 100); return `${k.name} shrugs, and practises alone. Love −3.`; } }
  ] });
const _rsY = BL.realmSeason;
BL.realmSeason = function (s) { if (_rsY) _rsY.apply(this, arguments); try { claimSeason(s); heirSeason(s); } catch (e) { /* never breaks a season */ } };

/* ---------- a tourney of your own ---------- */
BL.yardTourneyWhy = (s, refs) => {
  const Y = YD(s); if (Y.tY === s.year) return "One tourney a year: the yard needs mending.";
  const ok = (refs || []).filter(r => { const f = byRef(s, r); return f && !f.why; });
  return ok.length < 3 ? "Pick at least three who can fight." : ok.length > 16 ? "Sixteen at most." : BL.yardMix(s, refs);
};
BL.yardTourney = function (s, refs, o) {
  o = o || {}; const why = BL.yardTourneyWhy(s, refs); if (why) return { err: why };
  if (o.seat) { const S2 = BL.yardSeat(s, o.seat); if (!S2 || !refs.every(r => S2.cands.includes(r))) return { err: "Only those who could hold that seat can enter." }; }
  if (refs.includes("you")) return { err: "You preside over your tourney; you don't ride in it." };
  const Y = YD(s), F = BL.yardFighters(s);
  let field = refs.map(r => F.find(f => f.ref === r)).filter(f => f && !f.why);
  field.sort((a, b) => (b.rec.elo - a.rec.elo) || (b.r - a.r));
  let size = 2; while (size < field.length) size *= 2;
  // seeds: 1 v last, 2 v second-last...; the top seeds get the byes
  const order = [0, 1]; while (order.length < size) { const n = order.length * 2, nx = []; for (const i of order) nx.push(i, n - 1 - i); order.splice(0, order.length, ...nx); }
  let slots = order.map(i => field[i] || null);
  const rounds = [], gone = new Set();
  while (slots.length > 1) {
    const ms = [], next = [];
    for (let i = 0; i < slots.length; i += 2) {
      const a = slots[i], b = slots[i + 1];
      if (!a || !b || gone.has(a && a.ref) || gone.has(b && b.ref)) {
        const by = [a, b].find(x => x && !gone.has(x.ref)) || null; next.push(by);
        if (a && b) ms.push({ a: a.name, b: b.name, walk: by ? by.name : null, why: "withdrew, wounded" });
        continue;
      }
      const bt = BL.yardBout(s, a.ref, b.ref, { tourney: 1 });
      if (bt.err) { next.push(a); continue; }
      const W = bt.win === "a" ? a : b, L = bt.win === "a" ? b : a;
      if (L.p && BL.hurt(s, L.p)) gone.add(L.ref); if (W.p && BL.hurt(s, W.p)) gone.add(W.ref);
      ms.push({ a: a.name, b: b.name, win: bt.win, ex: bt.ex, bt: { lines: bt.lines.slice(-4), char: bt.char, after: bt.after, a: bt.a, b: bt.b } });
      next.push(W);
    }
    rounds.push(ms); slots = next;
  }
  const champ = slots[0]; Y.tY = s.year;
  for (const f of field) { const r = Y.rec[f.name]; if (r) r.t = s.turn; }
  if (champ) { const r = Y.rec[champ.name] || (Y.rec[champ.name] = { w: 0, l: 0, elo: 1000, champ: 0, tags: {} }); r.champ = (r.champ || 0) + 1;
    s.renown += 2; chron(s, `${champ.name} won your ${field.every(f => f.dead) ? "tourney down in the Hollow" : "yard tourney"}, against ${field.length - 1} others.`);
    const H = (BL.household(s) || []).find(h => h.ref === champ.ref); if (H) H.p[H.key] = clamp((H.p[H.key] || 0) + 3, 0, 100); }
  let seatT = null;
  if (o.seat && champ) { const cur = BL.yardSeat(s, o.seat), holder = cur && cur.holder; seatT = holder === champ.ref ? `${champ.name} keeps the seat: still ${seatName(s, o.seat)}.` : (giveSeat(s, o.seat, champ.ref), `${champ.name} is ${seatName(s, o.seat)} now.`);
    if (holder !== champ.ref) chron(s, `${champ.name} won the seat of ${seatName(s, o.seat)} in a tourney.`, true); }
  Y.tour = { year: s.year, n: field.length, rounds, ...(field.every(f => f.dead) ? { dead: 1 } : {}), champ: champ ? champ.name : null, champRef: champ ? champ.ref : null, seat: o.seat ? seatName(s, o.seat) : null, seatT };
  return Y.tour;
};
const ROUND_NAMES = n => n === 1 ? "The final" : n === 2 ? "Semi-finals" : n === 4 ? "Quarter-finals" : `Round of ${n * 2}`;
BL.yardRoundName = (T, i) => ROUND_NAMES(T.rounds[i].length || 1);

/* ---------- the ladder ---------- */
BL.yardLadder = function (s) {
  const F = BL.yardFighters(s), G = { pillar: [], captain: [], dead: [] };
  for (const f of F) if (G[f.grp]) G[f.grp].push(f);
  for (const k in G) G[k].sort((a, b) => ((b.rec.w + b.rec.l ? 1 : 0) - (a.rec.w + a.rec.l ? 1 : 0)) || (b.rec.elo - a.rec.elo) || (b.r - a.r));
  return G;
};
BL.yardRivals = (s, name) => Object.entries(YD(s).riv).filter(([k, n]) => n >= 3 && k.split("|").includes(name)).map(([k]) => k.split("|").find(x => x !== name));
BL.yardTagText = rc => { const T = (rc && rc.tags) || {}, L = { fair: "fights fair", foul: "strikes after the yield", grit: "won't yield", wise: "knows when it's lost", sore: "a sore loser", gracious: "loses well", clever: "wins with wits", cool: "stays cool when losing", cruel: "cruel in victory" };
  return Object.entries(T).filter(([k, n]) => n >= 1 && L[k]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => L[k]); };

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
