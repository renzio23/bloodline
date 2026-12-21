/* v3.4.0 (Renzio, 21 Dec 2026): "should the King take notice when my empire gets too big?" The King's Eye.
   One number, the King's unease (0-100), that follows how dangerous you look from Kingsreach:
     - your strength against the crown's (the main part: nothing under half of his, steep past four-fifths),
     - keeps and province seats you hold, infamy, whispers of the dark,
     - heat from what you do: wars you start on great houses, houses you break or make an example of, defying the King's peace,
       refusing his demands. Heat cools by a tenth a season, so a quiet stretch calms him.
   It's softened by the crown's good opinion of you (gifts to Kingsreach, obeying him) and a royal marriage.
   Tiers: Calm < 25 <= Watchful < 45 <= Wary < 70 <= Alarmed < 90 <= Summoning.
   Rules: a new lord is left alone for two years; a weak King (dying, or at war) lets the meter run but can't act on it;
   once you're King, there is no Eye (rule.js has your own great houses).
   Built in steps: v3.4.0 the meter, the why, the envoy, a gift to Kingsreach. v3.4.1 demands. v3.4.2 his schemes.
   v3.4.3 the summons and the royal host.
   State: s.keye = { v, heat, tier, env, gift, dem, refused, met, log: [[turn, text, n]] }. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const { chance, clamp, fmt, chron, say } = X;
root.BLKEYE = 1;
const ev = o => { o.manual = 1; E.push(o); };
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const HD = id => C.HOLDINGS[id];

C.KEYE_TIERS = [
  { at: 0, k: "calm", name: "Calm", d: "Kingsreach hardly thinks of you." },
  { at: 25, k: "watch", name: "Watchful", d: "The King has asked who you are. His envoys will come and count your spears." },
  { at: 45, k: "wary", name: "Wary", d: "The King makes demands of you, one a year at most. Meet them and he eases; refuse and he won't forget." },
  { at: 70, k: "alarm", name: "Alarmed", d: "The King works against you without open war: your rivals find friends at court." },
  { at: 90, k: "summon", name: "Summoning", d: "Refuse him twice at this pitch and he summons you to Kingsreach to answer for yourself." }
];
const KE = s => s.keye || (s.keye = { v: 0, heat: 0, tier: 0, env: -99, gift: -99, dem: -99, refused: 0, met: 0, log: [] });
const lordAt = s => s.flags && s.flags.lordAt != null ? s.flags.lordAt : -99;
// is there a King who can see you, and are you someone he'd look at?
BL.keyeOn = s => !!(s.realm && s.title >= 4 && s.title < 6 && BL.kingPower && BL.kingPower(s) && !(s.crown && s.crown.house === "you"));
BL.keyeTier = s => { const v = KE(s).v; let t = 0; C.KEYE_TIERS.forEach((x, i) => { if (v >= x.at) t = i; }); return t; };
// heat: something you did that Kingsreach heard about
BL.keyeHeat = function (s, n, why) {
  if (!BL.keyeOn(s)) return; const K = KE(s);
  K.heat = clamp(K.heat + n, 0, 60); K.log.unshift([s.turn, why, n]); if (K.log.length > 8) K.log.pop();
};
// what the King sees, part by part (each [label, points]); the sum is where the meter heads
BL.keyeParts = function (s) {
  const k = BL.kingPower(s); if (!k) return [];
  const out = [], K = KE(s), add = (t, n, keep) => { n = Math.round(n); if (n || keep) out.push([t, n]); };
  const r = BL.yourStrength(s) / Math.max(1, k.str);
  add(`Your strength: ${Math.round(r * 100)}% of the crown's`, r <= 0.5 ? 0 : r <= 0.8 ? (r - 0.5) * 100 : r <= 1.2 ? 30 + (r - 0.8) * 100 : 70, 1);   // always shown: under half his, it adds nothing
  const mine = BL.houseHoldings(s, "you"), seats = mine.filter(id => HD(id) && HD(id).seat).length;
  add(`${mine.length} keeps in your hands`, Math.min(12, Math.max(0, mine.length - 5)));
  add(`${seats} province seat${seats === 1 ? "" : "s"}`, Math.min(15, seats * 5));
  add("Your infamy", Math.min(10, (s.infamy || 0) / 4));
  if ((s.suspicion || 0) >= 40) add("Whispers of the dark arts", Math.min(15, (s.suspicion - 40) / 3));
  add("What you've done lately", K.heat);
  const W = s.realm.houses[k.h], op = W ? W.op : 0;
  add(op >= 0 ? "The crown thinks well of you" : "The crown thinks ill of you", -op / 5);
  if (BL.royalMatch && BL.royalMatch(s)) add("You married into the royal house", -15);
  return out;
};
BL.keyeTarget = s => clamp(BL.keyeParts(s).reduce((a, p) => a + p[1], 0), 0, 100);

// each season: the meter drifts a quarter of the way to where the King's mind is heading; heat cools
function keyeSeason(s) {
  if (!BL.keyeOn(s)) return; const K = KE(s);
  K.heat = Math.max(0, K.heat * 0.9 - 0.2);
  const T = BL.keyeTarget(s); K.v = clamp(K.v + (T - K.v) * 0.25, 0, 100);
  const t = BL.keyeTier(s), was = K.tier; K.tier = t;
  if (s.turn - lordAt(s) < 8) return;   // a new lord is left alone at first
  if (BL.kingPower(s).weak) return;     // a dying King, or one at war, can only watch
  if (t > was && t >= 1) say(s, `Word from Kingsreach: the King's eye on you is now ${C.KEYE_TIERS[t].name.toLowerCase()}.`);
  if (t >= 1 && s.turn - K.env >= 16 && !s.queue.some(q => /^keye_/.test(q)) && chance(s, 0.35)) { K.env = s.turn; s.queue.push("keye_envoy"); }
  if (BL.keyeAct) BL.keyeAct(s, t);   // v3.4.1+: demands, schemes, the summons
}
const _rs = BL.realmSeason; BL.realmSeason = function (s) { if (_rs) _rs.apply(this, arguments); if (!s.dead) keyeSeason(s); };

// the heat: hooks into what you do
const _odw = BL.onDeclareWar; BL.onDeclareWar = function (s, h) { if (_odw) _odw.apply(this, arguments); if (C.HOUSES[h]) BL.keyeHeat(s, h === (BL.kingPower(s) || {}).h ? 25 : 6, `You went to war with House ${HN(h)}`); };
// v3.4.0: things rule.js and siege.js record; read once each season so they don't have to know about the Eye
const _rs2 = BL.realmSeason; BL.realmSeason = function (s) {
  if (_rs2) _rs2.apply(this, arguments);
  const K = s.keye; if (!K || !BL.keyeOn(s)) return;
  if (s.rule && s.rule.st) { const n = s.rule.st; K.seenEx = K.seenEx == null ? n.examples : K.seenEx; K.seenBr = K.seenBr == null ? n.broken : K.seenBr;
    if (n.examples > K.seenEx) BL.keyeHeat(s, 12, "You made an example of a house"); if (n.broken > K.seenBr) BL.keyeHeat(s, 8, "You broke a great house");
    K.seenEx = n.examples; K.seenBr = n.broken; }
  if (s.kpDefied != null && s.kpDefied !== K.seenDef) { if (K.seenDef !== undefined) BL.keyeHeat(s, 15, "You defied the King's peace"); K.seenDef = s.kpDefied; }
};

/* ================= v3.4.1: demands (Wary and up) =================
   At most one a year. What he asks fits what worries him: tribute; a child of yours to foster at court (the fostering you
   know: in his power while there); men for the royal host (a fifth of your own keeps' levies, which grow back); a keep you
   took from a great house in the last four years; or a legend among your Pillars for his Crownguard. Meet it and he eases
   (the crown +10, heat -8). Refuse and he won't forget (the crown -15, heat +12, your sworn lords cool a little); twice
   refused at the Summoning pitch brings the summons (v3.4.3). Instead of most demands you can pay half again the tribute. */
