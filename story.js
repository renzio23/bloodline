/* Bloodline v2.3.2 (Bloodline 2.0, phase 4): story beats per chapter, with a cast.
   Each chapter (the climb, your lands, the crown, the reign, the tide) has three beats, each a short scene with someone
   the game already knows: your captain, your spouse, your heir, your First Pillar, a sworn lord, Hierarch Anselm,
   a sovereign who kneels to you, a rival. They come in order as the chapter goes on (the first after half a year, then
   at least a year apart), only when the person they need is there, once per chapter. Small, clear stakes; the point is
   that something is always happening, and that the people around you have faces and remember.
   State: s.chap.cur.beats = n (how many of this chapter's beats you've had). */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { clamp, chron, cap, fmt } = X;
root.BLST = 1;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const GS = [1, 2, 5, 14, 25, 70, 180];
const g = (s, n) => Math.max(1, Math.round(n * GS[Math.max(0, Math.min(6, s.title))]));
const he = p => p && p.sex === "f" ? "she" : "he", his = p => p && p.sex === "f" ? "her" : "his", him = p => p && p.sex === "f" ? "her" : "him";
const st = (s, k) => s.hero.stats[k];

// the cast: who's there to play each part (null when no one is)
const gone = p => !!(BL.absent && BL.absent(p));   // v7.8.0: in a cell, taken, or away: not in this scene
const cast = {
  captain: s => { const c = (s.companies || []).find(x => x.captain && x.men > 0 && !x.band && !gone(x.captain)); return c ? c.captain : null; },
  spouse: s => { const p = BL.spouse && BL.spouse(s); return p && !p.dead && !gone(p) ? p : null; },
  heir: s => { const h = BL.heir && BL.heir(s); return h && !h.ward && !gone(h) && BL.kidAge(s, h) >= 8 ? h : null; },
  pillar: s => s.court && (s.court.wall.find(w => w.keeper && !gone(w)) || s.court.wall.find(w => !gone(w))) || null,
  lord: s => { const W = s.realm ? BL.sworn(s) : []; const id = W.slice().sort((a, b) => s.realm.hold[a].lord.op - s.realm.hold[b].lord.op)[0]; return id ? Object.assign({ id }, s.realm.hold[id].lord) : null; },
  lords2: s => { const W = s.realm ? BL.sworn(s) : []; return W.length >= 2 ? [W[0], W[1]] : null; },
  sov: s => { const L = BL.sovOwned ? BL.sovOwned(s) : []; return L.length ? L[0] : null; },
  rival: s => s.dep && (s.dep.rivals || []).find(r => !r.done) || null
};
const nm = p => p ? p.name : "";
const bond = (s, n) => { if (s.pop) s.pop.bond = clamp(s.pop.bond + n, -100, 100); };
const fav = (s, n) => { if (s.pop) s.pop.fav = clamp(s.pop.fav + n, 0, 100); };
const lordOp = (s, id, n) => { const L = s.realm && s.realm.hold[id] && s.realm.hold[id].lord; if (L) L.op = clamp(L.op + n, 0, 100); };

// per chapter kind: the beats in order, each [event id, who it needs]
C.BEATS = {
  climb: [["st_pay", "captain"], ["st_rival_co", null], ["st_lords_eye", null]],
  land: [["st_harvest", null], ["st_boundary", "lords2"], ["st_heavy", "spouse"]],
  crown: [["st_hierarch", null], ["st_rival_heir", null], ["st_first_sword", "heir"]],
  reign: [["st_petition", null], ["st_sov_argues", "sov"], ["st_heir_asks", "heir"]],
  tide: [["st_watch", "pillar"], ["st_village", null], ["st_pillar_oath", "pillar"]]
};
const CUR = s => s.chap && s.chap.cur;
BL.beatsLeft = s => { const ch = CUR(s); return ch && C.BEATS[ch.kind] ? C.BEATS[ch.kind].length - (ch.beats || 0) : 0; };

