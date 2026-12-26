/* Bloodline v1.8.40 (Renzio, 17 Dec 2026: "Should I be able to send shadow assassins and shadow spies? The Pale Envoy could send
   them himself or on my command. But would that delete the need for real spies and assassins?"). His OK on this plan:
   - The shadows are dead things that move in the dark. You hold one from necromancy C, two at B, three at A, four at S.
   - They watch (spy, scout), burn (sabotage), steal and kill. They can't talk, bribe, charm, plant, turn a lord or carry an
     envoy's words, and they can't cross holy ground (nothing against the Church). Living spies keep all of that.
   - They cost mana, not gold, and they're never caught and never talk. A shadow that fails is gone back into the dark,
     but what it leaves (a drained body, a frost-cold room) points at magic: suspicion, not a house's anger. A kill always
     leaves something (+4 suspicion). An inquisitor on your trail (suspicion 60+) makes them a fifth less sure.
   - The Pale Envoy commands them, outside your council. You choose: on your command only (you send each one), or a free
     hand (he sends any idle shadow himself, pays the mana himself, and you hear after; a third of his errands serve his
     master, not you: your own sworn lords and your allies aren't safe). */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { chance, clamp, fmt, say, chron, pick, gain } = X;
root.BLSH = 1;

C.SHADOW_OK = { spy: 1, scout: 1, sabotage: 1, steal: 1, assassinate: 1 };
C.SHADOW_MANA = { spy: 5, scout: 5, sabotage: 10, steal: 10, assassinate: 25 };
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id) ? HD(id).name.replace(/^the /, "The ") : id;
const HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
BL.shadowCount = s => s.title >= 4 && s.origin ? Math.max(0, Math.min(4, BL.artRank(s) - 1)) : 0;
const SH = s => s.shadow || (s.shadow = { mode: "command", sent: 0, lost: 0 });
const isSh = ref => String(ref || "").startsWith("sh:");
const busy = (s, i) => !!(s.intr && s.intr.missions.some(m => m.ref === "sh:" + i));
BL.shadowsFree = s => { const out = []; for (let i = 1; i <= BL.shadowCount(s); i++) if (!busy(s, i)) out.push(i); return out; };
BL.shadowMana = (s, type, key) => type === "assassinate" ? (key === "king" ? 40 : key === "heir" ? 32 : 25) : C.SHADOW_MANA[type] || 10;
const holy = key => key === "church";
BL.shadowMode = s => SH(s).mode;
BL.setShadowMode = function (s, mode) { if (!["command", "free"].includes(mode)) return ""; SH(s).mode = mode;
  return BL.envoyGone(s) ? mode === "free" ? "You let go of them. They're gone before you've finished letting go." : "They come back, one at a time, and stand where you can nearly see them." : mode === "free" ? "The Envoy smiles. \"As you wish.\" Your shadows are his to send." : "\"Yours to command,\" says the Envoy. He doesn't sound pleased."; };

const shSkill = s => clamp(3 + BL.artRank(s), 1, 10);

/* v7.10.1 (Renzio: "the dead are better killers. They don't sleep, breathe, tire or talk, but a shadow has a worse chance than a living spy"):
   one table for every killing the dead are sent to. A shadow is the surest quiet killer there is, and surer as your necromancy grows; then the
   fallen legends, then a death knight by how long he's served you. What it costs: nobody takes it for a fall on the stairs. Suspicion, and whoever's
   lost somebody guards against the dead for five years ("Blessed doors": s.intr.ward), which is nothing to a living man. The King always does. */
