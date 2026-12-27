/* v8.0.0 (Renzio): two kinds of death. In battle nobody's asked anything: you find them on the field afterwards (legion.js). From age, a fever or
   a wound there's a last night, and you can go and sit with them, and ask whether they'd serve you after. They may say yes, or beg you not to. You can
   raise them whatever they say, and they serve completely either way; but if anybody living was in the room, they heard the answer.
   State: s.bed = { at: the last time you sat with a lord, said: [{ n: who was dying, a: "yes" | "no", t: season, w: { n, ref | hold }, up: raised }] }. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, chron, cap, fmt } = X, E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const pro = p => p.sex === "f" ? { he: "she", him: "her", his: "her" } : { he: "he", him: "him", his: "his" }, first = p => B.given(p.name), open = s => !!(s.crown && s.crown.revealed), Z = s => s.bed || (s.bed = { said: [] });
const hash = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/* ---------- who's dying slowly ---------- */
B.slowDeath = l => /\bdied\b/.test(l || "") && !/\bfell\b|killed|murder|poison|knife|blade|battle|in a fall|drown|hanged|cell/i.test(l);
B.lastNight = function (s, f, line) {
  if (!B.slowDeath(line) || s.queue.some(q => /^bed_night/.test(q))) return false; const lord = f.kind === "lord";
  if (lord && ((f.bond || 0) < 60 || s.turn - (s.bed && s.bed.at != null ? s.bed.at : -99) < 8)) return false;   // a lord you hardly knew dies in his own bed, and word comes
  f.present = 1; f.bed = 1; if (lord) Z(s).at = s.turn; const w = roomWith(s, f); if (w) f.w = w; s.queue.push("bed_night:" + f.name); return true; };
// one living person who'd really be there: a lord's heir, somebody from the same company, another Pillar, another of your council. Often there's nobody
function roomWith(s, f) {
  const h = hash(f.name + s.turn); if (h % 4 === 0) return null;
  if (f.kind === "lord") { const L = s.realm && s.realm.hold[f.hold] && s.realm.hold[f.hold].lord; return L && L.name !== f.name ? { n: L.name, hold: f.hold } : null; }
  const co = /^(cap|lt):(\d+)/.exec(f.ref || ""), all = (B.household ? B.household(s) : []).filter(x => x.p && x.p.name !== f.name && !(B.absent && B.absent(x.p)) && !x.p.acting), near = all.filter(x => co ? new RegExp(`^(cap|lt):${co[2]}(:|$)`).test(x.ref) : x.ref.split(":")[0] === f.kind);
  return near.length ? { n: near[h % near.length].p.name } : null; }
// the person themselves, wherever they are now: [them, the field their liking for you is kept in]
B.livePerson = function (s, w) { if (!w) return null; const H = (B.household ? B.household(s) : []).find(x => x.p.name === w.n); if (H) return { p: H.p, key: H.key, post: H.post, ref: H.ref }; if (w.hold != null && s.realm) { const r = s.realm.hold[w.hold], L = r && r.lord; if (L && L.name === w.n) return { p: L, key: "op", post: `lord of ${(C.HOLDINGS[w.hold] || {}).name || w.hold}`, hold: w.hold }; } const p = s.intr && s.intr.spouse; return p && !p.dead && p.name === w.n ? { p, key: "bond", post: p.sex === "f" ? "wife" : "husband" } : null; };
B.warmTo = (s, w, n) => { const L = B.livePerson(s, w); if (!L) return ""; const a = L.p[L.key] || 0; L.p[L.key] = clamp(a + n, 0, 100); const d = Math.round(L.p[L.key] - a); return d ? ` (${first(L.p)} ${d > 0 ? "+" : "−"}${Math.abs(d)})` : ""; };
B.bedSaid = (s, name) => (s.bed && s.bed.said || []).filter(x => x.n === name).pop() || null;