const _rs = BL.realmSeason;
BL.realmSeason = function (s) {
  if (_rs) _rs.apply(this, arguments);
  const ch = CUR(s); if (!ch || s.dead || !C.BEATS[ch.kind]) return;
  const k = ch.beats || 0, L = C.BEATS[ch.kind]; if (k >= L.length) return;
  if (s.turn - ch.start < 2 + 4 * k || (ch.beatAt && s.turn - ch.beatAt < 4)) return;
  if (s.queue.some(q => /^st_/.test(q)) || s.queue.length > 2) return;
  const [id, need] = L[k];
  const e = E.find(x => x.id === id), ok = (() => { try { return (!need || cast[need](s)) && (!e || !e.valid || e.valid(s, {})); } catch (er) { return false; } })();
  if (!ok) { if (s.turn - ch.start > 2 + 4 * k + 16) ch.beats = k + 1; return; }   // no one to play the part (or the scene doesn't fit) for four years: skip it
  s.queue.push(id);
};
const done = s => { const ch = CUR(s); if (ch) { ch.beats = (ch.beats || 0) + 1; ch.beatAt = s.turn; } };

/* ---------- the climb ---------- */
ev({ id: "st_pay", valid: s => !!cast.captain(s), title: s => `${nm(cast.captain(s))} asks for the men`,
  text: s => { const c = cast.captain(s); return `${nm(c)} finds you after supper. "The men have been talking. Winter's coming, they've seen what other companies pay. I said I'd ask." ${cap(he(c))} doesn't say what ${he(c)}'ll tell them if you say no, but ${he(c)} doesn't have to.`; },
  choices: [
    { t: "Pay them early", hint: s => `${fmt(g(s, 6))} gold. Your men remember.`, req: s => s.gold < g(s, 6) ? "Not enough gold." : null, go(s, h) { done(s); s.gold -= g(s, 6); bond(s, 8); return `They cheer you by name in the yard that night. ${nm(cast.captain(s))} just nods, as if ${he(cast.captain(s))} knew you would.`; } },
    { t: "Hold firm", hint: "Fair pay, paid on time. Nothing more.", go(s, h) { done(s); bond(s, -4); return `"Fair pay, on time," you say. ${nm(cast.captain(s))} takes it back to them. A few grumble. None leave. ${h.gain(s, { renown: 1 })}.`; } }] });
ev({ id: "st_rival_co", valid: s => s.title >= 1, title: "The Gilded Hounds",
  text: "A rival company, the Gilded Hounds, has been underbidding you for every contract in the region, and their captain, Ser Rennick Ashe, tells anyone who'll listen that your banner is for hire by the hour.",
  choices: [
    { t: "Buy their best men away", hint: s => `${fmt(g(s, 10))} gold. Some of his sergeants are for sale.`, req: s => s.gold < g(s, 10) ? "Not enough gold." : null, go(s, h) { done(s); s.gold -= g(s, 10); const n = Math.max(10, Math.round(BL.men(s) * 0.08)); const t = h.hireFree(s, "infantry", n, "the Hounds' deserters"); return `Rennick wakes to find his best sergeants gone, and their men with them.${t} ${h.gain(s, { renown: 3 })}.`; } },
    { t: "Let the work speak", hint: "Ignore him; renown comes slower but cleaner.", go(s, h) { done(s); return `You let him talk. By spring, the contracts that matter come to you anyway. ${h.gain(s, { renown: 4 })}.`; } }] });
ev({ id: "st_lords_eye", valid: s => s.title >= 2, title: "A lord's eye",
  text: s => { const L = s.realm && s.realm.liege && C.HOUSES[s.realm.liege] ? C.HOUSES[s.realm.liege] : C.HOUSES[Object.keys(C.HOUSES)[0]]; return `A steward in ${L.name} colours watches your men drill for an afternoon, then asks to see you. "${L.head} has heard of you. ${L.head} likes captains who keep their word. Would you, if the call came?"`; },
  choices: [
    { t: "I'd come", hint: "A name worth knowing in a great house.", go(s, h) { done(s); s.flags.lordsEye = 1; return `"Good," says the steward, and writes your name in a small book. ${h.gain(s, { renown: 5 })}.`; } },
    { t: "My sword is my own", go(s, h) { done(s); return `The steward smiles thinly. "They all say that, until the land is offered." ${h.gain(s, { renown: 2 })}.`; } }] });

/* ---------- your lands ---------- */
ev({ id: "st_harvest", valid: s => s.title >= 4, title: "The first harvest",
  text: s => `Your steward brings the year's accounts: a fair harvest, and every village waiting to see what kind of ${s.hero.sex === "f" ? "lady" : "lord"} you'll be. "We could take the full tithe, ${s.hero.sex === "f" ? "my lady" : "my lord"}. Or leave them a little. They'll remember either."`,
  choices: [
    { t: "Leave them a little", hint: s => `${fmt(Math.min(s.gold, g(s, 8)))} gold less. The people's favour.`, go(s, h) { done(s); s.gold = Math.max(0, s.gold - g(s, 8)); fav(s, 8); return "In the villages they drink your health. It's a small thing; they won't forget it."; } },
    { t: "Take the full tithe", hint: "The treasury, this once.", go(s, h) { done(s); fav(s, -4); return `The carts come in heavy. ${h.gain(s, { gold: g(s, 8) })}.`; } }] });
