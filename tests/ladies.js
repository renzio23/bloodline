// v7.10.0 rule test (Renzio: "the audience page calls ladies \"he\""): every lord, captain, councillor and prisoner is made a woman called Xena, every scene is opened and every
// answer given, and no sentence about her may say he, his or him.   node tests/ladies.js   (ROOT=dir, SAVES=a,b)
const fs=require("fs"),zlib=require("zlib"),R=process.env.ROOT||__dirname+"/..",B=require(R+"/engine.js"),X=B._,C=X.C,E=globalThis.BLE;const D=__dirname+"/../saves/", OKAY=/^pact_price/;   // ("Give him Xena": him is somebody else)
let bad=0;
const cp=s=>JSON.parse(JSON.stringify(s));let n=0;const seen={};
const out=(id,t)=>{ t=String(t||"").replace(/<[^>]+>/g," "); const S=t.split(/(?<=[.!?]["”]?)\s+|\n+/); S.forEach((x,i)=>{ if(/Xena/.test(x)&&/\b(he|his|him|himself|he's|he'll|he'd)\b/i.test(x)&&!/\b(King|Pale Envoy)\b/.test(x)||/^(He|His)\b/.test(x)&&i&&/Xena/.test(S[i-1])&&!/\b(he|his|him|man|son|boy|King|brother|husband|father|steward|clerk|knight|rider|priest)\b/i.test(S[i-1])){ const k=id+"|"+x.replace(/Xena \w+/g,"X").replace(/[\d,]+/g,"#"); if(!seen[k]&&!OKAY.test(id)){seen[k]=1;bad++;console.log(id+": "+(/^(He|His)\b/.test(x)?S[i-1]+" ":"")+x.slice(0,260));} } }); };
function xena(s){ let c=0; const f=p=>{ if(p&&typeof p==="object"&&p.name&&("sex" in p)){ p.sex="f"; p.name="Xena "+("Abcdefghijklmnopqrstuvwxyz"[c%26].toUpperCase())+"ov"+(c++).toString(36).replace(/\d/g,d=>"abcdefghij"[d]); } };
 for(const id in s.realm.hold) f(s.realm.hold[id].lord); for(const co of s.companies){ if(co.captain){co.captain.sex="f";f(co.captain);} (co.lts||[]).forEach(f);} if(s.court){ s.court.wall.forEach(f); Object.values(s.court.seats).forEach(f); s.court.prisoners.forEach(f);} for(const l of s.legends&&s.legends.list||[]) f(l); return s; }
const files=(process.env.SAVES||"v3.2.9-lord-2,v1.8.2-21").split(",");
for(const f of files){ const p=D+f+".json.gz"; if(!fs.existsSync(p)){console.log("no",f);continue;} let s0=xena(B.load(zlib.gunzipSync(fs.readFileSync(p)).toString())); s0.gold=50000; const J=JSON.stringify(s0);
 for(const e of E){ if(/^(tbc|x_)/.test(e.id)) continue; let s=JSON.parse(J); s.pending=null;s.stack=[];s.queue=[];s.report=[]; try{ if(e.when&&!e.when(s,X.H)) continue; X.openEvent(s,e.id); }catch(er){continue;} if(!s.pending||s.pending.id!==e.id) continue; n++; out(e.id,s.pending.text); (s.pending.choices||[]).forEach((c,i)=>{ out(e.id,c.t+". "+(c.hint||"")); const t=JSON.parse(J); t.pending=null;t.stack=[];t.queue=[];t.report=[]; try{ X.openEvent(t,e.id); B.choose(t,t.pending.choices[i].i); out(e.id+"#"+i,t.pending&&t.pending.result); (t.report||[]).forEach(r=>out(e.id+"#"+i,typeof r==="string"?r:r.t)); }catch(er){} }); }
 // seasons
 for(let k=0;k<3;k++){ const s=JSON.parse(J); s.pending=null;s.queue=[];s.stack=[];s.rng=(s.rng||1)+k*991; for(let q=0;q<14;q++){ try{ B.realmSeason(s); (s.report||[]).forEach(r=>out("season",typeof r==="string"?r:r.t)); s.report=[]; s.turn++; s.season=s.turn%4; }catch(er){ break; } } (s.chronicle||[]).slice(-40).forEach(c=>out("chron",c.t)); }
 // turning lords
 for(const how of ["promise","bribe","threat"]) for(const id of B.schemeTargets(s0).slice(0,6)) for(let k=0;k<4;k++){ const s=JSON.parse(J); s.report=[];s.rng=(s.rng||1)+k*77; s.hero.mana=99; X.ACT.scheme(s,{id,how,mind:1}); s.report.forEach(r=>out("scheme",typeof r==="string"?r:r.t)); }
 for(const t of B.mindTargets?B.mindTargets(s0):[]) for(let p=0;p<4;p++) for(let k=0;k<3;k++){ const s=JSON.parse(J); s.hero.mana=999; s.rng=(s.rng||1)+k*77; try{ out("mind",B.useMind(s,t.key||t.k,p)); }catch(e){} }
 for(const type in C.MISSIONS) for(const t of B.missionTargets(s0,type).slice(0,8)){ out("target "+type,t.name); }
}
console.log(`ladies: ${n} scenes read, ${bad} wrong`); process.exit(bad?1:0);