const keyeTaken = s => (KE(s).taken || []).filter(x => s.turn - x[2] <= 16 && s.realm.hold[x[0]] && s.realm.hold[x[0]].liege === "you" && C.HOUSES[x[1]] && x[0] !== (BL.seatOf ? BL.seatOf(s) : null));
BL.keyeTribute = s => Math.round(clamp((s.gold || 0) * 0.25, 300, 4000));
function demandOpts(s) {
  const k = BL.kingPower(s), out = [["tribute", "", 3]];
  if (s.dyn && !s.realm.houses[k.h].war) { const kids = BL.kids(s).filter(x => !x.ward && !x.out && BL.kidAge(s, x) >= 7 && BL.kidAge(s, x) < C.ADULT); const h = BL.heir(s);
    const kid = kids.find(x => h && x.id === h.id) || kids.sort((a, b) => a.born - b.born)[0]; if (kid) out.push(["ward", String(kid.id), 2]); }
  if (BL.houseHoldings(s, "you").reduce((a, id) => a + s.realm.hold[id].levy, 0) >= 400) out.push(["host", "", 2]);
  const tk = keyeTaken(s); if (tk.length) out.push(["keep", tk[0][0], 3]);
  const K = s.court, P = K && K.wall.find(w => w.poolId != null && (s.legends || []).some(l => l.id === w.poolId && l.alive && l.at === "you"));
  if (P && BL.crownLegends && BL.crownLegends(s).length < 2) out.push(["pillar", String(P.id), 2]);
  return out;
}
BL.keyeAct = function (s, t) {
  const K = KE(s);
  if (K.refused > 0 && s.turn - (K.lastRef || 0) >= 16) { K.refused--; K.lastRef = s.turn; }   // a long quiet forgets an old refusal
  if (t >= 2 && s.turn - K.dem >= 4 && !s.queue.some(q => /^keye_/.test(q)) && chance(s, 0.35)) {
    const o = demandOpts(s), tot = o.reduce((a, x) => a + x[2], 0); let r = X.rf ? X.rf(s, 0, tot) : Math.random() * tot, d = o[0];
    for (const x of o) { r -= x[2]; if (r <= 0) { d = x; break; } }
    K.dem = s.turn; K.ask = { kind: d[0], ref: d[1], amt: BL.keyeTribute(s) }; s.queue.push("keye_demand");
  }
  if (BL.keyeAct2) BL.keyeAct2(s, t);   // v3.4.2+
};
// keeps taken from great houses, noticed each season
const _rs3 = BL.realmSeason; BL.realmSeason = function (s) {
  const R = s.realm, K = s.keye, was = K && K.snap;
  if (_rs3) _rs3.apply(this, arguments);
  if (!R || !s.keye) return; const K2 = s.keye, snap = {};
  for (const id in R.hold) { const l = R.hold[id].liege; snap[id] = l;
    if (was && l === "you" && was[id] && was[id] !== "you" && C.HOUSES[was[id]]) { (K2.taken = K2.taken || []).push([id, was[id], s.turn]); if (K2.taken.length > 12) K2.taken.shift(); BL.keyeHeat(s, HD(id) && HD(id).seat ? 8 : 3, `You took ${HD(id).name} from House ${HN(was[id])}`); } }
  K2.snap = snap;
};
const crownOp = (s, n) => { const k = BL.kingPower(s), W = k && s.realm.houses[k.h]; if (W) W.op = clamp(W.op + n, -100, 100); };
function met(s) { const K = KE(s); K.met++; K.heat = Math.max(0, K.heat - 8); crownOp(s, 10); K.ask = null; }
BL.keyeRefuse = function (s, what) {
  const K = KE(s); K.refused++; K.lastRef = s.turn; crownOp(s, -15); BL.keyeHeat(s, 12, `You refused the King ${what}`);
  for (const id of BL.sworn(s)) { const L = s.realm.hold[id].lord; if (L) L.op = clamp(L.op - 2, 0, 100); }
  K.ask = null; chron(s, `Refused the King ${what}.`, true);
};
const DEM = {
  tribute: { what: "his tribute", text: (s, a, k) => `${k.name} asks a gift of ${fmt(a.amt)} gold from his loyal lord, "for the realm's defence." Everyone knows what it really is: a leash, and a test of whether you'll wear it.`,
    meet: (s, a) => s.gold < a.amt ? "Not enough gold." : null, do(s, a) { s.gold -= a.amt; return `${fmt(a.amt)} gold rides to Kingsreach.`; }, cost: a => `${fmt(a.amt)} gold` },
  ward: { what: "your child", text: (s, a, k) => { const kid = BL.kidById(s, +a.ref); return `${k.name} would have ${kid ? kid.name : "your child"} at court, to be raised beside his own children "as a mark of his love." A child at Kingsreach is a promise you'll behave.`; },
    meet: (s, a) => { const kid = BL.kidById(s, +a.ref); return kid && kid.alive && !kid.ward ? null : "The child can't go."; },
    do(s, a) { const kid = BL.kidById(s, +a.ref), k = BL.kingPower(s); kid.ward = k.h; kid.edu = null; kid.tutor = null; chron(s, `Sent ${kid.name} to be fostered at the King's court.`); return `${kid.name} rides to Kingsreach as the King's ward. They'll learn the court's ways, and they're in his hands.`; }, cost: () => "a child at court" },
  host: { what: "men for his host", text: (s, a, k) => `The King gathers a host against raiders on the coast and asks his lords for men. Your share: a fifth of your own keeps' levies, for a campaign that isn't yours.`,
    meet: () => null, do(s) { let n = 0; for (const id of BL.houseHoldings(s, "you")) { const r = s.realm.hold[id], m = Math.round(r.levy * 0.2); r.levy -= m; n += m; } return `${fmt(n)} of your levies march to join the King's host. They'll be missed at the harvest; they'll grow back.`; }, cost: () => "a fifth of your levies" },
  keep: { what: "the keep he asked for", text: (s, a, k) => { const x = (KE(s).taken || []).find(y => y[0] === a.ref); return `${k.name} has heard House ${HN(x ? x[1] : "")}'s complaint: you took ${HD(a.ref).name} without the crown's leave. He commands you to give it back.`; },
    meet: (s, a) => s.realm.hold[a.ref] && s.realm.hold[a.ref].liege === "you" ? null : "It's no longer yours.",
    do(s, a) { const x = (KE(s).taken || []).find(y => y[0] === a.ref), h = x ? x[1] : null; if (!h || !BL.loseHolding) return ""; BL.loseHolding(s, a.ref, h, `${HD(a.ref).name} goes back to House ${HN(h)} at the King's command.`); return `You hand back ${HD(a.ref).name}.`; }, cost: a => HD(a.ref) ? HD(a.ref).name : "a keep" },
  pillar: { what: "a Pillar for his Crownguard", text: (s, a, k) => { const w = BL.wallById && BL.wallById(s, +a.ref); return `${k.name} has heard of ${w ? w.name : "your Pillar"}. Such a sword, he says, belongs in the Crownguard, at the King's own side. It's an honour for your house, and it would take your best blade from you.`; },
    meet: (s, a) => BL.wallById && BL.wallById(s, +a.ref) ? null : "They're no longer among your Pillars.",
    do(s, a) { const w = BL.wallById(s, +a.ref), l = (s.legends || []).find(x => x.id === w.poolId); if (l) { l.at = "king"; l.wallId = null; } s.court.wall = s.court.wall.filter(x => x !== w); chron(s, `${w.name} left the Pillars for the King's Crownguard.`, true); return `${w.name} kneels to you one last time and rides to Kingsreach to take the white cloak.`; }, cost: () => "your Pillar" }
};
ev({ id: "keye_demand", valid: s => BL.keyeOn(s) && !!(s.keye && s.keye.ask && DEM[s.keye.ask.kind]), title: "The King's demand",
  text: s => { const a = s.keye.ask, k = BL.kingPower(s); return DEM[a.kind].text(s, a, k); },
  choices: s => { const a = s.keye.ask, D = DEM[a.kind], alt = Math.round(a.amt * 1.5), out = [
    { t: a.kind === "tribute" ? `Pay it (${fmt(a.amt)} gold)` : "Do as he asks", hint: "The King eases. The crown thinks better of you.", req: s2 => D.meet(s2, a), go(s2) { const r = D.do(s2, a); met(s2); return r; } }];
    if (a.kind !== "tribute") out.push({ t: `Send gold instead (${fmt(alt)})`, hint: "He takes it. He eases a little less.", req: s2 => s2.gold < alt ? "Not enough gold." : null, go(s2) { s2.gold -= alt; const K = KE(s2); K.met++; K.heat = Math.max(0, K.heat - 4); crownOp(s2, 4); K.ask = null; return `You send ${fmt(alt)} gold and your regrets. The King keeps the gold and the regrets.`; } });
    out.push({ t: "Refuse", hint: "He won't forget. Your sworn lords take note.", go(s2) { BL.keyeRefuse(s2, D.what); return `You send the King's man home with nothing. He'll tell his master you said no to ${D.cost(a)}.`; } });
    return out; } });

