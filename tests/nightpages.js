// v9.1.0, phone test: the realm at night: no lights, one, six; every kind of light and its page; one ride all the way home. SIZE=375x667,390x844  node tests/nightpages.js [shots]
require("./pagekit.js")("nightpages", "390x844,375x667", async T => { const { p, S, ok, W, load } = T, raw = load("v3.2.9-lord-2"), young = load("v1.5.0-0");
  const LIT = `B.nightLook(s,1); for(let i=0;i<8&&B.nightLights(s).length<6;i++){ s.turn++; B.nightLook(s); }`;
  const open = async (r, set, t, o) => { await T.start(r, 1); await S(`(s,V,B,C,U)=>{ ${T.DARK} ${set}; V.lightId=null; V.sheet="night"; U.render(); }`); await T.wait(200); await T.good(t, o); await T.shot(t.replace(/ /g, "-")); };
  await open(raw, `s.nm={L:[],n:0,mem:[],roads:[],done:{},st:{}}`, "no lights", { words: 40, h: 1 });
  await open(raw, `s.nm=null; B.nightLook(s,1); s.nm.L=s.nm.L.slice(0,1)`, "one light", { words: 40, h: 1 });
  await open(raw, LIT + `; B.nightTellers=()=>[["spy","Maud Ferrers"],["friend","Lord Ingram Ivers"],["dead","one of your dead"],["tree",""]]; for(let i=0;i<9&&B.nightLights(s).length<6;i++){ s.turn++; B.nightLook(s); }`, "many lights", { words: 40, h: 1 });
  const L = await S("(s,V,B)=>B.nightLights(s).map(l=>l.id)"); ok(L.length >= 5, `${W}: only ${L.length} lights`);
  ok(await p.evaluate(() => { const R = [...document.querySelectorAll(".nlight")].map(b => b.getBoundingClientRect()); return R.every((a, i) => a.width >= 44 && a.left >= 0 && a.right <= innerWidth && R.every((b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y) >= 40)); }), `${W}: lights on top of each other`);
  for (const id of L) { await T.tap(`.nlight[data-id="${id}"]`); const k = await S(`(s,V,B)=>{const p=B.nightPage(s,${id});return p.l.k}`); await T.good("light " + k, { words: 110, h: 1.02 }); await T.shot("light-" + k); await S("(s,V,B,C,U)=>{V.lightId=null;U.render()}"); await T.wait(); }
  // every kind there is, told by somebody with a 32-letter name, one at a time: on the smallest phone that may scroll a finger's width
  await open(raw, `const G=window.BLG; s.nm=null; B.nightLook(s,1); s.nm.L=[]; const F=B.nightFinds(s); const K={}; for(const c of F) if(!K[c.k]){ K[c.k]=1; s.nm.L.push({id:++s.nm.n,on:s.turn,by:["friend","Lord Bartholomew Hightower-Vane"],g:1234,...c}); }`, "every kind", { words: 40, h: 1 });
  for (const [id, k] of await S("(s,V,B)=>B.nightLights(s).map(l=>[l.id,l.k])")) { await S(`(s,V,B,C,U)=>{V.lightId=${id};U.render()}`); await T.wait(); await T.good("page " + k, { words: 110, h: 1.15 }); }
  // a sellsword on their first night
  await T.start(young, 1); await S("(s,V,B,C,U)=>{ s.nm=null; s.hero.age=20; s.pending=null; s.queue=[]; s.stack=[]; s.flow='act'; s.act={}; B.nightLook(s,1); V.sheet=null; U.render(); }"); await T.wait();
  // and one all the way: ride, answer whatever comes, home again
  const q = await S("(s,V,B)=>{const l=B.nightLights(s).find(l=>!/lair|far/.test(l.k));return l&&l.id}"); if (q) { await S(`(s,V,B,C,U)=>{V.sheet="night";V.lightId=${q};U.render()}`); await T.wait(); await T.tap('#sheet [data-a="nightride"]'); await T.good("the ride", { words: 120 }); await T.shot("ride"); }
  await T.scene("nm_in", raw, `B.nightLook(s,1); const l=s.nm.L[0]; Object.assign(l,{k:"gang",key:"gang:x",at:B.start(s).town,n:120,w:"Long Meg Sallow",g:900,vic:[]}); s.nm.now={id:l.id,as:"me",t:s.turn}; B.lightKind; `, { name: "nm_in" });
  await T.scene("ch_gold", raw, `B.nightLook(s,1); s.nm.won={g:18450,k:"corran",w:"Black Corran",vic:[],as:"me",at:B.start(s).forest,n:40,x:"There's a hunting horn, too. It's older than hunting horns are."}`, { name: "corran", ans: 1, words: 150 });
  await T.scene("ch_hid", raw, `B.nightLook(s,1); s.nm.hid=[{who:"Long Meg Sallow",sx:"f",g:800,at:B.start(s).forest,t:s.turn,n:30}]`, { ans: 0 });
});
