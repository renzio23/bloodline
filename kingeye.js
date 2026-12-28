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
const { chance, clamp, fmt, ri } = X;
root.BLKEYE = 1;
const ev = o => { o.manual = 1; E.push(o); };
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const HD = id => C.HOLDINGS[id];

// v7.0.0: a Queen is a she, wherever she's spoken of, and not only on her own page. Everything this file says about the crown goes through here. "King Aldric" keeps his name: he may be the one she took it from
BL.queenOn = s => !!(s.crown && s.crown.house !== "you" && s.crown.king && /^Queen /.test(s.crown.king.name));
BL.crownWord = (s, t, only) => { if (typeof t !== "string" || !/\b[Kk]ing\b|\b[Hh](?:e|is|im|imself)\b/.test(t) || !BL.queenOn(s)) return t; if (only) return t.replace(/\b([Tt]he) King(?!sreach| [A-Z]|'s (?:Watch|Barrow|Wall|Wood))/g, "$1 Queen"); t = t.replace(/(?<![-\w])(?<!\b(?:old|first|dead|last) )King(?!sreach| [A-Z]|'s (?:Watch|Barrow|Wall|Wood))/g, "Queen").replace(/(?<![-\w])king(?='s (?:peace|eye|man|men|spy|champion|ward|court|host))/g, "queen"); return t.replace(/\bHe\b/g, "She").replace(/\bhe\b/g, "she").replace(/\bHis\b/g, "Her").replace(/\bhimself\b/g, "herself").replace(/\b(him|his)\b/g, "her"); };
const say = (s, t) => X.say(s, BL.crownWord(s, t)), chron = (s, t, b) => X.chron(s, BL.crownWord(s, t), b), news = (s, t) => BL.news && BL.news(s, BL.crownWord(s, t));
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
  const oath = BL.oathAttention && BL.oathAttention(s);
  if (oath) add(oath[0], Math.max(0, oath[1] - out.slice(1).reduce((a,p)=>a+p[1],0)), 1);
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
    if (was && l === "you" && !BL.sealedTransfer(s,id,was[id]) && was[id] && was[id] !== "you" && C.HOUSES[was[id]]) { (K2.taken = K2.taken || []).push([id, was[id], s.turn]); if (K2.taken.length > 12) K2.taken.shift(); BL.keyeHeat(s, HD(id) && HD(id).seat ? 8 : 3, `You took ${HD(id).name} from House ${HN(was[id])}`); } }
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
    do(s, a) { const kid = BL.kidById(s, +a.ref), k = BL.kingPower(s); kid.ward = k.h; delete kid.hostage; kid.edu = null; kid.tutor = null; chron(s, `Sent ${kid.name} to be fostered at the King's court.`); return `${kid.name} rides to Kingsreach as the King's ward. They'll learn the court's ways, and they're in his hands.`; }, cost: () => "a child at court" },
  host: { what: "men for his host", text: (s, a, k) => `The King gathers a host against raiders on the coast and asks his lords for men. Your share: a fifth of your own keeps' levies, for a campaign that isn't yours.`,
    meet: () => null, do(s) { let n = 0; for (const id of BL.houseHoldings(s, "you")) { const r = s.realm.hold[id], m = Math.round(r.levy * 0.2); r.levy -= m; n += m; } return `${fmt(n)} of your levies march to join the King's host. They'll be missed at the harvest; they'll grow back.`; }, cost: () => "a fifth of your levies" },
  keep: { what: "the keep he asked for", text: (s, a, k) => { const x = (KE(s).taken || []).find(y => y[0] === a.ref); return `${k.name} has heard House ${HN(x ? x[1] : "")}'s complaint: you took ${HD(a.ref).name} without the crown's leave. He commands you to give it back.`; },
    meet: (s, a) => s.realm.hold[a.ref] && s.realm.hold[a.ref].liege === "you" ? null : "It's no longer yours.",
    do(s, a) { const x = (KE(s).taken || []).find(y => y[0] === a.ref), h = x ? x[1] : null; if (!h || !BL.loseHolding) return ""; BL.loseHolding(s, a.ref, h, `${HD(a.ref).name} goes back to House ${HN(h)} at the King's command.`); return `You hand back ${HD(a.ref).name}.`; }, cost: a => HD(a.ref) ? HD(a.ref).name : "a keep" },
  pillar: { what: "a Pillar for his Crownguard", text: (s, a, k) => { const w = BL.wallById && BL.wallById(s, +a.ref); return `${k.name} has heard of ${w ? w.name : "your Pillar"}. Such a sword, he says, belongs in the Crownguard, at the King's own side. It's an honour for your house, and it would take your best blade from you.`; },
    meet: (s, a) => BL.wallById && BL.wallById(s, +a.ref) ? null : "They're no longer among your Pillars.",
    do(s, a) { const w = BL.wallById(s, +a.ref), l = (s.legends || []).find(x => x.id === w.poolId); s.court.wall = s.court.wall.filter(x => x !== w); if (l) { BL.legendKit(s, l, w); l.at = "king"; l.wallId = null; if (s.kc && !s.legends.some(x => x.id === s.kc.lc && x.alive && x.at === "king")) s.kc.lc = l.id; } chron(s, `${w.name} left the Pillars for the King's Crownguard.`, true); return `${w.name} kneels to you one last time and rides to Kingsreach to take the white cloak.`; }, cost: () => "your Pillar" }
};
ev({ id: "keye_demand", valid: s => BL.keyeOn(s) && !!(s.keye && s.keye.ask && DEM[s.keye.ask.kind]), title: "The King's demand",
  text: s => { const a = s.keye.ask, k = BL.kingPower(s); return DEM[a.kind].text(s, a, k); },
  choices: s => { const a = s.keye.ask, D = DEM[a.kind], alt = Math.round(a.amt * 1.5), out = [
    { t: a.kind === "tribute" ? `Pay it (${fmt(a.amt)} gold)` : "Do as he asks", hint: "The King eases. The crown thinks better of you.", req: s2 => D.meet(s2, a), go(s2) { const r = D.do(s2, a); met(s2); return r; } }];
    if (a.kind !== "tribute") out.push({ t: `Send gold instead (${fmt(alt)})`, hint: "He takes it. He eases a little less.", req: s2 => s2.gold < alt ? "Not enough gold." : null, go(s2) { s2.gold -= alt; const K = KE(s2); K.met++; K.heat = Math.max(0, K.heat - 4); crownOp(s2, 4); K.ask = null; return `You send ${fmt(alt)} gold and your regrets. The King keeps the gold and the regrets.`; } });
    out.push({ t: "Refuse", hint: "He won't forget. Your sworn lords take note.", go(s2) { BL.keyeRefuse(s2, D.what); return `You send the King's man home with nothing. By the end of the week all Kingsreach knows you said no to ${D.cost(a)}.`; } });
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
  const haters = Object.keys(C.HOUSES).filter(h => h !== k.h && R.houses[h] && !R.houses[h].war && R.houses[h].op < -20 && !(R.houses[h].truce > s.turn) && !BL.bound(s, h) && BL.houseStrength(s, h) >= BL.yourStrength(s) * 0.3 && !(BL.isAlly && BL.isAlly(s, h)));
  const fallen = (R.fallen || []).filter(f => f.ppl && f.ppl.some(q => q.fate === "claimant"));
  if (atWar.length) opts.push("silver"); else if (haters.length) opts.push("push");
  if (fallen.length) opts.push("claim");
  if (!(K.noMatch > s.turn)) opts.push("match");
  if (!(K.spy > s.turn)) opts.push("spy");
  const o = opts.length ? X.pick(s, opts) : null;
  if (o === "silver") { const h = atWar.sort((a, b) => R.houses[b].weary - R.houses[a].weary)[0]; R.houses[h].weary = Math.max(0, R.houses[h].weary - 4); say(s, `Royal silver reaches House ${HN(h)}: fresh men, fresh horses. They fight on against you with the King's blessing, if not his banner.`); K.log.unshift([s.turn, `He paid House ${HN(h)} to fight you`, 0]); }
  if (o === "push") { const h = X.pick(s, haters), W = R.houses[h]; if (W.pushed > s.turn - 24 && BL.warRoom(s, h) && chance(s, 0.6)) { BL.blame(s, h, "push"); W.war = 1; W.weary = 0; say(s, `House ${HN(h)} declares war on you. In Kingsreach, nobody seems surprised.`); chron(s, `House ${HN(h)} went to war with you, with the King's quiet blessing.`, true); s.stop = s.stop || "war"; } else { W.pushed = s.turn; W.op = clamp(W.op - 10, -100, 100); say(s, `A royal envoy was seen at House ${HN(h)}'s hall. They think worse of you now, and if he goes again it may come to more than that.`); } K.log.unshift([s.turn, `He turned House ${HN(h)} against you`, 0]); }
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
  if (BL.declareWar) { const w = BL.declareWar(s, k.h, 0, { k: "traitor", who: k.name }); if (w && w.trim()) lines.push(w.trim()); }
  const cz = BL.takeCause(s).trim(); if (cz) lines.push(cz);
  for (const al of BL.alliesOf ? BL.alliesOf(s, k.h) : []) { const W = R.houses[al]; if (W && !W.war && BL.houseStand(s, al) === "free" && !(BL.isAlly && BL.isAlly(s, al)) && !BL.bound(s, al)) { BL.blame(s, al, "ally", { who: k.h }); W.war = 1; W.weary = 0; lines.push(`House ${HN(al)} stands with the crown.`); } }
  const gone = [];
  for (const id of BL.sworn(s)) { const r = R.hold[id], L = r.lord; if (!L || BL.quiet(s, L)) continue; if (chance(s, clamp((50 - L.op) / 100, 0, 0.6))) { r.liege = k.h; L.op = 30; gone.push(L.name); } }
  if (gone.length) lines.push(`${gone.length === 1 ? gone[0] : `${gone.slice(0, -1).join(", ")} and ${gone[gone.length - 1]}`} go${gone.length === 1 ? "es" : ""} over to the King.`); else lines.push("The lords still sworn to you stay.");
  chron(s, `Refused the King's summons and was named a traitor.${gone.length ? ` ${gone.length} sworn lord${gone.length === 1 ? "" : "s"} went over to the crown.` : ""}`, true); s.stop = s.stop || "war";
  return lines.join(" ");
};

/* ================= v3.5.1: the King's temperament =================
   Renzio (21 Dec): "should the first King be mad or just a bad king, so it makes sense houses want to rebel?" His pick:
   a temperament for every King, drawn when he takes the throne (the first one too), mad rare.
   - Just: fair demands, a content realm. Weak: he watches but barely acts, houses feud freely. Grasping: heavier tribute,
     resented taxes. Cruel: harsher (arrest likelier, refusals hurt more). Mad: paranoid, his eye on you rises half again
     as fast and he demands even when only watchful; the realm sours.
   - The realm's discontent with the crown (0-100) drifts toward what his temperament earns. Past 60, a great house may rise
     against him (about 3% a season, more as it sours): you join the rebels, lead them, or stand by the King. When the
     rising ends, the stronger side wins: the rebel house takes the crown, or the King puts it down. */
C.KING_TEMPERS = {
  just: { name: "the Just", w: 25, disc: 10, eye: -10, d: "He rules fairly: his demands are reasonable and the realm is content. Rebellion against him would look like plain ambition." },
  weak: { name: "the Weak", w: 25, disc: 35, eye: 0, d: "He watches, but barely acts: few demands, no schemes, no summons. The houses feud as they like." },
  grasping: { name: "the Grasping", w: 22, disc: 45, eye: 0, d: "He wants gold: heavier tribute, taxes the lords resent." },
  cruel: { name: "the Cruel", w: 18, disc: 62, eye: 5, d: "Hard and quick to punish: an arrest is likelier, a refusal hurts more. The houses fear him, and hate him." },
  mad: { name: "the Mad", w: 10, disc: 80, eye: 0, d: "He sees plots everywhere: his eye on you rises half again as fast, his demands come early and make little sense. The realm is turning on him." }
};
const KT = s => { const K = s.crown; return K && K.king && K.house !== "you" && !K.vacant ? K.king.temper : null; };
BL.kingTemper = KT;
function temperCheck(s) {
  const K = s.crown; if (!K || !K.king || K.house === "you" || K.vacant || K.king.temper) return;
  const T = C.KING_TEMPERS, tot = Object.values(T).reduce((a, x) => a + x.w, 0); let r = X.rf(s, 0, tot), pickT = "just";
  for (const k in T) { r -= T[k].w; if (r <= 0) { pickT = k; break; } }
  K.king.temper = pickT; K.disc = K.disc == null ? T[pickT].disc * 0.6 : K.disc;
  if (s.turn > 0) news(s, `${K.king.name}'s first months on the throne say what kind of King he'll be: ${T[pickT].name.replace(/^the /, "")}.`);
}
const _mg = BL.migrate; BL.migrate = function (s) { if (_mg) _mg.apply(this, arguments); temperCheck(s); };
// the meter and the demands, by temperament
const _parts = BL.keyeParts; BL.keyeParts = function (s) {
  const out = _parts.apply(this, arguments), t = KT(s); if (!t || !out.length) return out;
  if (t === "mad") { const sum = out.reduce((a, p) => a + p[1], 0); if (sum > 0) out.push(["He sees plots everywhere", Math.round(sum * 0.5)]); }
  else if (C.KING_TEMPERS[t].eye) out.push([t === "just" ? "He trusts his lords" : "He's quick to suspect", C.KING_TEMPERS[t].eye]);
  return out;
};
const _tri = BL.keyeTribute; BL.keyeTribute = s => Math.round(_tri(s) * (KT(s) === "grasping" ? 1.5 : 1));
const _arr = BL.keyeArrestOdds; BL.keyeArrestOdds = s => clamp(_arr(s) + (KT(s) === "cruel" ? 0.15 : KT(s) === "just" ? -0.1 : 0), 0.05, 0.75);
const _act = BL.keyeAct; BL.keyeAct = function (s, t) {
  const T = KT(s);
  if (T === "weak") { const K = KE(s); if (t >= 2 && s.turn - K.dem >= 8 && !s.queue.some(q => /^keye_/.test(q)) && chance(s, 0.15)) { K.dem = s.turn; K.ask = { kind: "tribute", ref: "", amt: BL.keyeTribute(s) }; s.queue.push("keye_demand"); } return; }   // few demands, no schemes, no summons
  return _act.call(this, s, T === "mad" && t === 1 && chance(s, 0.3) ? 2 : t);   // the Mad King demands even when only watchful
};
const _ref = BL.keyeRefuse; BL.keyeRefuse = function (s, what) { _ref.apply(this, arguments); if (KT(s) === "cruel") BL.keyeHeat(s, 4, "The Cruel King doesn't forgive"); };

// the realm's discontent, and the rising
BL.realmDisc = s => s.crown && s.crown.disc != null && KT(s) ? Math.round(s.crown.disc) : null;
BL.discWord = n => n == null ? "" : n < 25 ? "Content" : n < 45 ? "Grumbling" : n < 60 ? "Restless" : n < 80 ? "Seething" : "In open revolt";
function discSeason(s) {
  temperCheck(s); const K = s.crown, T = KT(s); if (!T || !s.realm) return;
  const R = s.realm, tgt = C.KING_TEMPERS[T].disc + (K.rebel ? -10 : 0);
  K.disc = clamp(K.disc + (tgt - K.disc) * 0.08 + X.rf(s, -1.5, 1.5), 0, 100);
  // an ongoing rising: ends when its war does
  if (K.rebel) { const w = R.aiwars.find(x => x.includes(K.rebel.h) && x.includes(K.house)); if (!w) riseEnds(s); return; }
  if (K.disc < 60 || K.succ || (K.king.dies != null && K.king.dies - s.turn < 4) || !chance(s, 0.01 + (K.disc - 60) / 1000)) return;
  BL.kingRise(s);
}
// v7.12.0: also for a new king nobody's afraid of (sparks.js)
BL.kingRise = function (s) {
  const K = s.crown, R = s.realm; if (K.rebel || K.succ || K.vacant || K.house === "you") return;
  const cands = Object.keys(C.HOUSES).filter(h => h !== K.house && R.houses[h] && BL.houseHoldings(s, h).length && !R.aiwars.some(w => w.includes(h)) && BL.houseStrength(s, h) > BL.houseStrength(s, K.house) * 0.3);
  if (!cands.length) return; const h = cands.sort((a, b) => BL.houseStrength(s, b) - BL.houseStrength(s, a))[0];
  K.rebel = { h, at: s.turn, side: null };
  R.aiwars.push([h, K.house, ri(s, 10, 18), { k: "crown", t: `who sits in ${HD("kingsreach").name}`, by: h }]);
  news(s, `House ${HN(h)} rises against ${K.king.name}.`); chron(s, `House ${HN(h)} rose against ${K.king.name}.`, true);
  if (s.title >= 4 && s.title < 6) s.queue.push("king_rising");
};
function riseEnds(s) {
  const K = s.crown, R = s.realm, h = K.rebel.h, side = K.rebel.side; K.rebel = null;
  const rebels = BL.houseStrength(s, h) + (side === "join" || side === "lead" ? BL.yourStrength(s) : 0), crown = BL.houseStrength(s, K.house);
  if (rebels > crown * (side === "lead" ? 0.8 : 1) && R.houses[h] && BL.houseHoldings(s, h).length) {
    if (BL.coldCrown) BL.coldCrown(s, h); const old = K.king.name; K.house = h; K.king = { name: C.HOUSES[h].head.replace(/^(Lord|Lady) /, m => m === "Lady " ? "Queen " : "King "), dies: s.turn + ri(s, 80, 200) };
    for (const id of ["kingsreach", "brindle", "hollin"]) if (R.hold[id] && R.hold[id].liege !== "you") R.hold[id].liege = h;
    K.disc = 30; if (s.keye) { s.keye.v = Math.min(s.keye.v, 30); s.keye.heat = 0; s.keye.refused = 0; }
    news(s, `The rising succeeds: ${old} is cast down, and ${K.king.name} takes the throne.`); chron(s, `${old} was cast down; ${K.king.name} took the throne.`, true);
    if (side === "join" || side === "lead") { R.houses[h].op = clamp(R.houses[h].op + 30, -100, 100); s.renown += 10; say(s, `The rising you ${side === "lead" ? "led" : "joined"} has won. ${K.king.name} owes you the crown, and knows it.`); }
    else say(s, `${old} is cast down. ${K.king.name} rules now.`);
    temperCheck(s);
  } else {
    K.disc = Math.max(0, K.disc - 25); if (R.houses[h]) R.houses[h].weary = (R.houses[h].weary || 0) + 4;
    news(s, `${K.king.name} puts down House ${HN(h)}'s rising.`); chron(s, `${K.king.name} put down House ${HN(h)}'s rising.`, true);
    if (side === "join" || side === "lead") { BL.keyeHeat(s, 30, "You rose against him and lost"); if (s.keye) s.keye.refused = Math.max(s.keye.refused || 0, 2); say(s, `The rising has failed, and ${K.king.name} knows which side you were on.`); }
    else if (side === "loyal") { crownOp(s, 15); if (s.keye) s.keye.heat = Math.max(0, s.keye.heat - 15); say(s, `The rising is put down. ${K.king.name} remembers who stood by him.`); }
  }
}
const _rs4 = BL.realmSeason; BL.realmSeason = function (s) { if (_rs4) _rs4.apply(this, arguments); if (!s.dead) discSeason(s); };
ev({ id: "king_rising", valid: s => !!(s.crown && s.crown.rebel && !s.crown.rebel.side && s.title >= 4 && s.title < 6), title: "The realm rises",
  text: s => { const K = s.crown, h = K.rebel.h, T = C.KING_TEMPERS[KT(s)];
    return `House ${HN(h)} has raised its banners against ${K.king.name} ${T.name.replace(/^the /, "the ")}. Riders come to every hall in the realm, yours included: who do you stand with? The King's strength is about ${fmt(BL.houseStrength(s, K.house))}; House ${HN(h)}'s, about ${fmt(BL.houseStrength(s, h))}; yours, about ${fmt(BL.yourStrength(s))}.`; },
  choices: s => { const K = s.crown, h = K.rebel.h, canLead = BL.yourStrength(s) >= BL.houseStrength(s, h);
    return [
      { t: "Join the rising", hint: `War with the crown, beside House ${HN(h)}. Win and they owe you; lose and the King won't forget. The realm will call your cause ${BL.cause(s).word.toLowerCase()}.`, go(s2) { const K2 = s2.crown; K2.rebel.side = "join"; s2.realm.houses[h].op = clamp(s2.realm.houses[h].op + 20, -100, 100); const w = BL.declareWar ? BL.declareWar(s2, K2.house, 1, { k: "beside", who: h }) : ""; return `You send your banner to House ${HN(h)}. ${w ? w.trim() : ""}${BL.takeCause(s2)}`.trim(); } },
      { t: "Lead it", hint: canLead ? `You're stronger than they are: the rising becomes yours, and the houses that like you come too. The realm will call your cause ${BL.cause(s).word.toLowerCase()}.` : "You'd need to be stronger than House " + HN(h) + ".", req: () => canLead ? null : "Not strong enough to lead.", go(s2) { const K2 = s2.crown, R = s2.realm; K2.rebel.side = "lead"; R.houses[h].op = clamp(R.houses[h].op + 25, -100, 100);
        const more = Object.keys(C.HOUSES).filter(x => x !== h && x !== K2.house && R.houses[x] && R.houses[x].op >= 30 && !R.houses[x].war && !R.aiwars.some(w => w.includes(x)) && BL.houseHoldings(s2, x).length);
        for (const x of more) R.aiwars.push([x, K2.house, ri(s2, 8, 14)]);
        const w = BL.declareWar ? BL.declareWar(s2, K2.house, 1, { k: "beside", who: h }) : ""; chron(s2, `Took the lead of the rising against ${K2.king.name}.`, true);
        return `The rising is yours now.${more.length ? ` ${more.map(x => `House ${HN(x)}`).join(", ")} ${more.length === 1 ? "rides" : "ride"} with you.` : ""} ${w ? w.trim() : ""} Take Kingsreach and the crown could be yours.${BL.takeCause(s2)}`.trim(); } },
      { t: "Stand by the King", hint: "If he wins, he remembers. If he loses, the new King remembers too.", go(s2) { s2.crown.rebel.side = "loyal"; crownOp(s2, 10); s2.realm.houses[h].op = clamp(s2.realm.houses[h].op - 15, -100, 100); return `You send word to Kingsreach: your banners are the King's. House ${HN(h)} takes note.`; } },
      { t: "Keep out of it", hint: "Nobody thanks you, nobody blames you.", go(s2) { s2.crown.rebel.side = "out"; return "You keep your banners at home and your gates shut, and wait to see who wins."; } }]; } });

/* ================= v3.5.1: your cause =================
   Renzio (21 Dec): "does it solve me wanting to rebel for no reason in the eyes of other lords? They don't know I have to be
   King to face the Gloam." The realm judges a lord who turns on the crown only by what it can see:
   - the King's temperament and how the realm feels about him; a rising already under way;
   - what he did to you (a keep he took, a child he took to court, an arrest and its price, naming you a traitor, schemes);
   - a claim (a royal marriage); the dead walking while he sits in Kingsreach;
   - your own name (infamy, the dark arts revealed, an oath broken) and the Church; and the case your agents make.
   Your secret reason (the Gloam to come, the Envoy's vision) never counts until the realm can see the dead.
   Righteous (40+): your sworn lords stand firmer, houses that like you may join, history may call you the Liberator.
   Arguable (10-39): it costs a little infamy. Naked ambition (under 10): infamy, every house thinks less of you, sworn
   lords who don't love you may go over to the King, and history calls a crowned you the Usurper. */
const wrong = (s, k, n, why) => { const K = s.crown; if (!K || !K.king) return; K.wrongs = (K.wrongs || []).filter(w => w[0] !== k); K.wrongs.push([k, n, why, K.king.name]); };
BL.causeParts = function (s) {
  const K = s.crown, T = KT(s); if (!T) return [];
  const out = [], add = (t, n) => { n = Math.round(n); if (n) out.push([t, n]); };
  add(`He is ${C.KING_TEMPERS[T].name.replace(/^the /, "")}`, { mad: 40, cruel: 25, grasping: 15, weak: 5, just: -20 }[T]);
  add(`The realm is ${BL.discWord(K.disc).toLowerCase()}`, clamp((K.disc - 40) / 2, -15, 15));
  if (K.rebel) add(`House ${HN(K.rebel.h)} has already risen`, 10);
  for (const w of (K.wrongs || []).filter(w => w[3] === K.king.name)) add(w[2], w[1]);
  const sch = s.keye ? s.keye.log.filter(l => l[2] === 0 && /^He /.test(l[1])).length : 0; if (sch) add("His schemes against you are known", Math.min(10, sch * 5));
  if (BL.royalMatch && BL.royalMatch(s)) add("Your marriage gives you a claim", 25);
  if (BL.gloamActive && BL.gloamActive(s)) add("The dead walk, and he sits in Kingsreach", 10);
  if (K.caseN) add("The case your agents have made", K.caseN);
  const ch = BL.churchOp ? BL.churchOp(s) : 0; if (ch >= 30) add("The Church thinks well of you", 8); else if (ch <= -30) add("The Church thinks ill of you", -8);
  add("Your infamy", -Math.min(20, (s.infamy || 0) / 3));
  if (K.revealed) { const r = BL.repute ? BL.repute(s) : 0; add(r >= 15 ? "The realm knows what you are, and what you've done with it" : "The realm knows what you are", Math.round(-20 + r * 0.6)); }
  return out;
};
BL.cause = s => { const P = BL.causeParts(s), n = P.reduce((a, p) => a + p[1], 0); return { n, word: n >= 40 ? "Righteous" : n >= 10 ? "Arguable" : "Naked ambition", parts: P }; };
// spreading word of his crimes: 150 gold, once a year, needs something true to tell (worth +6, up to +18; fades slowly)
BL.makeCaseWhy = s => { const K = s.crown, T = KT(s); if (!T) return "There's no King to speak against."; if (s.turn - (K.caseAt || -99) < 4) return "Your agents spread the word this year."; if (s.gold < 150) return "Not enough gold."; if (T === "just" && !(K.wrongs || []).length) return "There's nothing true to say against a just King."; if ((K.caseN || 0) >= 18) return "Everyone has heard it by now."; return ""; };
BL.makeCase = function (s) { const why = BL.makeCaseWhy(s); if (why) return why; const K = s.crown; s.gold -= 150; K.caseAt = s.turn; K.caseN = Math.min(18, (K.caseN || 0) + 6);
  return `Your agents go out into the taverns and halls with stories of ${K.king.name}: true ones, mostly. The realm listens.`; };
// what he does to you becomes your grievance
const _dm = DEM.keep.do; DEM.keep.do = function (s, a) { wrong(s, "keep", 15, `He took ${HD(a.ref).name} from you`); return _dm.apply(this, arguments); };
const _dw = DEM.ward.do; DEM.ward.do = function (s, a) { wrong(s, "ward", 10, "He holds your child at court"); return _dw.apply(this, arguments); };
const _dp = DEM.pillar.do; DEM.pillar.do = function (s, a) { wrong(s, "pillar", 5, "He took your best sword"); return _dp.apply(this, arguments); };
const _kp = keyePrice; keyePrice = function (s) { wrong(s, "arrest", 20, "He arrested you and stripped you"); return _kp.apply(this, arguments); };
const _tr = BL.keyeTraitor; BL.keyeTraitor = function (s) { wrong(s, "traitor", 15, "He named you a traitor"); return _tr.apply(this, arguments); };
// when you go to war with the crown, the realm judges your cause
BL.causeApply = function (s) {
  const K = s.crown, c = BL.cause(s), R = s.realm, out = []; K.causeJudged = { at: s.turn, word: c.word, n: c.n, king: K.king.name };
  if (c.word === "Righteous") { s.dyn && (s.dyn.liberator = 1); for (const id of BL.sworn(s)) { const L = R.hold[id].lord; if (L) L.op = clamp(L.op + 5, 0, 100); }
    const join = Object.keys(C.HOUSES).filter(h => h !== K.house && R.houses[h] && R.houses[h].op >= 10 && !R.houses[h].war && !R.aiwars.some(w => w.includes(h)) && BL.houseHoldings(s, h).length && chance(s, 0.4));
    for (const h of join) R.aiwars.push([h, K.house, ri(s, 6, 12)]);
    out.push(`The realm calls your cause just.${join.length ? ` ${join.map(h => `House ${HN(h)}`).join(" and ")} ${join.length === 1 ? "rises" : "rise"} with you.` : ""} Your sworn lords stand firmer.`); }
  else if (c.word === "Arguable") { s.infamy = (s.infamy || 0) + 3; out.push("The realm argues over your cause. Some call it just; some call it ambition."); }
  else { s.infamy = (s.infamy || 0) + 10; if (s.dyn) s.dyn.usurp = 1; for (const h in C.HOUSES) if (R.houses[h] && h !== K.house) R.houses[h].op = clamp(R.houses[h].op - 10, -100, 100);
    const gone = []; for (const id of BL.sworn(s)) { const L = R.hold[id].lord; if (!L) continue; L.op = clamp(L.op - 10, 0, 100); if (L.op < 40 && !BL.quiet(s, L) && chance(s, (40 - L.op) / 100)) { R.hold[id].liege = K.house; gone.push(L.name); } }
    out.push(`The realm sees nothing but naked ambition. Every house thinks less of you.${gone.length ? ` ${gone.join(", ")} won't follow you against the crown: ${gone.length === 1 ? "he goes" : "they go"} over to the King.` : ""}`); }
  chron(s, `Rose against ${K.king.name}. The realm called the cause: ${c.word.toLowerCase()}.`, true);
  return out.join(" ");
};
const _odw2 = BL.onDeclareWar; BL.onDeclareWar = function (s, h) { if (_odw2) _odw2.apply(this, arguments); const K = s.crown; if (K && K.house === h && KT(s) && !(K.causeJudged && K.causeJudged.king === K.king.name && s.turn - K.causeJudged.at < 8)) { const m = BL.causeApply(s); s._causeMsg = m; say(s, m); } };
// an event that sends you to war with the crown shows the verdict in its own result, not twice
BL.takeCause = s => { const m = s._causeMsg; s._causeMsg = null; if (!m) return ""; const i = s.report.lastIndexOf(m); if (i >= 0) s.report.splice(i, 1); return " " + m; };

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
    { t: "Show them everything", hint: "Hide nothing: he eases a little, but he knows your strength now.", go(s2) { KE(s2).heat = Math.max(0, KE(s2).heat - 4); return "You walk the knight round your walls and your yards yourself, and stop at each of them while it's counted."; } },
    { t: "Keep them at the gate", hint: "He'll wonder what you're hiding.", go(s2) { BL.keyeHeat(s2, 6, "You kept the King's envoy at the gate"); return "The envoy is given bread at the gate, and the gate is all there'll be to tell the King about."; } }] });
for (const [id, only] of [["keye_envoy", 0], ["keye_demand", 0], ["keye_spy", 1], ["keye_summons", 0], ["keye_arrest", 0], ["king_rising", 0]]) { const e = E.find(x => x.id === id); if (!e) continue; const w = f => typeof f === "function" ? function (s) { return BL.crownWord(s, f.apply(this, arguments), only); } : s => BL.crownWord(s, f, only), ch = e.choices;
  e.title = w(e.title); e.text = w(e.text); e.choices = function (s) { return (typeof ch === "function" ? ch.apply(this, arguments) : ch).map(c => Object.assign({}, c, { t: w(c.t), hint: c.hint ? w(c.hint) : c.hint, go: c.go && w(c.go) })); }; }
})(typeof window !== "undefined" ? window : globalThis);
