/* v5.4.0: chapters from this ruler's own life (Renzio, 22 Dec: "chapters drawn from this ruler's real life").
   Two things chapters never had. Ambitions of your own: a promise with a day on it, a keep you lost, a debt, a standard, an empty
   saddle, a town you said you'd help. They're read from the game as it stands, three at most, and when one can no longer happen it is
   written down as left undone, not quietly dropped. And a closing page made from the record: where you began and where you stand, the
   three things that mattered most, who didn't see the end of it, what you kept and what you left. Then you say what these years are
   called, from what really happened in them. A name is a small political act: people hear what you thought was worth the telling.
   State, optional: chap.cur.own [{ id, name, at }], .shot, .kept [], .left []; closed chapters also .to, .title. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, cap } = X;
const hm = id => C.HOLDINGS[id] ? C.HOLDINGS[id].name : "", HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, bare = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady) /, ""), first = n => bare(n).split(" ")[0];
const list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1], plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? "" : "s"}`;
const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], num = n => NUM[n] || fmt(n);
const co = (s, id) => s.companies.find(c => c.id === +id && c.men > 0), hold = (s, id) => s.realm && s.realm.hold[id], mine = (s, id) => !!hold(s, id) && hold(s, id).liege === "you";
const poss = n => /s$/.test(n) ? `${n}'` : `${n}'s`;
const officers = s => s.companies.filter(c => B.ownCo(c)).flatMap(c => [c.captain].concat(c.lts || []).filter(Boolean)), when = (s, t) => { const off = s.turn - ((s.year - 1) * 4 + s.season), n = t - off; return `${C.SEASONS[((n % 4) + 4) % 4].toLowerCase()}, year ${Math.floor(n / 4) + 1}`; };

/* ================= ambitions of your own ================= */
// find(s) -> [{ x, name, why }]; at(s, x, o) -> [now, of], or null when it can't happen any more (o.lost says how it's written down)
C.OWN = {
  vow: { find: s => officers(s).filter(k => k.vow && k.vow.until > s.turn).map(k => ({ x: k.name, name: k.vow.k === "storm" ? `Keep ${bare(k.name)} off the walls until ${when(s, k.vow.until)}` : `Never send ${bare(k.name)} out alone against more, until ${when(s, k.vow.until)}`, d: { until: k.vow.until } })),
    at: (s, x, o) => { const k = officers(s).find(k => k.name === x); return !k ? null : k.vow ? [Math.max(0, 8 - (k.vow.until - s.turn)), 8] : s.turn > o.d.until ? [8, 8] : null; } },
  land: { find: s => s.landVow ? [{ x: s.landVow.name, name: `Give ${s.landVow.name} the land you promised`, d: { by: s.landVow.by } }] : [], at: (s, x) => s.realm && Object.values(s.realm.hold).some(r => r.liege === "you" && r.lord && bare(r.lord.name) === bare(x)) ? [1, 1] : s.landVow && s.landVow.name === x ? [0, 1] : null },
  std: { find: s => s.companies.filter(c => c.stdLost && c.men > 0).map(c => ({ x: c.id, name: `Bring ${poss(c.name)} standard home from ${c.stdLost.to}` })), at: (s, x) => { const c = co(s, x); return !c ? null : c.stdLost ? [0, 1] : c.std ? [1, 1] : null; } },
  saddle: { find: s => s.companies.filter(c => c.saddle && c.men > 0).map(c => ({ x: c.id, name: `Win ${poss(first(c.saddle.who))} name for ${c.name}` })), at: (s, x) => { const c = co(s, x); return !c ? null : c.honour ? [1, 1] : c.saddle ? [0, 1] : null; } },
  lost: { find: s => s.realm ? Object.keys(s.realm.houses).flatMap(h => { const K = s.realm.houses[h].book; return K && K.lost ? K.lost.filter(id => hold(s, id) && !mine(s, id)).map(id => ({ x: id, name: `Take back ${hm(id)}, lost to House ${HN(h)}` })) : []; }) : [], at: (s, x) => !hold(s, x) || B.isFallen(s, x) ? null : [mine(s, x) ? 1 : 0, 1] },
  exile: { find: s => s.seals && s.seals.exile && !B.mineAll(s).length ? [{ x: s.seals.exile.id, name: `Go home to ${hm(s.seals.exile.id)}` }] : [], at: (s, x) => [mine(s, x) ? 1 : 0, 1] },
  aim: { find: s => s.realm ? B.atWar(s).filter(h => B.warBook(s, h).aim).map(h => ({ x: `${h}/${B.warBook(s, h).aim.id || ""}`, name: `Finish the war with House ${HN(h)}: ${B.aimText(B.warBook(s, h).aim)}` })) : [], at: (s, x) => { const [h, id] = x.split("/"); if (id && mine(s, id)) return [1, 1]; if (!s.realm.houses[h] || !B.atWar(s).includes(h)) return id ? null : [1, 1]; return B.warBook(s, h).aim ? [B.aimMet(s, h) ? 1 : 0, 1] : null; } },
  owe: { find: s => s.dep && s.dep.loans.length ? s.dep.loans.filter(l => !l.sealed).slice(0, 1).map(l => ({ x: l.id, name: `Pay back what you owe ${C.BANK.name}`, d: { amt: l.amt } })) : [], at: (s, x, o) => { const l = s.dep && s.dep.loans.find(l => l.id === +x); return l ? [Math.max(0, o.d.amt - l.owed), o.d.amt] : (s.dep.defaults || 0) > (o.d.def || 0) ? null : [o.d.amt, o.d.amt]; } },
  town: { find: s => s.realm ? Object.keys(s.realm.hold).filter(id => mine(s, id) && hold(s, id).town && hold(s, id).town.got && !hold(s, id).town.done).map(id => ({ x: id, name: `See ${hm(id)} on its feet, as you told ${hold(s, id).town.name}` })) : [], at: (s, x) => !mine(s, x) ? null : [Math.min(52, Math.round(B.prosOf(s, x))), 52] },
  work: { find: s => B.greatWorks && s.realm ? B.greatWorks(s).filter(([, w]) => !w.done).map(([id, w]) => ({ x: id, name: `Finish ${C.GREAT_WORKS[w.k].name.replace(/^The /, "the ")} at ${hm(id)}` })) : [], at: (s, x) => { const w = mine(s, x) && hold(s, x).work; return w ? [Math.min(C.WORK_PARTS, w.done ? C.WORK_PARTS : w.paid), C.WORK_PARTS] : null; } },
  home: { find: s => officers(s).filter(k => k.held).map(k => ({ x: k.name, name: `Bring ${bare(k.name)} home` })), at: (s, x) => { const k = officers(s).find(k => k.name === x); return !k ? null : [k.held ? 0 : 1, 1]; } }
};
const ORDER = ["exile", "home", "vow", "land", "std", "lost", "saddle", "aim", "town", "work", "owe"], MAX = 3;
const prog = (s, o) => { const [k, ...x] = o.id.slice(4).split(":"); try { return C.OWN[k] ? C.OWN[k].at(s, x.join(":"), o) : null; } catch (e) { return null; } };
B.ownAmbitions = function (s, ch) { ch = ch || (s.chap && s.chap.cur); return ch && ch.own ? ch.own.map(o => { const p = prog(s, o); return p && { id: o.id, name: o.name, now: p[0], of: p[1], own: 1, done: !!(ch.done && ch.done[o.id]) || p[0] >= p[1] }; }).filter(Boolean) : []; };
// gathered at a season's end: what's finished or can't happen any more makes room, then the most pressing new ones take their place
B.ownGather = function (s) {
  const ch = s.chap && s.chap.cur; if (!ch) return; ch.own = ch.own || [];
  for (const o of ch.own.slice()) if (!(ch.done || {})[o.id] && !prog(s, o)) { ch.own.splice(ch.own.indexOf(o), 1); (ch.left = ch.left || []).push(o.name); if (ch.pin === o.id) ch.pin = null; }
  if (ch.left) ch.left = ch.left.slice(-6);
  const open = () => ch.own.filter(o => !(ch.done || {})[o.id]).length;
  for (const k of ORDER) { if (open() >= MAX) break; if (ch.own.some(o => o.id.startsWith(`own:${k}:`) && !(ch.done || {})[o.id])) continue; let F = []; try { F = C.OWN[k].find(s); } catch (e) { F = []; }
    for (const f of F.slice(0, 1)) { const id = `own:${k}:${f.x}`; if (ch.own.some(o => o.id === id) || open() >= MAX) continue; const o = { id, name: f.name, at: s.turn }; if (f.d) o.d = f.d; if (k === "owe") o.d.def = s.dep.defaults || 0; const p = prog(s, o); if (p && p[0] < p[1]) ch.own.push(o); } }
};
B.chapShot = s => ({ t: B.titleName(s), l: s.title, h: s.realm ? B.mineAll(s).length : 0, d: s.realm ? B.direct(s).length : 0, k: s.realm ? B.sworn(s).length : 0, m: B.men(s), c: s.companies.filter(c => B.ownCo(c) && c.men > 0).length });
const _ca = B.chapAmbitions; B.chapAmbitions = function (s, ch) { const A = _ca.apply(this, arguments), c = ch || (s.chap && s.chap.cur), own = c ? B.ownAmbitions(s, c) : []; return s.title >= 4 ? own.concat(A) : A.concat(own); };
const _cc = B.chapCheck; B.chapCheck = function (s) { if (s.hero && !s.dead && s.chap) B.ownGather(s); return _cc.apply(this, arguments); };

