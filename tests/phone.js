// v0.6.6 helpers: season actions are tiles in pop-up groups (open the group, tap a tile, then its button), and tabs are split into sections.
// phone(page) patches page.locator so old action selectors find the tiles, and returns tap/has that look through a tab's sections.
const ACT = /^\[data-a="act"\]\[data-id="([^"]+)"\](:not\(\[disabled\]\))?$/;
module.exports = function phone(page) {
  const loc = page.locator.bind(page);
  const fix = sel => { const m = typeof sel === "string" && sel.match(ACT); return m ? (m[2] ? `.tile:not(.no)[data-id="${m[1]}"]` : `[data-a="tile"][data-id="${m[1]}"]`) : sel; };
  page.locator = (sel, o) => loc(fix(sel), o);
  const visible = async sel => (await loc(fix(sel)).count()) > 0;
  const find = async sel => {
    if (await visible(sel)) return true;
    const m = typeof sel === "string" && sel.match(ACT);
    if (m) { // a season action: try each group's pop-up
      const groups = await loc('[data-a="grp"]').count();
      for (let i = 0; i < groups; i++) {
        if (await loc("#sheet:not([hidden])").count()) { await loc('#sheet [data-a="close"]').first().click(); await page.waitForTimeout(60); }
        await loc('[data-a="grp"]').nth(i).click(); await page.waitForTimeout(60); if (await visible(sel)) return true;
      }
      if (await loc("#sheet:not([hidden])").count()) { await loc('#sheet [data-a="close"]').first().click(); await page.waitForTimeout(60); }
      return false;
    }
    if (await loc("#sheet:not([hidden])").count()) return false;
    const pills = await loc('[data-a="sec"]').count();
    for (let i = 0; i < pills; i++) { await loc('[data-a="sec"]').nth(i).click(); await page.waitForTimeout(60); if (await visible(sel)) return true; }
    return false;
  };
  const tap = async sel => {
    await find(sel);
    const m = typeof sel === "string" && sel.match(ACT);
    if (m) {
      if (!(await loc(`.tile.on[data-id="${m[1]}"]`).count())) { await loc(`[data-a="tile"][data-id="${m[1]}"]`).first().click(); await page.waitForTimeout(60); }
      await loc(`[data-a="act"][data-id="${m[1]}"]`).first().click();
    } else await loc(sel).first().click();
    await page.waitForTimeout(120);
  };
  // has() only looks: it shuts any group pop-up it opened
  const has = async sel => { const r = await find(sel); if (typeof sel === "string" && ACT.test(sel) && (await loc("#sheet:not([hidden])").count())) { await loc('#sheet [data-a="close"]').first().click(); await page.waitForTimeout(60); } return r; };
  return { tap, has };
};
