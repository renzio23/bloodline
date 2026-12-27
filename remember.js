/* v8.2.0 (Renzio's plan, part A2): they remember. "What was my grandfather like at sixteen?" Ask anybody in the Hollow who has a name and can talk.
   What they were part of, they tell as somebody who was there. What happened while they served here, they tell as somebody who was downstairs. What was before
   them, they only heard, and say so, and it's only what everybody knew. If the Chronicle has nothing, they've nothing. People may tell things wrong; these don't.
   Everything's looked up in the Chronicle when it's asked. Nothing is stored. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, cap } = X, hash = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const MUTE = ["beast", "bone giant"], pro = f => f ? { he: "she", him: "her", his: "her", He: "She" } : { he: "he", him: "him", his: "his", He: "He" };
B.deadTalk = s => s.origin && s.hollow ? B.dbUniques(s).filter(u => !MUTE.includes(u.kind)) : [];
B.deadBy = (s, k) => B.dbUniques(s).find(u => u.k === k) || null;
B.deadSex = u => (u.f ? u.f.sx : u.c && u.c.sex ? u.c.sex : /^(Dame|Lady|Queen) /.test(u.name) || C.NAMES.f.includes(String(u.name).split(" ")[0]) ? "f" : u.c && u.c.sov === "gravemother" ? "f" : "m");
B.deadFirst = u => B.given ? B.given(String(u.name).replace(/^The /, "the ")) : u.name;
const pageOf = (s, u) => (s.hollow.dbook && s.hollow.dbook.pages || []).find(p => p.k === u.k && !p.end);
const turnOf = d => { const m = /^(\w+), year (\d+)/.exec(d || ""), i = m ? C.SEASONS.indexOf(m[1]) : -1; return i < 0 ? null : (m[2] - 1) * 4 + i; };
const RAISED = /^(Raised|Bound|Called|Woke|Dug)|got up|rose|the Hollow/;
// when they came to the house, in turns; null when nobody wrote it down
B.deadSince = (s, u) => { if (u.f) return s.first.at; const p = pageOf(s, u), t = p && turnOf(p.rz); if (t != null) return t; const n = String(u.name).replace(/ \(the \w+\)$/, ""), e = (s.chronicle || []).find(e => e && e.t && e.n != null && e.t.includes(n) && RAISED.test(e.t)); return e ? e.n : null; };

/* ================= who can be asked about ================= */
B.pastRulers = s => (s.dyn && s.dyn.rulers || []).map((r, i, L) => ({ i, name: r.name, sex: r.sex, from: r.from || 0, to: r.to != null ? r.to : s.turn, now: i === L.length - 1, r })).reverse();
const REL = (s, r) => { const n = (s.dyn.rulers.length - 1) - r.i; return r.now ? "you" : n === 1 ? "before you" : `${n < 13 ? num(n) : n} before you`; };
B.rulerRel = REL;

