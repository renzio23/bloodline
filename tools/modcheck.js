// v2.8.0: the module lists must agree. index.html loads content, events, engine, then every rule module in modules.js order,
// then the interface files; sw.js caches every script index.html loads; every listed file exists and ends by exporting BL
// without requiring the next one (the old chain). Exits 1 on any mismatch. Run by tools/gate.sh.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const rd = f => fs.readFileSync(path.join(root, f), "utf8");
const MODS = require("../modules.js"), errs = [];
const tags = [...rd("index.html").matchAll(/<script src="([^"]+\.js)"/g)].map(m => m[1]);
const head = ["content.js", "events.js", "engine.js"].concat(MODS);
head.forEach((f, i) => { if (tags[i] !== f) errs.push(`index.html script ${i + 1} is ${tags[i] || "missing"}, expected ${f}`); });
const shell = (rd("sw.js").match(/SHELL\s*=\s*\[([\s\S]*?)\]/) || [])[1] || "";
for (const f of [...new Set([...rd("painter.js").matchAll(/"(art-[a-z]+\.js)"/g)].map(m => m[1]))]) { if (!fs.existsSync(path.join(root, f))) errs.push(`painter.js asks for ${f}, which isn't there`); if (!shell.includes(`"${f}"`)) errs.push(`sw.js SHELL is missing ${f} (no paintings offline)`); }   // v7.0.0
for (const f of tags) if (!shell.includes(`"${f}"`)) errs.push(`sw.js SHELL is missing ${f} (it wouldn't work offline)`);
for (const f of MODS) { if (!fs.existsSync(path.join(root, f))) { errs.push(`${f} is listed in modules.js but doesn't exist`); continue; }
  const t = rd(f); if (/require\("\.\/(?!engine|content|events)[a-z]+\.js"\)/.test(t)) errs.push(`${f} still requires another rule module (load order lives in modules.js)`); }
// v5.4.0: a module that defines a shared function another module already owns, without calling the old one, silently breaks it (echoes.js did
// it to BL.scar). These ten replace the old rule on purpose; anything new must wrap it or take another name.
const OWN = new Set(["acclaimNeed", "bondTier", "forgeWays", "captainsAfterBattle", "bestCaptain", "grantees", "mindChance", "matchCost", "bound", "boundText"]), was = {};
for (const f of ["engine.js"].concat(MODS)) { if (!fs.existsSync(path.join(root, f))) continue; const t = rd(f); for (const m of t.matchAll(/(?:^|[;\s{])(?:BL|B)\.(\w+) = (?:function|\(?\w*[\w, ]*\)? =>)/gm)) { const n = m[1]; if (was[n] && was[n] !== f && !OWN.has(n) && !new RegExp(`= (?:BL|B)\\.${n}\\b`).test(t)) errs.push(`${f} replaces BL.${n} from ${was[n]} without calling it`); was[n] = f; } }
// v5.4.0: `x => old.apply(this, arguments)` passes the module's own arguments, not x (royal.js blinded the King's eye with it)
for (const f of MODS) if (fs.existsSync(path.join(root, f))) rd(f).split("\n").forEach((l, i) => { if (/(?:BL|B)\.\w+ = (?:\w+|\([^)]*\)) => [^{;]*\barguments\)/.test(l)) errs.push(`${f}:${i + 1} an arrow function uses "arguments"`); });
// v7.11.0: the same for the game's lists: a second C.NAME in another file puts out the first (allies.js did it to C.SWORDS, and the Hallorans had no weapons). These four are changed on purpose
{ const has = {}, MEANT = new Set(["FIRE_XP", "MIND_XP", "REGION", "RIVAL_FROM"]); for (const f of ["content.js", "engine.js"].concat(MODS)) if (fs.existsSync(path.join(root, f))) for (const m of rd(f).matchAll(/(?:^|[;\s{])C\.([A-Z][A-Z_0-9]+) = /gm)) { const n = m[1]; if (has[n] && has[n] !== f && !MEANT.has(n)) errs.push(`${f} replaces C.${n} from ${has[n]}`); has[n] = has[n] || f; } }
const dup = MODS.filter((f, i) => MODS.indexOf(f) !== i); if (dup.length) errs.push(`modules.js lists twice: ${dup.join(", ")}`);
// v6.0.0: two scenes with one name: the later one hides the earlier (grants.js did it to a lord asking you for land)
{ require("../engine.js"); const c = {}; for (const e of require("../events.js")) c[e.id] = (c[e.id] || 0) + 1; for (const k in c) if (c[k] > 1) errs.push(`${c[k]} scenes are called ${k}`); }
console.log(errs.length ? `modcheck FAILED:\n  ${errs.join("\n  ")}` : `modcheck: ${MODS.length} rule modules, index.html and sw.js agree`);
process.exit(errs.length ? 1 : 0);
