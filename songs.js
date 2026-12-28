/* v9.0.0 (Renzio): history becomes legend. Two generations on, people tell you about your own grandmother, and she's eleven feet tall. Every story grows out of one line that's really
   in the Chronicle, about somebody who really ruled, and it's wrong in one place. If anybody was there (and in this family somebody very often was), they say what it was really like, and
   that's the line itself. You can leave it, or put it right, or use it. No story's told twice, and none is told about anybody who's still alive.
   s.lgd = { u: [chronicle turn + kind], at, L: [{ n, by, v, how }] } . Optional. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap, pick } = X, E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const Z0 = s => s.lgd || { u: [], L: [] }, Z = s => s.lgd || (s.lgd = { u: [], L: [] }), pro = f => f ? { he: "she", him: "her", his: "her", He: "She", self: "herself" } : { he: "he", him: "him", his: "his", He: "He", self: "himself" }, first = n => B.given(n), num = t => +String(t).replace(/,/g, ""), hash = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h ^ h >>> 11) >>> 0; };
C.SONGS = { wait: 80, rest: 18, p: 0.07 };
/* what gets sung about, and how it goes wrong. n: first name, p: pronouns, m: the line's own words */
const HOW = [
  { k: "won", re: /^Won the battle at (.+): ([\d,]+) against ([\d,]+)\.$/, ok: m => num(m[3]) >= 300, v: [
    (n, p, m) => `that at ${m[1]} ${n} was alone, against ${fmt(num(m[3]) * 10)}, and that it was before breakfast`,
    (n, p, m) => `that at ${m[1]} ${n} asked the sun to stop where it was, and that it did, and that the crops have been funny there ever since`,
    (n, p, m) => `that at ${m[1]} the other side took one look at ${p.him} and asked where they could sign`,
    (n, p, m) => `that ${n} won ${m[1]} with a borrowed spoon`] },
  { k: "lost", re: /^Lost the battle at (.+): ([\d,]+) against ([\d,]+)\.$/, v: [
    (n, p, m) => `that nobody has ever beaten ${n}, and that ${m[1]} was a sort of picnic`,
    (n, p, m) => `that ${n} let them have ${m[1]}, because it was somebody's birthday`,
    (n, p, m) => `that ${n} would have won at ${m[1]}, only ${p.he} stopped to help a duck across the road`] },
  { k: "slew", re: /^(?:Slew|\S+(?: \S+)? killed) (.+?)(?: in single combat(?: at (.+))?)?\.$/, ok: m => !/pride|nest|pack|gravedigger/.test(m[1]) && !/ and /.test(m[1]), v: [
    (n, p, m) => `that ${n} fought ${m[1].split(",")[0]} for nine days, and that they stopped for lunch`,
    (n, p, m) => `that ${m[1].split(",")[0]} was eleven feet tall, and that ${n} had to stand on a barrel`,
    (n, p, m) => `that ${n} never laid a hand on ${m[1].split(",")[0]}, and only told the truth, in a quiet voice, until it was over`] },
  { k: "beast", re: /^Slew the (.+?)(?: nest| pride| pack)?\.$/, v: [
    (n, p, m) => `that there was only ever one ${m[1].replace(/s$/, "")} in the country and ${n} married it`,
    (n, p, m) => `that ${n} ate the ${m[1]}, and that it's why the family's teeth are like that`] },
  { k: "wed", re: /^Married (.+?)(?: of House (.+))?\.$/, v: [
    (n, p, m) => `that ${m[1]} was a swan, and that you can still see it in the necks`,
    (n, p, m) => `that ${n} won ${m[1]} at dice, and that ${m[1]} had been the one holding the dice`] },
  { k: "built", re: /^Built (?:the |a )?(.+?) at (.+)\.$/, ok: m => !/bench/.test(m[1]), v: [
    (n, p, m) => `that the ${m[1]} at ${m[2]} went up in one night, and that nobody ever saw who was carrying the stones`,
    (n, p, m) => `that there's a giant under the ${m[1]} at ${m[2]}, holding it up, and that it's paid on Fridays`] },
  { k: "forge", re: /^Forged (.+?), (.+)\.$/, v: [
    (n, p, m) => `that ${m[1]} was a present from the moon`,
    (n, p, m) => `that ${m[1]} can only be drawn by somebody who's never told a lie, which would make it a very quiet sword`] },
  { k: "crown", re: /^Crowned (.+)\.$/, v: [
    (n, p) => `that when they put the crown on ${n} it got bigger`,
    (n, p) => `that ${n} was found under a hedge, with a crown on, and just walked in`] },
  { k: "dug", re: /^Dug (?:the )?bones of (.+?) out of (.+)\.$/, dark: 1, v: [(n, p, m) => `that ${n} was so fond of digging that ${p.he} once went all the way through, and came out in ${m[2]}`] } ];
