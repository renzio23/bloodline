// v9.1.0 phone test: a button to ride wherever trouble is shown: a lord in revolt, and bandits, on the keep's page, at Court and on Home.
// node tests/rideout.js [shots]   SIZE=390x844
require("./pagekit.js")("rideout", "390x844,375x667,360x740", async T => {
  const { S, p, ok, W } = T, raw = T.load("v2.1.1-lord-1"), sheet = n => `(s,V,B,C,U)=>{V.sheet=null;V.keepBack=null;s.pending=null;s.queue=[];U.render()}`;
  // two lords of your own, both willing to ride, and one of them turns
  const set = (kind, more = "") => `(s,V,B,C,U)=>{ s.pending=null; s.queue=[]; s.stack=[]; s.siege=null; s.act={}; s.title=Math.max(4,s.title); const R=s.realm; R.threats=[]; R.campaigns=[]; s.gold=9000; for(const r of Object.values(R.hold)) r.trouble=null;
    let L=B.sworn(s); for(const id of Object.keys(R.hold)) if(L.length<3 && R.hold[id].lord && R.hold[id].liege!=="you" && !C.HOLDINGS[id].seat){ R.hold[id].liege="you"; L=B.sworn(s); } for(const id of L) R.hold[id].lord.op=70;
    const id=L[0]; R.hold[id].trouble={kind:"${kind}",men:300,since:s.turn}; if("${kind}"==="rebel") R.hold[id].lord.op=30; s.orders=s.orders||{}; s.orders.ownFight=0; ${more}; V.sheet=null; V.tab="home"; U.render(); return id; }`;
  const open = async id => { await S(`(s,V,B,C,U)=>{V.keepId="${id}";V.keepBack=null;V.sheet="keep";U.render()}`); await T.wait(); }, has = q => p.locator(q).count(), first = () => S(`()=>{const b=[...document.querySelectorAll("#sheet h3.sub ~ *")].flatMap(x=>x.matches("button")?[x]:[...x.querySelectorAll("button")])[0];return b?b.innerText.trim():""}`);

  // these are old, busy pages: here only what's new on them is measured (words.js, length.js and comfort.js hold the pages themselves)
  const good = async k => { const r = await S(`()=>{const v=document.querySelector("#sheet").innerText+document.querySelector("main").innerText,B=[...document.querySelectorAll('[data-a="ridetr"],.lands button')].filter(x=>x.offsetHeight).map(x=>x.getBoundingClientRect());return {bad:/undefined|NaN|\\bnull\\b|\\[object/.test(v),off:B.some(b=>b.right>innerWidth-8||b.left<8),small:B.some(b=>b.height<30)||[...document.querySelectorAll('.btn[data-a="ridetr"]')].some(x=>x.offsetHeight&&x.offsetHeight<44),wide:document.documentElement.scrollWidth>innerWidth+1}}`); ok(!r.bad && !r.off && !r.small && !r.wide, `${W} ${k}: ${JSON.stringify(r)}`); };
  await T.start(raw, 1);
  // ---- a lord in revolt ----
  const id = await S(set("rebel")); await open(id); let t = await T.txt(); const L = await S(`s=>s.realm.hold["${id}"].lord.sex==="f"?"her":"him"`);
  ok(/in revolt against you/.test(t), `${W}: his page doesn't say he's in revolt`); ok(!/sworn to you/i.test(t), `${W}: and says he's sworn to you`); ok((await first()).startsWith(`Ride against ${L}`), `${W}: riding isn't first: ${await first()}`);
  for (const a of ["sendopen", "askward", "arrangeopen", "warden"]) ok(!await has(`#sheet [data-a="${a}"][data-id="${id}"], #sheet [data-a="${a}"][data-lord="${id}"]`), `${W}: a rebel is offered ${a}`);
  await good("rebel's page"); await T.shot("rebel");
  await T.tap('#sheet [data-a="ridetr"]'); t = await T.txt(); ok(/A rebel lord at/.test(t) && /Call your banners/.test(t), `${W}: he isn't picked, or no banners: ${t.slice(0, 200)}`); ok(await has(`#sheet [data-a="go"][data-o="${id}"]`), `${W}: nobody to send`); await good("riding"); await T.shot("riding");
  await T.tap('#sheet [data-a="trban"]'); ok(/Banners called/.test(await T.txt()), `${W}: banners won't come`); await T.tap('#sheet [data-a="close"]'); ok(await S(`(s,V)=>V.sheet==="keep"&&V.keepId==="${id}"`), `${W}: Back isn't his page`);
  await T.tap('#sheet [data-a="keepback"]'); ok(!await S("(s,V)=>V.sheet"), `${W}: Back again isn't out`);
  // Home: his line in view with both buttons
  const row = ".lands .row"; ok(await p.locator(`${row} [data-a="ridetr"][data-id="${id}"]`).isVisible(), `${W}: no button on Home`); ok(await p.locator(`${row} [data-a="sendopen"]`).isVisible(), `${W}: no lord to send beside it`); await p.locator(".lands").first().scrollIntoViewIfNeeded(); await good("home"); await T.shot("home");
  await T.tap(`${row} [data-a="sendopen"]`); ok(await S(`(s,V)=>V.send.target==="trouble:${id}"&&!V.send.lords.includes("${id}")`), `${W}: sent against the wrong one, or he's sent against himself`); await T.tap('#sheet [data-a="close"]');
  await T.tap(`${row} [data-a="ridetr"]`); ok(/A rebel lord at/.test(await T.txt()), `${W}: Home's button`); await T.tap('#sheet [data-a="close"]'); ok(!await S("(s,V)=>V.sheet"), `${W}: Back isn't Home`);
  // at Court
  await S(`(s,V,B,C,U)=>{V.tab="court";V.sec={court:"lords"};U.render();document.querySelectorAll("details").forEach(d=>d.open=true)}`); await T.wait(); ok(await has(`main [data-a="ridetr"][data-id="${id}"]`), `${W}: not on his card at Court`); ok(!await has(`main [data-a="sendopen"][data-lord="${id}"]`), `${W}: Court sends a rebel out`);
  // the rules agree with the page
  ok(await S(`(s,V,B)=>!B.makeWarden(s,"${id}")&&/revolt/.test(B.canAskWard(s,"${id}"))&&/revolt/.test(B.sendCampaign(s,{lord:"${id}",target:{kind:"trouble",id:"${id}"},orders:"careful"}))&&!s.realm.campaigns.length`), `${W}: the rules still treat him as yours`);
  ok(await S(`(s,V,B)=>{B.autoSend(s,{kind:"trouble",id:"${id}"});return !s.realm.campaigns.some(c=>c.lord==="${id}")}`), `${W}: standing orders send him against himself`);
  // it really is a battle against him, with the banners
  await S(set("rebel")); await open(id); await T.tap('#sheet [data-a="ridetr"]'); await T.tap('#sheet [data-a="trban"]'); await T.tap(`#sheet [data-a="go"][data-o="${id}"]`); await T.wait(300); ok(await S(`s=>!!s.battle&&s.battle.war&&s.battle.war.id==="${id}"&&s.battle.war.kind==="trouble"`) || await S("(s,V)=>!!V.battle||!!s.pending"), `${W}: no battle`);

  // ---- when you can't ---- (the button stays, and says why)
  await T.start(raw, 1); await S(set("rebel", `s.siege={target:Object.keys(R.hold).find(x=>R.hold[x].liege!=="you"),seasons:0,gar:100,men:100,levies:[],lost:0}`)); await open(id);
  ok(await p.locator('#sheet [data-a="ridetr"]').isDisabled() && /Your army is at the siege of/.test(await p.locator('#sheet [data-a="ridetr"]').innerText()), `${W}: at a siege: no reason`); await T.shot("cant"); await S(sheet()); ok(/Your army is at the siege of/.test(await p.locator(".lands").first().innerText()) && await p.locator(`${row} [data-a="ridetr"]`).isDisabled(), `${W}: Home doesn't say why`); await good("home, can't"); await T.shot("cant-home");

  // ---- bandits, at a lord's keep and at your own; and several at once ----
  await T.start(raw, 1); await S(set("bandits")); await open(id); ok((await first()).startsWith("Ride against them"), `${W}: bandits: ${await first()}`); ok(/sworn to you/.test(await T.txt()), `${W}: he's still sworn to you`); ok(await has(`#sheet [data-a="sendopen"][data-lord="${id}"]`), `${W}: and can still be sent`); await T.shot("bandits");
  await S(set("bandits", `for(const x of L.slice(1)) R.hold[x].trouble={kind:"raiders",men:200,since:s.turn}; R.hold[L[2]].trouble.kind="rebel"; const o=B.direct(s)[0]; if(o) R.hold[o].trouble={kind:"bandits",men:900,since:s.turn}`)); await T.wait();
  ok(/revolt/.test(await p.locator(".lands > p").first().innerText()), `${W}: the lord in revolt isn't the one in view`); await S(`()=>document.querySelectorAll(".lands details").forEach(d=>d.open=true)`); const N = await S("(s,V,B)=>B.troubles(s).length"); ok(await has('.lands [data-a="ridetr"]') === N, `${W}: ${N} in trouble, ${await has('.lands [data-a="ridetr"]')} buttons`); await good("home, several"); await p.locator(".lands").first().scrollIntoViewIfNeeded(); await T.shot("several");
  const own = await S("(s,V,B)=>B.direct(s).find(x=>s.realm.hold[x].trouble)||''"); if (own) { await open(own); ok((await first()).startsWith("Ride against them"), `${W}: your own keep`); await T.tap('#sheet [data-a="ridetr"]'); ok(new RegExp("Bandits at").test(await T.txt()), `${W}: the wrong one picked`); }
});
