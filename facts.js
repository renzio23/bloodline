/* v7.0.0: facts. What a picture is told, and nothing else. A painter never sees the save: it gets a few plain words and numbers from here,
   so this is the one place where a picture could give something away. It never says what the player doesn't know, never changes the game, and
   never touches its dice. tests/facts.js has a test for each secret. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), { C } = B._, F = root.BLF = {};
const hash = str => { let h = 2166136261; for (const ch of String(str || "")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
F.hash = hash;

/* ================= weapons ================= */
// a name says what somebody would've had made for it. The same name, the same look, always
F.MOTIFS = [
  ["nameless", /nameless/], ["flame", /ember|fire|blaze|red|ash|heart|crown/], ["wave", /river|salt|storm|sea|tide|wind|glass/], ["frost", /frost|grey|gray|pale|ice|winter|veil|mercy/],
  ["sun", /gold|gild|sun|dawn|light|zenith|high/], ["raven", /raven|crow|night|black|dusk|mourn|sorrow|widow|grief/], ["thorn", /thorn|rose|bramble/],
  ["wolf", /wolf|fang|bite|tooth|thirst/], ["bone", /bone|skull|kin|maker/], ["star", /star|last/], ["hawk", /hawk|watch|vigil|wake/], ["knight", /oath|iron|keeper|brand|bane/]
];
F.NAMED = { embertide: "flame", riverglass: "wave", greyveil: "frost", crownfire: "crown", highwatch: "hawk", mourncall: "raven", zenith: "star", saltgrief: "salt", redthorn: "thorn", lastlight: "star", "pale mercy": "moon", goldtongue: "sun", vigil: "hawk", widowmaker: "raven", saltwife: "wave", riverwind: "wave" };
F.STYLES = ["flame", "wave", "frost", "sun", "raven", "thorn", "wolf", "bone", "star", "hawk", "knight", "nameless", "crown", "salt", "moon"];
F.motif = label => { const L = String(label || "").toLowerCase(), k = Object.keys(F.NAMED).find(k => L.replace(/^the /, "").startsWith(k)); if (k) return F.NAMED[k]; const hit = F.MOTIFS.find(([, re]) => re.test(L)), keys = F.STYLES.filter(k => k !== "nameless"); return hit ? hit[0] : keys[hash(L) % keys.length]; };
F.shape = kind => { const k = String(kind || "").toLowerCase(); return /dagger/.test(k) ? "dagger" : /lance/.test(k) ? "lance" : /spear/.test(k) ? "spear" : /morningstar|mace/.test(k) ? "star" : /hammer/.test(k) ? "hammer" : /two-handed axe|great ?axe/.test(k) ? "greataxe" : /axe/.test(k) ? "axe" : /falchion/.test(k) ? "falchion" : /greatsword/.test(k) ? "great" : /arming/.test(k) ? "arming" : /bastard|two-handed longsword/.test(k) ? "bastard" : /\bbow\b/.test(k) ? "bow" : "long"; };
// a banner, as paint: the field, three colours and the charge
F.arms = b => { if (!b) return null; const T = k => (C.TINCTURES[k] || C.TINCTURES.sable).hex, H = C.CHARGES[b.charge] || {}; return { f: b.field || "plain", c: [T(b.c1), T(b.c2), T(b.c3)], ...(H.d ? { d: H.d } : {}), ...(H.s ? { s: H.s, sw: H.sw || 6 } : {}), ...(H.rule ? { r: H.rule } : {}) }; };
const OWN = { lastlight: "lastlight", "pale mercy": "palemercy", embertide: "embertide" };
// somebody's own arms: { name, kind, q } and whose banner is on the shield, if there's a shield
F.weapon = (a, banner) => { if (!a) return null; const n = String(a.name || "").toLowerCase(), lance = /lance/i.test(a.kind || ""); return { k: OWN[n] || F.shape(a.kind), q: a.q === "starfall" ? "star" : a.q === "master" ? "master" : "common", m: a.q === "common" ? "knight" : F.motif(a.name || a.kind), sd: hash(a.name || a.kind + (a.seed || "")) % 997, ...(/gilded/.test(a.kind || "") ? { gd: 1 } : {}), ...(/shield/.test(a.kind || "") && !lance ? { a: F.arms(banner) || { f: "" } } : {}) }; };
// a blade being planned at the forge, or one that's been made
F.study = (kind, name, motif, taint) => ({ k: F.shape(kind), q: taint ? "taint" : "star", m: F.STYLES.includes(motif) ? motif : F.motif(name), sd: hash(name) % 997 });
F.blade = (s, b) => { const D = C.BLADES[b]; if (!D) return null; const own = !D.forged, d = D.design; return { ...(own ? { k: b, q: "star" } : F.study(B.bladeKind(b), (d && d.seed) || b, d && d.motif, D.tainted)), ...F.wear(s, b) }; };
// only what its own page says about it, and only while it's yours to look at
const YOURS = /^(you|grave|cap:.*|pil:.*)$/;
F.wear = (s, b) => { const at = s && s.crown && s.crown.blades && s.crown.blades[b] && s.crown.blades[b].at; if (!at || !YOURS.test(at) || !B.bladePage) return {}; const L = B.bladePage(s, b).log, has = k => L.some(x => x.k === k), M = L.filter(x => x.k === "mark").map(x => x.h); return { ...(has("wrap") ? { w: 1 } : {}), ...(has("mend") ? { g: 1 } : {}), ...(L.some(x => x.k === "grave" || /^Taken up out of .*grave/.test(x.t)) ? { d: 1 } : {}), ...(M.length ? { n: M } : {}) }; };
/* where its owner would lay it down tonight. The purse and the roof decide, never the title: a king with nothing in the chest has one candle,
   and a captain with a good year behind them has good cloth */
F.place = (s, who) => { if (who === "grave") return "tomb"; if (who === "cap") return "camp"; if (who === "pil") return "board"; const roof = !!(s.realm && B.direct && B.direct(s).length); if (s.siege && s.siege.you !== 0 && roof && s.gold < 1500 || roof && s.gold < 200) return "candle"; return !roof ? "camp" : s.gold >= 3000 ? "cloth" : "board"; };
F.PLACES = { camp: "On a camp blanket, in the straw.", candle: "By one candle. There's no money for a second.", board: "On the table, with the letters pushed back.", cloth: "On good cloth. There's money for it.", tomb: "On the lid of a tomb, where it was left." };
if (typeof module !== "undefined" && module.exports) module.exports = F;
})(typeof window !== "undefined" ? window : globalThis);