/* ================= what the Chronicle has ================= */
const VERB = new Set("Won Slew Raised Bound Took Reached Learned Lost Destroyed Arranged Went Knighted Uncovered Built Called Dug Made Laid Broke Became Found Signed Stole Named Did Bought Loosed Married Heard Sent Brought Bent Killed Gave Forged Granted Freed Founded Humbled Refused Beat Let Pressed Debased Crowned Swore Declared Rooted Revealed Chartered Had Sat Arrested Tried Stripped Told Paid Put Set Came Said Hanged Fed Executed Unseated Released Melted Left Kept Forgave Ended Cleared Buried Began Wrote Woke Used Traded Stopped Stood Shared Settled Rose Rode Renounced Renamed Relieved Rebuilt Read Proclaimed Owned Opened Moved Lent Knelt Hung Honoured Finished Dismissed Defaulted Danced Claimed Burned Asked Stayed Chose Lay Led Fought Fell Drove Held Threw Walked Turned Saved Sold Showed Spoke Struck Swapped Spent Slept Carried Caught Cut Drank Ate Rested Sealed Stepped Spared Sheltered Wrestled Married Was Got Bested Tamed Hunted Planted Hired Helped Hid Joined Kicked Leant Lit Looked Met Missed Offered Ordered Passed Picked Played Pulled Reclaimed Returned Ran Rang Sank Sang Saw Shut Tore Tricked Visited Waited Watched Wed Withdrew Won't".split(" "));
const DULL = /^(Chapter|Ambition|Some strangers|Starfall|Adventurers|Proclaimed:|Finished|First |Learned|Some |Reached [EDC] )|shared a name|from the ranks to captain|^Bought (Ser|Dame|Lord|Lady)/, SECRET = /secret|Hollow|\bdead\b|\bpact\b|\bEnvoy\b|necrom|\bmask|\brider\b|puppet|\bBound\b|shadow|the Mind|a second art|^Raised|grave|wight|death knight|poison|assassin|\bspy|quietly/i;
const GOOD = /^(Won|Slew|Became|Crowned|Married|Knighted|Founded|Forged|Built|Beat|Humbled|Rebuilt|Freed|Saved|Tamed|Destroyed|Forgave|Broke the|Brought)|broken|swore to/, BAD = /^(Lost|Broke your|Broke the oath)|\bfell (at|covering|in)\b|\blost\b|betray|starv|\bdied\b|is dead|was taken|walked out|left the house/i;
const entries = (s, r) => (s.chronicle || []).filter(e => e && e.t && e.n != null && e.n >= r.from && (e.n < r.to || r.now) && !DULL.test(e.t) && !(/ was \d+\.$/.test(e.t) && e.t.includes(r.name)));   // how it ended is a question of its own
const own = u => String(u.name).replace(/^The /, "the ").replace(/ \(the \w+\)$/, "").replace(/ the Wight$/, "").split(",")[0], bare = u => B.bareName ? B.bareName(own(u)) : own(u);
const tier = (s, u, since, e) => { return e.t.includes(bare(u)) || u.f && /was there|was in the room/.test(e.t) && e.t.includes(u.f.n) ? 0 : since != null && e.n >= since ? 1 : 2; };
const known = (s, u, since, L) => L.filter(e => tier(s, u, since, e) < 2 || (s.crown && s.crown.revealed) || !SECRET.test(e.t));