/* ================= the closing page ================= */
const turnOf = (s, e) => B.chapTurnOf(s, e), inside = (s, c) => (s.chronicle || []).filter(e => { const n = turnOf(s, e); return (n > c.start || c.n === 1) && n <= (c.end ?? s.turn) && !/^Chapter \d+, /.test(e.t); });
// what matters most, by what kind of thing it was: a family death before a wedding before a battle against forty bandits
const WEIGHT = [[/^Became Lord of|^Became Lady of|^Crowned |^Became High /, 100, "rise"], [/broke under|The realm broke|tide/i, 92, "tide"], [/was \d+\.$|, aged \d+\.$|^[A-Z][a-z]+ died\.$/, 90, "grief"], [/^Had .+ killed|^Executed |^Hanged |^Broke the terms|^Broke your oath|burned in your place|crusade|named a traitor/, 86, "stain"],
  [/^Broke House |^Made House .+ kneel|^Captain .+ fell|took .+'s name after|^Named Warden/, 82, "war"], [/^Went to war|declared war|went to war with you|rose in rebellion|rose against/, 74, "war"], [/^Took .+ from House|^Took .+ back|^Laid siege|broke .+'s siege/i, 70, "keep"], [/^Married |married /, 66, "wedding"], [/^Made peace|made peace/, 60, "peace"],
  [/^Said before the whole council|^Forgave |^Gave .+ back|^Had it written|^Granted /, 58, "word"], [/^Raised .+ sovereign|^Bound |^Reached S|^Reached A|^Forged /, 52, "craft"], [/^Born to/, 48, "birth"], [/^Slew .+ single combat|^Beat .+ single combat|^Killed /, 44, "duel"], [/^Lent |^Began |^Finished |^Built |^Chartered /, 36, "work"], [/^Won the battle/, 20, "battle"]];
