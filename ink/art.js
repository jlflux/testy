'use strict';
// ===== Ink — procedural art (no image assets). Style: dusk-mauve flat illustration, eclipse, terracotta ruins, mirror water =====
const W=540,H=960,TAU=Math.PI*2;
let S=Math.min(2,window.devicePixelRatio||1);
const C={cloud:'#e98a6c',cloud2:'#cf7360',plum:'#46303e',plum2:'#2c1d29',terra:'#d98a6c',terra2:'#bf6e58',terra3:'#9a5243',
  brass:'#c99a35',brass2:'#f0cf7a',cream:'#f1e1c1',tan:'#d6bb8f',ink:'#241922',
  coral:'#e9725a',teal:'#5ea3a1',sage:'#93b67c',gold:'#e3ab3d',lilac:'#a98cc4',pearl:'#f1e3c8',
  panel:'rgba(48,31,43,.94)',panel2:'rgba(74,48,64,.96)',line:'rgba(240,207,122,.55)'};
const FONT='Georgia,"Times New Roman",serif';
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*S);c.height=Math.ceil(h*S);const x=c.getContext('2d');x.scale(S,S);return[c,x]};
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,p)=>a+(b-a)*p;
const ease=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;

function ribbon(g,pts,w0,w1,col){
  const L=[],R=[];
  for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[Math.min(i+1,pts.length-1)],o=pts[Math.max(i-1,0)];
    let dx=q[0]-o[0],dy=q[1]-o[1];const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;const w=(w0+(w1-w0)*i/(pts.length-1))/2;
    L.push([p[0]-dy*w,p[1]+dx*w]);R.push([p[0]+dy*w,p[1]-dx*w])}
  g.fillStyle=col;g.beginPath();L.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));R.reverse().forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.fill();
}
function rr(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}

// ---- terracotta arch block (ruins) ----
function archBlock(g,ax,y,w,h,c1,c2,o={}){
  const aw=w*(o.aw||.5),ah=o.ah||h*.62,ox=ax+(w-aw)/2;
  const p=new Path2D();p.rect(ax,y-h,w,h);p.moveTo(ox,y);p.lineTo(ox,y-ah+aw/2);p.arc(ox+aw/2,y-ah+aw/2,aw/2,Math.PI,0);p.lineTo(ox+aw,y);p.closePath();
  g.fillStyle=c1;g.fill(p,'evenodd');
  g.save();g.clip(p,'evenodd');g.fillStyle=c2;g.fillRect(ax+w*.8,y-h,w*.2,h);g.restore();
  if(o.hole){ // interior seen through the arch
    const q=new Path2D();q.moveTo(ox,y);q.lineTo(ox,y-ah+aw/2);q.arc(ox+aw/2,y-ah+aw/2,aw/2,Math.PI,0);q.lineTo(ox+aw,y);q.closePath();
    g.fillStyle=o.hole;g.fill(q);g.save();g.clip(q);g.fillStyle='rgba(60,25,35,.35)';g.fillRect(ox,y-ah,aw*.45,ah);g.restore();
  }
  g.fillStyle=o.top||c1;g.fillRect(ax-w*.03,y-h-Math.max(2,h*.035),w*1.06,Math.max(3,h*.04));
  if(o.line){g.strokeStyle=o.line;g.lineWidth=1.2;g.globalAlpha=.45;g.beginPath();g.arc(ox+aw/2,y-ah+aw/2,aw/2+w*.07,Math.PI,0);g.lineTo(ox+aw+w*.07,y);g.moveTo(ox-w*.07,y);g.lineTo(ox-w*.07,y-ah+aw/2);g.stroke();g.globalAlpha=1}
}
function wheelPost(g,X,wl,sc=1,flip=1){
  g.save();g.translate(X,wl);g.scale(sc*flip,sc);
  g.fillStyle=C.plum;g.fillRect(0,-118,64,118);g.fillStyle=C.plum2;g.fillRect(0,-118,64,8);
  g.fillStyle='rgba(255,255,255,.06)';g.fillRect(0,-110,5,110);
  g.strokeStyle=C.brass;g.lineWidth=3;g.fillStyle=C.brass;
  g.beginPath();g.moveTo(32,-118);g.lineTo(32,-222);g.stroke();
  g.beginPath();g.arc(32,-226,6,0,TAU);g.fill();
  g.lineWidth=2.4;g.beginPath();g.ellipse(32,-192,20,5,0,0,TAU);g.stroke();
  g.beginPath();g.arc(32,-150,4,0,TAU);g.fill();
  g.lineWidth=3;g.beginPath();g.arc(32,-60,27,0,TAU);g.stroke();
  g.lineWidth=1.5;for(let i=0;i<8;i++){const a=i*TAU/8;g.beginPath();g.moveTo(32,-60);g.lineTo(32+Math.cos(a)*27,-60+Math.sin(a)*27);g.stroke()}
  g.beginPath();g.arc(32,-60,5,0,TAU);g.fill();
  g.strokeStyle='rgba(201,154,53,.35)';g.lineWidth=1;g.beginPath();g.arc(32,-60,40,Math.PI*1.1,Math.PI*1.9);g.stroke();
  g.restore();
}