/* ================= v3.4.2: his schemes (Alarmed and up) =================
   No open war yet: at most one scheme every two years. He backs a rival (royal silver to a house at war with you, or a
   push to a house that hates you to take up arms), arms a fallen house's claimant (their grudge grows), forbids his great
   houses to marry into your blood for four years, or slips a spy into your court (whispers grow each season until he's
   found; your agents or the First Pillar may find him). */
BL.keyeAct2 = function (s, t) {
  const K = KE(s), R = s.realm, k = BL.kingPower(s);
  if (K.spy && K.spy > s.turn) { s.suspicion = clamp((s.suspicion || 0) + 1, 0, 100); if (!s.queue.some(q => /^keye_/.test(q)) && chance(s, s.court && s.court.wall.some(w => w.keeper) ? 0.25 : 0.12)) s.queue.push("keye_spy"); }
  if (t < 3 || s.turn - (K.scheme || -99) < 8 || !chance(s, 0.3)) { if (BL.keyeAct3) BL.keyeAct3(s, t); return; }
  K.scheme = s.turn; const opts = [];
  const atWar = Object.keys(C.HOUSES).filter(h => h !== k.h && R.houses[h] && R.houses[h].war && BL.houseStrength(s, h) > 0);
  const haters = Object.keys(C.HOUSES).filter(h => h !== k.h && R.houses[h] && !R.houses[h].war && R.houses[h].op < -20 && !(R.houses[h].truce > s.turn) && BL.houseStrength(s, h) >= BL.yourStrength(s) * 0.3 && !(BL.isAlly && BL.isAlly(s, h)));
  const fallen = (R.fallen || []).filter(f => f.ppl && f.ppl.some(q => q.fate === "claimant"));
  if (atWar.length) opts.push("silver"); else if (haters.length) opts.push("push");
  if (fallen.length) opts.push("claim");
  if (!(K.noMatch > s.turn)) opts.push("match");
  if (!(K.spy > s.turn)) opts.push("spy");
  const o = opts.length ? X.pick(s, opts) : null;
  if (o === "silver") { const h = atWar.sort((a, b) => R.houses[b].weary - R.houses[a].weary)[0]; R.houses[h].weary = Math.max(0, R.houses[h].weary - 4); say(s, `Royal silver reaches House ${HN(h)}: fresh men, fresh horses. They fight on against you with the King's blessing, if not his banner.`); K.log.unshift([s.turn, `He paid House ${HN(h)} to fight you`, 0]); }
  if (o === "push") { const h = X.pick(s, haters), W = R.houses[h]; if (chance(s, 0.5)) { W.war = 1; W.weary = 0; say(s, `House ${HN(h)} declares war on you. In Kingsreach, nobody seems surprised.`); chron(s, `House ${HN(h)} went to war with you, with the King's quiet blessing.`, true); s.stop = s.stop || "war"; } else { W.op = clamp(W.op - 10, -100, 100); say(s, `A royal envoy was seen at House ${HN(h)}'s hall. They think worse of you now.`); } K.log.unshift([s.turn, `He turned House ${HN(h)} against you`, 0]); }
  if (o === "claim") { const f = X.pick(s, fallen); f.grudge = (f.grudge || 0) + 3; say(s, `Word comes that House ${HN(f.h)}'s claimant has been seen at Kingsreach, and left with a purse.`); K.log.unshift([s.turn, `He armed House ${HN(f.h)}'s claimant`, 0]); }
  if (o === "match") { K.noMatch = s.turn + 16; say(s, "The King lets it be known he'd frown on any great house that marries into your blood. For a few years, none will."); K.log.unshift([s.turn, "He forbade the great houses to marry your blood", 0]); }
  if (o === "spy") { K.spy = s.turn + 16; K.log.unshift([s.turn, "Someone at your court reports to Kingsreach", 0]); }
  if (BL.keyeAct3) BL.keyeAct3(s, t);
};
// no great-house matches while he forbids it (your own and your children's)
const noMatch = (s, m) => s.keye && s.keye.noMatch > s.turn && m && (m.house || m.royal) && BL.keyeOn(s);
const _mi = BL.matchInfo; if (_mi) BL.matchInfo = function (s, m) { if (noMatch(s, m)) return { ok: false, why: "The King has forbidden the great houses to marry your blood.", price: 0 }; return _mi.apply(this, arguments); };
const _kmi = BL.kidMatchInfo; if (_kmi) BL.kidMatchInfo = function (s, k, m) { const r = _kmi.apply(this, arguments); if (noMatch(s, m)) return Object.assign({}, r, { ok: false, why: "The King has forbidden the great houses to marry your blood." }); return r; };
ev({ id: "keye_spy", valid: s => !!(s.keye && s.keye.spy > s.turn), title: "A spy at your table",
  text: s => `${s.court && s.court.wall.some(w => w.keeper) ? "Your First Pillar" : "One of your agents"} brings you a letter, unsealed and resealed, from one of your own stewards to a man in Kingsreach. It lists your guests, your gold and your sins.`,
  choices: () => [
    { t: "Hang him from the gate", hint: "The King will know you found him.", go(s) { s.keye.spy = 0; BL.keyeHeat(s, 5, "You hanged the King's spy"); return "He hangs from your gate by sundown. Kingsreach gets the message, if not the letter."; } },
    { t: "Feed him what you want the King to hear", hint: "The King eases, for as long as it lasts.", go(s) { s.keye.spy = 0; KE(s).heat = Math.max(0, KE(s).heat - 10); crownOp(s, 5); return "The steward keeps writing. Now you tell him what to write: a loyal lord, a modest table, a full treasury for the crown's needs."; } },
    { t: "Send him home", hint: "Quietly. Nobody gains.", go(s) { s.keye.spy = 0; return "You put him on a horse with his letters. The King doesn't mention it, and neither do you."; } }] });