const weigh = e => { const w = WEIGHT.find(([re]) => re.test(e.t)); return w ? [w[1] + (e.big ? 3 : 0), w[2]] : [e.big ? 24 : 6, "other"]; };
B.chapMoments = function (s, c, n) { const seen = {}, L = inside(s, c).map(e => ({ e, w: weigh(e) })).sort((a, b) => b.w[0] - a.w[0] || turnOf(s, a.e) - turnOf(s, b.e)), out = []; for (const x of L) { if (out.length >= (n || 3)) break; if ((seen[x.w[1]] || 0) >= 1 && out.length + L.filter(y => !seen[y.w[1]]).length >= (n || 3)) continue; if (out.some(o => o.e.t === x.e.t)) continue; seen[x.w[1]] = (seen[x.w[1]] || 0) + 1; out.push(x); } return out.map(x => x.e).sort((a, b) => turnOf(s, a) - turnOf(s, b)); };
const stand = o => { const L = []; if (o.h) L.push(o.h === 1 ? "one keep" : `${num(o.h)} keeps`); if (o.k) L.push(o.k === 1 ? "one lord sworn to you" : `${num(o.k)} lords sworn to you`); L.push(o.m ? plural(o.m, "man").replace(/mans$/, "men") : "nobody behind you"); return list(L); };
const gone = (s, c) => ((s.roll && s.roll.fell) || []).filter(f => f.n >= c.start && f.n <= (c.end ?? s.turn) && f.how === "fell").sort((a, b) => b.battles - a.battles);
B.chapPage = function (s, c) {
  const o = c.shot, t = c.to, P = [], dead = c.dead, F = gone(s, c), who = dead ? first(c.ruler) : "You";
  if (o && t && !dead) P.push(o.h === t.h && o.k === t.k && Math.abs(o.m - t.m) < Math.max(30, o.m * 0.15) ? `You came into these years with ${stand(o)}, and you leave them much the same. That isn't nothing. Plenty of people had less of it to leave.` : `You came into these years with ${stand(o)}. You leave them with ${stand(t)}.`);
  const M = B.chapMoments(s, c); if (M.length) P.push(M.map(e => `${e.d}. ${e.t}`).join("\n"));
  const T = []; if (F.length) T.push(`${list(F.slice(0, 3).map(f => f.name))}${F.length > 3 ? ` and ${plural(F.length - 3, "other")}` : ""} didn't see the end of it.`);
  if (c.kept && c.kept.length) T.push(`What was ${dead ? `${poss(who)}` : "yours"} to do, and got done: ${c.kept.slice(-3).map(low).join("; ")}.`);
  if (c.left && c.left.length) T.push(`Left undone: ${c.left.slice(-3).map(low).join("; ")}.`);
  if (T.length) P.push(T.join(" "));
  return P.join("\n\n");
};
const low = t => t.charAt(0).toLowerCase() + t.slice(1);
B.chapName = c => c.title || c.name;

