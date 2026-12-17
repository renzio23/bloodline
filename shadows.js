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
  return mode === "free" ? "The Envoy smiles. \"As you wish.\" Your shadows are his to send." : "\"Yours to command,\" says the Envoy. He doesn't sound pleased."; };

const shSkill = s => clamp(3 + BL.artRank(s), 1, 10);
const _ops = BL.operatives;
BL.operatives = function (s, type) {
  const out = _ops(s, type); if (!C.SHADOW_OK[type] || !s.intr) return out;
  const F = BL.shadowsFree(s);   // one button: the shadows are alike
  if (F.length) out.push({ ref: "sh:" + F[0], name: `A shadow${BL.shadowCount(s) > 1 ? ` (${F.length} of ${BL.shadowCount(s)} free)` : ""}`, skill: shSkill(s), kind: C.MISSIONS[type].kind, shadow: 1,
    desc: `The Envoy's. Never caught, never talks; a failure or a kill leaves signs of magic (suspicion). Can't cross holy ground.` });
  return out;
};
const _who = BL.missionWho;
BL.missionWho = function (s, ref) { return isSh(ref) ? null : _who(s, ref); };
const _odds = BL.missionOdds;
BL.missionOdds = function (s, type, ref, key, esc) {
  if (!isSh(ref)) return _odds.apply(this, arguments);
  if (!C.SHADOW_OK[type] || holy(key)) return 0;
  const M = C.MISSIONS[type], I = s.intr, [k, v] = String(key).split(":");
  const h = k === "h" ? v : k === "x" && s.realm.hold[v] ? (s.realm.hold[v].liege === "you" ? null : s.realm.hold[v].liege) : key === "heir" || key === "king" ? (s.crown && s.crown.house) : null;
  let p = M.base + (shSkill(s) - 5) * 0.05 - (C.HOUSE_WATCH[h] || 0) - ((I && I.wary[h]) || 0);
  if (type === "assassinate") { const t = BL.missionTargets(s, "assassinate").find(x => x.key === key); p -= t ? t.hard || 0 : 0; if (k === "x" && s.realm.hold[v] && s.realm.hold[v].liege === "you") p += 0.15; }
  if (s.suspicion >= 60) p -= 0.2;
  return clamp(p, 0.05, 0.9);
};
const _send = BL.sendMission;
BL.sendMission = function (s, type, ref, key, esc, byEnvoy) {
  if (!isSh(ref)) return _send.apply(this, arguments);
  if (!C.SHADOW_OK[type]) return "A shadow can't do that: it has no voice.";
  if (holy(key)) return "A shadow can't cross holy ground.";
  const i = +ref.slice(3); if (!BL.shadowsFree(s).includes(i)) return "That shadow is already out.";
  const t = BL.missionTargets(s, type).find(x => x.key === key); if (!t) return "No such target.";
  const mana = BL.shadowMana(s, type, key);
  if (!byEnvoy) { if (s.hero.mana < mana) return `It needs ${mana} mana.`; s.hero.mana -= mana; }
  const odds = BL.missionOdds(s, type, ref, key), I = s.intr;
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
  return `${m.envoy ? "One of the Envoy's shadows" : "Your shadow"} failed (${C.MISSIONS[m.type].name.toLowerCase()}, ${m.tname}) and went back into the dark. What it left behind has people talking about witchcraft. ${gain(s, { suspicion: 6 })}.`;
};
const _ma = BL.missionAfter;
BL.missionAfter = function (s, m, h, t, how) {
  if (!isSh(m.ref)) return _ma ? _ma.apply(this, arguments) : t;
  if (how === "ok" && m.type === "assassinate") t += ` The body was cold as frost and white as chalk. ${gain(s, { suspicion: 4 })}.`;
  else if (how !== "ok") t += ` ${gain(s, { suspicion: 3 })}.`;
  if (m.envoy) t = `The Envoy sent a shadow out${m.master ? " on his master's business" : ""}. ${t}`;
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

if (typeof module !== "undefined") { module.exports = BL; if (!root.BLCH) require("./chapters.js"); }
})(typeof window !== "undefined" ? window : globalThis);