/* ================= v3.4.3: the summons =================
   At the Summoning pitch, after two demands refused (an old refusal fades after four quiet years), he summons you to
   Kingsreach. Not while you're new to your lands, and not while he's dying or at war.
   - Go: kneel and answer. Mostly he lets you go home humbled (meter down hard, refusals forgiven). Sometimes he arrests
     you for treason (likelier the worse he thinks of you): you claim trial by combat against his champion (the Crownguard's
     Lord Commander when there is one), or bend the knee and pay (half your gold and a keep).
   - Refuse: you're named a traitor. The crown makes war on you, its allies with it, and each sworn lord decides: the less
     he loves you, the likelier he goes over to the King. Win that war and the road to the crown is open. */
BL.keyeArrestOdds = s => { const k = BL.kingPower(s), W = k && s.realm.houses[k.h], op = W ? W.op : 0; return clamp(0.15 + (-op) / 250 + 0.08 * (KE(s).refused || 0), 0.1, 0.6); };
BL.keyeAct3 = function (s, t) {
  const K = KE(s);
  if (t >= 4 && (K.refused || 0) >= 2 && s.turn - (K.sum || -99) >= 12 && !s.queue.some(q => /^keye_/.test(q))) { K.sum = s.turn; s.queue.push("keye_summons"); }
};
function humbled(s) { const K = KE(s); K.v = Math.max(0, K.v - 30); K.heat = 0; K.refused = 0; crownOp(s, 15); }
const champ = s => { const L = BL.crownLegends ? BL.crownLegends(s) : []; const lc = s.kc && L.find(l => l.id === s.kc.lc) || L[0]; return lc ? `${lc.name}, Lord Commander of the Crownguard` : "Ser Aldric Crane, the King's champion"; };
ev({ id: "keye_summons", valid: s => BL.keyeOn(s) && !BL.kingPower(s).weak, title: "Summoned to Kingsreach",
  text: s => { const k = BL.kingPower(s), ward = BL.kids(s).find(x => x.ward === k.h);
    return `A herald reads it aloud in your own hall: ${k.name} summons you to Kingsreach to answer for your conduct. You've refused him twice. Go, and you put your neck in his hands. Stay, and you are a traitor.${ward ? ` ${ward.name} is at his court.` : ""}`; },
  choices: s => [
    { t: "Go to Kingsreach", hint: `Kneel and answer. About ${Math.round(BL.keyeArrestOdds(s) * 100)}% he arrests you for treason.`, go(s2, h) {
      if (chance(s2, BL.keyeArrestOdds(s2))) { X.pop(s2); X.openEvent(s2, "keye_arrest"); return ""; }
      humbled(s2); chron(s2, "Knelt before the King at Kingsreach and was sent home.", true);
      return "You kneel on the cold floor of the throne room while the court watches. The King lets you wait, then lets you go. You ride home humbled, and free."; } },
    { t: "Refuse the summons", hint: "Named a traitor: war with the crown and its allies. Some of your lords may go over to him.", go(s2) { return BL.keyeTraitor(s2); } }] });
