/* v2.8.24 polish audit: the words. Opens every event (tales and the rest) from many game states, takes every choice, and
   checks every piece of text the player reads (title, text, choices and hints, the result, the season report lines) for:
   doubled words, "a" before a vowel sound / "an" before a consonant, space before punctuation, leftover {h} or ${, undefined
   or NaN, "1 seasons", "0 gold", and place or holding names lower-cased. Prints each problem once with the event it came from.
   node tools/audit/textscan.js [lives]   (default 3; ~70 states) */
process.env.FOCUS = "1";
const P = require(__dirname + "/../play.js"), BL = require(__dirname + "/../../engine.js"), X = BL._, C = X.C;
const N = +process.argv[2] || 3, E = global.BLE;
const snaps = [];
for (let i = 0; i < N; i++) for (const [lord, turns] of [[0, 6], [0, 31], [0, 60], [1, 62], [1, 203], [1, 401], [1, 120]]) {
  if (lord) process.env.LORD = 1; else delete process.env.LORD;
  try { const { s } = P.life(52000 + i * 13 + turns, true, turns); if (!s.dead) snaps.push(BL.serialize(s)); } catch (e) { }
}
const PN = [...new Set([].concat(Object.values(C.PLACES || {}).map(p => p.name), Object.values(C.HOLDINGS || {}).map(h => h.name)).filter(n => n && /[A-Z]/.test(n.replace(/^The /, ""))).map(n => n.replace(/^the /i, "")).filter(n => n.length > 4))];
const PNre = PN.map(n => [n, new RegExp("\\b" + n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b")]);
// words starting with a vowel letter but a consonant sound, and the reverse
const A_OK = /^(one|once|uni|use|usu|uti|eu|ewe|u[bcfgklmnprstv][aeiou])/i, AN_OK = /^(hour|honest|honou?r|heir|herb)/i;
const found = {};
const add = (k, where, line) => { if (!found[k]) found[k] = { n: 0, where, line }; found[k].n++; };
function scan(t, where) {
  if (typeof t !== "string" || !t) return;
  const T = t.replace(/<[^>]+>/g, "");
  let m;
  const dbl = /\b([A-Za-z]+) \1\b/g; while ((m = dbl.exec(T))) if (!/^(that|had|very|bye|no)$/i.test(m[1])) add("doubled: " + m[0], where, T);
  const art = /\b(a|an) ([A-Za-z][\w'-]*)/g; while ((m = art.exec(T))) { const w = m[2], v = /^[aeiou]/i.test(w);
    if (m[1].toLowerCase() === "a" && v && !A_OK.test(w)) add(`"a ${w}"`, where, T);
    if (m[1].toLowerCase() === "an" && !v && !AN_OK.test(w)) add(`"an ${w}"`, where, T); }
  for (const re of [/\s[,.;:!?](?!\d)/, /\{h\}|\{l\}|\$\{|undefined|NaN|\[object/, /\b1 (seasons|years|men|holdings|lords|battles|knights)\b/, /(?<![\d,.])\b0 (gold|mana|food|men)\b/, /\.\.(?!\.)/, /\b(he|she) (are|were)\b/i, /\b(they|you) (is|was|has)\b/i, /''s\b|s's\b/])
    if ((m = re.exec(T))) add(`pattern ${re.source.slice(0, 30)}: "${T.slice(Math.max(0, m.index - 20), m.index + 30)}"`, where, T);
  for (const [n, re] of PNre) if (re.test(T)) add(`lower-cased "${n}"`, where, T);
}
const texts = s => { const p = s.pending || {}; return [p.title, p.text, p.result, p.res, ...(p.choices || []).map(c => [c.t, c.hint, c.req].join(" ")), ...(s.report || []), ...(s.sys || [])].filter(x => typeof x === "string"); };
let opened = 0;
for (const e of E) {
  if (!e || !e.id) continue;
  const ids = new Set();
  for (const json of snaps) {
    const s0 = BL.load(json); s0.stack = []; s0.pending = null; s0.queue = []; s0.report = []; s0.sys = [];
    try { if (e.when && !e.when(s0, BL.H)) continue; X.openEvent(s0, e.id); } catch (er) { continue; }
    if (!s0.pending || s0.pending.id !== e.id) continue; opened++;
    for (const t of texts(s0)) scan(t, e.id);
    const n = (s0.pending.choices || []).length;
    for (let i = 0; i < n; i++) {
      const s = BL.load(json); s.stack = []; s.pending = null; s.queue = []; s.report = []; s.sys = [];
      try { X.openEvent(s, e.id); const c = s.pending.choices[i]; BL.choose(s, c.i); for (const t of texts(s)) scan(t, e.id + "#" + i); } catch (er) { }
    }
    if (ids.size > 2) break; ids.add(json.length);
  }
}
const L = Object.entries(found).sort((a, b) => b[1].n - a[1].n);
console.log(`${snaps.length} states, ${opened} event openings, ${L.length} distinct problems`);
for (const [k, v] of L) console.log(`${v.n}x ${k}  [${v.where}]  ${v.line.slice(0, 160).replace(/\n/g, " ")}`);