const TELL = [["in the kitchens", "a boy who's scrubbing a pot"], ["at the Three Eels", "a man with one eye, who doesn't know who you are"], ["on the road", "a pedlar, who's selling pictures of it"], ["at the fair", "somebody up on a cart, with a drum"], ["in the nursery", "the nurse, who's doing all the voices"], ["at supper", "a singer from two counties away"], ["at the mill", "four people in the queue, all at once"]];
const TAIL = [p => `${p.He} thinks. "It was raining. People leave that out."`, p => `Then, after a while: "I don't remember a duck."`, p => `${p.He} seems to want to say something else, and then doesn't. "It was longer than that," ${p.he} says, in the end. "It took all day."`, p => `"I like theirs," ${p.he} says.`, p => `"And everybody was very tired," ${p.he} says. "Put that in, if you're putting things in."`, p => `${p.He} asks you to do the part with the voices again.`];
// the lines a story could have grown out of
B.songLines = function (s) {
  if (!s.dyn || !B.pastRulers) return []; const R = B.pastRulers(s).filter(r => !r.now), out = [], used = new Set(Z0(s).u); if (!R.length) return out;
  for (const e of s.chronicle || []) { if (!e || !e.t || e.n == null || s.turn - e.n < C.SONGS.wait) continue; const r = R.find(r => e.n >= r.from && e.n < r.to); if (!r || !(e.big || /^(Won|Lost|Slew|Married|Forged|Built|Crowned)/.test(e.t))) continue; if (s.dyn.elder && s.dyn.elder.name === r.name) continue;
    for (const H of HOW) { const m = H.re.exec(e.t); if (!m || H.ok && !H.ok(m) || H.dark && !(s.crown && s.crown.revealed)) continue; if (H.k === "slew" && (/^Slew/.test(e.t) ? 0 : !e.t.startsWith(first(r.name)))) break; const k = `${e.n}:${H.k}`; if (!used.has(k)) out.push({ e, r, H, m, k }); break; } }
  return out; };
