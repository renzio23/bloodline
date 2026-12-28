// v0.6.6 helpers: season actions are tiles in pop-up groups (open the group, tap a tile, then its button), and tabs are split into sections.
// phone(page) patches page.locator so old action selectors find the tiles, and returns tap/has that look through a tab's sections.
const ACT = /^\[data-a="act"\]\[data-id="([^"]+)"\](:not\(\[disabled\]\))?$/;
// v1.1.3: steady runs. Every page gets a seeded Math.random (same seed each run, so the same game plays out and a random
// death or pop-up can't land on one run and not the next). SEED=n picks another seed; SEED=random goes back to real chance.
// tap() also shuts a leftover pop-up sheet before tapping something that isn't inside it.
// v1.8.10: a tap that throws is caught by the game ("Something went wrong") and isn't a page error, so count those here too;
// they print last and fail the run (the gate reads the last line)
let HANDLER = 0;
process.on("exit", () => { if (HANDLER) { console.log(`HANDLER ERRORS: ${HANDLER} tap(s) threw (see above)`); process.exitCode = 1; } });
module.exports = function phone(page, opt = {}) {
  // v2.0.2: pages taller than 1.5 screens fold their cards; the tests tap inside them, so they see every card open (the length test, opt.fold, keeps the folding)
  if (!opt.fold) page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = ".card.shut>:not(h2){display:revert!important}"; document.head.appendChild(st); }));
  const loc = page.locator.bind(page);
  page.on("console", m => { if (m.type() === "error" && !/favicon|Failed to load resource|net::|TEST-BOUNDARY/.test(m.text())) { HANDLER++; console.log("HANDLER ERROR:", m.text().slice(0, 300)); } });
  const seed = process.env.SEED === "random" ? null : (+process.env.SEED || 20261209) >>> 0;
  if (seed != null) page.addInitScript(sd => { let a = sd >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, seed);
  const shutSheet = async sel => {
    if (!(await loc("#sheet:not([hidden])").count())) return;
    // v1.6.1: a results pop-up (after a deed) sits over everything; close it unless the target is in it (Back may reopen the sheet it came from)
    for (let i = 0; i < 3 && (await loc("#sheet:not([hidden]) .lt-head").count()) && !(await loc("#sheet").locator(sel).count()); i++) { await loc('#sheet [data-a="close"]').first().click(); await page.waitForTimeout(80); }
    if (!(await loc("#sheet:not([hidden])").count())) return;
    const t = loc(sel).first(); if (!(await t.count()) || (await t.evaluate(el => !!(el.closest("#sheet") || el.closest(".pickov"))))) return;
    for (let i = 0; i < 4 && (await loc("#sheet:not([hidden])").count()); i++) {   // v1.5.9: one pop-up can follow another (a birth, then the season report)
      const c = loc('#sheet [data-a="close"]'); if (!(await c.count())) break; await c.first().click(); await page.waitForTimeout(80); }
  };
  const fix = sel => { const m = typeof sel === "string" && sel.match(ACT); return m ? (m[2] ? `.tile:not(.no)[data-id="${m[1]}"]` : `[data-a="tile"][data-id="${m[1]}"]`) : sel; };
  page.locator = (sel, o) => loc(fix(sel), o);
  const visible = async sel => (await loc(fix(sel)).count()) > 0;
  const find = async sel => {
    if (typeof sel === "string") await shutSheet(sel);
    if (await visible(sel)) return true;
    const m = typeof sel === "string" && sel.match(ACT);
    if (m) { // a season action: try each group's pop-up
      if (await loc('[data-a="sec"][data-v="now"]:not(.on)').count()) { await loc('[data-a="sec"][data-v="now"]').first().click(); await page.waitForTimeout(60); if (await visible(sel)) return true; }   // v2.6.1: Home's "This season" pill
      const groups = await loc('[data-a="grp"]').count();
      for (let i = 0; i < groups; i++) {
        if (await loc("#sheet:not([hidden])").count()) { await loc('#sheet [data-a="close"]').first().click(); await page.waitForTimeout(60); }
        await loc('[data-a="grp"]').nth(i).click(); await page.waitForTimeout(60); if (await visible(sel)) return true;
      }
      if (await loc("#sheet:not([hidden])").count()) { await loc('#sheet [data-a="close"]').first().click(); await page.waitForTimeout(60); }
      return night(sel);
    }
    if (await loc("#sheet:not([hidden])").count()) {   // v2.0.2: a pop-up in pages: look through each page
      const pt = await loc('#sheet [data-a="ptab"]').count();
      for (let i = 0; i < pt; i++) { await loc('#sheet [data-a="ptab"]').nth(i).click(); await page.waitForTimeout(60); if (await visible(sel)) return true; }
      return false;
    }
    const pills = await loc('[data-a="sec"]').count();
    for (let i = 0; i < pills; i++) { await loc('[data-a="sec"]').nth(i).click(); await page.waitForTimeout(60); if (await visible(sel)) return true; }
    return night(sel);
  };
  // v2.7.2: Home's Night page (with the pact) holds the night, your dead and the Hollow; look there, then come back to the day
  const night = async sel => {
    if (!(await loc('[data-a="nightview"]').count())) { if (await loc('[data-a="dayview"]').count()) { await loc('[data-a="dayview"]').first().click(); await page.waitForTimeout(60); return find(sel); } return false; }
    await loc('[data-a="nightview"]').first().click(); await page.waitForTimeout(60); if (await visible(sel)) return true;
    await loc('[data-a="dayview"]').first().click(); await page.waitForTimeout(60); return false;
  };
  // v7.0.0: the first time something great happens in a life there's a picture over the page. One tap and it's gone, as a player would
  const goOn = async () => { for (let i = 0; i < 4 && (await loc('#sheet:not([hidden]) .moment').count()); i++) { await loc('#sheet .moment button').first().click(); await page.waitForTimeout(80); } };
  const tap = async sel => {
    await goOn(); await find(sel); await goOn();   // putting one page away can bring the next great moment up
    const m = typeof sel === "string" && sel.match(ACT);
    if (m) {
      // v1.7.4: a results pop-up's Back can reopen the list it came from; shut it if the tile we want isn't in it
      for (let i = 0; i < 4 && (await loc("#sheet:not([hidden])").count()) && !(await loc("#sheet").locator(`[data-a="tile"][data-id="${m[1]}"], [data-a="act"][data-id="${m[1]}"]`).count()); i++) { const c = loc('#sheet [data-a="close"]'); if (!(await c.count())) break; await c.first().click(); await page.waitForTimeout(80); }
      if (!(await loc(`.tile.on[data-id="${m[1]}"]`).count())) { await loc(`[data-a="tile"][data-id="${m[1]}"]`).first().click(); await page.waitForTimeout(60); }
      await loc(`[data-a="act"][data-id="${m[1]}"]`).first().click();
    } else { await shutSheet(sel); await goOn(); const el = loc(sel).first(); if (await el.count()) await el.evaluate(e => { for (let d = e.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true; }); await el.click(); if (typeof sel === "string" && /"(bround|move)"/.test(sel)) { await page.waitForTimeout(60); const y = loc("#sheet .pwask .primary"); if (await y.count()) await y.first().click(); } }   // v1.6.0: buttons can sit in a folded card. v9.0.0: a power says what it does first; the tests mean it
    await page.waitForTimeout(120);
    // v1.5.7: "end the season with actions left?" asks first; the tests mean it
    if (typeof sel === "string" && sel.includes('"endturn"') && (await loc('#sheet [data-a="endforce"]').count())) { await loc('#sheet [data-a="endforce"]').first().click(); await page.waitForTimeout(120); }
  };
  // has() only looks: it shuts any group pop-up it opened
  const has = async sel => { await goOn(); const r = await find(sel); if (typeof sel === "string" && ACT.test(sel) && (await loc("#sheet:not([hidden])").count())) { await loc('#sheet [data-a="close"]').first().click(); await page.waitForTimeout(60); } return r; };
  return { tap, has, goOn };
};
