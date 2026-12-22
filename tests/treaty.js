// Run with node tests/treaty.js [existing screenshot directory]. Fresh loopback profile.
const fs=require('node:fs'), path=require('node:path'), http=require('node:http'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,".."), pw=require(require.resolve('playwright',{paths:[root,__dirname]}));
const srv=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'), p=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end()}
 res.setHeader("Content-Type",({'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(p)]||'application/octet-stream');
 fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await pw.chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  page.on("dialog",d=>d.accept());
  page.setDefaultNavigationTimeout(60000);
  await page.goto('http://127.0.0.1:'+srv.address().port+'/');
  await page.locator('[data-a=new]').first().tap();
  await page.locator('[data-a=pickbg][data-id=sellchild]').first().tap();
  await page.locator('[data-a=begin]').first().tap();
  await page.waitForFunction(()=>window.__BL_UI?.S?.hero);
  const info=await page.evaluate(()=>{
    const {S:s,V,render}=window.__BL_UI;
    s.pending=null;s.flow="act";s.queue=[];s.gold=9000;s.title=4;
    const house="aurel";
    s.realm.houses[house].war=1;
    const spouse=s.intr.spouse={name:"An Extremely Long Name",bond:97,house,sex:"f",traits:[]};
    BL.takeCaptive(s,{kind:"spouse",house});
    BL.addPrisoner(s,{name:"Ser Red",house,val:9000});
    BL.exchangeCaptive(s,spouse.held,s.court.prisoners.at(-1).id);
    s.dyn.kids=Array.from({length:9},(_,i)=>({alive:1,id:40+i,name:i?"Daughter"+i:"Heir",born:s.turn-4*(20-i),sex:"f"}));
    s.dyn.heir=40;
    BL.takeCaptive(s,{kind:"kid",id:42,house});
    BL.addPrisoner(s,{name:"Ser Green",house,val:100});
    const offer=BL.whitePeace(s,house);
    V.sheet=null;V.tab="home";render();
    return {keep:BLC.HOLDINGS[offer.a.at].name.replace(/^the /,"The "),balance:s.gold-offer.cost};
  });
  await page.locator('[data-a=peace]').first().tap();
  const sheet=page.locator('#sheet'), white=sheet.locator('[data-k=white]');
  for(const name of ["Daughter2","Ser Green","Ser Red",info.keep])assert((await white.innerText()).includes(name),name);
  assert(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  const summary=sheet.locator("summary").filter({hasText:"A marriage"});
  await summary.tap();
  assert(await sheet.locator('[data-k=wed]').first().isVisible());
  await summary.tap();
  for(const [width,height] of [[360,740],[375,667],[390,844]]){
    await page.setViewportSize({width,height});
    assert(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    if(process.argv[2])await page.screenshot({path:path.join(process.argv[2],width+"-peace.png")});
  }
  await page.setViewportSize({width:360,height:740});
  await white.tap();
  assert.deepEqual(await page.evaluate(()=>{
    const s=__BL_UI.S;
    return [s.gold,s.realm.houses.aurel.war,s.held.length,s.court.prisoners.length];
  }),[info.balance,0,0,0]);
  assert.deepEqual(errors,[]);
  console.log("Treaty passed at 360, 375 and 390, accepted by touch at 360");
 }finally{if(browser)await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