ev({ id: "st_boundary", valid: s => !!cast.lords2(s), title: "A boundary stone",
  text: s => { const [a, b] = cast.lords2(s), A = s.realm.hold[a].lord, B = s.realm.hold[b].lord; return `${A.name} and ${B.name} both swear the old boundary stone stood on their side of the stream, and both have men camped by it. They want your judgement, not a priest's.`; },
  choices: s => { const [a, b] = cast.lords2(s), A = s.realm.hold[a].lord, B = s.realm.hold[b].lord; return [
    { t: `For ${A.name}`, go(s2, h) { done(s2); lordOp(s2, a, 12); lordOp(s2, b, -10); return `${A.name} thanks you loudly. ${B.name} says nothing at all, which is worse.`; } },
    { t: `For ${B.name}`, go(s2, h) { done(s2); lordOp(s2, b, 12); lordOp(s2, a, -10); return `${B.name} thanks you loudly. ${A.name} rides home without a word.`; } },
    { t: "Split it down the stream", hint: "Presence: will both accept?", go(s2, h) { done(s2); if (h.chance(s2, 0.3 + st(s2, "presence") * 0.03)) { lordOp(s2, a, 5); lordOp(s2, b, 5); return "Both grumble. Both accept. Both tell their friends you were fair."; } lordOp(s2, a, -5); lordOp(s2, b, -5); return "Neither is satisfied; both think you favoured the other."; } }]; } });
ev({ id: "st_first_sword", valid: s => !!cast.heir(s), title: s => `${nm(cast.heir(s))}'s first sword`,
  text: s => { const k = cast.heir(s); return `${nm(k)} has been watching your men drill from the wall every morning, wooden sword in hand. Today ${he(k)} comes down and asks who'll teach ${him(k)} properly.`; },
  choices: [
    { t: "I will", hint: "Your season's evenings. The bond between you.", go(s, h) { done(s); const k = cast.heir(s); k.sword = (k.sword || 0) + 40; k.bond = clamp((k.bond || 50) + 10, 0, 100); return `Every evening, in the yard, until the light goes. ${nm(k)} is clumsy, then less clumsy. You find you look forward to it.`; } },
    { t: "The master-at-arms will", go(s, h) { done(s); const k = cast.heir(s); k.sword = (k.sword || 0) + 25; return `${nm(k)} trains with the master-at-arms. ${cap(he(k))} gets better, and looks up at your window now and then.`; } }] });

/* ---------- the crown ---------- */
ev({ id: "st_hierarch", valid: s => !!s.crown, title: "Dinner with the Hierarch",
  text: s => `${BL.hierarch(s)} invites you to dine at ${C.CHURCH.seat}: a plain table, good wine, and questions about your faith that sound idle and aren't. ${s.origin ? `${cap(BL.hierHis(s))} eyes rest on your hands a moment too long.` : ""}`,
  choices: [
    { t: "Speak of piety", hint: "Presence. The Church's opinion.", go(s, h) { done(s); if (h.chance(s, 0.35 + st(s, "presence") * 0.03)) { s.crown.church.op = clamp(s.crown.church.op + 10, -100, 100); return `${cap(BL.hierHe(s))} seems satisfied. ${s.origin ? h.gain(s, { suspicion: -4 }) + "." : ""}`; } s.crown.church.op = clamp(s.crown.church.op - 4, -100, 100); return `${cap(BL.hierHe(s))} smiles at the right moments and believes none of it.`; } },
    { t: "Speak of the realm", hint: "No lies, no promises.", go(s, h) { done(s); s.crown.church.op = clamp(s.crown.church.op + 3, -100, 100); return "You talk of roads and harvests and the Watch. It's dull, and safe. Good."; } }] });