C.DEAD_KILL = { shadow: [0.61, 0.643, 0.677, 0.71], legend: 0.63, dk: [0.45, 0.52, 0.57], revenant: 0.5, wight: 0.47 };
C.WARD_FOR = 20; C.WARD_COST = 0.25; C.KILL_SUSPICION = 8;
const lordKey = (s, key) => String(key).startsWith("x:") && s.realm.hold[key.slice(2)];
BL.wardKey = (s, key) => BL.keyHouse(s, String(key)) || (lordKey(s, key) ? String(key) : null);
BL.warded = (s, key) => { const k = C.HOUSES[key] ? key : BL.wardKey(s, key); return !!(k && s.intr && s.intr.ward && s.intr.ward[k] > s.turn); };
BL.wardDoors = (s, k) => { if (k) (s.intr.ward = s.intr.ward || {})[k] = s.turn + C.WARD_FOR; };
function deadKill(s, base, key) {
  const h = BL.keyHouse(s, key), t = BL.missionTargets(s, "assassinate").find(x => x.key === key), r = lordKey(s, key);
  let p = base - (C.HOUSE_WATCH[h] || 0) - ((s.intr && s.intr.wary || {})[h] || 0) - (t ? t.hard || 0 : 0) - (BL.kingWatch ? BL.kingWatch(s, key) : 0);
  if (key === "king" || key === "heir") p -= key === "king" ? 0.12 : 0.08;   // the Church sleeps under the same roof
  if (r && r.liege === "you") p += 0.15;
  if (BL.warded(s, key)) p -= C.WARD_COST;
  if (s.suspicion >= 60) p -= 0.2;
  return clamp(p, 0.05, 0.85);
}
const afterDead = function (s, m, h) { const k = h || (lordKey(s, m.key) ? m.key : null), was = k && BL.warded(s, k); BL.wardDoors(s, k);
  return ` ${gain(s, { suspicion: C.KILL_SUSPICION })}.${!k || was ? "" : ` ${h ? `House ${HN(h)} has` : `${hm(m.key.slice(2))} has`} sent for priests: blessed doors, and a light in every passage.`}`; };
const _ops = BL.operatives;
BL.operatives = function (s, type) {
  const out = _ops(s, type); if (!C.SHADOW_OK[type] || !s.intr) return out;
  const F = BL.shadowsFree(s);   // one button: the shadows are alike
  if (F.length) out.push({ ref: "sh:" + F[0], name: `A shadow${BL.shadowCount(s) > 1 ? ` (${F.length} of ${BL.shadowCount(s)} free)` : ""}`, skill: shSkill(s), kind: C.MISSIONS[type].kind, shadow: 1,
    desc: `${BL.envoyGone(s) ? "" : "The Envoy's. "}Never caught, never talks; a failure or a kill leaves signs of magic (suspicion). Can't cross holy ground.` });
  return out;
};
const _who = BL.missionWho;
BL.missionWho = function (s, ref) { return isSh(ref) ? null : _who(s, ref); };
const _odds = BL.missionOdds;
BL.missionOdds = function (s, type, ref, key, esc) {
  if (!isSh(ref)) return _odds.apply(this, arguments);
  if (!C.SHADOW_OK[type] || holy(key)) return 0;
  if (type === "assassinate") return deadKill(s, C.DEAD_KILL.shadow[clamp(BL.artRank(s) - 2, 0, 3)], key);
  const M = C.MISSIONS[type], I = s.intr, [k, v] = String(key).split(":");
  const h = k === "h" || k === "k" ? v : k === "x" && s.realm.hold[v] ? (s.realm.hold[v].liege === "you" ? null : s.realm.hold[v].liege) : key === "heir" || key === "king" ? (s.crown && s.crown.house) : null;
  let p = M.base + (shSkill(s) - 5) * 0.05 - (C.HOUSE_WATCH[h] || 0) - ((I && I.wary[h]) || 0);
  if (s.suspicion >= 60) p -= 0.2;
  return clamp(p, 0.05, 0.9);
};
// the Envoy's master's own errands: none of your art goes into them, so your lords and your friends are in no more danger than they ever were
const masterOdds = (s, key) => { const h = BL.keyHouse(s, key), r = lordKey(s, key), t = BL.missionTargets(s, "assassinate").find(x => x.key === key);
  return clamp(C.MISSIONS.assassinate.base + (shSkill(s) - 5) * 0.05 - (C.HOUSE_WATCH[h] || 0) - (s.intr.wary[h] || 0) - (t ? t.hard || 0 : 0) + (r && r.liege === "you" ? 0.15 : 0) - (BL.warded(s, key) ? C.WARD_COST : 0) - (s.suspicion >= 60 ? 0.2 : 0), 0.05, 0.9); };
