/* Bloodline v1.8.43 (Renzio, 17 Dec 2026: "at my current state I barely feel any sense of direction"): chapters and ambitions.
   A life never ends, but it moves in chapters, like seasons of a show: each has a goal, a climax and a close, and the next opens
   from wherever you stand. The chapter is the why; its ambitions are the what next.
   - Chapters come from your state: The Climb (no land yet), Land (a lord), The Crown (High Lord), The Reign (King), and a Gloam
     tide whenever one is on you. A ruler's death closes the chapter too; the heir's opens from where the house stands.
   - Each chapter offers ambitions with progress. You pin one (it shows on Home); fulfilling one is worth renown.
   - A closed chapter gets a line in the Chronicle and a short page-turn pop-up.
   - Old saves: the chapters so far are worked out from the Chronicle (founding, land, High Lord, the crown). */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { clamp, say, chron, gain } = X;
root.BLCH = 1;

C.CHAPTERS = {
  climb: { name: "The Climb", goal: "Ends when you hold land of your own." },
  land: { name: "Land", goal: "Ends when you're High Lord: by the castle, or by the word of the people who live round it." },
  crown: { name: "The Crown", goal: "Wear the crown, or keep your own court and defend the realm." },
  reign: { name: "The Reign", goal: "It runs as long as you do, unless the north comes first." },
  tide: { name: "The Tide", goal: "Ends when the tide breaks, or you do." }
};
const has = (s, f) => { try { return f(s); } catch (e) { return null; } };
const avgPros = s => { const D = BL.direct(s); return D.length && BL.prosOf ? D.reduce((a, id) => a + BL.prosOf(s, id), 0) / D.length : 0; };
const yes = b => [b ? 1 : 0, 1];
// each ambition: [id, name, progress(s, ch) -> [now, of] or null when it doesn't apply]
const AMB = {
  climb: [
    ["bridge","Escort the disputed carts",s=>s.title>=1&&s.seals?.toll&&!s.seals.toll.closed?yes(s.seals.toll.hired):null],
    ["captain", "Rise to Captain", s => yes(s.title >= 2)],
    ["warlord", "Rise to Warlord", s => yes(s.title >= 3)],
    ["land", "Win land of your own", s => yes(s.title >= 4)],
    ["men", "Command 300 men", s => [Math.min(300, BL.men(s)), 300]],
    ["sword", "Reach sword rank C", s => [Math.min(2, BL.swordRank(s)), 2]]
  ],
  land: [
    ["promise","Answer a winter appeal",s=>s.seals&&Object.keys(s.seals.rights).length?yes(Object.values(s.seals.rights).some(c=>c.reply)):null],
    ["keeps", "Hold three keeps", s => [Math.min(3, BL.direct(s).length), 3]],
    ["sworn", "Three lords sworn to you", s => [Math.min(3, BL.sworn(s).length), 3]],
    ["seat", "Speak for a province", s => yes(BL.provincesHeld(s).length > 0 || !!(BL.regionOf && BL.regionOf(s)))],
    ["prosper", "A prosperous keep", s => BL.prosOf ? [Math.min(60, Math.round(Math.max(0, ...BL.direct(s).map(id => BL.prosOf(s, id))))), 60] : null]
  ],
  crown: [
    ["accord","Win royal confirmation",s=>s.seals&&Object.values(s.seals.rights).some(c=>c.royal||c.great)?yes(Object.values(s.seals.rights).some(c=>c.confirmed)):null],
    ["acclaim", "Houses who'd give you the crown", s => { if (s.title >= 6) return null; const n = BL.acclaimNeed(s, 4); return [Math.min(n, BL.acclaimers(s).length), n]; }],
    ["kingsreach", "Take Kingsreach", s => yes(s.realm.hold.kingsreach && s.realm.hold.kingsreach.liege === "you")],
    ["sovereign", "Raise a sovereign", s => s.origin && BL.sovOwned ? yes(BL.sovOwned(s).length > 0) : null],
    ["thrive", "Lands that prosper (70 on average)", s => BL.prosOf ? [Math.min(70, Math.round(avgPros(s))), 70] : null]
  ],
  reign: [
    ["road","Open the northern road",s=>s.seals?.road?[Math.min(6,s.seals.road.work),6]:null],
    ["years", "Ten years on the throne", (s, ch) => [Math.min(10, Math.floor((s.turn - ch.start) / 4)), 10]],
    ["thrive", "A thriving realm (80 on average)", s => BL.prosOf ? [Math.min(80, Math.round(avgPros(s))), 80] : null],
    ["content", "Every sworn lord content", s => { const W = BL.sworn(s); return W.length ? [W.filter(id => s.realm.hold[id].lord && s.realm.hold[id].lord.op >= 50).length, W.length] : null; }],
    ["sovereign", "Raise a sovereign", s => s.origin && BL.sovOwned ? yes(BL.sovOwned(s).length > 0) : null]
  ],
  tide: [
    ["convoy","Bring in the grain wagons",s=>yes(s.seals?.aid?.tide===s.dark?.tide&&!!s.seals?.aid)],
    ["break", "Break the host", s => { const D = s.dark; return D && D.host0 ? [Math.round(clamp(1 - (D.host || 0) / D.host0, 0, 1) * 100), 100] : yes(D && D.broken); }],
    ["dead", "Five hundred dead for the Watch", s => s.origin && BL.hollowCount ? [Math.min(500, BL.hollowCount(s)), 500] : null]
  ]
};
// any chapter, once the ruler is old: someone to hand it to
const OLD = ["heir", "An heir of age", s => { const h = BL.heir && BL.heir(s); return yes(h && BL.kidAge(s, h) >= (C.ADULT || 16)); }];