ev({ id: "st_rival_heir", valid: s => !!s.realm, title: "A rival at court",
  text: s => { const r = cast.rival(s), o = s.dyn && s.dyn.rulers.length > 1 ? s.dyn.rulers[0].name.split(" ")[0] : "";
    if (o && BL.minor(s)) return `${r ? `${r.name} is at court, and` : "A great lord's heir"} asks, loudly enough to be heard, whether it bites. "Does it know which end of a spoon is which? ${o} didn't." ${r ? `${cap(he(r))} hasn't forgiven your house. ` : ""}The hall goes quiet.`;
    if (o) return `${r ? `${r.name} is at court, and makes sure everyone hears it` : "A great lord's heir laughs at your table, loudly enough to be heard"}: ${o} was a sellsword, and silk doesn't change what's under it. ${r ? `${cap(he(r))} hasn't forgiven you.` : "The hall goes quiet."}`;
    return r ? `${r.name} is at court, and makes sure everyone hears ${his(r)} view of you: an upstart, a sellsword in borrowed silks. ${cap(he(r))} hasn't forgiven you.` : `A great lord's heir laughs at your table, loudly enough to be heard: an upstart, a sellsword in borrowed silks. The hall goes quiet.`; },
  choices: [
    { t: "Answer with a smile", hint: "Presence. Make them look small.", go(s, h) { done(s); const F0 = s.dyn && s.dyn.rulers.length > 1 ? s.dyn.rulers[0].name.split(" ")[0] : ""; if (h.chance(s, 0.4 + st(s, "presence") * 0.03)) return `You raise your cup to ${F0 ? `${F0}, in the borrowed silks` : `the "sellsword in silks"`}, and the hall laughs with you. ${h.gain(s, { renown: 6 })}.`; return `The joke falls flat. ${h.gain(s, { renown: -2 })}.`; } },
    { t: "Answer with a challenge", hint: "Your sword. A duel at dawn.", go(s, h) { done(s); h.fight(s, "knight", 1.0, "The heir's champion steps into the yard at dawn.", "st_rival_heir"); return "At dawn, then."; } }],
  after(s, h, r) { return r === "won" ? `${s.dyn && s.dyn.rulers.length > 1 ? "No one brings that up at court again." : "No one calls you a sellsword at court again."} ${h.gain(s, { renown: 8 })}.` : `${BL.minor(s) ? "Nobody at court says anything about it, very loudly." : "You yield, bloodied."} ${h.gain(s, { renown: -4 })}.`; } });
ev({ id: "st_heavy", valid: s => !!cast.spouse(s), title: "Awake at night",
  text: s => { const p = cast.spouse(s); return `${nm(p)} finds you awake at the window long after midnight. "You used to sleep," ${he(p)} says. "Before all this."`; },
  choices: [
    { t: "Tell them what weighs on you", hint: "The bond between you.", go(s, h) { done(s); const p = cast.spouse(s); if (p) p.bond = clamp((p.bond || 50) + 10, 0, 100); return `You talk until the candle dies. Nothing is solved. You sleep anyway.`; } },
    { t: "Say it's nothing", go(s, h) { done(s); return `${nm(cast.spouse(s))} doesn't believe you, and goes back to bed.`; } }] });

/* ---------- the reign ---------- */
ev({ id: "st_petition", valid: s => s.title >= 6, title: "The first petition",
  text: "It's an open day at court, and an old woman pushes to the front of the hall. Her son was hanged by one of your lords for poaching a deer. She wants nothing; she only wants you to know his name.",
  choices: [
    { t: "Learn his name, and pay her", hint: s => `${fmt(g(s, 2))} gold. The people's favour.`, req: s => s.gold < g(s, 2) ? "Not enough gold." : null, go(s, h) { done(s); s.gold = Math.max(0, s.gold - g(s, 2)); fav(s, 6); return `His name was ${["Wat", "Perrin", "Hob", "Colin", "Dickon", "Jem", "Osbert"][(s.turn + (s.hero.name || "").length) % 7]}. You say it aloud in your hall, and the story is all over the city by nightfall.`; } },
    { t: "Hear the next petition", go(s, h) { done(s); return "The guards help her out. The next petitioner wants a bridge mended."; } }] });
ev({ id: "st_sov_argues", valid: s => !!cast.sov(s), title: s => `${BL.sovName(s, cast.sov(s))} disagrees`,
  text: s => `${BL.sovName(s, cast.sov(s))} speaks from the dark of the Hollow, as it does now and then. "You rule the living like a shepherd. They're not sheep; they're wolves who haven't found each other yet. Let me show them a little fear, and they'll never rise."`,
  choices: [
    { t: "Let it", hint: "Your men's fear; the people's favour suffers.", go(s, h) { done(s); bond(s, -8); fav(s, -5); return `For a month, nobody sleeps well in your lands. Nobody rises, either. ${h.gain(s, { infamy: 3 })}.`; } },
    { t: "Overrule it", hint: "Will. It sulks.", go(s, h) { done(s); const st2 = s.sov && s.sov.st[cast.sov(s)]; if (st2 && st2.loyal != null) st2.loyal = clamp(st2.loyal - 8, 0, 100); return `"As you command," it says, in a voice like a closing tomb. It doesn't speak again for a season.`; } }] });