const _send = BL.sendMission;
BL.sendMission = function (s, type, ref, key, esc, byEnvoy) {
  if (!isSh(ref)) return _send.apply(this, arguments);
  if (!C.SHADOW_OK[type]) return "A shadow can't do that: it has no voice.";
  if (holy(key)) return "A shadow can't cross holy ground.";
  const i = +ref.slice(3); if (!BL.shadowsFree(s).includes(i)) return "That shadow is already out.";
  const t = BL.missionTargets(s, type).find(x => x.key === key); if (!t) return "No such target.";
  const mana = BL.shadowMana(s, type, key);
  if (!byEnvoy) { if (s.hero.mana < mana) return `It needs ${mana} mana.`; s.hero.mana -= mana; }
  const odds = byEnvoy === "master" && type === "assassinate" ? masterOdds(s, key) : BL.missionOdds(s, type, ref, key), I = s.intr;
  const m = { id: I.next++, type, ref, key, who: byEnvoy ? "The shadow" : "Your shadow", tname: t.name, left: 1, odds, at: s.turn, shadow: 1, envoy: byEnvoy ? 1 : 0, master: byEnvoy === "master" ? 1 : 0 };
  I.missions.push(m); SH(s).sent++;
  return byEnvoy ? "" : `A shadow goes out into the dark: ${C.MISSIONS[type].name.toLowerCase()} (${t.name}). ${mana} mana. About ${Math.round(odds * 100)}%, back next season.`;
};
const _slip = BL.slipMult;
BL.slipMult = function (s, m) { return isSh(m.ref) ? 1 : (_slip ? _slip.apply(this, arguments) : 1); };
// a shadow is never caught: whatever it leaves behind points at magic, not at a house
const _oc = BL.onCaught;
BL.onCaught = function (s, m, h, o) {
  if (!isSh(m.ref)) return _oc ? _oc.apply(this, arguments) : null;
  SH(s).lost++;
  return `${m.envoy ? BL.envoyGone(s) ? "A shadow you hadn't sent" : "One of the Envoy's shadows" : "Your shadow"} failed (${C.MISSIONS[m.type].name.toLowerCase()}, ${m.tname}) and went back into the dark. What it left behind has people talking about witchcraft. ${gain(s, { suspicion: 6 })}.`;
};
const _ma = BL.missionAfter;
BL.missionAfter = function (s, m, h, t, how) {
  if (!isSh(m.ref)) return _ma ? _ma.apply(this, arguments) : t;
  if (how === "ok" && m.type === "assassinate") t += ` The body was cold as frost and white as chalk.${afterDead(s, m, h)}`;
  else if (how !== "ok") t += ` ${gain(s, { suspicion: 3 })}.`;
  if (m.envoy) t = `${BL.envoyGone(s) ? `A shadow went out by itself${m.master ? ", on its old master's business" : ""}` : `The Envoy sent a shadow out${m.master ? " on his master's business" : ""}`}. ${t}`;
  return t;
};