ev({ id: "keye_arrest", valid: s => !!BL.kingPower(s), title: "Arrested for treason",
  text: s => `The doors close behind you. Gold cloaks take your sword. The charge is treason: your armies, your keeps, your refusals. At the King's side stands ${champ(s)}. There is one right no King can deny a knight.`,
  choices: s => [
    { t: "Demand trial by combat", hint: `Against ${champ(s).split(",")[0]}. Win and you're cleared.`, go(s2) { X.pop(s2); BL.callTrial(s2, { kind: "crown", foe: champ(s2).split(",")[0], stakes: "yield" }); return ""; } },
    { t: "Bend the knee and pay", hint: "Half your gold and a keep to the crown.", go(s2) { return keyePrice(s2) + " " + (humbled(s2), "You go home poorer and alive."); } }] });
function keyePrice(s) {
  const k = BL.kingPower(s), g = Math.round((s.gold || 0) / 2); s.gold -= g;
  const keeps = BL.houseHoldings(s, "you").filter(id => id !== (BL.seatOf ? BL.seatOf(s) : null)); let t = `The crown takes ${fmt(g)} gold.`;
  if (keeps.length && BL.loseHolding) { const id = keeps.sort((a, b) => HD(a).levy - HD(b).levy)[keeps.length - 1]; BL.loseHolding(s, id, k.h, `${HD(id).name} passes to the crown as the price of your treason.`); t += ` ${HD(id).name} goes to the crown.`; }
  chron(s, "Paid the King's price for treason.", true); return t;
}
BL.keyeVerdict = function (s, won) {
  if (won) { const K = KE(s); K.v = Math.max(0, K.v - 25); K.heat = 0; K.refused = 0; crownOp(s, 5); chron(s, "Cleared of treason by trial by combat before the King.", true); return `The King's champion yields in the dust. The gods have spoken, and even the King can't argue with them. You ride home cleared, and every lord in the realm heard about it. ${X.gain(s, { renown: 15 })}.`; }
  const t = keyePrice(s); humbled(s); return `You yield. The King's justice takes its price. ${t}`;
};
BL.keyeTraitor = function (s) {
  const k = BL.kingPower(s), R = s.realm, K = KE(s); K.traitor = s.turn; K.refused = 0;
  const lines = [`You send the herald back without an answer. ${k.name} names you a traitor.`];
  if (BL.declareWar) { const w = BL.declareWar(s, k.h); if (w && w.trim()) lines.push(w.trim()); }
  for (const al of BL.alliesOf ? BL.alliesOf(s, k.h) : []) { const W = R.houses[al]; if (W && !W.war && !(BL.isAlly && BL.isAlly(s, al))) { W.war = 1; W.weary = 0; lines.push(`House ${HN(al)} stands with the crown.`); } }
  const gone = [];
  for (const id of BL.sworn(s)) { const r = R.hold[id], L = r.lord; if (!L) continue; if (chance(s, clamp((50 - L.op) / 100, 0, 0.6))) { r.liege = k.h; L.op = 30; gone.push(L.name); } }
  if (gone.length) lines.push(`${gone.length === 1 ? gone[0] : `${gone.slice(0, -1).join(", ")} and ${gone[gone.length - 1]}`} go${gone.length === 1 ? "es" : ""} over to the King.`); else lines.push("Every lord sworn to you stays.");
  chron(s, `Refused the King's summons and was named a traitor.${gone.length ? ` ${gone.length} sworn lord${gone.length === 1 ? "" : "s"} went over to the crown.` : ""}`, true); s.stop = s.stop || "war";
  return lines.join(" ");
};

