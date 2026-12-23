// v6.0.0: the whole game in one HTML file, to play a candidate in private without deploying anything.
//   node tools/onefile.js OUT.html
// It keeps its own saves, away from the live game's. Never commit what it writes.
const fs = require("fs"), path = require("path"), R = path.join(__dirname, ".."), out = process.argv[2];
if (!out) { console.log("usage: node tools/onefile.js OUT.html"); process.exit(2); }
const icon = "data:image/png;base64," + fs.readFileSync(path.join(R, "icons/icon-192.png")).toString("base64"); let n = 0;
let h = fs.readFileSync(path.join(R, "index.html"), "utf8")
  .replace(/<link rel="manifest"[^>]*>\n?/, "").replace(/href="icons\/[^"]+"/g, () => `href="${icon}"`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => { n++; return `<script>/* ${f} */\n${fs.readFileSync(path.join(R, f), "utf8").replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--")}\n</script>`; });
// v7.0.0: the pictures are read the first time they're needed. They travel as plain text in the page, and painter.js is handed them from there
const list = [...new Set(fs.readFileSync(path.join(R, "sw.js"), "utf8").match(/[a-z-]+\.js/g))].filter(f => /^art-/.test(f)), ask = "e.src = f;", held = 'const at = document.getElementById("file:" + f); if (at) { e.textContent = at.textContent; document.head.append(e); return ok(); } e.src = f;';
if (h.split(ask).length !== 2) { console.log("painter.js loads its pictures some other way now: mend tools/onefile.js"); process.exit(1); }
h = h.replace(ask, () => held).replace("</body>", () => list.map(f => { n++; return `<script type="text/plain" id="file:${f}">${fs.readFileSync(path.join(R, f), "utf8").replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--")}</script>`; }).join("\n") + "\n</body>");
if (/<script src=|href="icons/.test(h)) { console.log("something is still outside the file"); process.exit(1); }
fs.writeFileSync(out, h); console.log(`${n} files in one: ${out}, ${(h.length / 1048576).toFixed(1)} MB`);
