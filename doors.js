/* v9.0.0 (Renzio): it comes to more than one door. The Gloam isn't afraid of your dead, and it isn't sized to you: what comes down out of the north is as big as the realm it's coming for
   was when the maps were drawn, whoever you are by then (darkness.js). What makes it frightening is that it's in three places on the same night, and one of them's where somebody lives.
   So you choose where to stand. For the other doors you may send somebody: one of the Pillars, or one of your named dead. Whoever's there makes the walls worth more. The odds shown
   are the odds. A keep whose lord is your friend or your blood is a place it finds sooner or later, and if it falls he may not have got out.
   s.dark.also = [ids it has in mind besides s.dark.next], picked a season ahead like the first. s.dark.sent = { turn, ids: {id: who} }. Both optional. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap, pick, rf } = X, E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const hm = id => C.HOLDINGS[id].name.replace(/^The /, "the "), hold = (s, id) => s.realm.hold[id], first = n => B.given(n), pro = f => f ? { he: "she", him: "her", his: "her" } : { he: "he", him: "him", his: "his" }, enc = k => String(k).replace(/:/g, "~"), dec = k => String(k || "").replace(/~/g, ":"), list = L => L.length < 2 ? L.join("") : `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}`;
C.DOORS = { two: 14000, three: 30000, four: 3, share: [1, 1, 0.8, 0.62, 0.52], low: 0.15, high: 0.32, asks: 2, lord: 0.35 };
// what comes: the realm as the maps have it, never what you've made of yourself
const BASE = Object.values(C.HOLDINGS).reduce((a, h) => a + h.levy, 0);
B.gloamBase = () => Math.round(BASE * 0.97);
B.doorsAt = s => { const D = s.dark, Q = C.DOORS, n = D.host >= Q.three ? 3 : D.host >= Q.two ? 2 : 1; return n === 3 && (D.tide || 0) >= Q.four ? 4 : n; };
// whose it is, to you: "" when it's only a keep
B.doorLove = function (s, id) {
  const r = hold(s, id), L = r.lord, sp = B.spouse && B.spouse(s); if (B.hearth && (B.hearth(s) || {}).id === id) return "home"; if (L && L.kin) return "kin"; if (L && L.fr) return "friend"; if (sp && !sp.dead && sp.house && C.HOUSES[sp.house] && C.HOUSES[sp.house].seat === id) return "spouse"; return ""; };
const LOVE = { home: "It's where you live", kin: "Your own blood holds it", friend: "A friend of yours holds it", spouse: "It's where you were married from" };
B.doorsNext = function (s, order, one) {   // the others it has in mind: along the front, or the nearest place you'd mind most
  const n = B.doorsAt(s) - 1, out = [], F = order.slice(0, 4 + n).filter(id => id !== one), H = order.slice(0, Math.ceil(order.length * 0.6)).filter(id => id !== one && B.doorLove(s, id)); if (n <= 0) return out;
  if (H.length && chance(s, 0.4)) out.push(pick(s, H.slice(0, 4))); while (out.length < n) { const L = F.filter(id => !out.includes(id)); if (!L.length) break; out.push(pick(s, L)); } return out; };

/* ---- how a door does without you ---- */
const share = n => C.DOORS.share[Math.min(4, Math.max(1, n))], breadOf = (s, id) => B.nthBread ? B.nthBread(s, id) : 1;
B.doorWalls = function (s, id, by) { const r = hold(s, id); return ((Math.max(r.levy, 100) + (B.gcAt ? B.gcAt(s, id) : 0)) * 0.5 + (r.gar || 0) * 2) * (1 + B.wallsOf(s, id) * 0.35) * (1 + (by ? by.up : 0)); };
B.doorOdds = (s, id, by, n) => { const Q = C.DOORS, u = B.doorWalls(s, id, by) / Math.max(1, s.dark.host * breadOf(s, id) * share(n)); return clamp((u - Q.low) / (Q.high - Q.low), 0, 1); };
const word = p => p >= 0.98 ? "It'll hold" : p >= 0.7 ? `It should hold (about ${Math.round(p * 100)}%)` : p >= 0.35 ? `It might hold (about ${Math.round(p * 100)}%)` : p > 0.02 ? `It'll very likely fall (holds: about ${Math.round(p * 100)}%)` : "It'll fall";
// who you could send. Nobody goes to two doors
const gone = s => { const z = s.dark.sent; return z && z.turn === s.turn ? Object.values(z.ids) : []; };
B.doorHands = function (s) {
  const out = [], off = gone(s), K = s.court && s.court.wall || []; for (const w of K) if (B.postOf(s, w) !== "away" && !(w.hurt > s.turn) && !off.includes("w:" + w.id)) out.push({ k: "w:" + w.id, n: w.name.split(",")[0], sex: w.sex, up: 0.35 + 0.1 * Math.min(5, w.sword || 0), w });
  const P = out.sort((a, b) => b.up - a.up).slice(0, 2); if (!s.origin) return P; const H = s.hollow, D = (H.dkNames || []).map((n, i) => ({ k: "d:" + n, n, sex: DK_SEX(n), up: 0.7 + 0.12 * Math.min(5, B.ubRank ? B.ubRank((H.dkXp || [])[i] || 0) : 0), dead: 1 })).filter(x => !off.includes(x.k)).sort((a, b) => b.up - a.up).slice(0, 2); return P.concat(D); };