B.askWhat = function (s, u, i) {   // the questions that would make sense about this ruler
  const r = B.pastRulers(s).find(r => r.i === i); if (!r) return []; const L = entries(s, r), a0 = r.now && !i && L[0] ? L[0].age : (L.find(e => e.age != null) || {}).age, me = s.hero.age, p = pro(r.sex === "f"), out = [], you = r.now;
  const w = young(r, L); if (w.length) out.push({ k: "young", t: you ? "What was I like, then?" : a0 <= 20 ? `What was ${p.he} like at ${num(a0)}?` : `What was ${p.he} like at first?` });
  if (!you && a0 != null && me > a0 + 3 && L.some(e => Math.abs(e.age - me) <= 1)) out.push({ k: "same", t: `And at ${num(me)}, like me?` });
  if (L.some(e => GOOD.test(e.t))) out.push({ k: "best", t: you ? "What did I get right?" : `What was ${p.he} proudest of?` }); if (L.some(e => BAD.test(e.t))) out.push({ k: "worst", t: you ? "What have I lost?" : `What did ${p.he} lose?` });
  if (!you && r.r.died) out.push({ k: "end", t: `How did it end?` }); return out;
};
const NUM = ["nought", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"], num = n => n <= 20 ? NUM[n] : String(n);
const young = (r, L) => { const f = L[0]; return f ? L.filter(e => e.n < f.n + 16) : []; };
// the Chronicle's line, said out loud: "Won the battle at Redford" becomes "He won the battle at Redford"
B.sayEntry = (e, name, sex, you, u) => {
  const p = you ? { he: "you", him: "you", his: "your", He: "You" } : pro(sex === "f"); let t = String(e.t).trim(), w = t.split(/[\s,.:]/)[0]; const verb = VERB.has(w);
  if (!you) t = t.replace(/\bYour\b/g, cap(p.his)).replace(/\byour\b/g, p.his).replace(/\byou've\b/g, `${p.he}'d`).replace(/\byou're\b/g, `${p.he} was`).replace(/\bYou\b/g, p.He).replace(/(^|[,;:] |\b(?:and|that|when|what|who|where|because|than|before|after|if|as|while) )you\b(?! and\b)/g, `$1${p.he}`).replace(/\byou\b(?= (?:[a-z]+ed|had|were|did|could|would|have|took|gave|knew|never|won|said|kept|held|put|left|found)\b)/g, p.he).replace(/\byou\b/g, p.him);
  else t = t.replace(/\b(his|her) (life|own|people|house|men|hall)\b/g, "your $2");
  t = t.replace(/ (at|of|from|after) (The|A|An) /g, (m, a, b) => ` ${a} ${b.toLowerCase()} `);
  if (/^(Knighted|Named|Crowned|Beaten|Wounded|Married|Called|Offered|Asked|Forgiven|Stripped|Released|Freed) (by|in|at|on|to)\b/.test(t)) t = `${p.He} ${you ? "were" : "was"} ${t.charAt(0).toLowerCase() + t.slice(1)}`;
  else if (verb) t = `${p.He} ${/^Was/.test(t) && you ? t.replace(/^Was/, "were") : t.charAt(0).toLowerCase() + t.slice(1)}`; else if (t.startsWith(name + " ") || t.startsWith(name + ",")) t = t.replace(name, you ? "You" : p.He).replace(/^You, ([^,]+), sets/, "You, $1, set");
  if (u) { const b = bare(u), n0 = own(u), i = t.indexOf(b); if (i >= 0) { const at = t.indexOf(n0) >= 0 ? t.indexOf(n0) : i, len = t.indexOf(n0) >= 0 ? n0.length : b.length, pre = t.slice(0, at), post = t.slice(at + len).replace(/^ the (Wight|First)\b/, ""); t = !pre || /^(Captain|Lord|Lady|Ser|Dame)( \w+)? $/.test(pre) ? `I${post.replace(/^ was\b/, " was").replace(/^ is\b/, " am")}` : /^['’]s\b/.test(post) ? `${pre}my${post.replace(/^['’]s/, "")}` : `${pre}me${post}`; } }
  return /[.!?"]$/.test(t) ? t : t + ".";
};
const when = (e, prev) => { const m = /^(\w+), year (\d+)/.exec(e.d || ""); return !m ? "" : prev && prev.d === e.d ? "The same season." : prev && Math.floor(prev.n / 4) === Math.floor(e.n / 4) ? `That ${m[1].toLowerCase()}.` : `${m[1]} of year ${m[2]}.`; };
const OPEN = {
  0: [(n, p) => `"I was there," says ${n}.`, (n, p) => `${n} doesn't have to think. "I was standing next to ${p.him}."`, (n, p) => `"I can tell you that one properly," says ${n}. "I was in it."`],
  1: [(n, p) => `"I was downstairs," says ${n}. "You hear most of it, downstairs."`, (n, p) => `"I wasn't in the room," says ${n}. "But I was here. I remember the boots coming back."`, (n, p) => `${n} looks at the ceiling for a while. "It was all up there," ${p.me} says. "It comes through the floor."`],
  2: [(n, p) => `"Before my time," says ${n}. "I only know what gets said."`, (n, p) => `"I wasn't here," says ${n}. "This is only what I've heard."`, (n, p) => `${n} is careful about it. "I never met ${p.him}," ${p.me} says. "They say this."`] };
const OPENYOU = [(n, p) => `"That was before you got me up," says ${n}. "I only know what gets said."`, (n, p) => `"I've only heard about this one," says ${n}. "You'd know better."`];
const NONE = [(n, p) => `"I don't know," says ${n}. "Nobody's ever said. I could make something up, but you'd know."`, (n, p) => `${n} tries, for quite a long time. "No," ${p.me} says. "It isn't there. I'm sorry."`, (n, p) => `"You'd have to ask somebody older," says ${n}, and then thinks about who that would be.`];
const TURN = { 0: "I saw this one.", 1: "This was while I was here.", 2: "This one I only heard." };

/* the answer: { t (what they say), more (there's another after this), tiers } . n: how many answers in, for "What else?" */
B.askPast = function (s, u, i, q, n = 0) {
  const r = B.pastRulers(s).find(r => r.i === i); if (!r || !u) return null; const since = B.deadSince(s, u), you = r.now, p = { ...pro(r.sex === "f"), me: pro(B.deadSex(u) === "f").he }, name = B.deadFirst(u), h = hash(u.name + i + q), pk = L => L[(h + n) % L.length]; if (you) p.him = "you";
  let L = known(s, u, since, entries(s, r)); const all = L;
  if (q === "young") L = young(r, L); else if (q === "same") L = L.filter(e => Math.abs(e.age - s.hero.age) <= 1); else if (q === "best") L = L.filter(e => GOOD.test(e.t)); else if (q === "worst") L = L.filter(e => BAD.test(e.t)); else if (q === "end") return end(s, u, r, since, p, name, all);
  // what they were part of comes first, then what mattered, and never the same kind of thing twice running
  const sc = e => (2 - tier(s, u, since, e)) * 2 + (e.big ? 3 : 0) + (/^(Won|Raised|Took|Bound|Laid)/.test(e.t) ? -1 : 1) + (hash(e.t) % 10) / 10; const O = L.slice().sort((a, b) => sc(b) - sc(a)), kinds = {}, pickd = []; for (const e of O) { const k = e.t.split(" ")[0]; if ((kinds[k] = (kinds[k] || 0) + 1) > 3) continue; pickd.push(e); if (pickd.length >= 12) break; }
  for (let i = 1; i < pickd.length - 1; i += 2) { const w = x => x.t.split(" ")[0], j = pickd.findIndex((x, j) => j > i && w(x) !== w(pickd[i - 1])); if (w(pickd[i]) === w(pickd[i - 1]) && j > 0) pickd.splice(i, 0, pickd.splice(j, 1)[0]); }
  const two = pickd.slice(n * 2, n * 2 + 2).sort((a, b) => a.n - b.n); if (!two.length) return { t: pk(NONE)(name, p), more: false, tiers: [], facts: [] };
  const T = two.map(e => tier(s, u, since, e)), say = (e, j) => `${T[1] != null && T[0] !== T[1] && j ? TURN[T[1]] + " " : ""}${when(e, j ? two[0] : null)} ${B.sayEntry(e, r.name, r.sex, you, u)}${!j && e.age != null && !you && e.age <= 20 ? ` ${p.He} was ${num(e.age)}.` : ""}`;
  return { t: `${pk(you && T[0] === 2 ? OPENYOU : OPEN[T[0]])(name, p)}\n\n${two.map((e, j) => `"${say(e, j).replace(/"/g, "'")}"`).join("\n\n")}`, more: pickd.length > n * 2 + 2, tiers: T, facts: two };
};
function end(s, u, r, since, p, name, all) {
  const D = r.r, here = since != null && since <= r.to, was = here && u.f && all.some(e => e.t.includes(u.f.n) && /in the room/.test(e.t)), t = D.title ? ` They call ${p.him} ${D.title}.` : "", how = /^Stepped down/.test(D.died) ? `${p.He} got up out of the chair${D.age ? ` at ${D.age}` : ""}, and gave it to somebody else. Not many do.` : (d => `${/^(Died|Fell|Went|Was|Lost|Drowned)\b/.test(d) ? `${p.He} ${d.charAt(0).toLowerCase() + d.slice(1)}` : /^[A-Z][a-z]+(ed|ain|n)\b/.test(d) ? `${p.He} was ${d.charAt(0).toLowerCase() + d.slice(1)}` : d}. ${p.He} was ${D.age}.`)(String(D.died).replace(/,? at \d+$/, "").replace(/\.$/, "").replace(/"/g, "'"));
  return { t: `${was ? `"I was in the room," says ${name}.` : here ? OPEN[1][hash(u.name) % 2](name, p) : OPEN[2][hash(u.name) % 2](name, p)}\n\n"${how}${t}${here ? ` ${p.He} was all right, to us.` : ""}"`, more: false, tiers: [was ? 0 : here ? 1 : 2], facts: [] };
}
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
