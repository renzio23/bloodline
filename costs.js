/* Bloodline v2.6.0 (Renzio, 18 Dec: "dying is still rare; the captain, blade or kinsman getting taken is ok"):
   a lost fight that can't kill you (any fight you weren't warned about, v2.5.1) costs you something real instead.
   One of, by what fits: a captain falls covering your retreat; your blade is taken (plain steel drops a grade;
   a starfall blade is carried off, and you buy it back or hunt the thief); a kinsman (a child or your spouse) is
   taken (ransom, ride out, or leave them, and they come home a year later, changed toward you); or, if nothing fits,
   gold and renown. Threat fights (the warned ones) keep their own stakes; trials, the pits and fights over a taken
   blade or kinsman cost nothing more.
   State: s.loss = { blade: { b, by, key, at } | null, kin: { kind, id, name, by, key, back } | null, n }. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { clamp, fmt, cap, chance, wpick, pick } = X;
root.BLCO = 1;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const GS = [1, 2, 5, 14, 25, 70, 180];
const g = (s, n) => Math.max(1, Math.round(n * GS[Math.max(0, Math.min(6, s.title))]));
const L = s => s.loss || (s.loss = { blade: null, kin: null, n: 0 });
const he = p => p && p.sex === "f" ? "she" : "he", him = p => p && p.sex === "f" ? "her" : "him";
const foeName = f => f.foe.name.replace(/^an? /, "the ");

// what could be lost: [kind, weight]
// v5.7.0: an eel can't hold a man to ransom. Beasts and the unburied kill and break; only people take and bargain
const mindless = f => !!f && (!!C.CREATURES[f.foe.key] || /^(skeleton|wight|crawler|ghast|guardian|wildalpha|boar|hollow|barrowking|gloamcaptain|firstknight|thane|sov_)/.test(f.foe.key || ""));
function options(s, f) {
  const o = [], beast = mindless(f);
  if ((s.companies || []).some(c => c.captain && !c.band && c.men > 0 && !c.captain.held)) o.push(["captain", 35]);
  if (!beast && s.hero.blade && s.crown && s.crown.blades && s.crown.blades[s.hero.blade] && !L(s).blade) o.push(["blade", 30]);
  else if (s.hero.weapon > 0 && !(beast && s.hero.blade)) o.push(["steel", 20]);
  if (!beast && !L(s).kin && (kinPick(s))) o.push(["kin", 20]);
  o.push(["purse", 15]);
  return o;
}
function kinPick(s) {
  const K = ((s.dyn && s.dyn.kids) || []).filter(k => k.alive && !k.held && !k.taken && !k.out && BL.kidAge(s, k) >= 3);
  const p = BL.spouse && BL.spouse(s);
  const all = K.map(k => ({ kind: "kid", p: k })).concat(p && !p.held && !p.taken && !p.dead ? [{ kind: "spouse", p }] : []);
  return all.length ? pick(s, all) : null;
}
BL.lossCost = function (s, f) {
  const k = wpick(s, options(s, f)), by = foeName(f), key = f.foe.key; L(s).n++;
  if (k === "captain") {
    const c = pick(s, s.companies.filter(c => c.captain && !c.band && c.men > 0 && !c.captain.held)), p = c.captain;
    c.captain = null; c.raise = 1; c.vacant = 1;
    X.chron(s, `${p.name} fell covering ${BL.heroName(s)}'s retreat from ${by}.`, true);
    if (BL.officerFell) BL.officerFell(s, c, p, `the fight with ${by}`);   // v5.7.0: the gap a captain leaves (v5.3.0), whichever way they went
    return `${p.name}${f.ctx.kind === "hunt" && !f.ctx.witnesses ? " had followed you out, against orders. He".replace("He", cap(he(p))) : ""} stood over you while you got up, and didn't get up again. ${cap(he(p))} bought your life with ${p.sex === "f" ? "hers" : "his"}.`;
  }
  if (k === "blade") {
    const b = s.hero.blade; s.crown.blades[b].at = "taken"; s.hero.blade = null;
    L(s).blade = { b, by, key, at: s.turn, sc: Math.max(1, f.foe.max / Math.max(1, (C.FOES[key] || C.CREATURES[key] || { hp: f.foe.max }).hp)) };
    X.chron(s, `${BL.bladeName ? BL.bladeName(b) : C.BLADES[b].name} was taken from ${BL.heroName(s)} by ${by}.`, true);
    s.queue.push("loss_blade");
    return `When you come to, ${BL.bladeName ? BL.bladeName(b) : C.BLADES[b].name} is gone. ${cap(by)} took it.`;
  }
  if (k === "steel") {   // v7.7.1: a sword with a name goes by it, and the one you're left with hasn't got one
    const nm = BL.heroSword ? BL.heroSword(s) : ""; s.hero.weapon = Math.max(0, s.hero.weapon - 1); delete s.hero.swordName;
    const t = mindless(f) ? `${nm || "Your sword"} broke on ${by}.` : `${cap(by)} took ${nm || "your sword"} as a trophy.`; if (nm) X.chron(s, t, true); return `${t} You'll fight with worse steel until you buy better.`; }
  if (k === "kin") {
    const q = kinPick(s); if (!q) return lossPurse(s);
    q.p.taken = 1; L(s).kin = { kind: q.kind, id: q.kind === "kid" ? q.p.id : 0, name: q.p.name, by, key, sc: f.foe.max / Math.max(1, (C.FOES[key] || C.CREATURES[key] || { hp: f.foe.max }).hp) };
    X.chron(s, `${q.p.name} was taken by ${by}.`, true);
    s.queue.push("loss_kin");
    return `${cap(by)} knows who you are now, and where you live. ${q.p.name} is gone.`;
  }
  return lossPurse(s);
};
function lossPurse(s) { const gld = Math.round(s.gold * 0.1), rn = Math.round((s.renown || 0) * 0.04); s.gold -= gld; s.renown -= rn; return `Word gets round that you were beaten. ${gld ? `${fmt(gld)} gold gone to the surgeons and the silence` : "Nothing to pay with"}, renown −${rn}.`; }
const whoKin = s => { const K = L(s).kin; if (!K) return null; return K.kind === "kid" ? BL.kidById(s, K.id) : BL.spouse && BL.spouse(s); };
function kinHome(s, how) {
  const K = L(s).kin, p = whoKin(s); L(s).kin = null; if (!p) return "";
  p.taken = 0; if (how === "left") { if (K.kind === "kid") p.love = clamp((p.love || 60) - 20, 0, 100); else p.bond = clamp((p.bond || 50) - 20, 0, 100); }
  X.chron(s, `${p.name} came home${how === "left" ? ", and doesn't look at you the same way" : ""}.`);
  return `${p.name} is home.`;
}
function bladeHome(s) { const B = L(s).blade; L(s).blade = null; if (!B || !s.crown.blades[B.b]) return ""; s.crown.blades[B.b].at = "you"; if (!s.hero.blade) s.hero.blade = B.b; X.chron(s, `${BL.bladeName ? BL.bladeName(B.b) : C.BLADES[B.b].name} came back to ${BL.heroName(s)}.`); return `${BL.bladeName ? BL.bladeName(B.b) : C.BLADES[B.b].name} is yours again.`; }
BL.lossState = s => L(s);

ev({ id: "loss_blade", valid: s => !!L(s).blade, title: "Your blade is gone",
  text: s => { const B = L(s).blade; return `${cap(B.by)} has ${BL.bladeName ? BL.bladeName(B.b) : C.BLADES[B.b].name}, and is already letting it be known what it would cost to buy back.`; },
  choices: [
    { t: "Buy it back", hint: s => `${fmt(g(s, 25))} gold.`, req: s => s.gold < g(s, 25) ? "Not enough gold." : null, go(s) { s.gold -= g(s, 25); return bladeHome(s); } },
    { t: "Hunt them down", hint: "A fight for it. Lose, and it's gone for good.", go(s, h) { const B = L(s).blade; h.fight(s, B.key, B.sc || 1, `You find ${B.by}, with your blade on their hip.`, "loss_blade", { noCost: 1 }); return "You ride out."; } },
    { t: "Let it go", hint: "It's gone. Another hand will carry it.", go(s) { const B = L(s).blade; L(s).blade = null; if (s.crown.blades[B.b]) s.crown.blades[B.b].at = "nowhere"; return "You let it go. Somewhere, someone else is learning what it can do."; } }],
  after(s, h, r) { if (r === "won") return bladeHome(s); const B = L(s).blade; if (B) { L(s).blade = null; if (s.crown.blades[B.b]) s.crown.blades[B.b].at = "nowhere"; } return "They get away with it. You won't see that blade again."; } });
ev({ id: "loss_kin", valid: s => !!L(s).kin && !!whoKin(s), title: s => `${L(s).kin.name} is taken`,
  text: s => { const K = L(s).kin; return `${cap(K.by)} sends a scrap of ${K.name}'s clothes and a price.`; },
  choices: [
    { t: "Pay the ransom", hint: s => `${fmt(g(s, 20))} gold.`, req: s => s.gold < g(s, 20) ? "Not enough gold." : null, go(s) { s.gold -= g(s, 20); return kinHome(s, "paid"); } },
    { t: "Ride out to free them", hint: "A fight. Lose, and they come home in their own time, angry.", go(s, h) { const K = L(s).kin; h.fight(s, K.key, K.sc || 1, `You find where ${K.by} is keeping ${K.name}.`, "loss_kin", { noCost: 1 }); return "You ride at night."; } },
    { t: "Leave them", hint: "They come home in a year. They'll remember you didn't come.", go(s) { L(s).kin.back = s.turn + 4; return "You don't go. It's the hardest thing you've done."; } }],
  after(s, h, r) { if (r === "won") return `${kinHome(s, "freed")} You carried them out yourself.`; L(s).kin.back = s.turn + 4; return "You couldn't reach them. They'll be let go in time, when they're worth less to keep."; } });

// a kinsman left behind comes home in a year
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs.apply(this, arguments); const K = s.loss && s.loss.kin; if (K && K.back && s.turn >= K.back && !s.dead) { const t = kinHome(s, "left"); if (t) X.say(s, t); } };

// a fight nobody means to die of: the lists (v7.7.1) and a duel with a legend, "to the yield, not the death" (v7.7.2). Losing it is all you lose
BL.toTheYield = f => { const d = f && f.ctx && f.ctx.data; return !!d && (!!d.leg || /^ty_/.test(d.ev || "")); };
// hook: a spared loss pays here (threat.js marks f.ctx.spared)
const _fi = BL.fight;
BL.fight = function (s, move, arg) {
  const f = s.pending, r = _fi.apply(this, arguments);
  if (f && f.type === "fight" && f.over === "lost" && f.ctx.spared && !f.ctx.costed && !s.dead && !f.ctx.trial && !(f.ctx.data && f.ctx.data.noCost) && !BL.toTheYield(f)) { f.ctx.costed = 1; const t = BL.lossCost(s, f); f.log.push(t); X.say(s, t); }   // v5.7.0: on the result page and in the season's report too
  return r;
};

if (typeof module !== "undefined" && module.exports) module.exports = BL;   // v2.7.3
})(typeof window !== "undefined" ? window : globalThis);