ev({ id: "st_heir_asks", valid: s => !!cast.heir(s), title: s => `${nm(cast.heir(s))} asks a question`,
  text: s => { const k = cast.heir(s); return `${nm(k)} sits on the edge of your table, too old now for the wooden sword. "When it's mine," ${he(k)} says, "what's the one thing you'd want me never to forget?"`; },
  choices: [
    { t: "Keep your word", go(s, h) { done(s); chron(s, `${BL.heroName(s)} told ${nm(cast.heir(s))}: keep your word.`); return "They nod slowly. It's the kind of answer that takes a lifetime to understand."; } },
    { t: "Never trust a kneeling lord", go(s, h) { done(s); chron(s, `${BL.heroName(s)} told ${nm(cast.heir(s))}: never trust a kneeling lord.`); return "They laugh, then see you aren't joking."; } },
    { t: "The dead are loyal", show: s => !!s.origin, go(s, h) { done(s); chron(s, `${BL.heroName(s)} told ${nm(cast.heir(s))}: the dead are loyal.`); return "They look at you a long time, and don't ask what you mean. Not yet."; } }] });

/* ---------- the tide ---------- */
ev({ id: "st_watch", valid: s => !!cast.pillar(s), title: "The Watch gathers",
  text: s => `${nm(cast.pillar(s))} stands at your side on the wall as the banners of the Watch come in from every house, fewer than you hoped. "They'll fight," ${he(cast.pillar(s))} says. "If someone tells them how."`,
  choices: [
    { t: "Speak to them", hint: "Presence. Renown.", go(s, h) { done(s); if (h.chance(s, 0.4 + st(s, "presence") * 0.03)) return `You don't say much; you don't need to. They cheer. ${h.gain(s, { renown: 8 })}.`; return `Your words are lost in the wind off the Teeth. ${h.gain(s, { renown: 2 })}.`; } },
    { t: "Let the First Pillar speak", go(s, h) { done(s); return `${nm(cast.pillar(s))} says three sentences and draws a sword. It's enough. ${h.gain(s, { renown: 4 })}.`; } }] });
ev({ id: "st_village", valid: s => !!s.dark, title: "A village asks",
  text: "The headman of a village under the Teeth comes on foot. The grey is a day from his fields. He's heard what walks with your army at night, and he doesn't care. \"Send them,\" he says. \"Whatever they are.\"",
  choices: [
    { t: "Send your dead", hint: "They'll be seen. Suspicion, and the village lives.", show: s => !!s.origin, go(s, h) { done(s); fav(s, 6); return `By dawn the grey has drawn back from his fields, and two hundred people have seen what you command. ${h.gain(s, { suspicion: 8, renown: 4 })}.`; } },
    { t: "Send men", hint: s => `${fmt(g(s, 6))} gold for the riders.`, req: s => s.gold < g(s, 6) ? "Not enough gold." : null, go(s, h) { done(s); s.gold = Math.max(0, s.gold - g(s, 6)); return `Your riders get them out. The fields are lost; the people aren't. ${h.gain(s, { renown: 3 })}.`; } },
    { t: "Tell him to run", go(s, h) { done(s); fav(s, -4); return "He goes. You don't hear of the village again."; } }] });
ev({ id: "st_pillar_oath", valid: s => !!cast.pillar(s), title: "The First Pillar's oath",
  text: s => `On the night before the host comes, ${nm(cast.pillar(s))} kneels without being asked. "I swore to you for life," ${he(cast.pillar(s))} says. "I'm swearing again, so you know I meant it."`,
  choices: [
    { t: "Raise them up", hint: "The Pillar's bond.", go(s, h) { done(s); const w = cast.pillar(s); if (w) w.bond = clamp((w.bond || 50) + 12, 0, 100); return "You pull them to their feet and don't let go of their hand for a while."; } },
    { t: "Accept the oath", go(s, h) { done(s); return "You accept it as a lord should. It's what they needed."; } }] });

if (typeof module !== "undefined" && module.exports) module.exports = BL;   // v2.4.0
})(typeof window !== "undefined" ? window : globalThis);
