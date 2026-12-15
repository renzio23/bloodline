// v1.8.12 (Renzio: "more things I can raise for my army, different classes, not just skeletons, ghouls and knights"):
// new kinds of dead. They live in the Hollow as bound dead, beside your raised beasts (s.hollow.creatures), so every
// summon, battle, loss and the Hollow's room already count them. Companies are bound from a field of dead; a wight from
// a champion; a revenant is one of your own fallen.
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt, gain, say, sys, chron, cap } = X;
root.BLLGN = 1;

Object.assign(C.CREATURES, {
  bonearchers: { name: "Bone archers", wild: 1, dead: 1, dom: 30, power: 34, rank: 1, units: "40 bone archers",
    desc: "Forty dead bowmen. They never lose their nerve and never run out of arrows: stronger for the room they take than skeletons." },
  graveriders: { name: "Grave riders", wild: 1, dead: 1, dom: 32, power: 40, rank: 2, units: "30 grave riders",
    desc: "Thirty dead horsemen on horses of bone. When you win, they ride down the fleeing: a fifth more dead on the field to raise." },
  wight: { name: "Wight", wild: 1, dead: 1, dom: 8, power: 6, rank: 2,
    desc: "A fallen champion bound whole, mind and all. It drives the lesser dead: each wight that goes out makes your skeletons and ghouls fight 12% harder (three at most)." },
  bonegiant: { name: "Bone giant", wild: 1, dead: 1, dom: 60, power: 70, rank: 3,
    desc: "Three hundred dead stitched into one thing as tall as a keep's wall. While it waits in your Hollow, walls you storm count one step lower." },
  revenant: { name: "Revenant", wild: 1, dead: 1, dom: 12, power: 14, rank: 2,
    desc: "One of your own fallen, raised with their name and their sword. Loyal past death. The living who knew them will know." }
});
Object.assign(C.SUMMON_MANA, { bonearchers: 6, graveriders: 7, wight: 3, bonegiant: 14, revenant: 4 });
// binding a company from a field of dead: bodies, mana, the art's rank (D = 1, C = 2, B = 3)
C.BIND = {
  bonearchers: { bodies: 40, mana: 14, rank: 1, xp: 40, one: "a company of bone archers" },
  graveriders: { bodies: 30, mana: 18, rank: 2, xp: 50, one: "a company of grave riders" },
  bonegiant: { bodies: 300, mana: 45, rank: 3, xp: 120, one: "a bone giant" }
};
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const GIANTS = ["the Gatebreaker", "Old Marrowhill", "the Ossuary", "the Long Grave", "Boneyard Tom", "the Kneeling Tower"];
BL.isDead = c => !!(c && C.CREATURES[c.key] && C.CREATURES[c.key].dead);
BL.crePow = c => c ? (c.pw || C.CREATURES[c.key].power) : 0;
const H = s => s.hollow;
function uniq(s, base) { const have = new Set(H(s).creatures.map(c => c.name)); let n = base, i = 2; while (have.has(n)) n = `${base} ${ROMAN[i - 1] || i}`, i++; return n; }
function nameFor(s, kind) {
  const L = H(s); L.lgN = L.lgN || {}; const n = L.lgN[kind] = (L.lgN[kind] || 0) + 1;
  if (kind === "bonegiant") return uniq(s, cap(GIANTS[(n - 1) % GIANTS.length]));
  return uniq(s, `${C.CREATURES[kind].name} ${ROMAN[(n - 1) % ROMAN.length]}`);
}

/* ---------- power: revenants carry their own strength; wights drive the lesser dead ---------- */
const _sp = BL.summonPower;
BL.summonPower = function (s, sel) {
  let p = _sp(s, sel); const cre = (sel && sel.creatures || []).map(i => H(s).creatures[i]).filter(Boolean);
  for (const c of cre) if (c.pw) p += c.pw - C.CREATURES[c.key].power;
  const w = Math.min(3, cre.filter(c => c.key === "wight").length);
  if (w) p += ((sel.skeleton || 0) * C.HOLLOW.skeleton.power + (sel.ghoul || 0) * C.HOLLOW.ghoul.power) * 0.12 * w;
  return p;
};
const _hp = BL.hollowPower;
BL.hollowPower = function (s) {
  let p = _hp(s); for (const c of H(s).creatures) if (c.pw) p += c.pw - C.CREATURES[c.key].power;
  const w = Math.min(3, H(s).creatures.filter(c => c.key === "wight").length);
  if (w) p += ((H(s).skeleton || 0) * C.HOLLOW.skeleton.power + (H(s).ghoul || 0) * C.HOLLOW.ghoul.power) * 0.12 * w;
  return p;
};