const CH = s => s.chap;
BL.chapWant = s => (BL.gloamActive && BL.gloamActive(s)) ? "tide" : s.title >= 6 ? "reign" : s.title === 5 ? "crown" : s.title === 4 ? "land" : "climb";
const ruler = s => s.hero && s.hero.name;
const gen = s => (s.dyn && s.dyn.gen) || 1;
const year = (s, t) => { const off = s.turn - ((s.year - 1) * 4 + s.season); return Math.floor((t - off) / 4) + 1; };
BL.chapAmbitions = function (s, ch) {
  ch = ch || (CH(s) && CH(s).cur); if (!ch) return [];
  const list = (AMB[ch.kind] || []).concat(s.hero.age >= 55 && s.title >= 4 ? [OLD] : []), out = [];
  for (const [id, name, f] of list) { const p = has(s, x => f(x, ch)); if (!p) continue; const done = !!(ch.done && ch.done[id]) || p[0] >= p[1]; out.push({ id, name, now: p[0], of: p[1], done }); }
  return out;
};
BL.chapPinned = function (s) {
  const A = BL.chapAmbitions(s), ch = CH(s) && CH(s).cur; if (!A.length) return null;
  return A.find(a => a.id === (ch && ch.pin) && !a.done) || (s.crown && s.crown.succ && s.crown.backing === "you" && A.find(a => a.id === "kingsreach" && !a.done))   // v6.0.0: while you're fighting for the throne, that's what the page talks about
    || A.find(a => !a.done) || null;
};
BL.chapPin = function (s, id) { const ch = CH(s) && CH(s).cur; if (!ch) return ""; ch.pin = id; return ""; };
const nameOf = (s, kind) => kind === "tide" && s.dark && s.dark.kind && C.TIDES && C.TIDES[s.dark.kind] ? C.TIDES[s.dark.kind].name.replace(/\b(?!of\b|your\b)\w/g, x => x.toUpperCase()) : C.CHAPTERS[kind].name;
function open(s, kind) {
  const P = s.chap; P.n = (P.n || 0) + 1;
  P.cur = { n: P.n, kind, name: nameOf(s, kind), start: s.turn, ruler: ruler(s), gen: gen(s), done: {}, pre: {}, pin: null };
  if (BL.chapShot) { P.cur.shot = BL.chapShot(s); if (P.carry && P.carry.length) P.cur.own = P.carry; delete P.carry; }   // v5.4.0: where these years began, and what was left to do
  for (const a of BL.chapAmbitions(s, P.cur)) if (a.now >= a.of) { P.cur.done[a.id] = 1; P.cur.pre[a.id] = 1; }   // already true: marked, but no reward
}
function close(s, how, quiet) {
  const P = s.chap, c = P.cur; if (!c) return;
  c.end = s.turn; c.how = how; c.got = Object.keys(c.done || {}).filter(k => !(c.pre || {})[k]).length;
  if (BL.chapShot) { c.to = BL.chapShot(s); if (c.gen !== gen(s) || c.ruler !== ruler(s)) c.dead = 1; P.carry = (c.own || []).filter(o => !(c.done || {})[o.id]); c.left = (c.left || []).concat(P.carry.map(o => o.name)).slice(-6); delete c.own; }
  P.list.push(c); P.cur = null;
  chron(s, `Chapter ${c.n}, ${c.name}, closed: ${how}.`, true);
  if (!quiet) s.queue.unshift("chapter_end:" + c.n);
}
const HOW = { climb: "won land of your own", land: "became High Lord", crown: "took the crown", reign: "the reign ended", tide: "the tide passed" };
function howTo(s, from, to) {
  if (from === "tide") return s.dark && (s.dark.lost || (s.dark.brokeRealm != null && s.turn - s.dark.brokeRealm < 4)) ? "the tide broke the realm" : "the tide broke";
  if (to === "tide") return "the Gloam came";
  if (C.CHAPTERS[to] && ["climb", "land", "crown", "reign"].indexOf(to) > ["climb", "land", "crown", "reign"].indexOf(from)) return HOW[from];
  return "the house lost ground";
}
// old saves: work the chapters out of the Chronicle
function backfill(s) {
  s.chap = { n: 0, list: [], cur: null };
  const off = s.turn - ((s.year - 1) * 4 + s.season), turnOf = e => e.n != null ? e.n : (() => { const m = /^(\w+), year (\d+)/.exec(e.d || ""); return m ? (+m[2] - 1) * 4 + Math.max(0, C.SEASONS.indexOf(m[1])) + off : 0; })();
  const marks = [];
  for (const e of s.chronicle || []) {
    const t = e.t || "";
    if (/^Became Lord of |^Became Lady of /.test(t)) marks.push([turnOf(e), "land", "won land of your own"]);
    else if (/^Became High (Lord|Lady) of /.test(t)) marks.push([turnOf(e), "crown", "became High Lord"]);
    else if (/^Crowned (King|Queen) of /.test(t)) marks.push([turnOf(e), "reign", "took the crown"]);
  }
  let kind = "climb", start = 0;
  const P = s.chap;
  for (const [t, to, how] of marks) {
    if (to === kind) continue;
    if (t <= start) { kind = to; continue; }   // a life that began with land skips an empty climb
    P.n++; P.list.push({ n: P.n, kind, name: C.CHAPTERS[kind].name, start, end: t, how, done: {}, got: 0, old: 1 });
    kind = to; start = t;
  }
  P.n++; P.cur = { n: P.n, kind: BL.chapWant(s) === "tide" ? kind : BL.chapWant(s), name: "", start, ruler: ruler(s), gen: gen(s), done: {}, pin: null };
  P.cur.name = nameOf(s, P.cur.kind);
}
BL.chapEnsure = function (s) { if (!s.chap) { if ((s.chronicle || []).length > 2 && s.turn > 1) backfill(s); else { s.chap = { n: 0, list: [], cur: null }; open(s, BL.chapWant(s)); } } return s.chap; };
// each season: ambitions fulfilled, and a chapter that has run its course
BL.chapCheck = function (s) {
  if (!s.hero || s.dead) return;
  const P = BL.chapEnsure(s); if (!P.cur) open(s, BL.chapWant(s));
  const c = P.cur;
  for (const a of BL.chapAmbitions(s, c)) if (!c.done[a.id] && a.now >= a.of) {
    c.done[a.id] = 1; if (a.own) (c.kept = c.kept || []).push(a.name);
    say(s, `Ambition fulfilled: ${a.name[0].toLowerCase() + a.name.slice(1)}. ${gain(s, { renown: 5 })}.`);
    chron(s, `Ambition fulfilled: ${a.name[0].toLowerCase() + a.name.slice(1)}.`);
  }
  if (c.gen !== gen(s) || c.ruler !== ruler(s)) { close(s, `${c.ruler || "the ruler"} died`); open(s, BL.chapWant(s)); return; }
  const want = BL.chapWant(s);
  if (want !== c.kind) { close(s, howTo(s, c.kind, want)); open(s, want); }
};
const _et = BL.endTurn;
BL.endTurn = function (s) { if (s && s.hero && !s.dead && !s.pending) { try { BL.chapCheck(s); } catch (e) { if (typeof console !== "undefined") console.error(e); } } return _et.apply(this, arguments); };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); if (s.hero && !s.dead) BL.chapEnsure(s); };
// what a past chapter holds
BL.chapTurnOf = function (s, e) { if (e.n != null) return e.n; const off = s.turn - ((s.year - 1) * 4 + s.season), m = /^(\w+), year (\d+)/.exec(e.d || ""); return m ? (+m[2] - 1) * 4 + Math.max(0, C.SEASONS.indexOf(m[1])) + off : 0; };
// v7.0.0: what's in a chapter: from the line that closed the last one to the line that closes this one (by season alone, a battle in the last season was in both)
BL.chapEntries = (s, x) => { const L = s.chronicle || [], shut = n => L.findIndex(e => e && e.t && e.t.startsWith(`Chapter ${n}, `) && e.t.includes(", closed: ")), a = shut(x.n - 1), b = x.end == null ? L.length : shut(x.n);
  return L.filter((e, i) => { const t = BL.chapTurnOf(s, e); return (a >= 0 ? i > a : t >= x.start) && (b >= 0 ? i <= b : x.end == null || t <= x.end); }); };