/* what these years could be called: only what they really held. go() is what people make of the choice */
B.chapNames = function (s, c) {
  const L = [], ev = inside(s, c), F = gone(s, c)[0], add = (k, t, hint, go) => { if (L.length < 3 && !L.some(x => x.t === t) && !s.chap.list.some(x => x.title === t)) L.push({ k, t, hint, go }); }, yrs = Math.round(((c.end ?? s.turn) - c.start) / 4), men = n => s2 => { for (const k of officers(s2)) k.bond = clamp((k.bond || 0) + n, 0, 100); };
  const kid = ((s.dyn && s.dyn.kids) || []).find(k => k.alive === 0 && k.died >= c.start && k.died <= (c.end ?? s.turn) && k.died - k.born < 64); if (kid) add("grief", `The Year of ${first(kid.name)}`, "Nobody says anything. Everybody in the house stands a little closer (your people's favour +3).", s2 => { if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 3, 0, 100); });
  if (F && F.battles >= 5) add("captain", `${poss(first(F.name))} Years`, "The captains hear about it before the ink dries (bond +5, all of them).", men(5));
  const wars = {}; for (const e of ev) { const m = /(?:war with|war with you beside its ally,|Took .+ from|Made peace with|of) House ([A-Z][a-z]+)/.exec(e.t) || /^House ([A-Z][a-z]+)[^.]* (?:went to war with you|declared war on you|made peace)/.exec(e.t); if (m) wars[m[1]] = (wars[m[1]] || 0) + 1; } const w = Object.entries(wars).sort((a, b) => b[1] - a[1])[0], h = w && Object.keys(C.HOUSES).find(h => C.HOUSES[h].name === w[0]);
  if (h && w[1] >= 2) add("war", `The ${w[0]} War`, `House ${w[0]} will hear what you call it (−4). Your captains like it (bond +3).`, s2 => { const W = s2.realm && s2.realm.houses[h]; if (W) W.op = clamp(W.op - 4, -100, 100); men(3)(s2); });
  const got = ev.map(e => /^Took (.+?) (?:back )?from /.exec(e.t)).filter(Boolean).pop(), at = got && Object.keys(C.HOLDINGS).find(id => hm(id) === got[1]); if (at && s.realm && mine(s, at)) add("keep", `The Road to ${got[1].replace(/^the /i, "")}`, `${cap(got[1])} is rather proud of it (prosperity +4 there).`, s2 => { const r = hold(s2, at); if (r) r.pros = clamp(B.prosOf(s2, at) + 4, 0, 100); });
  const births = ev.filter(e => /^Born to/.test(e.t)).length; if (births >= 2) add("small", "The Years of Small Shoes", "Your people like knowing there were some (favour +3).", s2 => { if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 3, 0, 100); });
  const fights = ev.filter(e => /battle at|Went to war|went to war|siege/.test(e.t)).length; if (yrs >= 3 && fights <= yrs / 2 && s.title >= 4) add("quiet", "The Quiet Years", "It's harder than it looks, and people know it (favour +4).", s2 => { if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 4, 0, 100); });
  if (c.kind === "climb" && officers(s).length) add("climb", c.shot && c.shot.m <= 40 ? "When There Were Forty of Us" : "Before the Roof", "Whoever's still here from then will like it (bond +5 for your longest-serving captain).", s2 => { const k = officers(s2).sort((a, b) => (b.battles || 0) - (a.battles || 0))[0]; if (k) k.bond = clamp((k.bond || 0) + 5, 0, 100); });
  return L;
};
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