/* ---------- binding from a field of dead ---------- */
BL.bindInfo = function (s) {
  const p = s.pending; if (!p || p.type !== "raise") return [];
  const r = BL.artRank(s), room = BL.dominion(s) - BL.hollowUsed(s), out = [];
  for (const k in C.BIND) { const B = C.BIND[k], D = C.CREATURES[k]; if (r < B.rank) continue;
    const why = p.bodies < B.bodies ? `Needs ${B.bodies} dead on the field.` : room < D.dom ? `Needs ${D.dom} room in the Hollow.` : s.hero.mana < B.mana ? `Needs ${B.mana} mana.` : null;
    out.push({ k, name: D.name, one: B.one, bodies: B.bodies, mana: B.mana, dom: D.dom, why, desc: D.desc }); }
  if (r >= 2 && p.champions && p.champions.length) { const D = C.CREATURES.wight;
    out.push({ k: "wight", name: "Wight", one: "a wight", champ: p.champions[0], mana: 6, dom: D.dom, why: room < D.dom ? `Needs ${D.dom} room in the Hollow.` : s.hero.mana < 6 ? "Needs 6 mana." : null, desc: D.desc }); }
  return out;
};
BL.bindDead = function (s, kind) {
  const p = s.pending; if (!p || p.type !== "raise") return "";
  const o = BL.bindInfo(s).find(x => x.k === kind); if (!o || o.why) return o ? o.why : "";
  let nm;
  if (kind === "wight") { const ch = p.champions.shift(); BL.syncDK(s); nm = uniq(s, `${/^(an?|the) /.test(ch) ? BL.champName(s, "knight") : ch} the Wight`); s.hero.mana -= o.mana; X.addNecro(s, 35); }
  else { const B = C.BIND[kind]; p.bodies -= B.bodies; p.arm = Math.min(p.arm || 0, p.bodies); s.hero.mana -= B.mana; X.addNecro(s, B.xp); nm = nameFor(s, kind); }
  H(s).creatures.push({ key: kind, name: nm });
  sys(s, `[SYSTEM] Bound ${kind === "wight" ? nm : `${o.one}: ${nm}`}.`); chron(s, `Bound ${kind === "wight" ? nm : `${o.one}, ${nm},`} into the Hollow.`, kind === "bonegiant" || kind === "wight");
  if (p.witnesses) say(s, `It took most of the night. ${gain(s, { suspicion: kind === "bonegiant" ? 8 : 3 })}.`);
  if (!p.bodies && !(p.champions || []).length) { X.pop(s); X.settle(s); }
  return nm;
};

/* ---------- grave riders ride down the fleeing ---------- */
const _bc = BL.battleContinue;
BL.battleContinue = function (s) {
  const b = s.pending;
  if (b && b.type === "battle" && b.pendingRaise && !b.ridersRan && b.summonSel && (b.summonSel.creatures || []).some(i => H(s).creatures[i] && H(s).creatures[i].key === "graveriders")) {
    b.ridersRan = 1; const n = Math.round(b.pendingRaise.bodies * 0.2); if (n > 0) { b.pendingRaise.bodies += n; say(s, `Your grave riders ran down the fleeing: ${fmt(n)} more dead on the field.`); } }
  return _bc.apply(this, arguments);
};

/* ---------- a bone giant tears down gates ---------- */
BL.hasGiant = s => !!(s.hollow && s.origin && s.hollow.creatures.some(c => c.key === "bonegiant"));
const _sm = BL.stormMult;
BL.stormMult = function (s, id) {
  const m = _sm ? _sm(s, id) : 1; if (!BL.hasGiant(s)) return m;
  const w = BL.wallsOf(s, id); if (w <= 0) return m;
  return m * C.WALLS[w - 1].storm / C.WALLS[w].storm;
};

