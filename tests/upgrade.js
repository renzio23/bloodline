// A phone on the live version takes this update: the save survives, the old cache goes, it opens offline.
// Run: git archive <live commit> | tar -x -C DIR, then node tests/upgrade.js DIR
const fs=require('node:fs'), path=require('node:path'), http=require('node:http'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,".."), pw=require(require.resolve('playwright',{paths:[root,__dirname]}));
assert(process.argv[2],"give the folder holding the live version");
let from=path.resolve(process.argv[2]);
const ver=d=>/VERSION = "([^"]+)"/.exec(fs.readFileSync(path.join(d,"sw.js"),"utf8"))[1], was=ver(from), now=ver(root);
const srv=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'), p=path.resolve(from,'.'+(url.pathname==='/'?'/index.html':url.pathname));
 if(!p.startsWith(from+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end()}
 res.setHeader("Cache-Control","no-cache");
 res.setHeader("Content-Type",({'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(p)]||'application/octet-stream');
 fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(0,'localhost',r)); let browser;
 try{
  browser=await pw.chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}), page=await ctx.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message)); page.on("dialog",d=>d.accept()); page.setDefaultTimeout(8000);
  const url='http://localhost:'+srv.address().port+'/', caches_=()=>page.evaluate(()=>caches.keys()), until=async(f,a)=>{for(let i=0;i<60;i++){if(await page.evaluate(f,a))return;await page.waitForTimeout(250)}throw new Error('waited too long: '+JSON.stringify(await caches_()))};
  await page.goto(url);
  await until(async v=>(await caches.keys()).includes(v)&&!!navigator.serviceWorker.controller&&(await (await caches.open(v)).keys()).length>40,was);
  await page.locator('[data-a=new]').first().tap(); await page.locator('[data-a=pickbg][data-id=sellchild]').first().tap(); await page.locator('[data-a=begin]').first().tap();
  await page.waitForFunction(()=>window.__BL_UI?.S?.hero);
  const saved=()=>page.evaluate(()=>new Promise(r=>{const o=indexedDB.open("bloodline",1);o.onsuccess=()=>{const q=o.result.transaction("saves").objectStore("saves").get("auto");q.onsuccess=()=>{r(JSON.stringify(q.result)||"");o.result.close()};q.onerror=()=>r("")};o.onerror=()=>r("")})), who=await page.evaluate(()=>({n:__BL_UI.S.hero.name,t:__BL_UI.S.turn,g:__BL_UI.S.gold}));
  await page.evaluate(()=>__BL_UI.render()); let kept=""; for(let i=0;i<20&&!kept.includes(who.n);i++){await page.waitForTimeout(250);kept=await saved()} assert(kept.includes(who.n),"the life was not saved");
  from=root;   // the update goes out
  await page.reload(); await page.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r&&r.update()));
  await until(async v=>{const k=await caches.keys();return k.length===1&&k[0]===v},now);
  await page.reload(); await page.waitForFunction(()=>window.BL);
  const enter=async()=>{ if(!await page.evaluate(()=>!!__BL_UI.S?.hero)) await page.locator('[data-a=continue]').first().tap(); await page.waitForFunction(()=>window.__BL_UI?.S?.hero);
    assert.deepEqual(await page.evaluate(()=>({n:__BL_UI.S.hero.name,t:__BL_UI.S.turn,g:__BL_UI.S.gold})),who); };
  assert.equal("bl-"+await page.evaluate(()=>BL.VERSION),now); await enter();
  assert.deepEqual(await caches_(),[now]);
  srv.closeAllConnections(); await new Promise(r=>srv.close(r)); await ctx.setOffline(true);
  await page.reload(); await page.waitForFunction(()=>window.BL); assert.equal("bl-"+await page.evaluate(()=>BL.VERSION),now); await enter();
  assert.deepEqual(errors,[]);
  console.log(`Upgrade ${was} to ${now}: save kept, old cache gone, opens offline`);
 }finally{if(browser)await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
