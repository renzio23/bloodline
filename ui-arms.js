/* v7.9.0 (Renzio): your arms and armour: the Arms card, the armoury, a sword's own page, what you wear on its stand, and how your best gear looks.
   Loaded after ui-home.js and shares its scope. The rules are in armoury.js, twoswords.js and looks.js; the pictures ask facts.js what they may know. */
const isShort = k => ({ short: "arming sword", great: "greatsword", axe: "axe", spear: "spear" }[k] || "longsword");
const swordName = w => w.n || BL.swordText(w);
const swordPic = (s, w, o = {}) => w.star ? weaponPic(BLF.blade(s, w.blade), { alt: weaponSvg(BL.bladeKind(w.blade), { starfall: 1, label: w.n, relic: w.blade }), name: w.n, what: BL.bladeKind(w.blade), where: "you", ...o })
  : weaponPic(BLF.own(s, w), { alt: weaponSvg(isShort(w.k), { label: w.n || "oath", ...(w.g < 2 ? { motif: "plain" } : {}) }), name: swordName(w), what: "your own", where: "you", ...o });
const goSword = w => w.star ? `data-a="blade" data-b="${esc(w.blade)}"` : `data-a="sword" data-r="${esc(w.ref)}"`;
// what you wear, on its stand. down: the way it goes masked, and only for whoever has the dark arts
const armourPic = (s, w, h, o = {}) => PT.slot("armour", o.f || BLF.armour(s, o), { w, h, alt: "", label: o.label || (o.down ? "Your armour, the way it goes in the dark" : `Your armour: ${BL.armourName(s).toLowerCase()}, on its stand`), style: `width:${w}px;max-width:100%;margin:0 auto` });
const kitPic = (s, p, w, h) => PT.slot("armour", BLF.wears(s, p), { w, h, alt: "", label: `${p.name}'s armour`, style: `width:${w}px;margin:0 auto` });
function armsCard(s) {
  if (!BL.shieldOn) return "";
  const h = s.hero, two = BL.twoHanded(s), on = BL.shieldOn(s), w = BL.swordAt(s, BL.inHand(s)), off = BL.offHand && BL.offHand(s), P = off && BLF.pair(s);
  const pic = P ? PT.slot("pair", P, { w: 360, h: 150, alt: swordPic(s, w) + swordPic(s, off), label: `${swordName(w)} and ${swordName(off)}, crossed` }) : w.star ? swordPic(s, w) : weaponPic(BLF.hero(s), { alt: weaponSvg(isShort(BL.wkind(s)), { label: w.n || "oath", ...(w.g < 2 ? { motif: "plain" } : {}) }), name: w.n || heroArm(s), what: "your own", where: "you" });
  const chip = w => `<button class="chip" ${goSword(w)}>${esc(w.ref === "own" && !w.n ? heroArm(s) : swordName(w))} ›</button>`, can = h.two != null && BL.swordRank(s) >= C.TWO.rank && !BL.minor(s), why = can && !off ? BL.twoWhy(s) : "";
  const seg = [h.shield && (!two || off) ? `<button data-a="shield" data-v="1" class="${on ? "on" : ""}">Shield</button>` : "", `<button data-a="${off ? "twoswords" : "shield"}" data-v="0" class="${on || off ? "" : "on"}">${two && !off ? "Two hands" : h.shield ? "No shield" : "One sword"}</button>`, can ? `<button data-a="twoswords" data-v="1" class="${off ? "on" : ""}" ${why ? "disabled" : ""}>Two swords</button>` : ""].filter(Boolean);
  const row = seg.length > 1 ? `<div class="seg" role="group" aria-label="What's in your hands" style="margin-top:8px">${seg.join("")}</div>${why ? `<p class="tiny dim" style="margin:4px 0 0">${esc(why)}</p>` : ""}` : two ? "" : `<p class="small muted" style="margin:6px 0 0">No shield. Buy one at the market (${fmt(C.SHIELD_COST)} gold).</p>`;
  return `<div class="card" data-arms="${off ? "two" : on ? "shield" : "free"}"><h2>Arms ${ibtn("i-arms")}</h2>${itxt("i-arms", `A shield fits any one-handed weapon. With it you take less from every blow, and much less from a heavy blow you parry; but you're slower: feints hit 15% softer, running is harder, and you hit a little lighter. Two-handed blades leave no hand for it, and hit harder instead.${can ? " Two swords hit hardest and find the best openings, but you're easier to hurt, and a heavy blow is harder to stop." : ""}`)}
    ${pic}<div class="row" style="gap:6px;margin-top:6px;align-items:center">${chip(w)}${off ? chip(off) : seg.length > 1 ? "" : `<b class="small" style="margin-left:auto">${two ? "two hands" : "one hand"}</b>`}</div>${row}
    ${BL.hollowGrade(s) || h.armour > 2 ? `<button class="wornrow" data-a="worn">${armourPic(s, 84, 101)}<span class="grow"><b>${esc(BL.armourName(s))}</b></span><span class="dim">›</span></button>` : `<div class="wornrow" style="cursor:default">${armourPic(s, 84, 101)}<b>${esc(BL.armourName(s))}</b></div>`}</div>`;
}
/* ---------- the armoury ---------- */
function heroBlades(s) {
  const mine = s.crown ? BL.bladesAt(s, "you") : [], own = BL.mySwords(s).filter(w => w.g >= 2), hand = BL.inHand(s), off = BL.offHand && BL.offHand(s), given = s.crown ? Object.keys(s.crown.blades).filter(b => /^(cap|pil):/.test(s.crown.blades[b].at)) : [], lent = ((s.arm && s.arm.out) || []).filter(o => o.sv);
  if (!mine.length && !given.length && !own.length && !lent.length) return "";
  const L = mine.map(b => BL.swordAt(s, "b:" + b)).concat(own), at = w => w.ref === hand ? "in your hand" : off && w.ref === off.ref ? "in your other hand" : "", sort = w => w.ref === hand ? 0 : off && w.ref === off.ref ? 1 : 5 - w.g / 10;
  const row = w => `<button class="btn" ${goSword(w)}><b>${esc(swordName(w))}</b><span>${esc(cap1([w.n || w.star ? BL.swordKind(w) : "", at(w)].filter(Boolean).join(" · ")) || "In the armoury")}</span></button>`;
  const out = given.map(b => { const k = s.companies.map(c => c.captain).find(x => x && "cap:" + x.id === s.crown.blades[b].at) || BL.pillarAt(s, s.crown.blades[b].at); return `<button class="btn" data-a="blade" data-b="${esc(b)}"><b>${esc(C.BLADES[b].name)}</b><span>${k ? `Carried by ${esc(k.name)}` : "Carried by a captain who is gone"}</span></button>`; }).concat(lent.map(o => `<p class="small" style="margin:8px 0 0"><b>${esc(o.n)}</b> <span class="dim">· carried by ${esc(o.to)}</span></p>`));
  return `<div class="card"><h2>Your armoury ${mine.length ? ibtn("bladehelp") : ""}</h2>${mine.length ? itxt("bladehelp", "Starfall is the best there is: +8 sword power in duels, half again against the dead, and your army fights 6% harder when you lead with it; your lords are prouder to serve. Given to a captain, their company fights 8% harder, and it binds them to you. Six are known in the realm: five held, one lost. A sword you've put away is still yours, and so is your heir's when the time comes.") : ""}
    ${more("armoury", L.sort((a, b) => sort(a) - sort(b)).map(row), 4)}${out.length ? fold("lentout", `<b>With your people</b> <span class="dim">· ${out.length}</span>`, out.join(""), "row-fold") : ""}</div>`;
}
const lookBtn = (s, ref) => { if (!BL.canLook(s, ref)) return ""; const why = BL.lookWhy(s, ref); return `<button class="btn center" data-a="look" data-r="${esc(ref)}" ${why ? "disabled" : ""}><b>Change how it looks</b><span>${esc(why || (BL.lookCost(s, ref) ? `${C.RESTYLE} gold` : "While it's on the bench"))}</span></button>`; };
const otherBtn = (s, ref) => { const h = s.hero; if (h.two == null || BL.twoWhy(s) || !BL.pairFor(s).some(w => w.ref === ref)) return ""; const o = BL.offHand(s); return o && o.ref === ref ? "" : `<button class="btn center" data-a="twoswords" data-v="1" data-r="${esc(ref)}"><b>Carry it in your other hand</b></button>`; };
function sheetSword(s) {
  const w = BL.swordAt(s, V.swordRef); if (!w || w.star) return `<h2>Gone</h2><p class="small muted">That sword isn't yours any more.</p>`;
  const hand = BL.inHand(s) === w.ref, off = BL.offHand && BL.offHand(s), where = hand ? "In your hand." : off && off.ref === w.ref ? "In your other hand." : "In your armoury.", no = BL.canGiveSword(s, w.ref), T = no ? [] : BL.swordTakers(s, w.ref), ok = T.filter(o => !o.why);
  const give = ok.map(o => `<button class="btn" data-a="givesword" data-r="${esc(w.ref)}" data-to="${esc(o.ref)}"><b>${esc(o.p.name)}</b><span>${esc([cap1(o.post), o.now ? `carries ${o.now}` : "", `${o.key === "love" ? "love" : "bond"} +${o.up}`].filter(Boolean).join(" · "))}</span></button>`);
  return `<h2>${esc(w.ref === "own" && !w.n && !s.hero.blade ? heroArm(s) : swordName(w))}</h2><p class="small muted" style="margin:0 0 6px">${w.n ? `${esc(cap1(BL.swordKind(w)))}. ` : ""}${where}</p>${swordPic(s, w)}
    ${hand ? "" : `<button class="btn center primary" data-a="carry" data-r="${esc(w.ref)}" style="margin-top:8px"><b>Carry it</b></button>`}${otherBtn(s, w.ref)}
    ${w.g >= 3 ? swordBox(s, w.n ? "Rename it" : "Name it", V.swordN != null ? V.swordN : w.n || "") : ""}${lookBtn(s, w.ref)}
    ${w.g < 2 ? "" : no ? `<p class="small dim" style="margin:10px 0 0">${esc(no)}</p>` : ok.length ? fold("givesword", `<b>Give it to somebody</b> <span class="dim small">· ${ok.length} could carry it</span>`, `<p class="tiny dim" style="margin:0 0 6px">It's theirs for good.</p>${more("swordto", give, 6)}`, "row-fold") : `<p class="small dim" style="margin:10px 0 0">Everybody near you carries something as good.</p>`}`;
}
function sheetWorn(s) {
  const dark = BL.hollowGrade(s) > 0, down = dark && V.wornDown, a = s.hero.armour;
  return `<h2>${esc(BL.armourName(s))}</h2>${armourPic(s, 280, 336, { down })}${dark ? `<div class="seg" role="group" aria-label="Which way" style="margin-top:10px"><button data-a="wornway" data-v="0" class="${down ? "" : "on"}">By day</button><button data-a="wornway" data-v="1" class="${down ? "on" : ""}">In the dark</button></div>${down ? `<p class="small muted" style="margin:8px 0 0">${BL.secretOut(s) ? "They know whose it is now." : "The same armour. Nobody would know it, or you."}</p>` : ""}` : ""}
    ${(m => m && !down ? `<p class="small muted" style="margin:8px 0 0">Made by ${esc(m.n)}${m.k === "first" ? `, the first smith.${BL.secretOut(s) ? "" : " Only you know."}` : "."}</p>` : "")(BL.plateBy(s))}${a === 3 ? plateBtn(s) : ""}${lookBtn(s, "armour")}`;
}
const plateBtn = s => { const why = BL.plateWhy(s), L = BL.plateMakers(s), by = (L.find(m => m.k === V.plateBy) || L[0] || {}).k;
  return `${!why && L.length > 1 ? `<div class="seg" role="group" aria-label="Who makes it" style="margin-top:10px">${L.map(m => `<button data-a="plateby" data-k="${m.k}" class="${m.k === by ? "on" : ""}">${esc(m.k === "first" ? "Wendric" : m.n)}</button>`).join("")}</div>` : ""}<button class="btn" data-a="buyhero" data-k="armour" data-by="${by || ""}" ${why ? "disabled" : ""}><b>Master plate</b><span>${esc(why || `${fmt(BL.heroGearCost("armour", 4, s))} gold. ${L.length === 1 ? `${L[0].k === "first" ? "Wendric" : L[0].n} makes it. ` : ""}A little better than plate, with your arms on the front.`)}</span></button>`; };