// ---- static sky / eclipse / hills / far ruins ----
function buildTop(wl,ecl,seed){
  const[c,g]=mk(W,wl),R=rng(seed);
  let gr=g.createLinearGradient(0,0,0,wl);
  gr.addColorStop(0,'#74526f');gr.addColorStop(.4,'#9d748d');gr.addColorStop(.78,'#c68f98');gr.addColorStop(1,'#e0b2a2');
  g.fillStyle=gr;g.fillRect(0,0,W,wl);
  for(let i=0;i<190;i++){g.globalAlpha=.2+R()*.6;g.fillStyle='#f8e8de';const s=R()<.08?2.2:1.2;g.fillRect(R()*W,R()*wl*.72,s,s)}
  g.globalAlpha=1;
  // corona
  gr=g.createRadialGradient(ecl.x,ecl.y,ecl.r*.85,ecl.x,ecl.y,ecl.r*2.3);gr.addColorStop(0,'rgba(246,152,112,.6)');gr.addColorStop(.35,'rgba(246,152,112,.18)');gr.addColorStop(1,'rgba(246,152,112,0)');
  g.fillStyle=gr;g.beginPath();g.arc(ecl.x,ecl.y,ecl.r*2.3,0,TAU);g.fill();
  g.fillStyle=C.cloud;g.beginPath();g.arc(ecl.x,ecl.y,ecl.r,0,TAU);g.fill();
  g.fillStyle='rgba(255,215,170,.35)';g.beginPath();g.arc(ecl.x-ecl.r*.03,ecl.y+ecl.r*.03,ecl.r,Math.PI*.55,Math.PI*1.1);g.lineTo(ecl.x,ecl.y);g.fill();
  g.fillStyle=C.plum;g.beginPath();g.arc(ecl.x+ecl.r*.13,ecl.y-ecl.r*.09,ecl.r*.9,0,TAU);g.fill();
  g.fillStyle='rgba(255,255,255,.03)';for(let i=0;i<7;i++){g.beginPath();g.arc(ecl.x+ecl.r*(.2+R()*.3),ecl.y-ecl.r*(.1+R()*.3),ecl.r*(.15+R()*.3),0,TAU);g.fill()}
  // far mauve mountains
  const ph=[R()*9,R()*9,R()*9];
  const ridge=(base,amp,col,scale,striate)=>{
    const pts=[];for(let px=0;px<=W;px+=5)pts.push([px,base-amp*(.55+.3*Math.sin(px*.012*scale+ph[0])+.18*Math.sin(px*.031*scale+ph[1])+.08*Math.sin(px*.07*scale+ph[2]))]);
    g.fillStyle=col;g.beginPath();g.moveTo(0,wl);pts.forEach(p=>g.lineTo(p[0],p[1]));g.lineTo(W,wl);g.fill();
    if(striate){g.lineWidth=1.4;for(const p of pts){if(R()<.7){g.strokeStyle=R()<.5?'rgba(120,55,55,.32)':'rgba(255,190,150,.18)';g.beginPath();g.moveTo(p[0],p[1]+3);g.lineTo(p[0]+R()*3-1,p[1]+8+R()*amp*.55);g.stroke()}}}
    return pts};
  g.globalAlpha=.85;ridge(wl-48,34,'#a47a8e',.8,false);g.globalAlpha=1;
  ridge(wl-14,40,'#cd8068',1.1,true);
  // distant ruin arches, left and right clusters like the reference
  const grp=(x0,n,sc)=>{for(let i=0;i<n;i++){const w=34*sc*(.8+R()*.4),h=(62+R()*40)*sc;archBlock(g,x0+i*w*1.5,wl-12,w,h,'#d7896d','#bb6c57',{aw:.5,hole:'#b7685a',top:'#e29b7c'})}};
  grp(48,3,1);grp(330,3,.9);grp(160,1,.6);grp(440,2,.7);
  // haze
  gr=g.createLinearGradient(0,wl-90,0,wl);gr.addColorStop(0,'rgba(226,176,162,0)');gr.addColorStop(1,'rgba(226,176,162,.6)');g.fillStyle=gr;g.fillRect(0,wl-90,W,90);
  return c;
}
function buildCloud(w,h,seed,col){
  const[c,g]=mk(w,h),R=rng(seed);g.fillStyle=col||C.cloud;g.beginPath();
  const n=Math.floor(w/8),top=[],bot=[];
  for(let i=0;i<=n;i++){const u=i/n,e=Math.pow(Math.sin(u*Math.PI),.8);top.push([u*w,h*.55-e*h*.55*(.35+R()*.65)*(R()<.2?1.25:1)])}
  for(let i=n;i>=0;i--){const u=i/n,e=Math.pow(Math.sin(u*Math.PI),.6);bot.push([u*w,h*.55+e*h*.45*(R()<.3?1:.25+R()*.3)])}
  top.concat(bot).forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();
  for(let i=0;i<4;i++){g.fillRect(R()*w,h*.5+R()*h*.4,6+R()*18,2+R()*3)}
  return c;
}

