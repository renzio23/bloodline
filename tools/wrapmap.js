// Which BL functions are set in more than one file, in load order (index.html). Each later file wraps the one before it,
// so the real rule is the whole chain. For porting and for reading the code: node tools/wrapmap.js [name]
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const order = [...fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+\.js)"/g)].map(m => m[1]).filter(f => !/^ui(-[a-z]+)?\.js$/.test(f));   // v2.0.3: the UI files (ui.js + ui-*.js) hold no rules
const defs = {};
for (const f of order) { const t = fs.readFileSync(path.join(root, f), "utf8");
  for (const m of t.matchAll(/(?<![\w.])BL\.([A-Za-z_]\w*)\s*=(?!=)/g)) { const L = (defs[m[1]] = defs[m[1]] || []); if (L[L.length - 1] !== f) L.push(f); } }
const want = process.argv[2], multi = Object.entries(defs).filter(([k, v]) => v.length > 1 && (!want || k === want)).sort((a, b) => b[1].length - a[1].length);
if (!want) console.log(`${Object.keys(defs).length} BL functions; ${multi.length} are set in more than one file (load order: ${order.join(" ")})`);
for (const [k, v] of multi) console.log(`${k}: ${v.map(x => x.replace(".js", "")).join(" > ")}`);
if (want && !multi.length) console.log(defs[want] ? `${want}: only in ${defs[want][0]}` : `${want}: not found`);
