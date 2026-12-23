// v7.0.0 rule test: does the painted country keep its promises to the game's own? node tests/geography.js
const { C } = require("../engine.js")._, M = require("../geo.js"), F = require("../facts.js"), fs = require("fs"), path = require("path"); let n = 0, bad = 0;
const ok = (t, f) => { n++; let r; try { r = f(); } catch (e) { r = e.message; } if (r !== true && r !== undefined) { bad++; console.log("BAD ", t, "->", JSON.stringify(r).slice(0, 300)); } };
const all = (L, f) => { const b = L.map(x => [x, f(x)]).filter(([, r]) => r !== true); return b.length ? b.slice(0, 5) : true; }, H = M.holds(), lines = M.rivers(), dist = (P, x, y) => Math.min(...P.map(p => Math.hypot(p[0] - x, p[1] - y))), river = (x, y) => Math.min(...lines.map(P => dist(P, x, y)));
const wild = Object.keys(C.PLACES).filter(k => !C.HOLDINGS[k] && !/^h:/.test(k));
ok("every holding is where the game has it", () => all(H, h => C.HOLDINGS[h.id].x === h.x && C.HOLDINGS[h.id].y === h.y && C.HOLDINGS[h.id].prov === h.prov));
ok("every holding stands in its own province", () => all(H, h => M.provAt(h.x, h.y) === h.prov || M.provAt(h.x, h.y)));
ok("every wild place has one fixed spot", () => all(wild, k => !!M.places[k]));
ok("no spot is for a place the game doesn't have", () => all(Object.keys(M.places), k => !!C.PLACES[k]));
ok("each wild place is in the province the game puts it in", () => all(wild, k => { const q = M.provAt(...M.places[k]), p = C.PLACES[k].wild ? "wilds" : C.PLACES[k].prov; return q === p || k === "rimewater" && !q || k === "icesteps" && q === "wilds" || q; }));
ok("the Barrow Downs, the fen and the Ravencrags lie in Kessmoor", () => all(["barrowdowns", "kessfen", "ravencrags"], k => M.provAt(...M.places[k]) === "kess"));
ok("the pass is where the pass is", () => Math.hypot(M.places.wolfgap[0] - 122, M.places.wolfgap[1] - 66) < 1);
ok("no wild place sits on a holding", () => all(wild, k => { const d = Math.min(...H.filter(h => !C.HOLDINGS[h.id].cut).map(h => Math.hypot(h.x - M.places[k][0], h.y - M.places[k][1]))); return d >= 13 || d; }));
ok("no two wild places too close to tell apart", () => all(wild, k => { const d = Math.min(...wild.filter(q => q !== k).map(q => Math.hypot(M.places[q][0] - M.places[k][0], M.places[q][1] - M.places[k][1]))); return d >= 9 || d; }));
ok("all seven fords are on a river", () => { const L = H.filter(h => h.terrain === "ford"); return L.length === 7 ? all(L, h => { const d = river(h.x, h.y + 1); return d < 9.5 && d > 3.4 || [h.id, d]; }) : L.length; });
ok("the wild fords and the causeway too", () => all(["rimeford", "cinderford", "heronford", "eelcauseway"], k => river(...M.places[k]) < 4.5));
ok("no river runs through a holding", () => all(H.filter(h => h.terrain !== "ford" && !C.HOLDINGS[h.id].cut), h => river(h.x, h.y + 1) >= 6.6 || river(h.x, h.y + 1)));
ok("Harrowgate's millstream is close, and runs into the Kess", () => { const h = C.HOLDINGS.harrowgate, m = lines.find(P => P.w && P.w < 0.6), e = m[m.length - 1], d = dist(m, h.x, h.y + 1); return d > 6.6 && d < 12 && Math.min(...lines.filter(P => P !== m).map(P => dist(P, e[0], e[1]))) < 2 || d; });
ok("six rivers and a lake have their names", () => [M.kess.name, ...Object.values(M.waters).map(w => w.name).filter(Boolean), M.lake.name].join() === "the Kess,the Rime,the Sallow,the Crownwater,the Dusk,the Amber,the Rimewater");
ok("a name for water stands by its water", () => all(Object.values(M.waters).filter(w => w.name), w => river(w.at[0], w.at[1]) < 11 || w.name));
ok("the drawn map before 7.0 agrees about the fallen rocks", () => { const t = fs.readFileSync(path.join(__dirname, "../map.js"), "utf8"); return /M115,66/.test(t) && !/M205,66/.test(t); });
ok("a holding found by its spot, and a wild place too", () => M.spot("redford").join() === "143,124" && M.spot("h:redford").join() === "143,124" && M.spot("wolfgap").join() === "122,66" && M.spot("nowhere") === null);
// looking out from a place
const land = se => { const h = {}; for (const id in C.HOLDINGS) h[id] = { c: "#888888", p: 60, wl: 2 }; return { se, h }; }, spots = Object.keys(C.HOLDINGS).concat(wild);
ok("you can stand anywhere, on ground the game has", () => all(spots, id => { const f = F.ground(land(1), id); return !!C.TERRAIN[f.t] && f.at.every(Number.isFinite) && (!C.HOLDINGS[id] || f.t === C.HOLDINGS[id].terrain && f.id === id) || f.t; }));
ok("what's on the skyline is really that way", () => all(spots, id => { const f = F.ground(land(1), id), [x, y, a] = f.at; return F.inSight(f.at, id).every(q => { const h = C.HOLDINGS[q.id], b = Math.atan2(h.x - x, -(h.y - y)), d = Math.abs(((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); return d < Math.PI / 4 && Math.hypot(h.x - x, h.y - y) < 110; }); }));
ok("a coast looks out to sea", () => all(H.filter(h => h.terrain === "coast"), h => { const [x, y, a] = F.ground(land(1), h.id).at; return !M.provAt(x + Math.sin(a) * 34, y - Math.cos(a) * 34); }));
ok("the same place always looks the same way", () => F.look(143, 124, "ford") === F.look(143, 124, "ford") && F.way(0) === "north" && F.way(Math.PI) === "south" && F.way(6.2) === "north");
console.log(bad ? `geography: ${bad} of ${n} broken` : `geography: ${n} promises kept`); process.exit(bad ? 1 : 0);