/* ---------- what they say ---------- */
B.bedAnswer = function (s, f) { const b = f.bond || 0; if (f.faith) return "no"; if (f.con === "honourable") return b >= 85 ? "yes" : "no"; if (f.con === "ruthless") return b >= 25 ? "yes" : "no"; if (f.con === "greedy" || f.con === "pragmatic") return b >= 45 ? "yes" : "no"; return b >= 60 ? "yes" : "no"; };
const SAY = {
  yes: { honourable: [(f, P, H) => `"I gave you my word once," ${P.he} says. "I don't remember putting an end on it." ${H} shuts ${P.his} eyes. "Do it properly. I don't want to limp."`],
    ruthless: [(f, P, H) => `${H} laughs, and it costs ${P.him} something. "I thought you'd never ask," ${P.he} says. "Will I still frighten people?" You say ${P.he} will. "Then yes."`],
    greedy: [(f, P, H) => `"What does it pay?" ${P.he} says. Then, after a while, "That was a joke. Mostly." ${H} puts ${P.his} hand out, and you shake on it.`],
    pragmatic: [(f, P, H) => `${H} asks three things: whether it hurts, whether ${P.he}'d know you, and who'd have ${P.his} horse. You tell ${P.him}. "All right," ${P.he} says. "It's better than being dead."`],
    any: [(f, P, H) => `${H} thinks about it for as long as it takes a log to fall in. "Would I be any use?" ${P.he} says. You say ${P.he} would. "Well, then."`, (f, P, H) => `"Put me somewhere I can see the road," ${P.he} says. "I always like to know who's coming." It takes you a moment to understand that that was the answer.`, (f, P, H) => `"I've nothing on," ${P.he} says, and looks pleased with ${P.him}self, and then looks at you properly. "Yes. Go on. Yes."`] },
  no: { honourable: [(f, P, H) => `"No," ${P.he} says, quite kindly. "I've got up every time you asked. Let me lie down." ${H} keeps hold of your sleeve until you've nodded.`],
    faith: [(f, P, H) => `${H} gets one hand out from under the blanket and makes the sign between you. "Please," ${P.he} says. ${H}'s never once said please to you. "Please don't."`],
    any: [(f, P, H) => `${H}'s frightened. You've never seen it before, and neither of you knows where to look. "Not that," ${P.he} says. "Burn me, if you have to. Not that."`, (f, P, H) => `"Would I know?" ${P.he} says. "Would I know it was me?" You say ${P.he} would. ${H}'s quiet for a long time. "Then no," ${P.he} says. "Then please, no."`, (f, P, H) => `"I'm so tired," ${P.he} says. That's all ${P.he} says about it, but ${P.he} watches your face until ${P.he}'s sure you've heard.`] } };
const words = (s, f, a) => { const G = SAY[a], L = f.faith && G.faith || G[f.con] || G.any, M = L === G.any ? L : L.concat(G.any); return M[((s.seen || {}).bed_said || 0) % M.length](f, pro(f), cap(pro(f).he)); };
const OPEN = [(f, P, n, H) => `They've put ${n}'s bed by the window, because ${P.he} asked. You can hear each breath start, and you find you're waiting for the next one.`,
  (f, P, n, H) => `${n} is propped up on four pillows, complaining about three of them. ${H} stops when you come in. "Oh," ${P.he} says. "It's like that, is it."`,
  (f, P, n, H) => `Somebody's polished ${n}'s boots and stood them by the bed. ${H} looks at them, and then at you. "I shan't be going far," ${P.he} says.`,
  (f, P, n, H) => `The room's too hot, and smells of onions. ${n} knows you. ${H} gets your name right and the year wrong, and you leave the year alone.`,
  (f, P, n, H) => `${n} is asleep when you come, so you sit. After an hour ${P.he} says, without opening ${P.his} eyes, "You've still got your spurs on."`,
  (f, P, n, H) => `There's a game laid out on ${n}'s blanket, half played. "It's your move," ${P.he} says. It's been your move since the spring.`];
