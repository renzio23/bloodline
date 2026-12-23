/* v7.0.0: the travelling chest. It came down the road with the first of you and it's stood in every room since. When a ruler's gone, one thing of
   theirs goes in: whichever tells most about the life they had, read off the family record (family.js), so it's always true. One to a generation,
   never yours, never for sale, worth nothing. Nobody has to do anything about it.
   State, optional: s.hh.chest = [{ gen, k what it is, who f7, n the season it went in, y the year it's about, t what's said of it }]. What's written stays
   as it was written. An old save is filled in once, from what its record holds. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), { C, cap } = B._;
const first = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady|King|Queen) /, "").split(" ")[0], yr = t => t == null ? null : Math.floor(t / 4) + 1, W = n => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] || String(n);
const NAMES = B.KEEPSAKES = { glove: "A glove", spur: "A spur", shoe: "A child's shoe", ring: "A ring", ribbon: "A ribbon", key: "A key", letter: "A letter", horse: "A wooden horse", arrow: "An arrow", pin: "A cloak pin", quill: "A quill", knife: "A knife", cup: "A cup", stone: "A piece of stone", wick: "A candle end", braid: "A braid of hair", shard: "A splinter of steel", coin: "A clipped coin" };
const seed = (id, t) => [...(id + t)].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
// everything a life could leave, and how much each would say. All of it from the record
function could(s, id) {
  const p = B.famOf(s, id), L = []; if (!p) return L; const n = first(p.n), he = p.sx === "f" ? "she" : "he", his = p.sx === "f" ? "her" : "his", He = cap(he), him = p.sx === "f" ? "her" : "him", pk = (t, a) => a[seed(id, t) % a.length], add = (k, w, t, y) => L.push({ k, w, t, y });
  for (const c of B.famKids(s, id)) { const q = B.famOf(s, c), a = B.famAge(s, c); if (q.d == null || p.d != null && q.d >= p.d || a == null) continue; if (a < 8) add("shoe", 80 - a, a < 1 ? `${first(q.n)}'s, who never wore it.` : `${first(q.n)}'s, who was ${W(a)}. ${n} kept it by the bed.`, yr(q.d)); else if (a < 18) add("braid", 66, `${first(q.n)}'s, who was ${W(a)}. ${n} didn't talk about it.`, yr(q.d)); }
  for (const m of p.m || []) { const q = B.famOf(s, m.w); if (!q || q.d == null || p.d == null || q.d >= p.d) continue; const w = Math.floor((p.d - q.d) / 4), again = p.m.some(o => o !== m && o.at != null && o.at >= q.d); add("ring", 50 + Math.min(14, w), `${first(q.n)}'s. ${n} outlived ${q.sx === "m" ? "him" : q.sx === "f" ? "her" : "them"} by ${w < 1 ? "a few months" : w === 1 ? "a year" : `${W(w)} years`}${again ? ", and married again" : w > 4 ? ", and didn't marry again" : ""}.`, yr(q.d)); }
  for (const d of p.did || []) {
    const y = yr(d.at); let m;
    if (d.k === "battle" && (m = /^Won the battle at (.+): ([\d,]+) against ([\d,]+)\.$/.exec(d.t))) { const less = +m[2].replace(/,/g, "") < +m[3].replace(/,/g, ""); add(pk(d.t, ["spur", "glove", "arrow"]), d.w + 12, `From ${m[1].replace(/^The /, "the ")}. ${m[2]} against ${m[3]}${less ? `, and ${n} came home` : ""}.`, y); }
    else if (d.k === "gloam") add("wick", 92, `It was still lit in the morning. ${n} broke ${C.DARK_NAME} in year ${y}, and never burned the last of it.`, y);
    else if (d.k === "crown") add("pin", /back|refused/.test(d.t) ? 88 : 76, /gave the crown back|Gave the crown back/.test(d.t) ? `From the cloak ${he} wore to give a crown back.` : /refused/.test(d.t) ? `${He} was offered a crown in year ${y}, and wore this to say no.` : `From the day ${he} was crowned. ${He} said it scratched.`, y);
    else if (d.k === "legend" && (m = /^(Killed|Beat) (.+?), .*in single combat\.$/.exec(d.t))) add("knife", 58, `${m[2]}'s. They met alone, in year ${y}, and ${n} kept it.`, y);
    else if (d.k === "blade" && (m = /^Forged (.+?), a new blade/.exec(d.t))) add("shard", 64, `What was left over when they made ${m[1]}.`, y);
    else if (d.k === "blade" && (m = /^Stole (.+?) from (.+?)\.$/.exec(d.t))) add("key", 56, `To a door in ${m[2]}. It's how ${m[1]} came to the house. They've changed the lock.`, y);
    else if (d.k === "peace" || d.k === "knelt") add("quill", 48, `${d.t.replace(/\.$/, "")}. It was done with this.`, y);
    else if (d.k === "great") add("stone", 46, `${d.t.replace(/\.$/, "")}. It's the first bit that fell off.`, y);
    else if (d.k === "siege" && (m = /siege of (.+)\.$/.exec(d.t))) add("coin", 40, `${m[1]} was holding out when ${n} got there. It would've bought a loaf that week.`, y);
    else if (d.k === "trial") add("shard", 50, `Off somebody else's sword. ${He} was accused of treason, and it was settled in a yard.`, y);
    else if (d.k === "lists") add("ribbon", 34, `${d.t.replace(/\.$/, "")}.`, y);
    else if (d.k === "found" && (m = /^(?:Became (?:Lord|Lady) of (.+) and founded House|Founded )/.exec(d.t)) && m[1]) add("key", 44, `The first one, to ${m[1].replace(/^The /, "the ")}. ${n} wore it round ${his} neck.`, y);
    else if (d.k === "knight") add("spur", 24, `${d.t.replace(/\.$/, "")}. They come in twos. Nobody's found the other.`, y);
  }
  const how = p.end && p.end.how || "", K = B.famKids(s, id).length; if (/^(Slain|Killed|Murdered|Fell)/.test(how)) add("glove", 60, `They brought it back with ${him}${p.end.age != null ? `. ${He} was ${p.end.age}` : ""}.`, yr(p.d));
  if (K > 2) add("horse", 30, `${cap(W(K))} children had it, one after another. It's been mended with a nail.`); add("cup", 6, `The one ${he} used. Everyone else's matched.`); add("knife", 5, `${He} ate with it all ${his} life, and wouldn't have it sharpened by anyone.`); add("letter", 4, `In ${n}'s hand. It isn't finished, and it doesn't say who it's to.`);
  return L;
}
B.keepsakeFor = function (s, id, have = []) { const L = could(s, id).sort((a, b) => (b.w - (have.includes(b.k) ? 45 : 0)) - (a.w - (have.includes(a.k) ? 45 : 0))); return L[0] || null; };
function fill(s) {
  const R = s.dyn && s.dyn.rulers; if (!R || !s.fam) return; const end = s.dead ? R.length : R.length - 1; if (!end) return; const z = s.hh || (s.hh = {}), L = z.chest || (z.chest = []);
  for (let i = 0; i < end; i++) { const r = R[i], g = r.gen != null ? r.gen : i + 1; if (!r.f || L.some(x => x.gen === g)) continue; const it = B.keepsakeFor(s, r.f, L.map(x => x.k)); if (it) L.push({ gen: g, k: it.k, who: r.f, n: r.to != null ? r.to : s.turn, ...(it.y ? { y: it.y } : {}), t: it.t }); }
}
const _fs = B.famSync; B.famSync = function (s) { const r = _fs.apply(this, arguments); fill(s); return r; };
// what's in it, oldest first: { k, name, who, y, t, f }
B.chest = s => (s.hh && s.hh.chest || []).filter(x => NAMES[x.k]).map(x => { const p = B.famOf(s, x.who); return { k: x.k, name: NAMES[x.k], who: p ? p.n : "", f: x.who, gen: x.gen, y: x.y || null, t: x.t }; });
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