// a gift to Kingsreach, once a year: buys the crown's good opinion (which is part of the meter)
BL.keyeGiftCost = s => Math.round(150 + Math.min(1200, (s.gold || 0) * 0.08));
BL.keyeGift = function (s) {
  const k = BL.kingPower(s), K = KE(s), c = BL.keyeGiftCost(s); if (!k) return "There's no King to send it to.";
  if (s.turn - K.gift < 4) return "You sent a gift this year."; if (s.gold < c) return "Not enough gold.";
  s.gold -= c; K.gift = s.turn; const W = s.realm.houses[k.h]; if (W) W.op = clamp(W.op + 10, -100, 100); K.heat = Math.max(0, K.heat - 5);
  chron(s, `Sent a gift of ${fmt(c)} gold to ${k.name}.`);
  return `A chest of ${fmt(c)} gold rides to Kingsreach under your banner. ${k.name} is pleased, for now.`;
};

// the envoy: a royal man comes to count your spears
ev({ id: "keye_envoy", valid: s => BL.keyeOn(s), title: "An envoy from Kingsreach",
  text: s => { const k = BL.kingPower(s), t = C.KEYE_TIERS[BL.keyeTier(s)];
    return `A knight in ${HN(k.h)} colours rides in with a dozen men and a smiling clerk. ${k.name} sends his greetings and his wish to know how his loyal lord fares. The clerk counts your horses while the knight talks. The King's eye on you: ${t.name.toLowerCase()}.`; },
  choices: s => [
    { t: "Feast them well", hint: "60 gold. The crown thinks a little better of you.", req: s2 => s2.gold < 60 ? "Not enough gold." : null, go(s2) { s2.gold -= 60; const k = BL.kingPower(s2), W = k && s2.realm.houses[k.h]; if (W) W.op = clamp(W.op + 5, -100, 100); return "They eat your beef and drink your wine and ride home full. The report they carry is a kind one."; } },
    { t: "Show them everything", hint: "Hide nothing: he eases a little, but he knows your strength now.", go(s2) { KE(s2).heat = Math.max(0, KE(s2).heat - 4); return "You walk the knight round your walls and your yards yourself. He counts, and you let him."; } },
    { t: "Keep them at the gate", hint: "He'll wonder what you're hiding.", go(s2) { BL.keyeHeat(s2, 6, "You kept the King's envoy at the gate"); return "The envoy is given bread at the gate and sent on his way. He'll tell the King exactly that."; } }] });
})(typeof window !== "undefined" ? window : globalThis);