/* ---------- how it looks: one picture, and small ones to tap ---------- */
const PART = { m: "Hilt", g: "Grip", k: "Mark", h: "Helm", s: "Finish", c: "Cape" }, ZOOM = { m: "hilt", g: "grip", k: "mark" };
const LOOKN = { sigil: "your arms", beast: "your emblem", none: "nothing", house: "your colours", gilt: "gilded edges", bright: "bright steel", black: "blackened", star: "star steel", great: "great helm", crest: "a plume", visor: "visor", barbute: "open face", crown: "crowned" };
// parts: { m: [...] }; pic(sel, size, zoom): the picture; o.key names which picker, so the forge's and the smith's don't share a tab
function lookPicker(parts, sel, pic, big) {
  const K = Object.keys(parts).filter(k => parts[k].length > 1), at = K.includes(V.lookPart) ? V.lookPart : K[0], L = parts[at];
  return `<div class="lookbig">${big}</div><div class="seg" role="group" aria-label="What to change" style="margin:10px 0 8px">${K.map(k => `<button data-a="lookpart" data-k="${k}" class="${k === at ? "on" : ""}">${PART[k]}</button>`).join("")}</div>
    <div class="lookgrid" style="--n:${L.length < 7 ? Math.max(4, L.length) : 4}">${L.map(v => { const n = v === "" ? "smith's choice" : at === "c" && v === "dark" ? "dark" : at === "c" && v === "none" ? "no cape" : LOOKN[v] || v, on = (sel[at] || "") === v; return `<button data-a="lookset" data-k="${at}" data-v="${v}" class="${on ? "on" : ""}" aria-pressed="${on}" aria-label="${PART[at]}: ${esc(n)}">${pic({ ...sel, [at]: v }, at, n)}${v === "" ? "<i>Smith's</i>" : ""}</button>`; }).join("")}</div>`;
}
const lookSel = s => { if (V.lookFor !== V.lookRef || !V.lookSel) { V.lookSel = BL.lookOf(s, V.lookRef); V.lookFor = V.lookRef; } return V.lookSel; };
const lookSword = (s, w, sel) => { if (!w.star) return BLF.own(s, { ...w, lk: sel }); const D = C.BLADES[w.blade], d = D.design || {}; return BLF.lk({ ...BLF.study(BL.bladeKind(w.blade), d.seed || w.blade, sel.m, D.tainted), ...BLF.sign(s.house && s.house.sigil) }, { m: sel.m, g: sel.g, k: sel.k }, s.house && s.house.sigil); };
const lookThumb = (f, at, n) => PT.slot("hilt", { ...f, z: ZOOM[at] }, { w: 84, h: 60, alt: `<span class="lookalt">${esc(n)}</span>`, still: 1 });
function sheetLook(s) {
  const ref = V.lookRef; if (!BL.canLook(s, ref)) return `<h2>Gone</h2>`;
  const sel = lookSel(s), arm = ref === "armour", w = arm ? null : BL.swordAt(s, ref), P = BL.lookParts(s, ref), was = BL.lookOf(s, ref), new1 = Object.keys(P).some(k => (sel[k] || "") !== (was[k] || "")), cost = BL.lookCost(s, ref), why = BL.lookWhy(s, ref), sc = arm ? BL.smithLook(s) : { m: "", g: "", k: "" }, smith = Object.keys(P).every(k => (sel[k] || "") === (sc[k] || ""));
  const big = arm ? armourPic(s, 220, 264, { look: sel }) : swordPic(s, w, { still: 1 }).replace(/^[\s\S]*$/, () => PT.slot("weapon", lookSword(s, w, sel), { w: 360, h: 100, alt: "", label: `${swordName(w)}, as it would look` }));
  return `<h2>${esc(arm ? "Your armour" : swordName(w))}</h2>${lookPicker(P, sel, arm ? (q, at, n) => PT.slot("armour", { ...BLF.armour(s, { look: q }), ...(at === "c" ? {} : { z: at }) }, { w: 60, h: at === "c" ? 72 : 60, alt: `<span class="lookalt">${esc(n)}</span>` }) : (q, at, n) => lookThumb(lookSword(s, w, q), at, n), big)}
    <button class="btn primary center" data-a="lookdo" style="margin-top:12px" ${new1 && why ? "disabled" : ""}><b>${!new1 ? cost ? "Leave it as it is" : "Take it" : cost ? `Have it done · ${cost} gold` : "Have it made so"}</b>${new1 && why ? `<span>${esc(why)}</span>` : ""}</button>${smith ? "" : `<button class="btn center" data-a="looksmith"><b>Smith's choice</b></button>`}`;
}
// the starfall forge asks the same three questions, before anything's spent
const forgeSel = () => ({ m: V.fitting || "", g: V.fGrip || "", k: V.fMark || "" });
