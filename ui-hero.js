/* Bloodline UI, the Hero tab: arms and the hero page.
   v2.0.3: ui.js split by tab. These files share one scope with ui.js (plain scripts, no wrapper: their top-level names are
   visible to each other), hold only function declarations, and load before ui.js, which runs everything else. */
"use strict";
function loreLine(h) {
  const cur = C.LORE_NEED[h.lore], nxt = C.LORE_NEED[h.lore + 1];
  return nxt ? { text: `level ${h.lore} · ${h.lorePts - cur}/${nxt - cur} to ${h.lore + 1}`, v: h.lorePts - cur, max: nxt - cur } : { text: `level ${h.lore} · complete`, v: 1, max: 1 };
}
const swordBox = (s, label, val) => `<label class="lab" for="swordname">${label}</label><div class="row"><input ${NAMEBOX} id="swordname" maxlength="28" value="${esc(val)}" placeholder="${esc(BL.swordIdea(s))}"><button class="btn center" data-a="namesword" style="flex:0 0 auto"><b>Save</b></button></div>`;
// v1.8.44 (Renzio): your weapon, how many hands it takes, and the shield if you want it
// what you fight with when it isn't starfall: how good it is, and what it is if it isn't a sword
const heroArm = s => { const k = { great: "greatsword", axe: "axe", spear: "spear" }[BL.wkind ? BL.wkind(s) : ""], w = Math.max(0, Math.min(3, s.hero.weapon || 0)); return k ? `${["Plain", "Good steel", "Master-forged", "A smith's best"][w]} ${k}` : BL.swordGrade(w); };
function armsCard(s) {
  if (!BL.shieldOn) return "";
  const h = s.hero, b = h.blade && C.BLADES[h.blade], two = BL.twoHanded(s), on = BL.shieldOn(s);
  const wName = b ? `${b.name} (${BL.bladeKind ? BL.bladeKind(h.blade) : "sword"})` : BL.heroSword(s) ? `${BL.heroSword(s)} (${BL.swordGrade(3).toLowerCase()})` : heroArm(s);
  const pic = b ? weaponPic(BLF.blade(s, h.blade), { alt: weaponSvg(BL.bladeKind(h.blade), { starfall: 1, label: b.name, relic: h.blade }), name: b.name, what: BL.bladeKind(h.blade), where: "you" }) : weaponPic(BLF.hero(s), { alt: weaponSvg({ short: "arming sword", great: "greatsword", axe: "axe", spear: "spear" }[BL.wkind(s)] || "longsword", { label: BL.heroSword(s) || "oath", ...((s.hero.weapon || 0) < 2 ? { motif: "plain" } : {}) }), name: BL.heroSword(s) || heroArm(s), what: "your own", where: "you" });
  const shieldRow = !h.shield && two ? "" : !h.shield ? `<p class="small muted" style="margin:6px 0 0">No shield. Buy one at the market (${fmt(C.SHIELD_COST)} gold).</p>`
    : two ? `<p class="small muted" style="margin:6px 0 0">Your shield is on your back: this blade needs both hands.</p>`
    : `<div class="seg" role="group" aria-label="Shield" style="margin-top:8px"><button data-a="shield" data-v="1" class="${on ? "on" : ""}">Shield</button><button data-a="shield" data-v="0" class="${on ? "" : "on"}">No shield</button></div>`;
  // v7.7.1: a smith's best can have a name, in the same box as a starfall blade's
  const own = BL.heroSword(s), nameRow = h.weapon >= 3 ? fold("swordname", own ? `${b ? `Your other sword <span class="dim">· ${esc(own)}</span>` : `Rename ${esc(own)}`}` : `Name your ${b ? "other " : ""}sword`, swordBox(s, own ? "Rename it" : "Name it", V.swordN != null ? V.swordN : own), "row-fold") : "";
  return `<div class="card" data-arms="${on ? "shield" : "free"}"><h2>Arms ${ibtn("i-arms")}</h2>${itxt("i-arms", "A shield fits any one-handed weapon. With it you take less from every blow, and much less from a heavy blow you parry; but you're slower: feints hit 15% softer, running is harder, and you hit a little lighter. Two-handed blades leave no hand for it, and hit harder instead.")}
    ${pic}<div class="barrow" style="margin-top:6px"><span>${b ? `<button class="chip" data-a="blade" data-b="${esc(h.blade)}">${esc(wName)} ›</button>` : esc(wName)}</span><b>${two ? "two hands" : "one hand"}</b></div>${shieldRow}${nameRow}</div>`;   // v2.8.3 (Renzio): tap the blade for its page
}
// v2.4.0 (2.0 phase 5): momentum moves by rank and weapon; with plain steel you choose the weapon you fight with
function styleFold(s) {
  if (!C.TECH) return "";
  const sr = BL.swordRank(s), wk = BL.wkind(s), blade = !!s.hero.blade, T = C.TECH;
  const row = (k, T1) => `<p class="small" style="margin:4px 0"><b>${esc(T1.name)}</b> <span class="dim">· ${T1.cost}◆ · ${R[T1.rank]}${sr >= T1.rank ? "" : " (locked)"}</span><br>${esc(T1.desc)}</p>`;
  const pick = blade ? `<p class="tiny dim" style="margin:6px 0 0">Your blade decides: you fight with ${esc(C.WK_A(wk))}.</p>` : `<div class="row" style="gap:6px;margin-top:6px">${["sword1", "short", "axe", "spear", "great"].map(k => `<button class="chip ${wk === k ? "on" : ""}" data-a="wkset" data-k="${k}">${esc(cap1(C.WK_NAMES[k]))}</button>`).join("")}</div>`;
  return fold("style", "Moves in a fight", `<p class="tiny dim" style="margin:0 0 4px">Clean reads build momentum (◆, up to 3): parry an attack or a heavy blow, feint a guard. A hard hit knocks one away. Spend it on these.</p>${row("read", T.read)}${blade && C.STAR_TECH && C.STAR_TECH[wk] ? row(wk, C.STAR_TECH[wk]).replace("<b>", "<b>★ ") + `<p class="tiny dim" style="margin:0 0 4px">Your starfall blade's form of ${esc(T[wk].name)}.</p>` : row(wk, T[wk])}${row("finish", T.finish)}${pick}`);
}
function tabHero(s) {
  const h = s.hero, sr = BL.swordRank(s), nr = BL.artRank(s), raw = BL.artRankRaw(s), bg = C.BACKGROUNDS.find(b => b.id === h.bg);
  const nextSw = C.SWORD_XP[sr + 1], nextN = nr >= 0 ? C.ART_XP[raw + 1] : null, L = loreLine(h);
  const tacState = t => { const k = s.tactics[t]; return k ? (k.m ? '<span class="pill good">Mastered</span>' : '<span class="pill">Known</span>') : '<span class="pill">Unknown</span>'; };
  // v7.8.0: the name is at the top of every page, so this card is what they call you, how you're made and your six numbers in one row
  const P1 = `<div class="card"><h2>${h.epithet ? esc(cap1(h.epithet)) : `${BL.isKnight && BL.isKnight(s) ? (h.sex === "f" ? "Dame " : "Ser ") : ""}${esc(h.name)}`}</h2><p class="small muted" style="margin:0">Age ${h.age}${BL.minor(s) ? " · Under guardianship" : BL.heroBuildOf ? ` · ${(BL.heroBuildOf(s), esc(BL.buildText(s.hero)))}` : ""}</p><div class="six">${C.STATS.map(k => `<div><b>${h.stats[k]}</b><span>${C.STAT_NAMES[k]}</span></div>`).join("")}</div>
    ${fold("traits", `<span class="row" style="gap:6px">${h.traits.map(t => `<span class="chip">${esc(C.TRAITS[t].name)}</span>`).join("")}</span>`, h.traits.map(t => `<p class="small" style="margin:4px 0"><b>${esc(C.TRAITS[t].name)}</b> <span class="muted">${esc(C.TRAITS[t].desc)}</span></p>`).join("") + (!BL.minor(s) && BL.buildDesc && BL.buildDesc(h, 1) ? `<p class="small muted" style="margin:4px 0">${esc(BL.buildDesc(h, 1))}</p>` : "") + `<p class="small dim" style="margin:4px 0">${[s.dyn && s.dyn.gen > 1 ? `Generation ${s.dyn.gen}` : "", s.origin ? `${esc(C.ORIGINS[s.origin].short)} origin` : ""].filter(Boolean).join(" · ")}</p>`)}
    ${BL.scarLines && BL.scarLines(s).length ? fold("scars", `Scars <span class="pill">${BL.scarLines(s).length}</span>`, BL.scarLines(s).map(x => `<p class="small muted" style="margin:4px 0">${esc(x)}</p>`).join("")) : ""}
    ${fold("record", "Gear and record", `<dl class="kv"><dt>Knighthood</dt><dd>${h.knight ? (h.knight.stripped ? "Stripped, for the dark arts" : `Knighted by ${esc(h.knight.by)}, year ${h.knight.year}`) : `Not yet · deeds ${Math.min(h.kd || 0, C.KNIGHT_DEEDS || 4)} / ${C.KNIGHT_DEEDS || 4}`}</dd><dt>Renown</dt><dd>${fmt(s.renown)}</dd><dt>Infamy</dt><dd>${fmt(s.infamy)}</dd><dt>Weapon</dt><dd>${h.blade && C.BLADES[h.blade] ? `<button class="chip" data-a="blade" data-b="${esc(h.blade)}">${esc(C.BLADES[h.blade].name)}</button> <span class="dim small">starfall ${esc(BL.bladeKind ? BL.bladeKind(h.blade) : "sword")}</span>` : gearPic("sword", h.weapon) + (BL.heroSword(s) ? `${esc(BL.heroSword(s))} <span class="dim small">${esc(BL.swordGrade(3).toLowerCase())}</span>` : esc(heroArm(s)))}</dd><dt>Armour</dt><dd>${gearPic("coat", h.armour)}${C.GEAR[h.armour].name}</dd><dt>Kills</dt><dd>${fmt(h.kills)}</dd></dl>`)}</div>
  <div class="card"><h2>Sword <span class="pill gold">${R[sr]}</span></h2>
    <div class="barrow"><span>${nextSw ? `To ${R[sr + 1]}` : "Mastered"}</span><b>${nextSw ? `${fmt(h.sword - C.SWORD_XP[sr])} / ${fmt(nextSw - C.SWORD_XP[sr])}` : fmt(h.sword)}</b></div>${bar(h.sword - C.SWORD_XP[sr], nextSw ? nextSw - C.SWORD_XP[sr] : 1, "#d8ac3c")}
    ${fold("techs", "Techniques", C.SWORD_TECH.slice(0, sr + 1).map((t, i) => `<p class="small" style="margin:4px 0"><b>${R[i]}</b> ${esc(t)}</p>`).join(""))}${styleFold(s)}</div>`;
  const P1w = armsCard(s) + wolfCard(s);
  const P2 = `${s.origin ? `<div class="card"><h2>Necromancy <span class="pill hollow">${R[Math.max(0, nr)]}</span></h2>
    <div class="barrow"><span>${nextN ? `To ${R[raw + 1]}` : "Mastered"}</span><b>${nextN ? `${fmt(h.necro - C.ART_XP[raw])} / ${fmt(nextN - C.ART_XP[raw])}` : fmt(h.necro)}</b></div>${bar(h.necro - C.ART_XP[raw], nextN ? nextN - C.ART_XP[raw] : 1, "#8c7cf0")}
    <div class="barrow"><span>Lore</span><b>${L.text}</b></div>${bar(L.v, L.max, "#6f63c4")}
    ${raw > h.lore ? `<p class="small" style="color:var(--warn);margin:8px 0 0">Ready for ${R[raw]} rank, but your lore only allows ${R[h.lore]}.</p>${BL.actions(s).some(a => a.id === "seek" && a.ok) ? `<button class="btn" data-a="act" data-id="seek"><b>Seek lore</b><span>What's holding the next rank back.</span></button>` : ""}` : ""}
    <p class="small muted" style="margin:8px 0 0">Hollow ${fmt(BL.hollowUsed(s))} / ${fmt(BL.dominion(s))} · Mana ${Math.round(h.mana)} / ${BL.maxMana(s)}</p>
    ${fold("spells", "Spells", C.NECRO.slice(0, Math.max(0, nr) + 1).map(n => `<p class="small" style="margin:4px 0"><b>${n.rank}</b> ${n.spells.map(esc).join(". ")}.</p>`).join("") + `<p class="tiny dim" style="margin:6px 0 0">${nr > 0 ? `Your dead fight ${nr * 4}% harder and cost ${nr * 5}% less to call. ` : ""}Every rank above a spell's own makes it stronger and cheaper. Lore caps your rank. Seek lore, read inscriptions in delves, and listen to your companion.</p>`)}</div>` : ""}
  ${mindCard(s)}${fireCard(s)}${lichCard(s)}${heroBlades(s)}${buriedBlades(s)}${smithCard(s)}${forgeCard(s)}${s.origin && BL.canReveal(s) && s.title >= 3 ? `<div class="card" style="border-color:#4b4285"><h2>The reveal ${ibtn("i-reveal")}</h2>${itxt("i-reveal", "Suspicion ends for good and your dead can fight in the open, but the Church calls a holy war, some houses join it, others kneel out of fear, and your own lords and men will waver.")}<p class="small muted" style="margin:0 0 6px">Stop hiding. You can never take it back.</p><button class="btn hollow" data-a="reveal"><b>Reveal yourself to the realm</b></button></div>` : s.crown && s.crown.revealed ? `<div class="card" style="border-color:#4b4285"><h2>Revealed</h2><p class="small muted" style="margin:0">The realm knows what you are. Suspicion no longer matters; the Church's hatred does.</p></div>` : ""}`;
  const P3 = `<div class="card"><h2>War <span class="pill">Generalship ${BL.genLevel(s)}</span></h2>
    ${(() => {   // v2.7.4 (UI redesign, interface rule 4): the tactics you know first; past six, the rest fold behind "N more"
      const row = t => fold("tac-" + t, `<b>${esc(C.TACTICS[t].name)}</b> ${tacState(t)}`, `<p class="small" style="margin:0">${esc(C.TACTICS[t].desc)}</p>${C.TACTICS[t].inspo ? `<p class="tiny dim" style="margin:4px 0 0">From ${esc(C.TACTICS[t].inspo)}.${C.TACTICS[t].needs ? ` Needs: ${esc(C.TACTICS[t].needs)}` : ""}</p>` : ""}`, "row-fold");
      const T = Object.keys(C.TACTICS).filter(t => !C.TACTICS[t].hollow || s.origin), un = t => /Unknown/.test(tacState(t)) ? 1 : 0, L = T.slice().sort((a, b) => un(a) - un(b));
      return L.slice(0, 6).map(row).join("") + (L.length > 6 ? fold("tacmore", `<span class="small">${L.length - 6} more tactics</span>`, L.slice(6).map(row).join("")) : "");
    })()}
    ${s.books.length ? fold("warbooks", `<span class="small">Your war books <span class="pill">${s.books.length}</span></span>`, `<p class="small muted" style="margin:0">${s.books.map(b => esc(C.BOOKS[b].name)).join("; ")}</p>`) : ""}</div>`;
  return sections(s, "hero", [["you", "You", P1 + P1w], ["arts", "Arts", P2], ["war", "War", P3]]);
}