// the free hand: each season the Envoy sends idle shadows himself
function envoySeason(s) {
  if (SH(s).mode !== "free" || !s.intr || s.title < 4) return;
  const R = s.realm;
  for (const i of BL.shadowsFree(s)) {
    if (!chance(s, 0.4)) continue;
    const master = chance(s, 1 / 3);
    let type, key;
    if (master) {   // his master's errands: anyone at all, your own people included
      const own = BL.sworn(s).filter(id => R.hold[id].lord && !R.hold[id].lord.head), allies = Object.keys(R.houses).filter(h => BL.isAlly && BL.isAlly(s, h));
      const kill = BL.missionTargets(s, "assassinate").filter(x => x.key.startsWith("x:") && (own.includes(x.key.slice(2)) || allies.includes(x.house)));
      if (kill.length && chance(s, 0.5)) { type = "assassinate"; key = pick(s, kill).key; }
      else { const T = BL.missionTargets(s, "spy").filter(x => !holy(x.key)); if (T.length) { type = "spy"; key = pick(s, T).key; } }
    } else {
      const war = BL.atWar ? BL.atWar(s) : [];
      const kill = BL.missionTargets(s, "assassinate").filter(x => x.house && war.includes(x.house) && x.key.startsWith("x:"));
      const sab = BL.missionTargets(s, "sabotage");
      const spy = BL.missionTargets(s, "spy").filter(x => !holy(x.key) && !(s.intr.intel[x.house] > s.turn));
      const opts = [].concat(kill.length ? [["assassinate", kill]] : [], sab.length ? [["sabotage", sab]] : [], spy.length ? [["spy", spy]] : []);
      if (opts.length) { const o = pick(s, opts); type = o[0]; key = pick(s, o[1]).key; }
    }
    if (type && key) BL.sendMission(s, type, "sh:" + i, key, null, master ? "master" : 1);
  }
}
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); if (!s.dead) envoySeason(s); };

/* v2.8.17 (Renzio: "skeletons and ghouls can carry out simple tasks while the humanoid intelligent ones can do more advanced tasks
   like spy and steal money or crops"): your own dead as agents, beside the Envoy's shadows. The thinking dead (death knights, wights,
   revenants, fallen legends) go by name: spy, scout, burn, steal a book, rob a treasury, kill. Skeletons and ghouls go twenty at a
   time on simple jobs: scout, burn, carry off grain. Paid in mana, never caught alive and never talk; a failure is usually just driven
   off (suspicion), now and then destroyed. Out for the season: they can't be summoned or hunt. Beasts and sovereigns don't go. */
Object.assign(C.MISSIONS, {
  rob: { cost: 0, name: "Rob a treasury", kind: "spy", base: 0.55, left: 1, tgt: "house", dead: 1, blame: 6, desc: "One of your thinking dead walks into a great house's counting room at night. A purse of gold, and a house that counts twice from now on." },
  raid: { cost: 0, name: "Carry off grain", kind: "blade", base: 0.6, left: 1, tgt: "house", dead: 1, band: 1, blame: 4, desc: "Twenty of your dead empty a house's outlying barns by night. Food for you; the farmers will talk." }
});
C.DEAD_OK = { spy: 1, scout: 1, sabotage: 1, steal: 1, assassinate: 1, rob: 1 };
C.BAND_OK = { scout: 1, sabotage: 1, raid: 1 };
C.BAND_N = 20;
const isUd = ref => String(ref || "").startsWith("ud:");
const udOut = s => (s.intr ? s.intr.missions : []).filter(m => isUd(m.ref));
// v3.1.3 (Renzio: an errand should cost you): the thinking dead rest a full season after they come back
const udRest = s => (s.intr.udRest = s.intr.udRest || {});
const resting = (s, ref) => !!(s.intr && s.intr.udRest && s.intr.udRest[ref] > s.turn) && !udOut(s).some(m => m.ref === ref);
BL.deadResting = resting;
BL.deadAway = s => udOut(s).map(m => m.ref).concat(s.intr && s.intr.udRest ? Object.keys(s.intr.udRest).filter(r => resting(s, r)) : []);
const thinking = c => c && !c.sov && (c.fl || c.key === "revenant" || c.key === "wight");
BL.deadAgents = function (s) {
  if (!s.origin || !s.hollow || !s.intr || s.title < 4) return [];
  const H = s.hollow, away = BL.deadAway(s), out = [];
  (H.dkNames || []).forEach((n, i) => out.push({ ref: "ud:dk:" + n, name: n, skill: 4 + BL.ubRank((H.dkXp || [])[i] || 0), kill: C.DEAD_KILL.dk[BL.ubRank((H.dkXp || [])[i] || 0)], what: `death knight, ${BL.ubTitle((H.dkXp || [])[i] || 0)}` }));
  for (const c of H.creatures || []) if (thinking(c) && c.name) out.push({ ref: "ud:cr:" + c.name, name: c.name, kill: c.fl ? C.DEAD_KILL.legend : c.key === "revenant" ? C.DEAD_KILL.revenant + ((c.cmd || 0) >= 4 ? 0.03 : 0) : C.DEAD_KILL.wight, skill: c.fl ? 7 : c.key === "revenant" ? 5 + ((c.cmd || 0) >= 4 ? 1 : 0) : 5, what: c.fl ? "fallen legend" : c.key === "revenant" ? "revenant" : "wight" });
  const bandFree = k => (H[k] || 0) - C.BAND_N * away.filter(r => r === "ud:band:" + k).length >= C.BAND_N;
  for (const k of ["skeleton", "ghoul"]) if ((H[k] || 0) >= C.BAND_N) out.push({ ref: "ud:band:" + k, name: `${C.BAND_N} ${k === "skeleton" ? "skeletons" : "ghouls"}`, skill: 3, band: 1, what: "a band", free: bandFree(k) });
  for (const o of out) if (!o.band) { o.free = !away.includes(o.ref); o.rest = resting(s, o.ref); }
  return out;
};
// v7.10.1 (Renzio: "if one of my dead is out or resting, show him greyed with the reason")
BL.deadNotNow = (s, type) => BL.deadAgents(s).filter(o => !o.free && !o.band && C.DEAD_OK[type]).map(o => { const m = udOut(s).find(m => m.ref === o.ref), n = m ? m.left : Math.max(1, (s.intr.udRest[o.ref] || 0) - s.turn); return { ref: o.ref, name: `${o.name} (${o.what})`, why: m ? `Out: ${C.MISSIONS[m.type].name.toLowerCase()}. Back in ${n} season${n > 1 ? "s" : ""}.` : `Resting. ${n} more season${n > 1 ? "s" : ""}.` }; })
  .concat(C.SHADOW_OK[type] && BL.shadowCount(s) && !BL.shadowsFree(s).length ? [{ ref: "sh:0", name: "A shadow", why: BL.shadowCount(s) > 1 ? "All of them are out." : "It's out." }] : []);