const F = s => { const n = (s.evArg || []).join(":").replace(/^(yes|no|sat):/, ""); return s.legion && s.legion.fallen.find(x => x.name === n) || null; }, A = s => (s.evArg || [])[0];
const cost = f => B.isGreatFallen(f) ? { mana: 40, dom: C.CREATURES.fallenlegend.dom } : { mana: 25, dom: C.CREATURES.revenant.dom }, drop = (s, f) => { s.legion.fallen = s.legion.fallen.filter(x => x !== f); };
const ok = s => !!(F(s) && s.origin && B.artRank(s) >= 2 && s.turn <= F(s).t + 1);
ev({ id: "bed_night", valid: ok, title: s => `${F(s).name}'s last night`,
  text: s => { const f = F(s), P = pro(f), w = f.w && B.livePerson(s, f.w); return `${OPEN[(((s.seen || {}).bed_night || 1) - 1) % OPEN.length](f, P, first(f), cap(P.he))}\n\nThe doctor's said tonight, or tomorrow. ${w ? `${w.p.name} is in the chair by the wall, and hasn't slept.` : "There's nobody else here."}`; },
  choices: s => { const f = F(s), P = pro(f), w = f.w && B.livePerson(s, f.w), ask = (heard) => s2 => { const g = F(s2), a = B.bedAnswer(s2, g), z = Z(s2); z.said.push({ n: g.name, a, t: s2.turn, ...(heard && g.w ? { w: g.w } : {}) }); if (z.said.length > 12) z.said.shift(); s2.then = `bed_said:${a}:${g.name}`; return ""; };
    return [...(w ? [{ t: `Ask if ${P.he}'d serve you after`, hint: `${w.p.name} will hear the answer.`, go: ask(1) }, { t: `Send ${first(w.p)} out, and ask`, hint: "Between the two of you.", go: ask(0) }] : [{ t: `Ask if ${P.he}'d serve you after`, go: ask(0) }]),
      { t: `Only sit with ${P.him}`, go: s2 => { s2.then = `bed_said:sat:${F(s2).name}`; return ""; } }]; } });
ev({ id: "bed_said", valid: ok, title: s => A(s) === "sat" ? "Morning" : `What ${first(F(s))} said`,
  text: s => { const f = F(s), P = pro(f), q = B.bedSaid(s, f.name); return `${A(s) === "sat" ? `You don't ask ${P.him} anything. You hold ${P.his} hand, which is warmer than yours. Towards morning it isn't.` : `${words(s, f, A(s))}${q && q.w ? ` In the chair by the wall, ${B.given(q.w.n)} looks at the floor.` : ""}\n\nIt's over before it's light.`}`; },
  choices: s => { const f = F(s), P = pro(f), c = cost(f), a = A(s), q = B.bedSaid(s, f.name), w = a !== "sat" && q && q.w && B.livePerson(s, q.w), great = B.isGreatFallen(f);
    return [{ t: `Raise ${first(f)}${a === "no" ? " anyway" : ""}`, hint: `${c.mana} mana, ${c.dom} room. Strength ${B.risePow(f)}. ${a === "no" ? `${cap(P.he)}'ll serve you all the same.${w ? ` ${first(w.p)} heard ${P.him} beg.` : ""}` : a === "yes" && w ? `${first(w.p)} heard ${P.him} say yes.` : ""}${open(s) ? "" : " Suspicion, if anybody sees."}`.replace(/  +/g, " ").trim(),
        req: s2 => s2.hero.mana < c.mana ? `Needs ${c.mana} mana.` : B.dominion(s2) - B.hollowUsed(s2) < c.dom ? `Needs ${c.dom} room in the Hollow.` : null,
        go: (s2, h) => { const g = F(s2), said = B.bedSaid(s2, g.name); let t = B.raiseFallen(s2, g, h); if (said) said.up = 1;
          if (w && a === "no") { t += ` ${first(w.p)} doesn't say anything to you. ${cap(pro(w.p).he)} was in the chair by the wall.${B.warmTo(s2, q.w, -20)}`; } return t; } },
      ...(great ? [{ t: "Not now", hint: "The grave will keep.", go: s2 => { const g = F(s2); drop(s2, g); B.graveGreat(s2, g); return `They bury ${g.name} with everything ${P.he}'s owed. You know where.`; } }] : []),
      { t: `Let ${P.him} rest`, ...(a === "no" && w ? { hint: `${first(w.p)} will remember that too.` } : {}), go: s2 => { const g = F(s2); drop(s2, g); if (B.judgeChoice) B.judgeChoice(s2, "mercy"); return a === "no" ? `You close ${P.his} eyes, and that's all you do.${w ? ` ${first(w.p)} lets out a breath, as if ${pro(w.p).he}'d been holding it since midnight.${B.warmTo(s2, q.w, 8)}` : ""}` : a === "yes" ? `You'd asked, and ${P.he}'d said yes, and still you find you'd rather ${P.he} slept.` : "You go down and tell them. Somebody's already put the kettle on."; } }]; } });

/* ---------- whoever an heir can't hold yet ---------- */
// they lie down and wait, and get up when there's room for them: the strongest first, one a season
const DOM = a => a.key === "dk" ? C.HOLLOW.deathknight.dom : (C.CREATURES[a.key] || {}).dom || 0, POW = a => a.key === "dk" ? C.HOLLOW.deathknight.power : a.pw || (C.CREATURES[a.key] || {}).power || 0, spare = s => B.dominion(s) - B.hollowUsed(s);
B.sleepers = s => !s.origin || !s.hollow ? [] : (B.sovWaiting ? B.sovWaiting(s) : []).map(id => ({ name: B.sovName(s, id), need: B.artRankRaw(s) < 2 ? `you have C rank and ${C.SOVS[id].dom} room` : `you have ${C.SOVS[id].dom} room` })).concat((s.hollow.asleep || []).slice().sort((a, b) => POW(b) - POW(a)).map(a => ({ name: a.name, need: `you have ${DOM(a)} room` })));
const wake = s => { const h = s.hollow, L = h && h.asleep; if (!L || !L.length || !s.origin) return; const a = L.slice().sort((a, b) => POW(b) - POW(a)).find(a => DOM(a) <= spare(s)); if (!a) return; h.asleep = L.filter(x => x !== a); if (!h.asleep.length) delete h.asleep;
  if (a.key === "dk") { B.syncDK(s); h.deathknight = (h.deathknight || 0) + 1; h.dkNames.push(a.name); (h.dkXp = h.dkXp || [])[h.dkNames.length - 1] = a.xp || 0; } else h.creatures.push(a); X.say(s, `${cap(a.name)} has got up again, and is waiting at the foot of the stair as if nothing had happened.`); };
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead) wake(s); return r; };

/* ---------- a husband or wife ---------- */
const sp = E.find(e => e.id === "spouse_died");
if (sp) {
  const t0 = sp.text, c0 = sp.choices, can = s => !!s.origin && B.artRank(s) >= 2, mate = s => ({ ...s.intr.spouse, faith: B.zealot && B.zealot(s.intr.spouse) ? 1 : 0, con: null }), Q = s => /^(yes|no)$/.test(A(s));
  sp.text = s => { const p = s.intr.spouse, P = pro(p); return Q(s) ? `${A(s) === "yes" ? (p.knows || open(s) ? `"I wondered when you'd ask," ${P.he} says. "I've had it ready since the winter. Yes. Of course, yes." Then ${P.he} tells you where the good blankets are.` : `You tell ${P.him} all of it, then, with the candle nearly gone. ${cap(P.he)} listens to the end. "So that's where you go," ${P.he} says. "Yes. I'd like to see where you go."`) : `${first(p)} puts ${P.his} hand flat on your chest, as if you were a door. "I've had all of you there is," ${P.he} says. "It was plenty. Let that be it." ${cap(P.he)} waits until you promise ${P.him} something. You're careful what.`}\n\n${cap(P.he)} goes to sleep at about four, and doesn't wake up.` : A(s) !== "birth" && can(s) ? `${first(p)} is old, and tired, and has asked everybody else to go to bed. ${cap(P.he)} moves over, to leave you your side.\n\nYou both know what tonight is.` : t0(s); };
  sp.title = s => A(s) !== "birth" && can(s) && !Q(s) ? `${s.intr.spouse.name}'s last night` : `${s.intr.spouse.name} is dead`;
  sp.choices = s => { const L = c0(s), p = s.intr.spouse, P = pro(p), r = L.find(c => c.t === "Raise them"); if (r) { r.t = `Raise ${first(p)}`; r.hint = `${A(s) === "no" ? `${cap(P.he)} asked you not to. ` : ""}${r.hint}`; const g = r.go, a = A(s); r.go = (s2, h, pp) => { const t = g(s2, h, pp), q = B.bedSaid(s2, p.name); if (q) q.up = 1; return t; }; }
    if (A(s) !== "birth" && can(s) && !Q(s)) { L[0].t = `Only lie down beside ${P.him}`; L.splice(1, 0, { t: `Ask if ${P.he}'d come back`, go: s2 => { const m = mate(s2), a = m.faith ? "no" : (m.traits || []).includes("dark") || (m.bond || 0) >= (m.knows || open(s2) ? 60 : 80) ? "yes" : "no"; Z(s2).said.push({ n: m.name, a, t: s2.turn }); s2.then = `spouse_died:${a}`; return ""; } }); }
    return L; };
}
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
