// v5.1.1 closeout on a phone: blades, gifts, posts and Build. Run: node tests/closeout-phone.js [screenshot directory]
const fs=require('node:fs'), path=require('node:path'), http=require('node:http'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,".."), pw=require(require.resolve('playwright',{paths:[root,__dirname]}));
const srv=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'), p=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end()}
 res.setHeader("Content-Type",({'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(p)]||'application/octet-stream');
 fs.createReadStream(p).pipe(res);
});
const SIZES=[[360,740],[375,667],[390,844]];
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await pw.chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true}), errors=[];
  page.on('pageerror',e=>errors.push(e.message)); page.on("dialog",d=>d.accept());
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  page.setDefaultTimeout(6000);
  await page.goto('http://127.0.0.1:'+srv.address().port+'/');
  await page.locator('[data-a=new]').first().tap();
  await page.locator('[data-a=pickbg][data-id=sellchild]').first().tap();
  await page.locator('[data-a=begin]').first().tap();
  await page.waitForFunction(()=>window.__BL_UI?.S?.hero);
  const sheet=page.locator('#sheet');
  const fits=async(name)=>{ for(const [width,height] of SIZES){ await page.setViewportSize({width,height});
    assert(await page.evaluate(()=>{const e=document.querySelector('#sheet'),b=e.hidden?document.documentElement:e;return b.scrollWidth<=b.clientWidth+1}),name+" too wide at "+width);
    const small=await sheet.evaluate(e=>[...e.querySelectorAll(".btn:not([disabled]),.popback")].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<43.5).map(b=>b.textContent.trim().slice(0,30)));
    assert(!small.filter(t=>t&&!/^[i?]$/.test(t)).length||name==="Hero",name+" small targets: "+small+" ");
    if(process.argv[2]){await page.waitForTimeout(350);await page.screenshot({path:path.join(process.argv[2],`${width}-${name.toLowerCase().replace(/ /g,"-")}.png`)});} }
    await page.setViewportSize({width:360,height:740}); };
  const open=(v)=>page.evaluate(v=>{const {V,render}=__BL_UI;Object.assign(V,{sheet:null,pid:null},v);render();},v);
  const state=()=>page.evaluate(()=>BL.serialize(__BL_UI.S));

  /* Blades: both ways to carry one say what changes, and looking never equips. */
  const two=await page.evaluate(()=>{ const {S:s}=__BL_UI; s.pending=null;s.flow="act";s.queue=[];s.gold=9000;s.title=4;s.hero.stats&&(s.hero.shield=1);s.hero.useShield=true;s.hero.blade=null;
    const all=Object.keys(s.crown.blades), was=b=>{const c={...s,hero:{...s.hero,blade:b}};return BL.twoHanded(c)};
    const big=all.find(was), one=all.find(b=>!was(b)); for(const b of [big,one].filter(Boolean))s.crown.blades[b].at="you"; s.hero.blade=one||null; return {big,one}; });
  assert(two.big&&two.one,"needs a one-handed and a two-handed blade");
  await open({tab:"hero",sheet:"blade",bladeId:two.one});
  assert.equal(await sheet.locator('[data-a=wield]').count(),0,"the blade in hand offers no Carry");
  const still=await state();
  await open({tab:"hero",sheet:"blade",bladeId:two.big});
  assert.match(await sheet.locator('[data-compare]').innerText(),/→ Two hands/);
  await fits("Blade");
  assert.equal(await state(),still,"looking at a blade changed the game");
  assert.equal(await page.evaluate(()=>__BL_UI.S.hero.blade),two.one);
  const claim=await sheet.locator('[data-compare]').innerText();
  await sheet.locator('[data-a=wield]').tap();
  const now=await page.evaluate(()=>{const s=__BL_UI.S;return {b:s.hero.blade,two:BL.twoHanded(s),shield:BL.shieldOn(s),k:BL.wkind(s)}});
  assert.deepEqual([now.b,now.two,now.shield],[two.big,true,false]);
  assert(claim.includes(await page.evaluate(k=>BLC.STAR_TECH[k]?.name||BLC.TECH[k].name,now.k)),"the named move is the one you get");
  await open({tab:"hero",sheet:"blade",bladeId:two.one});
  assert.match(await sheet.locator('[data-compare]').innerText(),/Two hands → /);
  await sheet.locator('[data-a=wield]').tap();
  assert.equal(await page.evaluate(()=>__BL_UI.S.hero.blade),two.one);

  /* Gifts: an unknown temper stays unknown, whatever it is; caps hold; people away can't be reached. */
  await page.evaluate(()=>{const s=__BL_UI.S;const g=(id,p)=>({id,name:"Ser Guard"+id,sex:"m",sword:2,skill:3,con:"honourable",flaw:"none",conKnown:0,flawKnown:0,bond:50,knows:0,since:0,src:"",battles:0,post:"yard",postSet:1,...p});
    s.court.wall=[g(1,{post:"you"}),g(2,{post:"family"}),g(3,{})];s.court.next=9;s.intr.spouse={name:"Lady Mae",sex:"f",bond:97,traits:[],house:null};});
  const seen=[];
  for(const con of ["honourable","ruthless","pragmatic"])for(const flaw of ["none","greedy"]){
    await page.evaluate(([con,flaw])=>{Object.assign(__BL_UI.S.court.wall[0],{con,flaw})},[con,flaw]);
    await open({tab:"court",sheet:"gift",giftRef:"wall:1"}); seen.push(await sheet.innerText()); }
  assert.equal(new Set(seen).size,1,"the gift page gives a hidden temper away"); assert.match(seen[0],/50 → 56–60/);
  await fits("Gift");
  // captains and councillors have hidden streaks too
  const who=await page.evaluate(()=>{const s=__BL_UI.S;s.court.seats.treasurer={id:5,name:"Ser Purse",sex:"m",skill:5,op:50,traits:[],known:[]};
    const c=s.companies.find(c=>c.captain);if(c)Object.assign(c.captain,{bond:50,traits:["steady"],known:[]});return ["cou:treasurer",c&&"cap:"+c.id].filter(Boolean)});
  for(const ref of who){const texts=[];
    for(const t of ref[2]==="u"?[[],["greedy"],["ambitious"]]:[["steady"],["greedy"],["bold"]]){
      await page.evaluate(([ref,t])=>{const s=__BL_UI.S,H=BL.household(s).find(h=>h.ref===ref);H.p.traits=t},[ref,t]);
      await open({tab:"court",sheet:"gift",giftRef:ref}); texts.push(await sheet.innerText()); }
    assert.equal(new Set(texts).size,1,ref+" gift page gives a hidden trait away"); assert.match(texts[0],/50 → 56–60/);
    await page.evaluate(ref=>{const H=BL.household(__BL_UI.S).find(h=>h.ref===ref);H.p.traits=["greedy"];H.p.known=["greedy"]},ref);
    await open({tab:"court",sheet:"gift",giftRef:ref}); assert.match(await sheet.innerText(),/50 → 60\./); }
  await page.evaluate(()=>{__BL_UI.S.court.wall[0].bond=97});
  await open({tab:"court",sheet:"gift",giftRef:"wall:1"}); assert.match(await sheet.innerText(),/97 → 100\./);
  await open({tab:"court",sheet:"jewels"}); assert(!/→ 10[1-9]/.test(await sheet.innerText())); assert.match(await sheet.innerText(),/97 → 100/); await fits("Jewels");
  await page.evaluate(()=>{__BL_UI.S.court.wall[0].away=7});
  await open({tab:"court",sheet:"gift",giftRef:"wall:1"}); assert.match(await sheet.innerText(),/not here/);
  await page.evaluate(()=>{__BL_UI.S.court.wall[0].away=null});

  /* Posts: moving the only family guard warns first; the screen and the order agree; back and forth costs and gains nothing. */
  await open({tab:"court",sheet:"pillar",pid:2});
  assert.match(await sheet.locator('[data-a=post][data-p=you]').innerText(),/Family unguarded/); await fits("Pillar");
  const bonds=()=>page.evaluate(()=>{const s=__BL_UI.S;return JSON.stringify([s.court.wall.map(w=>w.bond),s.gold,s.renown,s.suspicion])}), kept=await bonds();
  for(const p of ["you","family","yard","family"]){ await sheet.locator(`[data-a=post][data-p=${p}]`).tap(); assert.equal(await page.evaluate(()=>BL.postOf(__BL_UI.S,BL.wallById(__BL_UI.S,2))),p); }
  assert.equal(await bonds(),kept,"switching posts was farmed");
  await page.evaluate(()=>{__BL_UI.S.court.wall[1].away=7}); await open({tab:"court",sheet:"pillar",pid:2});
  assert.equal(await sheet.locator('[data-a=post]').count(),0); assert(await sheet.locator('[data-a=giftopen]').isDisabled());
  await page.evaluate(()=>{__BL_UI.S.court.wall[1].away=null});

  /* Build: empty, busy, full and walled keeps, the seat and another. */
  const [seat,other]=await page.evaluate(()=>{const s=__BL_UI.S,L=Object.keys(s.realm.hold).filter(k=>k!=="kingsreach").slice(0,2);for(const k of L)Object.assign(s.realm.hold[k],{liege:"you",lord:null,build:{},walls:1,scar:.3,pros:70});return [BL.seatOf(s)||L[0],L.find(k=>k!==BL.seatOf(s))]});
  for(const id of new Set([seat,other]))for(const kind of ["empty","busy","full"]){
    const plan=await page.evaluate(([id,kind])=>{const s=__BL_UI.S,r=s.realm.hold[id];s.gold=9000;r.build={};r.walls=kind==="full"?3:1;
      if(kind!=="empty"){let n=0;for(const o of BL.buildOptions(s,id)){if(o.id==="walls"||!o.ok)continue;if(kind==="busy"&&n>=1)break;if(kind==="full"&&BL.slotsUsed(s,id)>=BL.buildLimit(s,id))break;r.build[o.id]=kind==="busy"?{left:3}:1;n++;}}
      return {can:BL.buildOptions(s,id).filter(o=>o.ok).map(o=>o.id),all:BL.buildOptions(s,id).length}},[id,kind]);
    await open({tab:"realm",sheet:"build",buildId:id});
    await sheet.evaluate(e=>e.querySelectorAll("details").forEach(d=>d.open=true)); 
    assert.equal(await sheet.locator('[data-a=build]').count(),plan.all,kind+": every building listed once");
    assert.equal(await sheet.locator('[data-a=build]:not([disabled])').count(),plan.can.length,kind);
    await open({tab:"realm",sheet:"build",buildId:id}); await fits("Build "+kind+(id===seat?" seat":""));
    if(kind==="full")assert.equal(plan.can.length,0);
    if(kind==="empty"){ const b=sheet.locator('[data-a=build]:not([disabled])').first(), k=await b.getAttribute("data-k"), was=await page.evaluate(([id,k])=>[__BL_UI.S.gold,BL.buildCost(__BL_UI.S,id,k)],[id,k]);
      await b.tap(); assert.deepEqual(await page.evaluate(([id,k])=>[__BL_UI.S.gold,!!__BL_UI.S.realm.hold[id].build[k]],[id,k]),[was[0]-was[1],true]); }
  }
  /* Empty stores: repairs are offered with their price, and can't be bought. */
  await page.evaluate(()=>{const s=__BL_UI.S;s.gold=0;s.food=0}); await open({tab:"realm",sheet:"build",buildId:other});
  await sheet.locator("summary").filter({hasText:"Rebuild"}).tap();
  assert.deepEqual(await sheet.locator('[data-a=restore]').evaluateAll(b=>b.map(x=>[x.disabled,/550 gold|160 food/.test(x.textContent)])),[[true,true],[true,true]]);
  assert.deepEqual(errors,[]);
  console.log("Closeout phone checks passed at 360, 375 and 390: blades, gifts, posts, Build and repairs");
 }finally{if(browser)await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
