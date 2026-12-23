(function(G){"use strict";const BLP=G.BLP,K=BLP.K,{cr,mir,mix}=K,PI=Math.PI;const A=BLP.arms={};
const INK='#1d1220';A.INK=INK;
// smooth value along a list of [y,half-width]
const prof=(S)=>y=>{for(let i=1;i<S.length;i++)if(y<=S[i][0]){const a=S[i-1],b=S[i],t=(y-a[0])/(b[0]-a[0]),e=t*t*(3-2*t);return a[1]+(b[1]-a[1])*e}return S[S.length-1][1]};
const side=(f,y0,y1,s,k=1,n=60)=>Array.from({length:n+1},(_,i)=>{const y=y0+(y1-y0)*i/n;return[s*f(y)*k,y]});
const body=(f,y0,y1,k=1,n=60)=>side(f,y0,y1,-1,k,n).concat(side(f,y0,y1,1,k,n).reverse());
A.prof=prof;A.body=body;A.side=side;
const BRONZE={d:'#3d1f1c',s:'#7a4322',m:'#b2702d',l:'#dda04a',h:'#f7dc9c'};
const IRON={d:'#1f1a26',s:'#3a3543',m:'#625d6b',l:'#938d95',h:'#d9d0c6'};
const BLACK={d:'#120e18',s:'#241f2e',m:'#3d374a',l:'#645c74',h:'#a59db3'};
A.M={BRONZE,IRON,BLACK};
// a metal fitting: dark base, a lit side, a hard highlight, a contour
A.metal=(T,P,m,o={})=>{const{dir=.3,hl=[],mid=[],w=5}=o;T.fill(P,m.s);T.within(P,()=>{for(const q of mid)T.tone(cr(q),m.m,{dir,len:16,w:2,d:4});for(const q of hl)T.tone(cr(q),m.l,{dir,len:12,w:1.8,d:4});const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);T.streak([Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],[m.d,m.h,m.m],{dir,n:o.n||40,len:22,w:1.1,a:.28});for(const q of o.spark||[])T.curve(q,o.sw||4,m.h)});T.edge(P,w,INK)};
// the grip: turns of leather or wire
A.grip=(T,f,y0,y1,c,o={})=>{const P=body(f,y0,y1,1,20),n=o.turns||11,st=(y1-y0)/n;T.fill(P,c.s);T.within(P,()=>{for(let i=-1;i<=n;i++){const y=y0+i*st,h=st*.8,sl=o.sl??9;T.tone(cr([[-30,y+sl,1],[4,y+2,1],[8,y+h*.7,1],[-30,y+h+sl*.9,1]]),c.m,{dir:-.25,len:8,w:1.6,d:4});T.curve([[-19,y+sl*.8+h*.25],[-12,y+sl*.55+h*.25],[-4,y+4+h*.2]],h*.26,c.l);T.curve([[-30,y+h+sl],[0,y+h+1],[30,y+h-sl*.7]],3.4,INK);if(c.wire){T.curve([[-30,y+h+sl-2],[-8,y+h+1],[4,y+h-1]],1.8,c.wire)}}T.tone([[f(y0)*.45,y0],[40,y0],[40,y1],[f(y1)*.4,y1]],mix(c.s,INK,.55),{dir:PI/2,len:20,w:2,d:5,a:.8})});T.edge(P,5,INK)};

/* ===== EMBERTIDE: waisted like a flame, dark rippled steel, a thread of ember, bronze ===== */
const EB=prof([[0,37],[60,34],[250,27.5],[470,38],[560,35],[660,22],[742,6],[760,.4]]);A.EB=EB;
A.embertideOutline=()=>body(EB,14,760);
const quill=[[0,-17],[30,-20],[62,-19],[92,-25],[118,-42],[136,-72,1],[139,-46],[131,-24],[122,-13],[142,-21],[160,-37],[174,-60,1],[174,-32],[162,-8],[144,8],[160,8],[175,1],[188,-12,1],[180,16],[158,33],[132,36],[108,33],[118,45],[132,51],[148,52,1],[128,66],[102,62],[82,46],[66,33],[36,26],[0,28]];
// the line each tongue of the flame runs along: [points, width]
const lick=[[[[26,2],[70,0],[106,-16],[128,-44],[136,-70]],9],[[[40,10],[92,8],[134,-2],[160,-24],[173,-56]],8],[[[50,17],[96,22],[140,22],[170,10],[186,-10]],7],[[[60,24],[84,34],[106,48],[128,56],[146,53]],6]];
quill.forEach(p=>{if(p[0]>30)p[0]=30+(p[0]-30)*.72});lick.forEach(([P])=>P.forEach(p=>{if(p[0]>30)p[0]=30+(p[0]-30)*.72}));
const pom=[[0,-262,1],[18,-240],[33,-214],[31,-190],[15,-172],[0,-170]];
const tongue=[[0,18],[17,24],[15,48],[8,66],[6,86],[0,112,1]];
A.embertideHilt=[()=>cr(mir(quill)),()=>cr(mir(pom)),()=>body(prof([[-172,15],[-110,17],[-60,18],[-18,14]]),-172,-16,1,20)];
A.embertide=(T,o={})=>{const age=o.age||'new',old=age==='service',B=A.embertideOutline(),x=T.x,BRZ=old?{d:'#2b1518',s:'#66361f',m:'#a8652b',l:'#e4ad4c',h:'#fff2bd'}:BRONZE;
 const st={d:'#191520',s:'#2b2634',m:'#474354',l:'#716c7e',h:'#b9b0b4',e:'#f6e8cf'};
 T.fill(B,st.s);
 T.within(B,()=>{
  T.tone(side(EB,0,760,-1).concat([[0,760],[0,0]]),st.m,{dir:PI/2,len:46,w:2.2,d:5});
  T.streak([-42,0,42,760],[st.d,st.l,st.s,'#5b4b62'],{n:420,len:90,w:1.5,a:.3,j:.03});
  // hard reflections, cut across the flats
  for(const[y,h,s,a]of[[118,46,-1,1],[196,22,-1,.9],[330,86,-1,1],[455,30,-1,.8],[540,70,-1,1],[84,40,1,.55],[262,54,1,.6],[420,96,1,.6],[600,36,1,.5]]){const w=EB(y);T.tone(s<0?[[-w,y+16],[-3,y-6],[-3,y+h-10],[-w,y+h+18]]:[[3,y],[w,y-20],[w,y+h-24],[3,y+h]],s<0?st.l:st.m,{dir:PI/2,len:52,w:2.2,d:3.2,a})}
  // the ripples: long nested waves of folded steel
  for(let k=0;k<15;k++){const u=-.86+k*.123,ph=k*.55,dk=k%2;let y=20+T.rr(0,30);while(y<735){const L=T.rr(70,190),P=[];for(let v=y;v<Math.min(y+L,742);v+=7){const w=EB(v);P.push([u*w+Math.sin(v/27+ph)*4.4*(w/36)+Math.sin(v/12.5+ph*2)*1.9,v])}if(P.length>3)T.ink(P,dk?2.6:1.9,dk?st.d:(u<0?'#9d97a6':'#696377'),{al:dk?.75:.62,jit:.4});y+=L+T.rr(4,22)}}
  // the fuller, with the ember lying in it
  T.tone([[-7,18],[7,18],[5,430],[0,470],[-5,430]],st.d,{dir:PI/2,len:30,w:1.8,d:4});
  T.curve([[-6,60],[-5,240],[-3,440]],1.6,st.l,{al:.7});
  const em=['#8e1f1c','#c23a20','#ee7a35'];
  T.keep=1;T.ink(Array.from({length:52},(_,i)=>[Math.sin(i/3.1)*1.7,96+i*6.6]),5.4,em[0],{a1:0});
  T.ink(Array.from({length:34},(_,i)=>[Math.sin(i/3.1)*1.7,100+i*6.6]),3,em[1],{a1:0});
  T.ink(Array.from({length:14},(_,i)=>[Math.sin(i/3.1)*1.7,104+i*6.6]),1.7,em[2],{a1:0});
  for(const[u,y,l]of[[-.42,120,120],[.4,140,96],[-.62,176,90],[.6,214,70]]){const P=[];for(let v=y;v<y+l;v+=7)P.push([u*EB(v)+Math.sin(v/27+u*4)*3.6,v]);T.ink(P,2,em[1],{al:.8,a0:.05})}
  T.keep=0;
  // edges honed bright
  T.tone(side(EB,20,758,-1).concat(side(EB,20,748,-1).map(p=>[Math.min(p[0]+5.5,0),p[1]]).reverse()),st.e,{dir:PI/2,len:16,w:1.2,d:7});
  T.tone(side(EB,20,758,1).concat(side(EB,20,740,1).map(p=>[Math.max(p[0]-4,0),p[1]]).reverse()),'#b99f94',{dir:PI/2,len:18,w:1.1,d:7});
  for(const y of[170,410,585])T.curve([[-EB(y)+2,y],[-EB(y+30)+2.5,y+30],[-EB(y+64)+2,y+64]],4.6,'#fffaf0');
  T.fill([[-60,0],[60,0],[60,34],[22,44],[0,40],[-26,48],[-60,40]],'rgba(20,12,24,.55)');
 });
 T.edge(B,5.5,INK);
 // tongue of bronze down the blade
 const m=BRZ;A.metal(T,cr(mir(tongue)),m,{dir:PI/2,hl:[[[-16,22],[-3,22],[-3,64],[-9,56]]],spark:[[[-9,26],[-8,44],[-4,62]]],sw:3,w:4});
 // grip
 const g=prof([[-172,15],[-110,17.5],[-60,18],[-18,14]]);
 A.grip(T,g,-176,-14,old?{s:'#33201f',m:'#5e3a2a',l:'#97633f',wire:'#e5b55c'}:{s:'#40141c',m:'#76232b',l:'#ad4438',wire:'#d99a45'},{turns:old?9:12});
 for(const y of[-172,-22]){A.metal(T,cr([[-20,y-5,1],[20,y-5,1],[22,y+5,1],[-22,y+5,1]]),m,{dir:0,hl:[[[-18,y-5],[0,y-5],[0,y+4],[-18,y+4]]],w:3.5,n:8})}
 if(old){A.metal(T,cr([[-22,-104,1],[22,-104,1],[22,-86,1],[-22,-86,1]]),m,{dir:0,hl:[[[-19,-103],[2,-103],[0,-88],[-19,-88]]],w:3.5,n:12,spark:[[[-16,-99],[-6,-100],[2,-99]]]});for(let i=0;i<3;i++)T.curve([[-12+i*9,-99],[-9+i*9,-94],[-12+i*9,-90]],2,m.d)}
 // quillons
 const Q=cr(mir(quill));
 A.metal(T,Q,m,{dir:.15,w:5.5,n:110,mid:[[[-192,-80],[192,-80],[192,-14],[150,10],[100,10],[50,2],[0,2],[-50,6],[-100,14],[-150,14],[-192,0]]]});
 T.within(Q,()=>{for(const s of[-1,1]){const lit=s<0;lick.forEach(([P,w],i)=>{const q=P.map(p=>[s*p[0],p[1]]);T.curve(q.map(p=>[p[0],p[1]+w*.75]),w*.9,m.d,{a0:.1,a1:.05,al:.85});T.curve(q,w*(lit?1:.72),m.l,{a0:.05,a1:.05});T.curve(q.slice(1).map(p=>[p[0]-s*1.5,p[1]-2]),lit?3.4:2,m.h,{a0:.05,a1:.05})});if(old)for(let k=0;k<5;k++)T.curve([[s*(30+k*11),-13-k*.6],[s*(35+k*11),-7-k*.8],[s*(32+k*11),0-k]],2.4,m.d)}T.curve([[-24,-13],[0,-15],[24,-13]],3,m.h)});
 // the ember stone in the guard and the drop of the pommel
 const stone=(cx,cy,r)=>{const S=cr([[cx-r*.8,cy],[cx,cy-r*1.2],[cx+r*.8,cy],[cx,cy+r*1.2]]);T.fill(cr([[cx-r*1.15,cy],[cx,cy-r*1.6],[cx+r*1.15,cy],[cx,cy+r*1.6]]),m.d);T.keep=1;T.fill(S,'#5c1016');T.within(S,()=>{T.tone([[cx-r,cy-r*1.2],[cx+r*.1,cy-r*1.2],[cx-r*.2,cy+r*1.2],[cx-r,cy+r]],'#a4231d',{len:8,w:1.4,d:3});T.curve([[cx-r*.5,cy-r*.5],[cx-r*.15,cy-r*.75]],r*.34,'#ffcf9a');T.curve([[cx+r*.1,cy+r*.8],[cx+r*.5,cy+r*.2]],r*.25,'#e2602c')});T.keep=0;T.edge(S,2.5,INK)};
 stone(0,3,11);
 const D=cr(mir(pom));A.metal(T,D,m,{dir:PI/2,w:6,n:50,mid:[[[-34,-214],[-16,-246],[2,-262],[10,-230],[8,-180],[-16,-172],[-32,-188]]],hl:[[[-31,-212],[-16,-240],[-4,-252],[-10,-222],[-16,-184],[-28,-190]]],spark:[[[-24,-222],[-14,-240],[-5,-251]],[[-26,-206],[-24,-192],[-16,-182]]],sw:4});
 stone(0,-208,12);
};
A.embertideScabbard=(T,o={})=>{const age=o.age||'new',old=age==='service',poor=o.poor,f=y=>EB(y)+8,L=prof([[0,41],[270,32.5],[490,42],[640,31],[752,12],[772,6]]);const P=body(L,0,772);const c=old?{s:'#2a171b',m:'#4a2624',l:'#7d4630'}:{s:'#3a1119',m:'#661a25',l:'#9a3532'};
 T.fill(P,c.s);T.within(P,()=>{T.tone([[-60,0],[-6,0],[-10,300],[-4,520],[-8,772],[-60,772]],c.m,{dir:PI/2,len:60,w:2.6,d:4});T.tone([[-36,30],[-22,30],[-20,280],[-26,300],[-31,260]],c.l,{dir:PI/2,len:70,w:2.2,d:4});T.tone([[-38,430],[-24,420],[-20,560],[-28,590]],c.l,{dir:PI/2,len:70,w:2.2,d:4});T.streak([-46,0,46,772],[c.l,INK,c.m],{n:330,len:70,w:1.4,a:.3,j:.05});
  for(let i=0;i<9;i++){const y=292+i*22;T.curve([[-40,y+8],[0,y],[40,y-9]],3,INK,{al:.55});T.curve([[-36,y+11],[-6,y+4]],1.5,c.l,{al:.7})}
  if(old)for(let i=0;i<26;i++){const y=T.rr(90,700),q=T.rr(-34,26);T.curve([[q,y],[q+T.rr(2,7),y+T.rr(5,20)]],T.rr(1,2.4),i%3?c.l:INK,{al:.55})}});T.edge(P,6,INK);const m=BRONZE;
 const band=(y,h,w,sp)=>A.metal(T,cr([[-w,y,1],[w,y,1],[w-1,y+h,1],[-w+1,y+h,1]]),m,{dir:0,w:4,n:22,mid:[[[-w,y],[w*.3,y],[w*.2,y+h],[-w,y+h]]],hl:[[[-w*.85,y+2],[-w*.35,y+2],[-w*.4,y+h-2],[-w*.85,y+h-2]]],spark:sp?[[[-w*.7,y+h*.3],[-w*.45,y+h*.3]]]:[]});
 // throat with its flame, two hangers, and the chape
 A.metal(T,cr([[-49,-8,1],[49,-8,1],[47,34],[30,52],[18,46],[0,96,1],[-18,46],[-30,52],[-47,34]]),m,{dir:PI/2,n:60,mid:[[[-49,-8],[10,-8],[4,60],[-20,46],[-46,40]]],hl:[[[-44,-4],[-24,-4],[-28,34],[-42,30]]],spark:[[[-38,2],[-37,22]]]});T.curve([[-24,8],[0,40],[24,8]],3,m.d);T.curve([[-10,6],[0,22],[10,6]],2.4,m.d);
 if(poor){for(const y of[168,268,560])for(let i=0;i<5;i++)T.curve([[-40,y+i*5.4+3],[0,y+i*5.4],[40,y+i*5.4-3]],4.6,i%2?'#8f7a55':'#cbb487',{a0:1,a1:1});T.curve([[30,180],[52,214],[44,250],[58,290]],4,'#cbb487');T.tone(cr([[-24,376],[14,366],[20,430],[-20,440]]),'#6d5238',{dir:PI/2,len:10,w:1.8});for(let i=0;i<6;i++){T.curve([[-28,384+i*10],[-16,382+i*10]],2.4,'#d9c6a0');T.curve([[10,378+i*10],[22,376+i*10]],2.4,'#d9c6a0')}}else{band(168,18,39,1);band(270,16,36.5,1)}
 if(old&&!poor){band(600,15,39,1);band(560,13,43,1)}
 A.metal(T,cr([[0,796,1],[14,776],[24,724],[34,664],[22,676],[12,640],[0,668,1],[-12,640],[-22,676],[-34,664],[-24,724],[-14,776]]),m,{dir:PI/2,n:50,mid:[[[-34,664],[-8,650],[2,700],[0,790],[-20,760]]],hl:[[[-30,676],[-18,684],[-12,740],[-18,752]]],spark:[[[-25,690],[-18,736]]]});
};

A.embertideShade=(T,dx,dy,al=.5)=>{T.x.save();T.x.translate(dx,dy);T.x.globalAlpha=al;const p=new Path2D();for(const P of[A.embertideOutline(),A.embertideHilt[0](),A.embertideHilt[1](),A.embertideHilt[2]()])p.addPath(K.path(P));T.fill(p,'#150b16');T.x.restore()};
A.scabShade=(T,dx,dy,al=.5)=>{T.x.save();T.x.translate(dx,dy);T.x.globalAlpha=al;T.fill(body(prof([[-8,49],[300,37],[520,45],[640,33],[752,13],[790,3]]),-8,790),'#150b16');T.x.restore()};

/* ===== MOURNCALL: black, narrow, split by a slot the air sings through; a folded pair of wings ===== */
const MC=prof([[0,31],[90,29],[430,25],[600,22],[730,11],[800,.4]]);
const slot=()=>cr(mir([[0,176,1],[7,230],[9.5,310],[8.5,400],[0,500,1]]));
const mcOut=()=>{const L=[[0,14]];const R=[[31,14],[33,58],[46,92,1],[31,98],[31,122],[42,154,1],[29.5,160],[28.5,300],[25,430],[22,600],[11,730],[0,802,1]];return cr(mir(R),true,8)};
const mpom=[[16,-196],[21,-216],[25,-240],[19,-262],[2,-276],[-18,-279],[-36,-272],[-48,-264],[-70,-262],[-90,-250],[-106,-228,1],[-88,-234],[-66,-236],[-46,-234],[-40,-226],[-50,-212,1],[-33,-217],[-37,-202,1],[-22,-208],[-18,-196]];
A.mourncallParts=()=>{const p=K.path(mcOut());p.addPath(K.path(slot().slice().reverse()));return p};
A.mourncallShade=(T,dx,dy,al=.5)=>{T.x.save();T.x.translate(dx,dy);T.x.globalAlpha=al;T.x.fillStyle=T.C('#07060c');T.x.fill(A.mourncallParts(),'evenodd');for(const P of[cr(mir([[0,-20],[62,-22],[112,-2],[122,40],[124,200],[106,254,1],[92,200],[87,212,1],[74,160],[68,172,1],[56,120],[49,136,1],[36,60],[0,30]])),cr(mpom),body(()=>14,-200,-10)])T.fill(P,'#07060c');T.x.restore()};
A.mourncall=T=>{const x=T.x,P=mcOut(),S=slot(),pp=new Path2D();pp.addPath(K.path(P));pp.addPath(K.path(S));const st={d:'#0f0c15',s:'#211d2b',m:'#383345',l:'#5f5872',h:'#a79fb8'};
 x.save();x.clip(pp,'evenodd');T.fill(P,st.s);
 T.tone([[-50,0],[0,0],[0,800],[-50,800]],st.m,{dir:PI/2,len:50,w:2,d:5});
 T.streak([-46,0,46,800],[st.d,st.l,st.s],{n:380,len:90,w:1.4,a:.3,j:.03});
 for(const[y,h,s,a]of[[60,60,-1,.9],[190,110,-1,.8],[350,40,-1,.7],[480,120,-1,1],[230,60,1,.6],[410,90,1,.55],[640,60,1,.5]]){const w=MC(y)+14;T.tone(s<0?[[-w,y+12],[-6,y-6],[-6,y+h-8],[-w,y+h+14]]:[[7,y],[w,y-14],[w,y+h-18],[7,y+h]],s<0?st.l:st.m,{dir:PI/2,len:46,w:2,d:3.2,a})}
 for(let k=0;k<8;k++){const u=-.8+k*.23;let y=30+T.rr(0,40);while(y<770){const L=T.rr(80,200),Q=[];for(let v=y;v<Math.min(y+L,780);v+=8){const w=MC(v);Q.push([u*w+Math.sin(v/34+k)*1.7,v])}if(Q.length>3)T.ink(Q,k%2?2:1.5,k%2?st.d:st.l,{al:.6,jit:.4});y+=L+T.rr(10,40)}}
 // funerary script, cut small and even, both sides of the slot
 for(const s of[-1,1])for(let i=0;i<15;i++){const y=170+i*20,X=s*17.5,c=s<0?'#bdb3cc':'#8a80a0',v=(i*7+s*3+20)%5;T.curve([[X,y],[X+.4,y+12]],2,c,{al:.9});if(v&1)T.curve([[X,y+2],[X+4.5,y+5]],1.7,c,{al:.9});if(v&2)T.curve([[X,y+10],[X-4.5,y+7]],1.7,c,{al:.9});if(v&4)T.curve([[X-4,y+1],[X+4,y+1]],1.7,c,{al:.9})}
 // edges, colder than Embertide's
 const E=(s,a,b,w,c)=>T.tone(side(MC,a,b,s).concat(side(MC,a,b-8,s).map(p=>[p[0]-s*w,p[1]]).reverse()),c,{dir:PI/2,len:16,w:1.1,d:8});E(-1,168,798,4.4,'#dcd5e4');E(1,168,798,3,'#7d7492');
 T.fill([[-60,0],[60,0],[60,40],[0,56],[-60,48]],'rgba(6,5,12,.6)');x.restore();
 T.edge(P,5,'#0d0912');T.edge(S,3.2,'#0d0912',{sh:[-.6,-.8],min:.4});T.curve([[7.5,240],[10,310],[9,400]],2,'#b6aec9');
 const g=prof([[-200,14],[-130,16.5],[-70,17],[-18,14]]);A.grip(T,g,-200,-14,{s:'#15111b',m:'#2b2632',l:'#554d62',wire:'#a59db3'},{turns:10,sl:-9});
 const m={d:'#120e18',s:'#26212f',m:'#443d52',l:'#7a7189',h:'#d6cede'};
 // the wings, folded: each feather its own piece, lying down along the blade
 for(const s of[1,-1]){const F=P=>cr(P.map(p=>[s*p[0],p[1],p[2]])),L=s<0;
  for(const[x0,y0,x1,y1,w]of[[46,20,49,136,15],[62,14,68,172,16],[78,14,87,212,17],[92,20,106,254,18]]){const f=F([[x0-w*.6,y0],[x0+w*.7,y0-6],[(x0+x1)/2+w,(y0+y1)/2-20],[x1+w*.5,y1-34],[x1,y1,1],[x1-w*.55,y1-44],[(x0+x1)/2-w*.7,(y0+y1)/2]]);A.metal(T,f,m,{dir:PI/2,w:5,n:26,mid:[[[s*(x0-2),y0],[s*(x0+w),y0],[s*(x1+w*.4),y1-30],[s*x1,y1-14],[s*(x0+x1)/2,(y0+y1)/2]]],hl:L?[[[s*(x0+w*.7),y0+16],[s*((x0+x1)/2+w*.95),(y0+y1)/2-20],[s*(x1+w*.3),y1-36],[s*((x0+x1)/2+w*.35),(y0+y1)/2]]]:[],spark:L?[[[s*((x0+x1)/2+w*.8),(y0+y1)/2-34],[s*((x0+x1)/2+w*.8),(y0+y1)/2],[s*(x1+w*.3),y1-50]]]:[],sw:2.6});T.within(f,()=>{for(let i=0;i<8;i++){const v=y0+44+i*(y1-y0-60)/8,c=x0+(x1-x0)*(v-y0)/(y1-y0);T.curve([[s*(c+w*.7),v+7],[s*c,v],[s*(c-w*.6),v+8]],1.6,m.d,{al:.7})}T.curve([[s*x0,y0+30],[s*(x0+x1)/2,(y0+y1)/2],[s*x1,y1-12]],2,m.d)})}
  const w=F([[0,-20],[30,-24],[62,-22],[92,-16],[112,-2],[122,24],[118,52],[104,62,1],[100,44],[88,54,1],[82,38],[70,46,1],[64,32],[52,40,1],[44,28],[24,28],[0,28]]);A.metal(T,w,m,{dir:s*.5,w:6,n:50,mid:[[[s*-2,-16],[s*62,-18],[s*104,0],[s*114,34],[s*88,26],[s*50,6],[0,4]]],hl:L?[[[-8,-18],[-60,-19],[-96,-8],[-114,18],[-114,40],[-104,18],[-80,0],[-40,-8]]]:[[[20,-20],[60,-18],[92,-9],[60,-8],[24,-12]]],spark:L?[[[-40,-16],[-72,-13],[-98,0],[-111,22]]]:[[[36,-18],[62,-15],[82,-9]]],sw:3.6});T.within(w,()=>{for(let r=0;r<2;r++)for(let i=0;i<5;i++)T.curve([[s*(40+i*15+r*8),2+i*3+r*13],[s*(47+i*15+r*8),11+i*4+r*13],[s*(55+i*15+r*8),5+i*5+r*13]],2.3,m.d,{al:.85})})}
 // the head: a beak bowed as if listening
 const H=cr(mpom);A.metal(T,H,m,{dir:-.35,w:5.5,n:46,mid:[[[-104,-230],[-88,-248],[-60,-262],[-20,-280],[6,-274],[6,-250],[-14,-236],[-44,-242],[-70,-244]]],hl:[[[-98,-236],[-74,-257],[-50,-260],[-54,-251],[-78,-247]],[[-34,-270],[-12,-277],[0,-270],[-14,-263],[-32,-262]]],spark:[[[-92,-243],[-72,-256],[-52,-259]],[[-30,-270],[-14,-274],[-2,-269]]],sw:3});T.within(H,()=>{T.curve([[-104,-229],[-84,-240],[-62,-243],[-42,-241]],2.8,m.d);T.curve([[-46,-264],[-41,-252],[-44,-240]],2.4,m.d);T.curve([[-68,-252],[-58,-254]],2.4,m.d);T.fill(cr([[-31,-258],[-23,-263],[-15,-257],[-23,-252]]),'#0b0810');T.curve([[-26,-259],[-22,-260]],3,'#d9d0ea');for(let i=0;i<4;i++){T.curve([[-36+i*9,-238],[-34+i*8,-224],[-39+i*9,-208]],2.2,m.d);T.curve([[4+i*3,-262+i*12],[10+i*2,-246+i*12],[7+i*2,-232+i*11]],2,m.d)}});
 A.metal(T,cr([[-19,-206,1],[19,-206,1],[20,-196,1],[-20,-196,1]]),m,{dir:0,w:3,n:8,hl:[[[-17,-205],[-4,-205],[-4,-197],[-17,-197]]]});
};

/* ===== A SOLDIER'S SWORD: somebody's good day's work ===== */
const SS0=prof([[0,41],[300,35],[520,28],[590,18],[640,.4]]);A.soldierOut=()=>{const p=new Path2D();for(const P of[body(SS0,8,640),cr(gbar0),cr(whl0),body(()=>14,-160,-10)])p.addPath(K.path(P));return p};
const gbar0=[[-122,-13,1],[-60,-10],[0,-13],[60,-10],[122,-14,1],[126,0],[122,14,1],[60,11],[0,14],[-60,11],[-122,13,1],[-126,0]],whl0=[[0,-232],[25,-222],[36,-197],[25,-171],[0,-161],[-25,-171],[-36,-197],[-25,-222]];
A.soldier=(T,v={})=>{const SS=v.S||SS0,gbar=v.g||gbar0,whl=v.p||whl0,B=body(SS,8,640),st={d:'#3b3a45',s:'#62626c',m:'#86858b',l:'#b3afac',h:'#d9d2c6'};T.fill(B,st.s);T.within(B,()=>{T.tone([[-50,0],[0,0],[0,640],[-50,640]],st.m,{dir:PI/2,len:46,w:2.2,d:5});T.streak([-42,0,42,640],[st.d,st.h,st.s,'#776a66'],{n:420,len:70,w:1.4,a:.28,j:.03});
 for(const[y,h,s,a]of[[70,70,-1,1],[210,26,-1,.9],[300,110,-1,1],[470,40,-1,.9],[150,60,1,.8],[380,50,1,.7],[520,60,1,.7]]){const w=SS(y);T.tone(s<0?[[-w,y+14],[-10,y-4],[-10,y+h-8],[-w,y+h+14]]:[[10,y],[w,y-16],[w,y+h-20],[10,y+h]],s<0?st.l:st.m,{dir:PI/2,len:44,w:2.2,d:3.4,a})}
 T.tone([[-11,16],[11,16],[7,392],[0,420],[-7,392]],st.d,{dir:PI/2,len:26,w:1.8,d:4});T.curve([[9,40],[8,200],[6,380]],2.6,st.h,{al:.7});
 // grinding marks, one honest nick stoned out, the smith's stamp
 for(let i=0;i<46;i++){const y=T.rr(40,600),w=SS(y),s=T.r()<.5?-1:1,X=s*T.rr(14,w-6);T.curve([[X-5,y+3],[X+5,y-3]],1,i%2?st.h:st.d,{al:.5})}
 T.curve([[-26,74],[-20,66],[-14,74],[-20,82],[-26,74]],2.2,st.d);T.curve([[-20,66],[-20,82]],1.8,st.d);
 T.tone(side(SS,16,638,-1).concat(side(SS,16,626,-1).map(p=>[Math.min(p[0]+5,0),p[1]]).reverse()),'#f3ead6',{dir:PI/2,len:16,w:1.2,d:8});T.tone(side(SS,16,638,1).concat(side(SS,16,626,1).map(p=>[Math.max(p[0]-3.6,0),p[1]]).reverse()),'#aaa39f',{dir:PI/2,len:16,w:1.1,d:8});T.fill([[-60,0],[60,0],[60,26],[0,36],[-60,32]],'rgba(20,12,24,.5)')});T.edge(B,5.5,INK);
 const g=prof([[-164,14],[-100,17],[-50,17],[-10,14]]);A.grip(T,g,-164,-8,v.c||{s:'#2f1f1c',m:'#5a3c2a',l:'#8d6240',wire:null},{turns:v.t||8,sl:v.sl??14});for(const y of[-152,-26])for(let i=0;i<3;i++)T.curve([[-18,y+i*5],[0,y+i*5+1.5],[18,y+i*5-1]],3.2,i%2?'#a58a5c':'#c9ac76');
 const m=v.m||IRON;A.metal(T,cr(gbar),m,{dir:.05,w:5.5,n:80,mid:[[[-124,-12],[0,-12],[122,-12],[120,2],[0,4],[-122,6]]],hl:[[[-120,-11],[-40,-9],[60,-9],[40,-3],[-60,-2],[-120,-2]]],spark:[[[-112,-7],[-80,-6],[-50,-6]],[[20,-7],[50,-6]]],sw:3.4});T.within(cr(gbar),()=>{for(let i=0;i<16;i++){const X=T.rr(-115,115),Y=T.rr(-8,9);T.curve([[X-5,Y],[X,Y+2.5],[X+5,Y]],1.8,i%2?m.d:m.l,{al:.7})}});
 const W=cr(whl);A.metal(T,W,m,{dir:.6,w:5.5,n:50,mid:[[[-36,-197],[-24,-224],[4,-232],[14,-204],[-8,-176],[-26,-172]]],hl:[[[-32,-200],[-20,-222],[-2,-229],[-8,-210],[-22,-190]]],spark:[[[-27,-208],[-18,-220],[-6,-226]]]});if(!v.p)T.within(W,()=>{T.edge(cr([[0,-216],[14,-210],[19,-197],[14,-183],[0,-177],[-14,-183],[-19,-197],[-14,-210]]),4,m.d,{sh:[-.6,-.8],min:.35})});if(!v.p){T.fill(cr([[-7,-238,1],[7,-238,1],[8,-229],[-8,-229]]),m.m);T.edge(cr([[-7,-238,1],[7,-238,1],[8,-229],[-8,-229]]),3,INK)}
};

// ordinary swords from a number: blade, guard, pommel, grip and metal, each a shape a smith could make
const BL=[[[0,41],[300,35],[520,28],[590,18],[640,.4]],[[0,34],[350,33],[540,31],[600,21],[640,.4]],[[0,48],[160,40],[360,28],[540,15],[640,.4]],[[0,36],[260,31],[460,39],[570,27],[640,.4]]];
const GD=[null,[[-112,-2,1],[-60,-14],[0,-16],[60,-14],[112,-2,1],[122,34,1],[96,26],[56,12],[0,14],[-56,12],[-96,26],[-122,34,1]],[[-150,-7],[-138,-16],[-124,-8],[0,-11],[124,-8],[138,-16],[150,-7],[150,7],[138,16],[124,8],[0,12],[-124,8],[-138,16],[-150,7]],[[-78,-14,1],[-40,-17],[0,-14],[40,-17],[78,-14,1],[88,2],[74,20,1],[0,18],[-74,20,1],[-88,2]],[[-118,-26,1],[-70,-15],[0,-14],[70,-15],[118,-26,1],[120,-8],[70,8],[0,14],[-70,8],[-120,-8]]];
const PM=[null,[[-38,-172],[-34,-190],[0,-206],[34,-190],[38,-172],[20,-161],[-20,-161]],[[0,-222],[16,-214],[24,-196],[18,-174],[8,-160],[-8,-160],[-18,-174],[-24,-196],[-16,-214]],[[-14,-161],[-34,-178],[-28,-202,1],[-12,-194],[0,-210,1],[12,-194],[28,-202,1],[34,-178],[14,-161]]];
const GC=[{s:'#2f1f1c',m:'#5a3c2a',l:'#8d6240'},{s:'#231a24',m:'#3f3040',l:'#6d566a'},{s:'#3a1a1c',m:'#6b2b2a',l:'#a04a3c'},{s:'#26301f',m:'#465034',l:'#77805a'},{s:'#4a3a2a',m:'#8a7050',l:'#c4a878'}];
const BRS={d:'#2f2018',s:'#5a4426',m:'#8a6c38',l:'#b99a58',h:'#ead8a0'};
A.common=(T,seed)=>{const r=K.rng(seed*7919+13),p=L=>L[(r()*L.length)|0];A.soldier(T,{S:prof(p(BL)),g:p(GD)||undefined,p:p(PM)||undefined,c:p(GC),t:p([6,8,10,13]),sl:p([14,9,-10,4]),m:p([IRON,IRON,BLACK,BRS])})};

/* ===== A WORKING AXE ===== */
const haft=[[-15,-190],[12,-192],[15,-60],[14,120],[17,330],[22,520],[30,640],[34,700],[24,722],[-2,724],[-12,708],[-8,640],[-12,520],[-15,330],[-15,120],[-16,-60]];
const head=[[-46,-150,1],[-40,-158],[20,-160],[64,-172],[118,-206],[150,-222,1],[170,-150],[172,-60],[150,28],[112,86,1],[104,40],[84,-20],[56,-62],[20,-84],[-40,-88],[-46,-96,1],[-50,-122]];
A.axeOut=()=>{const p=new Path2D();p.addPath(K.path(cr(haft)));p.addPath(K.path(cr(head)));return p};
A.axe=T=>{const H=cr(haft),wd={d:'#2f1c18',s:'#5d3b26',m:'#8a5d36',l:'#bd8b52',h:'#e6c088'};T.fill(H,wd.s);T.within(H,()=>{T.tone([[-20,-200],[4,-200],[2,320],[10,730],[-20,730]],wd.m,{dir:PI/2,len:70,w:2.4,d:4});T.tone([[-14,-60],[-6,-60],[-5,300],[-2,500],[-9,520],[-13,300]],wd.l,{dir:PI/2,len:80,w:2,d:4});T.streak([-20,-190,36,724],[wd.d,wd.h,wd.l],{n:260,len:110,w:1.3,a:.35,j:.03});for(const[y,s]of[[60,3],[250,-3],[404,4]]){T.curve([[s-6,y-30],[s-2,y],[s-6,y+30]],2,wd.d);T.curve([[s+5,y-26],[s+3,y],[s+6,y+30]],2,wd.d)}});T.edge(H,5.5,INK);
 A.grip(T,y=>y<600?18:22,452,600,{s:'#2a1d1c',m:'#54382a',l:'#87603f'},{turns:7,sl:12});
 const m={d:'#1d1922',s:'#38343e',m:'#5a5660',l:'#87828a',h:'#d3cabd'},P=cr(head);T.fill(P,m.s);T.within(P,()=>{T.tone(cr([[-50,-160],[20,-162],[70,-176],[130,-214],[140,-150],[96,-120],[40,-112],[-50,-116]]),m.m,{dir:-.2,len:40,w:2.4,d:4});T.tone(cr([[104,-190],[150,-222],[172,-150],[172,-60],[150,28],[112,86],[118,20],[128,-60],[124,-140]]),'#8d8a8f',{dir:1.75,len:26,w:2,d:3.4});T.tone(cr([[134,-206],[151,-222],[172,-150],[172,-60],[150,28],[113,84],[140,16],[156,-60],[154,-146]]),'#efe5d0',{dir:1.7,len:14,w:1.6,d:4});T.tone([[-46,-156],[10,-158],[4,-138],[-46,-134]],m.l,{dir:0,len:24,w:2,d:4});
  T.streak([-50,-220,130,80],[m.d,m.l,m.h],{dir:.4,n:150,len:26,w:1.4,a:.3,j:.7});for(let i=0;i<34;i++){const X=T.rr(-30,108),Y=T.rr(-160,10);T.curve([[X-8,Y+2],[X,Y+6],[X+8,Y]],2.2,i%2?m.d:m.l,{al:.6})}T.curve([[60,-164],[78,-120],[74,-60]],3,m.d,{al:.8});T.curve([[-20,-158],[-22,-122],[-20,-90]],3.4,m.d);T.curve([[22,-160],[24,-122],[20,-86]],3.4,m.d)});T.edge(P,6,INK);T.curve([[-6,-196],[2,-160],[-2,-190]],7,wd.h);T.curve([[-9,-191],[8,-191]],5,m.l);
};

/* ===== A SPEAR: ash, a leaf of plain steel, a butt spike ===== lies along y like the rest */
const SPH=prof([[0,9],[18,10],[44,30],[70,33],[130,24],[190,11],[232,.4]]);
A.spearOut=()=>{const p=new Path2D();for(const P of[body(SPH,0,232),body(()=>8.5,-1160,30),body(prof([[-1230,.4],[-1190,8],[-1150,10]]),-1230,-1150)])p.addPath(K.path(P));return p};
A.spear=T=>{const w={d:'#3c2318',s:'#6a4227',m:'#94633a',l:'#c79a5f'},S=body(()=>8.5,-1160,14);T.fill(S,w.s);T.within(S,()=>{T.tone([[-9,-1160],[1,-1160],[1,14],[-9,14]],w.m,{dir:PI/2,len:60,w:1.6,d:7});T.streak([-9,-1160,9,14],[w.d,w.l],{n:240,len:80,w:1.1,a:.4,j:.01});T.curve([[-4,-1140],[-4.6,-560],[-4,0]],3,w.l,{a0:1,a1:1,al:.8})});T.edge(S,3.6,INK);
 for(const y of[-640,-470])A.grip(T,()=>10.5,y-46,y+46,{s:'#33201f',m:'#62382a',l:'#97633f'},{turns:9,sl:4});
 const B=body(SPH,0,232),st={d:'#3b3a45',s:'#62626c',m:'#8d8b91',l:'#c0bbb6',h:'#f3ead8'};T.fill(B,st.s);T.within(B,()=>{T.tone([[-40,0],[-1,0],[-1,232],[-40,232]],st.l,{dir:PI/2,len:30,w:1.8,d:4});T.tone([[1,60],[34,60],[12,190],[1,215]],st.m,{dir:PI/2,len:24,w:1.6,d:4});T.streak([-34,0,34,232],[st.d,st.h],{n:90,len:40,w:1,a:.3,j:.04});T.curve([[0,20],[0,120],[0,222]],3,st.d);T.curve(side(SPH,46,226,-1).map(p=>[p[0]+2,p[1]]).filter((_,i)=>i%6===0),3.2,st.h)});T.edge(B,4.5,INK);
 A.metal(T,cr([[-10,-52,1],[10,-52,1],[11,16,1],[-11,16,1]]),A.M.IRON,{dir:PI/2,w:3.6,n:16,hl:[[[-8,-50],[-3,-50],[-3,14],[-8,14]]]});
 A.metal(T,body(prof([[-1230,.4],[-1190,8],[-1150,10]]),-1230,-1150,1,16),A.M.IRON,{dir:PI/2,w:3.4,n:14,hl:[[[-8,-1156],[-3,-1156],[-2,-1210],[-5,-1190]]]})};
/* ===== A BOW, strung: yew, belly pale and back dark, a leather hold ===== */
const bowMid=t=>[118-236*Math.pow(Math.abs(t),2)*(1-.12*Math.abs(t))*.5-(Math.abs(t)>.93?-(Math.abs(t)-.93)*150:0),t*560];
const bowW=t=>13*(1-.62*Math.pow(Math.abs(t),1.6));
const bowPoly=(k0=-1,k1=1)=>{const L=[],R=[];for(let i=0;i<=80;i++){const t=-1+i/40,p=bowMid(t);L.push([p[0]+bowW(t)*k0,p[1]]);R.push([p[0]+bowW(t)*k1,p[1]])}return L.concat(R.reverse())};
A.bowOut=()=>{const p=new Path2D();p.addPath(K.path(bowPoly()));return p};
A.bow=T=>{const w={d:'#3a1f18',s:'#6e3c22',m:'#9a5a2d',l:'#d9a765'},P=bowPoly(),a=bowMid(-.965),b=bowMid(.965);T.curve([[a[0],a[1]],[(a[0]+b[0])/2,0],[b[0],b[1]]],4.2,'#e9dcc0',{a0:1,a1:1});T.curve([[a[0]+2,a[1]],[(a[0]+b[0])/2+2,0],[b[0]+2,b[1]]],1.4,INK,{a0:1,a1:1,al:.7});
 T.fill(P,w.s);T.within(P,()=>{T.tone(bowPoly(-1,-.05),w.l,{dir:PI/2,len:34,w:1.4,d:5});T.tone(bowPoly(-.15,.35),w.m,{dir:PI/2,len:34,w:1.4,d:5});T.streak([-20,-560,140,560],[w.d,w.l],{n:260,len:60,w:1,a:.3,j:.1})});T.edge(P,4.5,INK);
 T.at(bowMid(0)[0],0,0,1,()=>{A.grip(T,()=>15.5,-62,62,{s:'#33201f',m:'#6b2f2b',l:'#a4523c'},{turns:11,sl:5})});for(const t of[-.965,.965]){const p=bowMid(t);T.at(p[0],p[1],0,1,()=>A.metal(T,cr([[-8,-9,1],[8,-9,1],[8,9,1],[-8,9,1]]),{d:'#4a3a2c',s:'#9a8562',m:'#cbb88f',l:'#efe3c2',h:'#fff8e4'},{w:3,n:6}))}for(const t of[-.5,.5]){const p=bowMid(t);T.at(p[0],p[1],0,1,()=>{for(let i=-2;i<3;i++)T.curve([[-13,i*5+1],[13,i*5-1]],3.4,i%2?'#a4523c':'#6b2f2b',{a0:1,a1:1})})}};
})(window);// Whole weapons, lying the way the game has always shown them: hilt left, point right, nothing cut off.
(function(G){"use strict";const BLP=G.BLP,K=BLP.K,A=BLP.arms,PI=Math.PI;const S=BLP.strip={};
// for each weapon: how far it reaches along its length, how far to each side, and how to draw it
const D=S.def={embertide:{y:[-266,764],x:[-141,133],f:T=>A.embertide(T,{age:'new'}),sh:(T,a,b,o)=>A.embertideShade(T,a,b,o)},
service:{y:[-266,764],x:[-141,133],f:T=>A.embertide(T,{age:'service'}),sh:(T,a,b,o)=>A.embertideShade(T,a,b,o)},
mourncall:{y:[-284,806],x:[-126,126],f:T=>A.mourncall(T),sh:(T,a,b,o)=>A.mourncallShade(T,a,b,o)},
soldier:{y:[-236,644],x:[-128,128],f:T=>A.soldier(T),o:'soldierOut'},axe:{y:[-226,728],x:[-54,176],flip:1,f:T=>A.axe(T),o:'axeOut'},spear:{y:[-1234,236],x:[-34,34],f:T=>A.spear(T),o:'spearOut'},bow:{y:[-566,566],x:[-20,134],f:T=>A.bow(T),o:'bowOut'}};
// background: one quiet painted ground per weapon, dark enough that steel always reads
const BG={embertide:['#2b1a22','#3a222b'],service:['#2a2022','#382b2a'],mourncall:['#3a3a4e','#4b4b62'],soldier:['#23252d','#30333d'],axe:['#262329','#35302f'],spear:['#24262a','#33353a'],bow:['#262a26','#343a32']};
S.draw=(T,name,W,H,o={})=>{const d=D[name];const yy=d.y,xx=d.x,L=yy[1]-yy[0],B=xx[1]-xx[0],pad=o.pad??.035,k=Math.min(W*(1-2*pad)/L,H*(1-2*(o.padv??.05))/B);const x=T.x;
if(!o.bare){const g=BG[name];T.fill([[0,0],[W,0],[W,H],[0,H]],g[0]);T.within([[0,0],[W,0],[W,H],[0,H]],()=>{T.tone(K.cr([[W*.1,H*.12],[W*.5,-H*.1],[W*.93,H*.1],[W*.88,H*.8],[W*.45,H*1.05],[W*.08,H*.8]]),g[1],{dir:.05,len:W*.09,w:H*.03,d:H*.03});T.streak([0,0,W,H],[g[0],g[1]],{dir:.04,n:60,len:W*.2,w:H*.02,a:.35})})}
// the weapon runs along y in the drawings: turn it so the point is to the right
const cx=(yy[0]+yy[1])/2,cy=(xx[0]+xx[1])/2;const put=(ox,oy,f)=>{x.save();x.translate(W/2+ox,H/2+oy);x.scale(k,k);x.rotate(d.flip?PI/2:-PI/2);x.translate(-cy,-cx);f();x.restore()};
const sx=H*.022/k,sy=H*.045/k;const f=d.flip?-1:1;put(0,0,()=>{if(d.sh)d.sh(T,-sy,sx,.55);else{x.save();x.translate(-sy*f,sx*f);x.globalAlpha=.55;x.fillStyle='#0c070e';x.fill(A[d.o]());x.restore()}});put(0,0,()=>d.f(T));return{marks:T.n,k}};
BLP.P.art("weapon",(T,f,W,H,o)=>S.draw(T,f.k,W,H,o));
BLP.P.kinds.weapon.samples=()=>Object.keys(D).map(k=>({f:{k},w:720,h:200}));
})(window);
