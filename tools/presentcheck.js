// v7.8.0: who's in a scene that shouldn't be? Plays lives and reads every scene as it opens: anybody named in it who's dead, in a cell, taken, abroad, a ward elsewhere or away on an errand is printed, by scene, with the words. A list to read, not a pass or fail.
// node tools/presentcheck.js [lives] [seasons]   (FROM=n, LORD=1)
const B = require("../engine.js"), P = require("./play.js"), n = +process.argv[2] || 4, turns = +process.argv[3] || 160, from = +process.env.FROM || 0, F = {}; process.env.FOCUS = "1";
const bare = x => String(x || "").replace(/^(Ser|Dame|Lord|Lady) /, "").split(",")[0], esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const look = s => { const p = s.pending; if (!p || p.type !== "event" || p._pc) return; p._pc = 1; const t = [p.title, p.text, ...(p.choices || []).map(c => `${c.t} ${c.hint || ""}`)].join(" · "), L = [];
  const add = (q, k, ex) => { if (!q || !q.name) return; const st = q.dead || q.alive === false || q.alive === 0 ? "dead" : q.held ? "held" : q.away ? "away" : q.taken === 1 ? "taken" : ex; if (st) L.push([bare(q.name), st, k]); };
  for (const w of s.court ? s.court.wall : []) add(w, "pillar", ""); for (const k in s.court ? s.court.seats : {}) add(s.court.seats[k], "council", ""); for (const c of s.companies || []) if (c.captain) add(c.captain, "captain", "");
  for (const k of (s.dyn && s.dyn.kids) || []) add(k, "child", k.out ? "out" : k.ward ? "ward" : ""); add(s.intr && s.intr.spouse, "spouse", ""); for (const l of s.legends || []) if (!l.alive && l.at !== "hero") add({ name: l.name, dead: 1 }, "legend", "");
  for (const [nm, st, k] of L) { if (nm.length < 4 || !new RegExp(`\\b${esc(nm)}\\b`).test(t)) continue; const e = F[`${p.id} ${k} ${st}`] = F[`${p.id} ${k} ${st}`] || { n: 0, t: "" }; e.n++; if (!e.t) { const i = t.indexOf(nm); e.t = t.slice(Math.max(0, i - 130), i + 200).replace(/\s+/g, " "); } } };
const _c = B.choose; B.choose = function (s) { try { look(s); } catch (e) {} return _c.apply(this, arguments); };
for (let i = from; i < from + n; i++) try { P.life(i, true, turns); } catch (e) { console.log("ERR", i, e.message); }
for (const k of Object.keys(F).sort()) console.log(`${k} ×${F[k].n}\n    ${F[k].t}`); console.log(`presentcheck: ${n} lives, ${Object.keys(F).length} to read`);