const DK_SEX = n => /^(Dame|Lady|Queen|Princess) /.test(n) ? "f" : "m";
function lordLost(s, id) { const L = hold(s, id).lord; if (!L || L.head) return ""; const f = L.sex === "f"; if (!chance(s, C.DOORS.lord)) return ` ${first(L.name)} got out, with ${pro(f).his} household, and what they could carry.`; if (L.born != null) L.die = Math.min(L.die == null ? 999 : L.die, s.year - L.born); return ` ${first(L.name)} was brought out on a door. Nobody who's seen ${pro(f).him} thinks that ${pro(f).he} has long.`; }
// one door, without you. Says what happened, and it's happened
B.doorStand = function (s, id, by, n) {
  const D = s.dark, Q = C.DOORS, def = B.doorWalls(s, id, by), att = D.host * rf(s, Q.low, Q.high) * breadOf(s, id) * share(n), held = att <= def, p = by ? pro(by.sex === "f") : null; let t = "";
  if (by) { (D.sent && D.sent.turn === s.turn ? D.sent : (D.sent = { turn: s.turn, ids: {} })).ids[id] = by.k; if (by.w) by.w.away = "door"; }
  if (held) { D.host = Math.max(0, D.host - Math.round(att * 0.3 / (n * share(n)))); D.credit += by ? 2 : 1; const w = B.gcMark ? B.gcMark(s, id, 1) : ""; t = by ? `${by.n} holds ${hm(id)}.` : `${cap(hm(id))} holds.`; t += w; if (by && by.w) by.w.bond = clamp((by.w.bond || 0) + 4, 0, 100); if (B.news) B.news(s, `${cap(hm(id))} held against it${by && !(by.dead && !(s.crown && s.crown.revealed)) ? `, with ${by.n} on the wall` : ""}.`); }
  else { const love = B.doorLove(s, id); B.gloamFall(s, id); if (B.gcMark) B.gcMark(s, id, 0); t = `${cap(hm(id))} falls.`; if (love === "friend" || love === "kin") t += lordLost(s, id);
    if (by && by.w && chance(s, 0.3)) { B.wallFall(s, by.w, `at ${hm(id)}, when it came`); t += ` ${by.n} was the last one on the stairs, and didn't come down them.`; } else if (by && by.w) { by.w.hurt = s.turn + 4; t += ` ${by.n} gets home a week later on somebody else's horse, and won't be fit to stand for a year.`; }
    else if (by && by.dead) t += ` ${by.n} walks home under the river, and it takes ${p.him} nine nights, and ${p.he}'s carrying two children who'd been left behind.`; }
  if (by && by.dead && !(s.crown && s.crown.revealed) && chance(s, 0.3)) t += ` Somebody on the wall saw who was standing next to him. ${X.gain ? X.gain(s, { suspicion: 6 }) : ""}.`.replace("..", ".");
  return t; };