// ---- water: mirror of the world above the waterline, with ripple displacement ----
function drawWater(g,comp,wl,t,dim){
  let gr=g.createLinearGradient(0,wl,0,H);gr.addColorStop(0,'#a3b8b4');gr.addColorStop(.35,'#84a2a1');gr.addColorStop(1,'#5b8186');
  g.fillStyle=gr;g.fillRect(0,wl,W,H-wl);
  const hgt=Math.min(wl,H-wl);g.globalAlpha=.6;
  for(let d=0;d<hgt;d+=3){const off=Math.sin(d*.1+t*1.2)*(1+d*.014)+Math.sin(d*.33-t*2)*.8;
    g.drawImage(comp,0,(wl-d-3)*S,W*S,3*S,off-6,wl+d,W+12,3.4)}
  g.globalAlpha=1;
  gr=g.createLinearGradient(0,wl,0,wl+hgt);gr.addColorStop(0,'rgba(150,185,180,.22)');gr.addColorStop(1,'rgba(98,140,142,.72)');g.fillStyle=gr;g.fillRect(0,wl,W,hgt);
  g.fillStyle='rgba(98,140,142,.7)';g.fillRect(0,wl+hgt,W,H-wl-hgt);
  const R=rng(11);g.lineWidth=1.2;
  for(let i=0;i<46;i++){const y=wl+8+R()*(H-wl-8),x=R()*W,l=14+R()*60,ph=R()*6;g.globalAlpha=.1+.18*Math.abs(Math.sin(t*.8+ph));g.strokeStyle=R()<.5?'#f6e6d6':'#4f777c';
    g.beginPath();g.moveTo(x+Math.sin(t*.5+ph)*6,y);g.lineTo(x+Math.sin(t*.5+ph)*6+l,y);g.stroke()}
  g.globalAlpha=1;g.fillStyle='rgba(247,226,206,.55)';g.fillRect(0,wl,W,1.5);
  if(dim){g.fillStyle='rgba(40,26,40,'+dim+')';g.fillRect(0,wl,W,H-wl)}
}