/* ---------- revenants: your own fallen ---------- */
// who fell: captains in battle (army.js says it), Pillars (court.js), and the season's report is how we know
const _cab = BL.captainsAfterBattle;
BL.captainsAfterBattle = function (s, b) {
  const before = s.companies.filter(c => c.captain).map(c => ({ k: c.captain, co: c.name }));
  const r = _cab.apply(this, arguments);
  for (const x of before) if (!s.companies.some(c => c.captain === x.k) && (s.report || []).some(l => typeof l === "string" && l.indexOf(`${x.k.name}, captain of`) === 0 && / fell /.test(l))) fallen(s, x.k, `captain of ${x.co}`);
  return r;
};
const _wf = BL.wallFall;
if (_wf) BL.wallFall = function (s, w, where) { const r = _wf.apply(this, arguments); fallen(s, w, "of the Pillars"); return r; };
function fallen(s, p, post) {
  if (!s.origin || BL.artRank(s) < 2 || !p || !p.name) return;
  const L = s.legion || (s.legion = { fallen: [] }); if (L.fallen.some(f => f.name === p.name)) return;
  L.fallen.push({ name: p.name, sex: p.sex, sword: p.sword || 0, post, t: s.turn, bond: Math.round(p.bond || 0) }); if (L.fallen.length > 4) L.fallen.shift();
  if (!s.queue.some(q => /^lg_revenant/.test(q))) s.queue.push("lg_revenant:" + (L.fallen.length - 1));
}
BL.revenantPow = sword => 14 + 7 * (sword || 0);

/* ---------- events ---------- */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const F = s => s.legion && s.legion.fallen[+((s.evArg || [])[0])];
ev({ id: "lg_revenant", valid: s => !!(F(s) && s.origin && BL.artRank(s) >= 2), title: s => `${F(s).name}, cold`,
  text: s => { const f = F(s), he = f.sex === "f" ? "she" : "he"; return `They laid ${f.name}, ${f.post}, out in the cold tent. You knew ${f.sex === "f" ? "her" : "him"}. The Hollow knows ${f.sex === "f" ? "her" : "him"} too: you can feel ${f.sex === "f" ? "her" : "his"} soul still close, not yet gone where souls go. You could bring ${f.sex === "f" ? "her" : "him"} back. Not as ${he} was: but with ${f.sex === "f" ? "her" : "his"} name, and ${f.sex === "f" ? "her" : "his"} sword (${C.RANKS[f.sword || 0]}).`; },
  choices: s => [
    { t: `Raise ${F(s).name.replace(/^(Ser|Dame) /, "").split(" ")[0]}`, hint: `25 mana, ${C.CREATURES.revenant.dom} room. A revenant, strength ${BL.revenantPow(F(s).sword)}. The living who knew them will know.`,
      req: s2 => s2.hero.mana < 25 ? "Needs 25 mana." : BL.dominion(s2) - BL.hollowUsed(s2) < C.CREATURES.revenant.dom ? `Needs ${C.CREATURES.revenant.dom} room in the Hollow.` : null,
      go(s2, h) { const f = F(s2); s2.hero.mana -= 25; H(s2).creatures.push({ key: "revenant", name: f.name, pw: BL.revenantPow(f.sword), sex: f.sex, sword: f.sword, was: f.post });
        s2.legion.fallen = s2.legion.fallen.filter(x => x !== f); X.addNecro(s2, 50); chron(s2, `Raised ${f.name} as a revenant.`, true);
        if (BL.judgeChoice) BL.judgeChoice(s2, "cruel");
        return `${f.name} opens eyes that are no colour at all, and stands, and waits for your order. ${s2.crown && s2.crown.revealed ? "" : `${h.gain(s2, { suspicion: 6 })}. `}Those who knew ${f.sex === "f" ? "her" : "him"} keep their distance.`; } },
    { t: "Let them rest", go(s2) { const f = F(s2); s2.legion.fallen = s2.legion.fallen.filter(x => x !== f); if (BL.judgeChoice) BL.judgeChoice(s2, "mercy"); return `You let ${f.name} go where the dead go. It's harder than you'd thought.`; } }
  ] });
BL._evmap = null;
if (typeof module !== "undefined") { module.exports = BL; if (!root.BLSV) require("./sovereigns.js"); }
})(typeof window !== "undefined" ? window : globalThis);