/* ---- the night of it ---- */
const mine = (s, L) => L.filter(id => s.realm.hold[id] && hold(s, id).liege === "you" && !B.isFallen(s, id)), args = s => mine(s, s.evArg || []);
const inside = (s, id) => { const r = hold(s, id), L = r.lord, gc = B.gcAt ? B.gcAt(s, id) : 0; return `${L ? `${L.name}, ` : ""}${fmt((r.levy || 0) + (r.gar || 0))} men${gc ? `, and ${fmt(gc)} who said they'd be there` : ""}, ${C.WALLS[B.wallsOf(s, id)].name.toLowerCase()}`; };
const NIGHT = [s => "They come in within an hour of each other, all from different roads, and all of them have killed the horse.", s => "The fires go up one after another along the hills, and then somebody says that they aren't in the right order.", s => "You're woken twice for the same news. Then it turns out not to have been the same news."];
ev({ id: "gloam_doors", valid: s => B.gloamActive(s) && args(s).length > 1, title: s => ["", "", "Two doors", "Three doors", "Four doors"][Math.min(4, args(s).length)],
  text: s => { const L = args(s); return `${NIGHT[(s.turn + L.length) % NIGHT.length](s)} It's at ${list(L.map(hm))}, tonight. You can be at one of them.${(M => M.length ? `\n\n${M.map(id => `${cap(hm(id))}: ${LOVE[B.doorLove(s, id)].replace(/^./, c => c.toLowerCase())}.`).join(" ")}` : "")(L.filter(id => B.doorLove(s, id)))}`; },
  choices: s => { const L = args(s), n = L.length; return L.map(id => ({ t: `Go to ${hm(id)}`, hint: `${cap(inside(s, id))}. Without you, ${(w => w.charAt(0).toLowerCase() + w.slice(1))(word(B.doorOdds(s, id, null, n)))}.`, go: s2 => {
    const R = args(s2).filter(x => x !== id), odds = x => B.doorOdds(s2, x, null, n), hands = B.doorHands(s2).length, ask = R.filter(x => odds(x) < 0.98).sort((a, b) => !!B.doorLove(s2, b) - !!B.doorLove(s2, a) || odds(a) - odds(b)).slice(0, Math.min(hands, C.DOORS.asks)), out = R.filter(x => !ask.includes(x)).map(x => B.doorStand(s2, x, null, n)); s2.queue.unshift(...ask.map(x => `gloam_who:${x}:${n}`), `gloam_assault:${id}`);
    return `You're on the road before anybody's found your other glove.${out.length ? `\n\n${out.join("\n")}` : ""}`; } })); } });
ev({ id: "gloam_who", valid: s => B.gloamActive(s) && mine(s, [(s.evArg || [])[0]]).length > 0, title: s => `Who goes to ${hm(s.evArg[0])}?`,
  text: s => { const id = s.evArg[0], v = B.doorLove(s, id), L = hold(s, id).lord; return `You're going the other way. ${cap(hm(id))} has ${inside(s, id)}. ${v === "home" ? "It's your own front door." : v === "kin" ? `${first(L.name)} used to be frightened of the dark.` : v === "friend" ? `${first(L.name)} hasn't asked you for anybody. That's how you know.` : "They've asked who's coming."} There's time to send one person.${B.doorHands(s).some(h => h.w) ? " If it falls, it's about 1 in 3 that they don't get out." : ""}${B.doorHands(s).some(h => h.dead) && !(s.crown && s.crown.revealed) ? " Your dead would go by night, and somebody may see." : ""}`; },
  choices: s => { const id = s.evArg[0], n = +s.evArg[1] || 2; return [...B.doorHands(s).map(h => ({ t: h.n, hint: `${word(B.doorOdds(s, id, h, n))}.`, go: s2 => { const x = B.doorHands(s2).find(q => q.k === h.k); return B.doorStand(s2, id, x || null, n); } })), { t: "They'll have to hold it themselves", hint: `${word(B.doorOdds(s, id, null, n))}.`, go: s2 => B.doorStand(s2, id, null, n) }]; } });
/* ---- the companies people trained to fight your dead (learned.js) turn out to be the only ones who've ever practised for this ---- */
C.TRAINED = 1.25;
B.trained = function (s, a) { if (!B.houseKnows) return; const L = []; for (const u of a.units) { const h = Object.keys(C.HOUSES).find(x => u.name === `House ${C.HOUSES[x].name}`); if (h && B.houseKnows(s, h) === 2) { u.q = Math.round((u.q || 1) * C.TRAINED * 100) / 100; L.push(C.HOUSES[h].name); } } if (L.length && a.lines) a.lines.push(`House${L.length > 1 ? "s" : ""} ${list(L)} brought the companies that ${L.length > 1 ? "they" : "it"}'d trained to fight yours. They go for the knees, all together, without being told.`); };
// where it's looking, for whoever can see that far: all of them
B.gcNexts = s => { const n = B.gcNext && B.gcNext(s), D = s.dark; return n ? [n, ...(D.also || []).filter(id => id !== n && !B.isFallen(s, id))] : []; };
// a Pillar on somebody else's wall isn't on yours, till the season's out
const _rs = B.realmSeason; B.realmSeason = function (s) { for (const w of s.court && s.court.wall || []) if (w.away === "door") w.away = null; return _rs.apply(this, arguments); };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