// ---- grain/vignette overlay ----
function buildGrain(){
  const[c,g]=mk(W,H),R=rng(5);g.clearRect(0,0,W,H);
  for(let i=0;i<9000;i++){g.globalAlpha=.05+R()*.07;g.fillStyle=R()<.5?'#fff3e0':'#3a2230';g.fillRect(R()*W,R()*H,1+R()*1.6,1+R()*1.6)}
  g.globalAlpha=.05;g.strokeStyle='#fff3e0';g.lineWidth=.8;for(let i=0;i<320;i++){const x=R()*W,y=R()*H,a=R()*TAU,l=5+R()*18;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
  g.globalAlpha=1;const v=g.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.72);v.addColorStop(0,'rgba(40,20,36,0)');v.addColorStop(1,'rgba(40,20,36,.38)');g.fillStyle=v;g.fillRect(0,0,W,H);
  return c;
}

// ---- hero: painter-samurai with a giant brush and a long scarf ----
const COS={
  robe:[{n:'Ink Black',a:'#3a2733',b:'#2a1b25'},{n:'Dusk Plum',a:'#6d4160',b:'#4f2e47'},{n:'Indigo',a:'#34496d',b:'#243551'},{n:'Moss',a:'#476449',b:'#334a37'},{n:'Crimson',a:'#92403b',b:'#6c2b2b'},{n:'Moonwhite',a:'#cdbfae',b:'#a89a8c'}],
  scarf:[{n:'Cream',a:'#f1e1c1',b:'#d6bb8f'},{n:'Coral',a:'#ee8b6f',b:'#cc6a58'},{n:'Teal',a:'#7fc0bb',b:'#559e9d'},{n:'Gold',a:'#efc65f',b:'#cf9f3a'},{n:'Lilac',a:'#c3a8dc',b:'#9a7fbb'},{n:'Ink',a:'#4a3a48',b:'#2e222d'}],
  ink:[{n:'Sumi',a:'#241922',b:'#6a4a64'},{n:'Ember',a:'#e9725a',b:'#ffc08a'},{n:'Tide',a:'#4aa09f',b:'#a8e8dc'},{n:'Gilt',a:'#e3ab3d',b:'#fff0a8'},{n:'Dusk',a:'#8d6bb0',b:'#e0c8f6'}],
  hat:[{n:'Topknot'},{n:'Kasa Hat'},{n:'Headband'}]
};
// ---- tile sprites (64px) ----
const TILE_COL=[C.coral,C.teal,C.sage,C.gold,C.lilac,C.pearl];
const TILE_NAMES=['Sun','Drop','Leaf','Lantern','Moon','Blossom'];
function buildTiles(){
  const out=[];
  const grad=(g,a,b)=>{const q=g.createLinearGradient(0,6,0,58);q.addColorStop(0,a);q.addColorStop(1,b);return q};
  const paint=(g,path,a,b,line)=>{g.fillStyle=grad(g,a,b);g.fill(path);g.lineWidth=2.2;g.strokeStyle=line||'rgba(38,18,30,.6)';g.lineJoin='round';g.stroke(path)};
  const mkp=f=>{const p=new Path2D();f(p);return p};
  const D=[
   g=>{const p=new Path2D();for(let i=0;i<8;i++){const a=i*TAU/8;p.moveTo(32+Math.cos(a-.17)*17,32+Math.sin(a-.17)*17);p.lineTo(32+Math.cos(a)*26,32+Math.sin(a)*26);p.lineTo(32+Math.cos(a+.17)*17,32+Math.sin(a+.17)*17)}p.moveTo(45,32);p.arc(32,32,13,0,TAU);
     paint(g,p,'#f69a74','#d4543f','rgba(90,28,28,.7)');g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.ellipse(27,26,5,3.4,-.6,0,TAU);g.fill()},
   g=>{const p=mkp(q=>{q.moveTo(32,6);q.bezierCurveTo(34,16,50,28,50,41);q.arc(32,41,18,0,Math.PI);q.bezierCurveTo(14,28,30,16,32,6)});
     paint(g,p,'#8fd0c8','#3d8587','rgba(20,60,66,.75)');g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=3;g.beginPath();g.moveTo(22,40);g.quadraticCurveTo(22,32,28,26);g.stroke();
     g.strokeStyle='rgba(20,60,66,.4)';g.lineWidth=1.6;g.beginPath();g.moveTo(24,48);g.quadraticCurveTo(32,44,40,48);g.stroke()},
   g=>{const p=mkp(q=>{q.moveTo(10,54);q.bezierCurveTo(8,22,32,8,56,8);q.bezierCurveTo(56,36,40,56,10,54)});
     paint(g,p,'#bdd99a','#68935a','rgba(36,66,36,.75)');g.strokeStyle='rgba(36,66,36,.6)';g.lineWidth=2;g.beginPath();g.moveTo(8,56);g.quadraticCurveTo(28,38,48,16);g.stroke();
     g.lineWidth=1.3;for(let i=0;i<3;i++){g.beginPath();g.moveTo(20+i*9,42-i*9);g.lineTo(26+i*9,46-i*9);g.stroke()}},
   g=>{const p=mkp(q=>{q.moveTo(32,14);q.bezierCurveTo(54,14,54,50,32,50);q.bezierCurveTo(10,50,10,14,32,14)});
     g.fillStyle=C.plum2;g.fillRect(21,7,22,8);g.fillRect(21,49,22,7);
     paint(g,p,'#ffd777','#d48b2c','rgba(98,50,18,.75)');g.fillStyle='rgba(255,246,200,.75)';g.beginPath();g.ellipse(32,32,7,13,0,0,TAU);g.fill();
     g.strokeStyle='rgba(98,50,18,.45)';g.lineWidth=1.6;for(const s of[-9,9]){g.beginPath();g.moveTo(32+s*1.1,16);g.quadraticCurveTo(32+s*2,32,32+s*1.1,48);g.stroke()}
     g.strokeStyle=C.plum2;g.lineWidth=2;g.beginPath();g.moveTo(32,56);g.lineTo(32,61);g.stroke()},
   g=>{const p=mkp(q=>{q.arc(30,32,23,0,TAU);q.moveTo(50,26);q.arc(39,24,19,0,TAU)});g.save();
     const p2=new Path2D();p2.arc(30,32,23,0,TAU);p2.moveTo(52,24);p2.arc(39,24,19,0,TAU);
     g.fillStyle=grad(g,'#d6c0ec','#7a5a9c');g.fill(p2,'evenodd');g.lineWidth=2.2;g.strokeStyle='rgba(50,30,76,.7)';g.stroke(p2);g.restore();
     g.fillStyle='#fff6e6';g.beginPath();g.arc(48,46,2.4,0,TAU);g.fill()},
   g=>{const p=new Path2D();for(let i=0;i<5;i++){const a=i*TAU/5-Math.PI/2,cx=32+Math.cos(a)*13,cy=32+Math.sin(a)*13;const q=new Path2D();q.ellipse(cx,cy,10.5,15,a+Math.PI/2,0,TAU);p.addPath(q)}
     paint(g,p,'#fffaee','#e5bfae','rgba(120,70,60,.6)');g.fillStyle=C.brass;g.beginPath();g.arc(32,32,5,0,TAU);g.fill();g.fillStyle=C.brass2;g.beginPath();g.arc(31,31,2,0,TAU);g.fill()}
  ];
  D.forEach((f,i)=>{const[c,g]=mk(64,64);g.scale(1,1);const gl=g.createRadialGradient(32,32,6,32,32,31);gl.addColorStop(0,TILE_COL[i]+'66');gl.addColorStop(1,TILE_COL[i]+'00');g.fillStyle=gl;g.fillRect(0,0,64,64);f(g);out.push(c)});
  return out;
}
