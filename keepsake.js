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
const _fs = B.famSync; B.famSync = function (s) { const r = _fs.apply(this, arguments); fill(s); vows(s); return r; };
/* now and then a scene is one that somebody of yours was in before you, and somebody says so. Only when it's the same place or the same thing,
   only from the record, each once, and never twice in two years. s.hh.said = { n, u: ["f3|place"] } */
B.remembers = function (s, id, arg) {
  const R = s.dyn && s.dyn.rulers; if (!R || R.length < 2 || !s.fam) return ""; const z = s.hh && s.hh.said, past = R.slice(0, -1).map(r => B.famOf(s, r.f)).filter((p, i) => p && R[i].died !== "Stepped down").reverse(); if (!past.length || z && s.turn - z.n < 8) return "";
  const used = k => z && z.u.includes(k), say = (k, t) => { const h = s.hh || (s.hh = {}), q = h.said || (h.said = { n: 0, u: [] }); q.n = s.turn; q.u.push(k); if (q.u.length > 30) q.u.shift(); return t; }, at = C.HOLDINGS[arg && arg[0]] && C.HOLDINGS[arg[0]].name.replace(/^the /i, "").toLowerCase();
  if (/^(besieged|gloam_assault)$/.test(id) && at) for (const p of past) for (const d of p.did || []) { const n = first(p.n), k = `${n}|${at}`, m = d.k === "battle" && /at (.+): ([\d,]+) against ([\d,]+)\.$/.exec(d.t); if (used(k)) continue; if (m && m[1].replace(/^the /i, "").toLowerCase() === at) return say(k, `${n} won here in year ${yr(d.at)}, with ${m[2]} against ${m[3]}. Somebody in the room has just said so.`); if (d.k === "siege" && d.t.toLowerCase().replace(/\.$/, "").endsWith("of " + at) || d.k === "siege" && d.t.toLowerCase().replace(/\.$/, "").endsWith("of the " + at)) return say(k, `It's been outside this gate before. ${n} rode here in year ${yr(d.at)} and sent them home.`); }
  if (/^gloam_(comes|council)$/.test(id)) for (const p of past) { const d = (p.did || []).find(d => d.k === "gloam"), n = first(p.n); if (d && !used(n + "|gloam")) return say(n + "|gloam", `${n} broke it, in year ${yr(d.at)}. It can be done. Nobody left alive can tell you how it felt.`.replace(/ Nobody left.*$/, s.turn - d.at > 280 ? " Nobody left alive saw it." : " There are people who still remember the morning after.")); }
  if (id === "saviour_crown") for (const p of past) { const d = (p.did || []).find(d => d.k === "crown" && /refused/.test(d.t)), n = first(p.n); if (d && !used(n + "|crown")) return say(n + "|crown", `They offered one to ${n}, in year ${yr(d.at)}. ${n} said no.`); }
  return "";
};
// what's in it, oldest first: { k, name, who, y, t, f }
B.chest = s => (s.hh && s.hh.chest || []).filter(x => NAMES[x.k]).map(x => { const p = B.famOf(s, x.who); return { k: x.k, name: NAMES[x.k], who: p ? p.n : "", f: x.who, gen: x.gen, y: x.y || null, t: x.t }; });

/* ================= who somebody was, in a sentence, and what they left =================
   Read off their entry every time, so it can't say more than the entry does. p.vow: what they swore for a crown, and whether it was kept
   (written while they rule, because the crown's own list goes with the next one crowned) */