BL.chapYears = (s, c) => { const a = year(s, c.start), b = c.end != null ? year(s, c.end) : null; return b == null ? `year ${a} to now` : a === b ? `year ${a}` : `years ${a} to ${b}`; };

/* the page turns */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const N = s => +((s.evArg || [])[0]);
const past = s => (s.chap && s.chap.list.find(c => c.n === N(s))) || null;
E.push({ id: "chapter_end", manual: 1, valid: s => !!past(s), title: s => `Chapter ${N(s)}: ${past(s).name}`,
  text: s => { const c = past(s), nx = s.chap.cur;
    return `${c.name} is over: ${c.how}. ${BL.chapYears(s, c).replace(/^./, x => x.toUpperCase())}${c.got ? `, ${c.got} ambition${c.got === 1 ? "" : "s"} fulfilled` : ""}.${BL.chapPage && !c.old ? `\n\n${BL.chapPage(s, c)}` : ""}${nx ? `\n\nChapter ${nx.n}: ${nx.name}. ${C.CHAPTERS[nx.kind].goal}` : ""}${BL.chapNames && !c.old && BL.chapNames(s, c).length ? "\n\nThe clerk's pen is waiting. What are these years called?" : ""}`; },
  choices: s => { const c = past(s), N2 = BL.chapNames && !c.old ? BL.chapNames(s, c) : [];   // v5.4.0: named from what really happened in them
    return N2.map(n => ({ t: n.t, hint: n.hint, go(s2) { const c2 = past(s2); c2.title = n.t; n.go(s2); chron(s2, `Called those years "${n.t}".`); return ""; } })).concat([{ t: N2.length ? `Just "${c.name}"` : "Turn the page", go() { return ""; } }]); } });

if (typeof module !== "undefined") module.exports = BL;   // v2.3.0
})(typeof window !== "undefined" ? window : globalThis);