// what sending somebody costs, whoever they are; and the best you could do quietly, and loudly
BL.misMana = (s, type, key, o) => o.shadow ? BL.shadowMana(s, type, key) : o.dead ? BL.deadMana(s, type, key, o.ref) : 0;
BL.nightBest = function (s, type, key) { const O = BL.operatives(s, type).map(o => ({ o, p: BL.missionOdds(s, type, o.ref, key) || 0, loud: BL.missionLoud(type, o.ref) ? 1 : 0 })), top = f => Math.max(0, ...O.filter(f).map(x => x.p)); return { n: O.length, quiet: top(x => !x.loud), loud: top(x => x.loud), living: O.some(x => !x.o.dead && !x.o.shadow), dead: O.some(x => x.o.dead), shadow: O.some(x => x.o.shadow) }; };
const udOf = (s, ref) => BL.deadAgents(s).find(o => o.ref === ref) || null;
BL.deadMana = (s, type, key, ref) => String(ref).startsWith("ud:band:") ? 6 : type === "rob" ? 8 : Math.max(3, Math.round(BL.shadowMana(s, type, key) * 0.6));
const _ops2 = BL.operatives;
BL.operatives = function (s, type) {
  const M = C.MISSIONS[type], out = M && M.dead ? [] : _ops2(s, type);
  if (!M) return out;
  for (const o of BL.deadAgents(s)) if (o.free && (o.band ? C.BAND_OK[type] : C.DEAD_OK[type]))
    out.push({ ref: o.ref, name: `${o.name} (${o.what})`, skill: o.skill, kind: M.kind, dead: 1,
      desc: o.band ? "Clumsy but cheap. Never talk. A failure leaves bones in a field: more suspicion." : "Never caught alive and never talk. A failure is usually just driven off; now and then destroyed." });
  return out;
};
const _who2 = BL.missionWho;
BL.missionWho = function (s, ref) { if (!isUd(ref)) return _who2(s, ref); const o = udOf(s, ref); return o ? { name: o.name, skill: o.skill } : null; };
const _cost2 = BL.missionCost;
BL.missionCost = function (s, type, key) { return C.MISSIONS[type] && C.MISSIONS[type].dead ? 0 : _cost2.apply(this, arguments); };
const _odds2 = BL.missionOdds;
BL.missionOdds = function (s, type, ref, key, esc) {
  if (!isUd(ref)) return _odds2.apply(this, arguments);
  const o = udOf(s, ref), M = C.MISSIONS[type]; if (!o || !M || holy(key)) return 0;
  if (type === "assassinate") return o.band ? 0 : deadKill(s, o.kill, String(key));
  const h = String(key).startsWith("h:") ? key.slice(2) : key.startsWith("x:") && s.realm.hold[key.slice(2)] ? s.realm.hold[key.slice(2)].liege : null;
  let p = M.base + (o.skill - 5) * 0.05 - (C.HOUSE_WATCH[h] || 0) - ((s.intr.wary || {})[h] || 0) - (o.band && !M.band ? 0.1 : 0);
  if (s.suspicion >= 60) p -= 0.2;
  return clamp(p, 0.05, 0.9);
};
const _send2 = BL.sendMission;
BL.sendMission = function (s, type, ref, key, esc) {
  if (!isUd(ref)) return _send2.apply(this, arguments);
  const o = udOf(s, ref); if (!o || !o.free) return "They're already out.";
  if (!(o.band ? C.BAND_OK[type] : C.DEAD_OK[type])) return o.band ? "Mindless dead can't do that." : "The dead can't do that: they have no voice.";
  if (holy(key)) return "The dead can't cross holy ground.";
  const t = BL.missionTargets(s, type).find(x => x.key === key); if (!t) return "No such target.";
  const mana = BL.deadMana(s, type, key, ref); if (s.hero.mana < mana) return `It needs ${mana} mana.`;
  s.hero.mana -= mana;
  const odds = BL.missionOdds(s, type, ref, key), I = s.intr;
  I.missions.push({ id: I.next++, type, ref, key, who: o.name, tname: t.name, left: 1, odds, at: s.turn, dead: 1 });
  if (!o.band) udRest(s)[ref] = s.turn + 2;   // v3.1.3: out this season, then a season's rest
  return `${o.name} ${o.band ? "shamble" : "goes"} out into the dark: ${C.MISSIONS[type].name.toLowerCase()} (${t.name}). ${mana} mana. About ${Math.round(odds * 100)}%. ${o.band ? "Back next season." : "Back at the season's end, then a season's rest before you can call on them again."}`;
};
function destroyDead(s, ref) {
  const H = s.hollow, [, k, n] = ref.split(":");
  if (k === "dk") { const i = (H.dkNames || []).indexOf(n); if (i < 0) return false; H.dkNames.splice(i, 1); if (H.dkXp) H.dkXp.splice(i, 1); H.deathknight = Math.max(0, (H.deathknight || 0) - 1); return true; }
  if (k === "cr") { const i = (H.creatures || []).findIndex(c => c.name === n); if (i < 0) return false; H.creatures.splice(i, 1); return true; }
  if (k === "band") { H[n] = Math.max(0, (H[n] || 0) - C.BAND_N); return true; }
  return false;
}
const _slip2 = BL.slipMult;
BL.slipMult = function (s, m) { return isUd(m.ref) ? 1 : (_slip2 ? _slip2.apply(this, arguments) : 1); };
const _oc2 = BL.onCaught;
BL.onCaught = function (s, m, h, o) {
  if (!isUd(m.ref)) return _oc2 ? _oc2.apply(this, arguments) : null;
  const band = m.ref.startsWith("ud:band:"), what = `${C.MISSIONS[m.type].name.toLowerCase()}, ${m.tname}`;
  if (chance(s, band ? 0.5 : 0.15) && destroyDead(s, m.ref)) {
    const t = band ? `${m.who} were caught in the open (${what}) and burned in a field. ${gain(s, { suspicion: 8 })}.` : `${m.who} was cornered (${what}) and destroyed: fire and iron, and a priest saying the words. ${gain(s, { suspicion: 8 })}.`;
    chron(s, band ? `${m.who} of yours were burned in a field near ${m.tname}.` : `${m.who} was destroyed on a night errand (${m.tname}).`); return t;
  }
  return `${m.who} ${band ? "were" : "was"} seen (${what}) and driven off into the dark. People are talking about the walking dead. ${gain(s, { suspicion: band ? 6 : 5 })}.`;
};
const _ma2 = BL.missionAfter;
BL.missionAfter = function (s, m, h, t, how) {
  if (!isUd(m.ref)) return _ma2 ? _ma2.apply(this, arguments) : t;
  const band = m.ref.startsWith("ud:band:");
  if (how === "ok" && m.type === "assassinate") t += `${m.key.startsWith("k:") ? "" : " They found the body with its throat crushed and frost on the sheets."}${afterDead(s, m, h)}`;
  else if (how === "ok" && band) t += ` ${gain(s, { suspicion: 2 })}.`;
  else if (how !== "ok") t += ` ${gain(s, { suspicion: band ? 4 : 3 })}.`;
  if (how === "ok" && !band && s.hollow) { const i = (s.hollow.dkNames || []).indexOf(m.who); if (i >= 0 && s.hollow.dkXp) s.hollow.dkXp[i] = (s.hollow.dkXp[i] || 0) + 1; }
  return t;
};
// v2.8.20: what a robbery brings (60-180 gold by the house's size; half the time 20 more) and a raid (30-50 food)
BL.robHaul = (s, h) => 60 + Math.round(Math.min(120, BL.houseStrength(s, h) / 200));
BL.deadHaul = (s, type, key) => { const h = String(key).startsWith("h:") ? key.slice(2) : null; return type === "rob" && h ? `about ${fmt(BL.robHaul(s, h) + 10)} gold` : type === "raid" ? "30-50 food" : ""; };
const _me2 = BL.missionEffect;
BL.missionEffect = function (s, m, h, nm) {
  if (m.type === "rob") { const g = BL.robHaul(s, h) + (chance(s, 0.5) ? 20 : 0); s.realm.houses[h].op -= 2;
    return `${nm} came back from House ${HN(h)}'s counting room with a purse: ${gain(s, { gold: g })}. They'll count twice from now on.`; }
  if (m.type === "raid") { const f = 30 + (chance(s, 0.5) ? 20 : 0);
    return `${nm} came back from House ${HN(h)}'s barns dragging sacks: ${gain(s, { food: f })}. By morning the farmers were talking of ghosts.`; }
  return _me2 ? _me2(s, m, h, nm) : "";
};
// out for the season: not in any summon or hunt
const _cl2 = BL.clampSummon;
BL.clampSummon = function (s, sel, where) {
  const out = _cl2.apply(this, arguments), away = BL.deadAway(s); if (!away.length) return out;
  const H = s.hollow, dkOut = away.filter(r => r.startsWith("ud:dk:")).length;
  out.deathknight = Math.min(out.deathknight, Math.max(0, (H.deathknight || 0) - dkOut));
  for (const k of ["skeleton", "ghoul"]) out[k] = Math.min(out[k], Math.max(0, (H[k] || 0) - C.BAND_N * away.filter(r => r === "ud:band:" + k).length));
  out.creatures = out.creatures.filter(i => !(H.creatures[i] && away.includes("ud:cr:" + H.creatures[i].name)));
  const gone = i => away.includes("ud:dk:" + (H.dkNames || [])[i]);
  if (Number.isInteger(out.lead) && gone(out.lead)) { const j = (H.dkNames || []).findIndex((n, i) => !gone(i)); out.lead = j >= 0 && out.deathknight ? j : null; }
  if (out.co) out.co = out.co.filter(i => !gone(i));
  if (Number.isInteger(out.glead) && !out.creatures.includes(out.glead)) out.glead = null;
  if (out.gco) out.gco = out.gco.filter(i => out.creatures.includes(i));
  return out;
};

if (typeof module !== "undefined") module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