function vows(s) {
  const L = s.lent; if (!L || !L.terms || !L.terms.length || L.by !== s.hero.name || !s.hero.f || s.dead || !B.termLine) return; const p = B.famOf(s, s.hero.f); if (!p) return;
  p.vow = L.terms.map((t, i) => { const was = p.vow && p.vow[i]; let st = ""; try { st = B.termState(s, t); } catch (e) {} return { t: was ? was.t : B.termLine(s, t), h: t.h, at: L.at, ...(st ? { st } : {}) }; });
}
const low = t => t.charAt(0).toLowerCase() + t.slice(1), rank = t => /^(King|Queen)/.test(t) ? 6 : /^High /.test(t) ? 5 : /^(Lord|Lady)/.test(t) ? 4 : 0, ORD = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
const did = {   // a line of the record, as part of a sentence
  battle: t => { const m = /at (.+): ([\d,]+) against ([\d,]+)/.exec(t); return m && `won at ${m[1].replace(/^The /, "the ")} with ${m[2]} against ${m[3]}`; }, gloam: () => `broke ${C.DARK_NAME}`, crown: t => /refused/.test(t) ? "said no to a crown" : /ave the crown back/.test(t) ? "gave a crown back" : null,
  blade: t => { const m = /^(Stole|Forged|Found|Claimed) (.+?)(?:,| from| in the| at |\.)/.exec(t), n = /^(.+) came to the house\.$/.exec(t); return m ? `${m[1].toLowerCase()} ${m[2]}` : n ? `brought ${n[1]} home` : null; }, legend: t => { const m = /^(Killed|Beat) (.+?), /.exec(t); return m && `${m[1].toLowerCase()} ${m[2]} alone`; },
  house: t => { const m = /^Broke (House [^:]+)/.exec(t); return m && `broke ${m[1]}`; }, siege: t => low(t).replace(/\.$/, ""), took: t => low(t).replace(/\.$/, ""), warden: t => { const m = /^Named (Warden of the North|Lord Protector)/.exec(t); return m && `was ${m[1]}`; }, crusade: () => "broke the Church's crusade", succ: () => "won the war for the crown",
  great: t => { const m = /^(.+) was finished at (.+?)(?:, begun by .+)?\.$/.exec(t); return m && `finished ${m[1].replace(/^The /, "the ")} at ${m[2].replace(/^The /, "the ")}`; }, raise: t => { const m = /^Rebuilt (.+) from the ground up/.exec(t); return m && `rebuilt ${m[1]} from the ground up`; }, trial: () => "was tried for treason, and won it with a sword", peace: t => /ended|Ended/.test(t) ? low(t).replace(/\.$/, "") : null, knelt: t => { const m = /^(House \w+)/.exec(t); return m && `had ${m[1]} kneel without a blow`; }, lists: t => low(t.replace(/^\S+ won/, "won")).replace(/\.$/, "")
};
// the best of them, one of each kind; two blades that came the same way are one thing
function deeds(p, s, id) { const out = [], had = {}; for (const d of (p.did || []).filter(d => !B.famSmall(s, id, d)).sort((a, b) => (b.x ? 1 : 0) - (a.x ? 1 : 0) || b.w - a.w)) { const x = did[d.k] && did[d.k](d.t); if (!x || out.includes(x)) continue; if (d.k === "blade") { const v = x.split(" ")[0], i = out.findIndex(o => o.startsWith(v + " ") && had[o]); if (i >= 0) { if (!/ and /.test(out[i])) { const y = `${out[i]} and ${x.slice(v.length + 1)}`; had[y] = 1; out[i] = y; } continue; } had[x] = 1; } else if (had[d.k]) continue; else had[d.k] = 1; out.push(x); } return out; }
const andl = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
function ending(s, p, id) { const a = B.famAge(s, id), h = String(p.end && p.end.how || "").replace(/,? at \d+$/, "").replace(/\.$/, ""); if (!B.famDead(s, id)) return ""; if (/^Died of old age/.test(h)) return a != null ? `died old, at ${a}` : "died old"; if (h && h !== "Stepped down") return `${/^(Slain|Killed|Murdered|Burned|Beheaded|Hanged|Poisoned|Executed)/.test(h) ? "was " : ""}${low(h)}${a != null ? ` at ${a}` : ""}`; return a != null ? `died at ${a}` : ""; }
B.famSaid = function (s, id) {
  const p = B.famOf(s, id); if (!p) return ""; const n = first(p.n), he = p.sx === "f" ? "she" : p.sx === "m" ? "he" : "they", dead = B.famDead(s, id), age = B.famAge(s, id), end = ending(s, p, id), K = B.famKids(s, id).length, D = deeds(p, s, id);
  const top = (p.t || []).map(t => t.t).sort((a, b) => rank(b) - rank(a))[0];
  if (p.r != null) { const R = s.dyn.rulers, r = R[p.r], pre = p.r > 0 ? R[p.r - 1] : null, was = top && rank(top) ? top.replace(/, .*/, "").replace(/^(King|Queen)$/, "$1 of Thalmere") : "";
    const is = dead || p.down != null || s.hero.f !== id ? "was" : "is"; const who = !p.r ? `${n} was the first of you${was ? `, became ${was}` : ""}` : r && r.sib ? `${n} took it up after ${first(pre.name)}, ${p.sx === "f" ? "her" : "his"} ${pre.sex === "f" ? "sister" : "brother"}${was ? `, as ${was}` : ""}` : `${n} ${is} ${was || `the ${ORD[(r.gen || 1) - 1] || "next"} of you`}`; const L = D.slice(0, 2); if (p.down != null) L.push("stepped down"); if (end) L.push(end); if (!L.length) return `${who.replace(", became", ", and became")}.`; return `${who}${L.length > 1 ? `, ${L.slice(0, -1).join(", ")}` : ""}, and ${L[L.length - 1]}.`; }
  const wedTo = (p.m || [])[0], mate = wedTo && B.famOf(s, wedTo.w), pas = (p.pa || []).map(x => B.famOf(s, x)).filter(Boolean);
  if (!pas.length) return mate ? `${n}${p.h && C.HOUSES[p.h] ? ` of House ${C.HOUSES[p.h].name}` : ""} married ${first(mate.n)}${wedTo.at != null ? ` in year ${yr(wedTo.at)}` : ""}${K ? `, and they had ${K === 1 ? "one child" : `${W(K)} children`}` : ""}${end ? `${K ? ", and " : ", and "}${n} ${end}` : ""}.`.replace(/, and they had (.+?), and /, ", had $1 with " + (mate ? first(mate.n) : "") + ", and ").replace(new RegExp(`and ${n} `), "and ") : `Nobody wrote much down about ${n}.`;
  if (dead && age != null && age < 1) return `${n} didn't live a year.`; if (dead && age != null && age < 8) return `${n} lived to be ${W(age)}.`;
  const bits = []; if (top) bits.push(rank(top) === 4 ? `held ${top.replace(/^(Lord|Lady) of /, "")}` : `was made ${top === "Dame" ? "a dame" : "a knight"}`); if (p.left && p.left.back == null) bits.push({ wed: `married into ${p.left.h && C.HOUSES[p.left.h] ? `House ${C.HOUSES[p.left.h].name}` : "another family"}`, exile: "was sent abroad", church: "went to the Church" }[p.left.how]); else if (mate) bits.push(`married ${first(mate.n)}`); bits.push(...D.slice(0, 1)); if (end) bits.push(end);
  const sibs = B.famKids(s, p.pa[0]), ix = sibs.indexOf(id); if (bits.length && !dead) return `${n} ${andl(bits)}.`; if (bits.length) return `${n} ${andl(bits)}.`; return `${n} is ${first(pas[0].n)}'s ${sibs.length === 1 ? "only child" : `${ORD[ix] || "youngest"} child`}${age != null && !dead ? `, and ${he}'s ${age}` : ""}.`.replace("they's", "they're");
};
B.famLeft = function (s, id) {
  const p = B.famOf(s, id); if (!p) return []; const L = [], n = first(p.n), F = s.fam, cb = s.crown && s.crown.blades || {}, bn = b => B.bladeName ? B.bladeName(b) : C.BLADES[b].name, hm = x => C.HOLDINGS[x].name.replace(/^The /, "the ");
  const home = [], gone = []; for (const b in F.bl || {}) if (F.bl[b] === id && C.BLADES[b]) { const at = cb[b] && cb[b].at, g = s.steel && s.steel.grave && s.steel.grave[b]; if (g) L.push({ k: "blade", b, t: `${bn(b)}. It's in the ground with ${first(g.who)}.` }); else (at === "taken" || at === "lost" || at === "nowhere" ? gone : home).push(b); }
  if (home.length) L.unshift({ k: "blade", b: home[0], t: `${andl(home.map(bn))}. ${home.length > 1 ? "They're" : "It's"} still in the family.` }); if (gone.length) L.push({ k: "blade", b: gone[0], t: `${andl(gone.map(bn))}, for a while.` });
  const kp = (p.t || []).map(t => /^(?:Lord|Lady) of (.+)$/.exec(t.t)).filter(Boolean).map(m => Object.keys(C.HOLDINGS).find(x => C.HOLDINGS[x].name.replace(/^the /i, "") === m[1].replace(/^the /i, ""))).filter(Boolean); if (kp.length && p.r != null && s.realm) L.push({ k: "keep", t: `${cap(hm(kp[0]))}.${s.realm.hold[kp[0]] && s.realm.hold[kp[0]].liege === "you" ? " It's still yours." : " It isn't yours any more."}` });
  if (s.realm && p.r != null) for (const x in s.realm.hold) { const w = s.realm.hold[x].work; if (w && w.done && C.GREAT_WORKS[w.k] && (w.finisher || w.maker) === p.n && s.realm.hold[x].liege === "you") L.push({ k: "work", t: `${C.GREAT_WORKS[w.k].name}, at ${hm(x)}.` }); }
  const K = B.famKids(s, id); if (K.length) { const al = K.filter(x => !B.famDead(s, x)).length; L.push({ k: "kids", ids: K, t: `${cap(K.length === 1 ? "one child" : `${W(K.length)} children`)}${al === K.length ? "" : al ? `, ${W(al)} living` : ""}.` }); }
  for (const v of p.vow || []) L.push({ k: "vow", t: `A promise to House ${C.HOUSES[v.h].name}: ${low(v.t).replace(/^taxes/, "taxes")}. ${v.st === "kept" ? "Kept." : v.st === "broke" ? "Broken." : B.famDead(s, id) ? "It held as long as they did.".replace("they", n) : "Still to keep."}` });
  if (s.realm) { const M = []; for (const x in s.realm.hold) for (const b of (s.realm.hold[x].raised || { by: [] }).by) if (b.f === id && !M.includes(x)) M.push(x); if (M.length) L.push({ k: "raise", t: `New stone at ${andl(M.slice(0, 3).map(hm))}${M.length > 3 ? `, and ${W(M.length - 3)} more` : ""}.` }); } for (const m of s.marks || []) if (m.mon && m.mon.f === id) L.push({ k: "mon", t: `${C.LASTING.field[m.mon.z - 1].x}, for ${m.t.replace(/^The /, "the ")}.` });
  for (const g of p.got || []) L.push({ k: "got", t: `Was given ${g.t}, by ${first(g.w) === n ? g.w : first(g.w)}.` }); if (p.tomb) L.push({ k: "tomb", t: `Lies under ${C.LASTING.grave[p.tomb.z - 1].x.replace(/^a chapel/, "the roof of a chapel")}${p.tomb.at && C.HOLDINGS[p.tomb.at] ? ` at ${hm(p.tomb.at)}` : ""}.` });
  const c = (s.hh && s.hh.chest || []).find(x => x.who === id); if (c && NAMES[c.k]) L.push({ k: "chest", t: `In your chest: ${NAMES[c.k].charAt(0).toLowerCase() + NAMES[c.k].slice(1)}.` });
  return L;
};
/* the family tree, as places on a sheet: one row to a generation, whoever they married under them, children below. Whoever ruled comes
   first, so the line runs straight down the left like a trunk and the others branch off it; a brother or sister who took over stands next to the one before. Returns { w, h, n: [{ id, x, y, sp: [ids] }], e: [[from, to]], rows: [{ y, g }] } in pixels at one size of text */
