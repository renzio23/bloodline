// v6.0.0: the whole game in one HTML file, to play a candidate in private without deploying anything.
//   node tools/onefile.js OUT.html
// It keeps its own saves, away from the live game's. Never commit what it writes.
const fs = require("fs"), path = require("path"), R = path.join(__dirname, ".."), out = process.argv[2];
if (!out) { console.log("usage: node tools/onefile.js OUT.html"); process.exit(2); }
const icon = "data:image/png;base64," + fs.readFileSync(path.join(R, "icons/icon-192.png")).toString("base64"); let n = 0;
const h = fs.readFileSync(path.join(R, "index.html"), "utf8")
  .replace(/<link rel="manifest"[^>]*>\n?/, "").replace(/href="icons\/[^"]+"/g, () => `href="${icon}"`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => { n++; return `<script>/* ${f} */\n${fs.readFileSync(path.join(R, f), "utf8").replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--")}\n</script>`; });
if (/<script src=|href="icons/.test(h)) { console.log("something is still outside the file"); process.exit(1); }
fs.writeFileSync(out, h); console.log(`${n} files in one: ${out}, ${(h.length / 1048576).toFixed(1)} MB`);