const told = s => { const z = Z0(s).now; if (!z) return null; const e = (s.chronicle || []).find(e => e && e.n === z.n && e.t === z.t), H = HOW.find(h => h.k === z.k), r = B.pastRulers(s).find(r => r.name === z.by), m = e && H && H.re.exec(e.t); return m && r ? { e, H, r, m, v: H.v[z.v % H.v.length](first(r.name), pro(r.sex === "f"), m), w: TELL[z.w % TELL.length] } : null; };
const was = (s, o) => { const U = B.deadTalk(s).map(u => ({ u, t: B.deadSince(s, u) })).filter(x => x.t != null && x.t <= o.e.n); return U.length ? U[hash(o.e.n + o.H.k) % U.length].u : null; };
ev({ id: "lg_end", valid: s => !!told(s), title: s => ["That's not how it goes", "The one about " + first(told(s).r.name), "You've heard this one"][Z0(s).u.length % 3],
  text: s => { const o = told(s), i = Z0(s).u.length % 3, n = first(o.r.name), d = (o.e.d || "").replace(/^./, c => c.toLowerCase()), u = was(s, o); return `You hear it ${o.w[0]}, from ${o.w[1]}. It's about ${o.r.name}${(k => k ? `, ${k}` : "")(kin(s, o.r))}. They say ${o.v}.\n\n${["Everybody nods. They've always known it.", "Somebody says that it was their uncle who saw it.", "There's a verse, now, as well."][i]}\n\n${u ? `${[`You take it downstairs. ${B.deadFirst(u)} was there. ${B.deadFirst(u)} listens to the whole of it with great attention.`, `You ask ${B.deadFirst(u)}, who was there. ${B.deadFirst(u)} has you say it again.`, `It gets down to the Hollow before you do. ${B.deadFirst(u)} was there, on the day.`][i]} "${B.sayEntry(o.e, o.r.name, o.r.sex, false, u).replace(/^(\w+ built) (?!a |an |the |\w+'s)/, "$1 the ")}" ${TAIL[/duck/.test(o.v) ? 1 : [0, 2, 3, 4, 5][Z0(s).u.length % 5]](pro(B.deadSex(u) === "f"))}` : `It's in the book, if anybody wanted to look. ${cap(d)}: "${o.e.t}" That's all it says.`}`; },
  choices: s => { const o = told(s), n = first(o.r.name), sad = o.H.k === "lost", end = (s2, how) => { const z = Z(s2); z.L.unshift({ n: o.e.n, by: o.r.name, v: o.v, how }); if (z.L.length > 12) z.L.pop(); delete z.now; }; return [
    { t: "Leave it. It's a better story", hint: "Renown +4. In ten years it'll be true.", go: s2 => { end(s2, "left"); s2.renown += 4; chron(s2, `Heard it said ${o.v}. Didn't argue.`, false); return `You give ${/boy|nurse/.test(o.w[1]) ? "them" : "the teller"} a coin. By the time it gets back to you, in the spring, there's a dog in it.`; } },
    { t: "Tell them what's in the book", hint: `People believe you more afterwards (favour +3).${sad ? " It isn't to the family's credit, and they like that." : ""}`, go: s2 => { end(s2, "true"); if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + (sad ? 5 : 3), 0, 100); if (s2.bk) s2.bk.plain = (s2.bk.plain || 0) + 1; return `There's a silence. "Is that all?" says somebody. You say that it's quite a lot, if you're the one doing it. ${sad ? "An old man at the end of the bench says that his grandfather was there, and nobody's ever said that out loud before." : "They think about that. Then they ask you what happened to the other one, the one who lost."}`; } },
    { t: "Add something", hint: "About you. Presence. If it takes: renown +9. If it doesn't, they laugh (−3).", go: s2 => { end(s2, "more"); const ok = chance(s2, clamp(0.35 + s2.hero.stats.presence * 0.025, 0.2, 0.85)); s2.renown = Math.max(0, s2.renown + (ok ? 9 : -3)); return ok ? `"I've heard," you say, "that it runs in the family." You leave it there, and go out, and take care not to trip over the step. It's three days before you hear it from somebody else.` : `"And I've got ${pro(o.r.sex === "f").his} hands," you say, holding them up. Everybody looks at your hands. They're perfectly ordinary hands.`; } }]; } });
const kin = (s, r) => { const n = (s.dyn.rulers.length - 1) - r.i, a = s.dyn.rulers[r.i + 1]; if (n === 1) return ""; return n === 2 ? "two before you" : `${["", "", "", "three", "four", "five", "six", "seven", "eight", "nine"][n] || n} before you`; };
B.songSeason = function (s) { const z = Z0(s); if (s.title < 1 || s.queue.length > 2 || z.now || B.gloamActive && B.gloamActive(s) || s.turn - (z.at == null ? -99 : z.at) < C.SONGS.rest || !s.dyn || (s.dyn.rulers || []).length < 2 || !chance(s, C.SONGS.p)) return; const L = B.songLines(s); if (!L.length) return;
  // the biggest thing they did, more often than not, and never the same kind twice running
  const lk = (z.u[z.u.length - 1] || "").split(":")[1], M = L.filter(x => x.H.k !== lk), P = (M.length ? M : L), kinds = [...new Set(P.map(x => x.H.k))], k = pick(s, kinds), o = pick(s, P.filter(x => x.H.k === k)), y = Z(s); y.now = { n: o.e.n, t: o.e.t, k: o.H.k, by: o.r.name, v: (y.c = y.c || {})[k] = (y.c[k] == null ? hash(k + (s.seed || 0)) % 4 : y.c[k]) + 1, w: y.u.length }; y.at = s.turn; y.u.push(o.k); if (y.u.length > 40) y.u.shift(); s.queue.push("lg_end"); };
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments); if (!s.dead) B.songSeason(s); return r; };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