B.famTree = function (s, o = {}) {
  const NW = o.w || 86, GX = 8, H = 44, GY = 30, all = new Set(B.famIds(s)), seen = new Set(), N = {}, R = s.dyn.rulers, PO = id => B.famOf(s, id), kidsOf = id => B.famKids(s, id).filter(k => !seen.has(k));
  const build = (id, d) => { seen.add(id); const sp = (PO(id).m || []).map(m => m.w).filter(w => all.has(w) && !seen.has(w) && !(PO(w).pa || []).length); sp.forEach(w => seen.add(w)); const kids = []; for (const p of [id, ...sp]) for (const k of kidsOf(p)) if (!seen.has(k)) { seen.add(k); kids.push(k); } kids.sort((a, b) => (PO(b).r != null) - (PO(a).r != null) || (PO(a).r != null ? PO(a).r - PO(b).r : 0)); const n = N[id] = { id, d, sp, k: [], x: 0 }; for (const k of kids) n.k.push(build(k, d + 1)); return n; };
  const roots = []; for (const r of R) if (r.f && !seen.has(r.f)) roots.push(build(r.f, 0)); for (const id of all) if (!seen.has(id) && !(PO(id).pa || []).length && !(PO(id).m || []).length) roots.push(build(id, 0)); for (const id of all) if (!seen.has(id)) roots.push(build(id, 0));
  // each branch as close to the last as every row allows
  const shift = (n, dx) => { n.x += dx; n.k.forEach(k => shift(k, dx)); }, edge = (n, m, f, get) => { m[n.d] = m[n.d] == null ? get(n) : f(m[n.d], get(n)); n.k.forEach(k => edge(k, m, f, get)); return m; };
  const pack = L => { const right = {}; for (const n of L) { const l = edge(n, {}, Math.min, q => q.x); let dx = -Infinity; for (const d in l) if (right[d] != null) dx = Math.max(dx, right[d] + GX - l[d]); if (dx > -Infinity) shift(n, dx); edge(n, right, Math.max, q => q.x + NW); } };
  const lay = n => { n.k.forEach(lay); if (!n.k.length) { n.x = 0; return; } pack(n.k); n.x = n.k[0].x; }; roots.forEach(lay); pack(roots);
  const L = Object.values(N), x0 = Math.min(...L.map(n => n.x)), rowH = [], D = Math.max(...L.map(n => n.d)); for (let d = 0; d <= D; d++) rowH[d] = Math.max(...L.filter(n => n.d === d).map(n => H * (1 + n.sp.length))) + GY; const y = d => rowH.slice(0, d).reduce((a, b) => a + b, 10);
  return { w: Math.max(...L.map(n => n.x)) - x0 + NW + 44, h: y(D + 1) - GY + 12, nw: NW, nh: H, n: L.map(n => ({ id: n.id, x: Math.round(n.x - x0 + 32), y: y(n.d), d: n.d, sp: n.sp })), e: L.flatMap(n => n.k.map(k => [n.id, k.id])), sib: roots.length > 1 ? roots.slice(1).filter(r => R.some(q => q.f === r.id)).map(r => r.id) : [], rows: rowH.map((_, d) => ({ y: y(d), g: d + 1 })) };
};
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
