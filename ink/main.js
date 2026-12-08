'use strict';
// ===== Ink — audio, scenes, UI, input, main loop =====
const cv=document.getElementById('c'),g=cv.getContext('2d');
cv.width=Math.ceil(W*S);cv.height=Math.ceil(H*S);g.scale(S,S);

// ---------- audio (all synthesized) ----------
let ac=null,master=null,melTimer=null;
const PENTA=[293.66,349.23,392,440,523.25,587.33,698.46,783.99,880];
function initAudio(){
  if(ac)return;try{
    ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=G.snd?.55:0;
    const dl=ac.createDelay(1);dl.delayTime.value=.34;const fb=ac.createGain();fb.gain.value=.36;const wet=ac.createGain();wet.gain.value=.5;
    dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(master);master.connect(ac.destination);ac._send=dl;
    const len=ac.sampleRate*2,buf=ac.createBuffer(1,len,ac.sampleRate),ch=buf.getChannelData(0);let b=0;for(let i=0;i<len;i++){b=b*.985+(Math.random()*2-1)*.02;ch[i]=b*4}
    const src=ac.createBufferSource();src.buffer=buf;src.loop=true;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;
    const gn=ac.createGain();gn.gain.value=.12;const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.07;lg.gain.value=.06;lfo.connect(lg);lg.connect(gn.gain);lfo.start();
    src.connect(lp);lp.connect(gn);gn.connect(master);src.start();
    let step=0;melTimer=setInterval(()=>{if(!ac||!G.snd||document.hidden)return;if(Math.random()<.65){const n=PENTA[[0,2,3,4,1,5,3,2][step++%8]];pluck(n/2,.1,2.4,true)}},2600);
  }catch(e){ac=null}
}
function setSound(v){G.snd=v?1:0;if(master)master.gain.value=v?.55:0;save()}
function pluck(f,vol=.25,dur=1,wet=false,type='triangle'){
  if(!ac||!G.snd)return;const t=ac.currentTime,o=ac.createOscillator(),o2=ac.createOscillator(),gn=ac.createGain(),fl=ac.createBiquadFilter();
  o.type=type;o2.type='sine';o.frequency.value=f;o2.frequency.value=f*2.005;fl.type='lowpass';fl.frequency.setValueAtTime(f*7,t);fl.frequency.exponentialRampToValueAtTime(f*1.4,t+dur);
  gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(vol,t+.007);gn.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(fl);o2.connect(fl);fl.connect(gn);gn.connect(master);if(wet&&ac._send)gn.connect(ac._send);o.start(t);o2.start(t);o.stop(t+dur);o2.stop(t+dur);
}
function noise(dur,f0,f1,vol){
  if(!ac||!G.snd)return;const t=ac.currentTime,n=Math.floor(ac.sampleRate*dur),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  const s=ac.createBufferSource();s.buffer=b;const fl=ac.createBiquadFilter();fl.type='bandpass';fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+dur);fl.Q.value=1.2;
  const gn=ac.createGain();gn.gain.value=vol;s.connect(fl);fl.connect(gn);gn.connect(master);s.start(t);
}
function thump(f=120,dur=.3,vol=.5){if(!ac||!G.snd)return;const t=ac.currentTime,o=ac.createOscillator(),gn=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.3,t+dur);gn.gain.setValueAtTime(vol,t);gn.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(gn);gn.connect(master);o.start(t);o.stop(t+dur+.05)}
const sfx={
  swap(){pluck(392,.08,.18,false,'sine')},bad(){thump(95,.18,.35)},
  match(ch){const i=Math.min(PENTA.length-1,ch+Math.floor(Math.random()*3));pluck(PENTA[i],.22,1.1,true);if(ch>1)pluck(PENTA[Math.min(8,i+2)],.12,1.3,true);noise(.14,2400,600,.07)},
  special(){[4,6,8].forEach((n,i)=>setTimeout(()=>pluck(PENTA[n],.16,1.2,true),i*70))},
  skill(){noise(.4,500,3000,.12);pluck(PENTA[5],.2,1.5,true)},hurt(){noise(.25,900,200,.2);thump(110,.35,.55)},
  win(){[0,2,4,5,7].forEach((n,i)=>setTimeout(()=>pluck(PENTA[n],.28,1.8,true),i*130))},lose(){[4,3,1,0].forEach((n,i)=>setTimeout(()=>pluck(PENTA[n]/2,.25,1.6,true),i*190))},
  hit(){noise(.12,1800,500,.1);thump(180,.12,.25)},ui(){pluck(587.33,.12,.35,false,'sine')},coin(){pluck(880,.14,.5,false,'sine');setTimeout(()=>pluck(1174,.12,.5,false,'sine'),70)}
};

// ---------- scenes ----------
const HOME_WL=560,PLAY_WL=300;
const TOP_HOME=buildTop(HOME_WL,{x:402,y:132,r:90},3),TOP_PLAY=buildTop(PLAY_WL,{x:420,y:86,r:56},9);
const[COMP_HOME,cgH]=mk(W,HOME_WL),[COMP_PLAY,cgP]=mk(W,PLAY_WL);
const GRAIN=buildGrain(),TILES=buildTiles();
const CLOUDS=[];{const R=rng(21);for(let i=0;i<8;i++){const w=130+R()*190,h=22+R()*34;CLOUDS.push({c:buildCloud(w,h,i*13+4,i%3===0?C.cloud2:C.cloud),w,h,x:R()*(W+300),y:30+R()*250,v:3+R()*7,a:.78+R()*.2})}}
let tm=0;
function drawClouds(cg,ymax,mul=1){for(const c of CLOUDS){const y=40+(c.y-30)/250*(ymax*.42),x=((c.x+tm*c.v)%(W+400))-200;cg.globalAlpha=c.a;cg.drawImage(c.c,x,y*mul,c.w,c.h)}cg.globalAlpha=1}
function drawBirds(cg,cx,cy){cg.strokeStyle='rgba(60,36,48,.7)';cg.lineWidth=1.1;const R=rng(77);for(let i=0;i<18;i++){const x=cx+(R()-.5)*190+Math.sin(tm*.2+i)*8,y=cy+(R()-.5)*80+Math.cos(tm*.3+i)*4,f=Math.sin(tm*5+i*2)*2,s=3+R()*3;cg.beginPath();cg.moveTo(x-s,y+f);cg.lineTo(x,y);cg.lineTo(x+s,y+f);cg.stroke()}}

// ---------- UI helpers ----------
let hits=[],pressed=null,toastMsg=null,toastT=0;
function text(s,x,y,size,col,align,weight,stroke){g.font=(weight||'bold')+' '+size+'px '+FONT;g.textAlign=align||'left';g.textBaseline='middle';
  if(stroke){g.lineWidth=stroke;g.strokeStyle='rgba(36,25,34,.85)';g.lineJoin='round';g.strokeText(s,x,y)}g.fillStyle=col||C.cream;g.fillText(s,x,y)}
function hit(x,y,w,h,fn,id){hits.push({x,y,w,h,fn,id})}
function panelBox(x,y,w,h,fill,stroke,r=12){rr(g,x,y,w,h,r);g.fillStyle=fill||C.panel;g.fill();if(stroke!==false){g.strokeStyle=stroke||C.line;g.lineWidth=1.6;g.stroke()}}
function button(id,x,y,w,h,label,fn,o={}){
  const on=o.enabled!==false,pr=pressed===id&&on,oy=pr?1.5:0;
  hit(x,y,w,h,on?fn:()=>{},id);
  const gr=g.createLinearGradient(0,y,0,y+h);
  if(o.kind==='ghost'){gr.addColorStop(0,'rgba(74,48,64,.95)');gr.addColorStop(1,'rgba(54,34,48,.95)')}
  else if(on){gr.addColorStop(0,o.c1||'#e69473');gr.addColorStop(1,o.c2||'#bd6350')}else{gr.addColorStop(0,'#6b5560');gr.addColorStop(1,'#54424d')}
  rr(g,x,y+oy,w,h,o.r||12);g.fillStyle=gr;g.fill();g.strokeStyle=on?C.brass:'rgba(240,207,122,.25)';g.lineWidth=2;g.stroke();
  g.fillStyle='rgba(255,255,255,.12)';rr(g,x+3,y+oy+3,w-6,h*.35,o.r||10);g.fill();
  if(label)text(label,x+w/2,y+h/2+oy,o.size||18,on?'#fff6e4':'#b7a5ad','center','bold',3);
}
function icon(kind,x,y,s=1){
  g.save();g.translate(x,y);g.scale(s,s);
  if(kind==='coins'){g.fillStyle=C.brass;g.beginPath();g.arc(0,0,9,0,TAU);g.fill();g.strokeStyle='#7a5418';g.lineWidth=1.6;g.stroke();g.fillStyle='#7a5418';g.fillRect(-3,-3,6,6);g.fillStyle=C.brass2;g.fillRect(-1.5,-1.5,3,3)}
  if(kind==='wood'){g.fillStyle='#a8764d';rr(g,-10,-6,20,12,3);g.fill();g.strokeStyle='#5d3a22';g.lineWidth=1.5;g.stroke();g.fillStyle='#d3a273';g.beginPath();g.ellipse(7,0,3,5.5,0,0,TAU);g.fill();g.stroke()}
  if(kind==='stone'){g.fillStyle='#9d97a3';g.beginPath();g.moveTo(-9,6);g.lineTo(-6,-5);g.lineTo(2,-8);g.lineTo(9,-2);g.lineTo(8,6);g.closePath();g.fill();g.strokeStyle='#4a4552';g.lineWidth=1.5;g.stroke();g.fillStyle='rgba(255,255,255,.25)';g.fillRect(-5,-3,6,2)}
  if(kind==='ink'){g.fillStyle='#2a1c28';g.beginPath();g.moveTo(0,-9);g.bezierCurveTo(2,-4,8,0,8,4);g.arc(0,4,8,0,Math.PI);g.bezierCurveTo(-8,0,-2,-4,0,-9);g.fill();g.strokeStyle=C.brass2;g.lineWidth=1.2;g.stroke()}
  g.restore();
}
const RES=['coins','wood','stone','ink'];
function costRow(c,x,y,align){
  const items=RES.filter(k=>c[k]>0);let cx=x;const wd=items.length*62;if(align==='center')cx=x-wd/2+10;
  for(const k of items){const ok=G[k]>=c[k];icon(k,cx+8,y,.8);text(String(c[k]),cx+22,y,15,ok?C.cream:'#ff8d7c','left','bold',2);cx+=62}
}
function toast(s){toastMsg=s;toastT=2.2}

// ---------- state ----------
let scr='home',sheet=null,selLv=1,settings=false,confirmReset=0,homeT=0;
const hero={pose:'idle',p:0};
function openSheet(k,id,tab){sheet={k,id,tab:tab||'stats',sel:null,scroll:0,t:0,drag:null};sfx.ui()}
function closeSheet(){sheet=null}
function goHome(){scr='home';B=null;FX.tweens.length=0;FX.waits.length=0;FX.parts.length=0;FX.pops.length=0;FX.beams.length=0;FX.proj.length=0;selLv=Math.min(G.lv,Math.max(1,selLv))}
function startLevel(n){selLv=n;scr='play';sheet=null;FX.tweens.length=0;FX.waits.length=0;FX.parts.length=0;FX.pops.length=0;FX.beams.length=0;FX.proj.length=0;startBattle(n);layoutBoard()}
function layoutBoard(){B.cs=Math.min(60,Math.floor(504/B.w),Math.floor(494/B.h));B.ox=(W-B.cs*B.w)/2;B.oy=372+(494-B.cs*B.h)/2;B.arenaY=PLAY_WL;const r=B.enemy.boss?64:50;B.ex=396;B.ey=PLAY_WL-r-22;B.er=r}
function heroCos(){return G.cos}
function gearTier(){const b=gearOf('brush'),r=gearOf('robe');return{brush:b?b.rar:0,robe:r?r.rar:0}}

// ---------- HOME ----------
function towerLeft(cg,lvl,ghost,dir){
  cg.save();if(ghost)cg.globalAlpha=.28;
  const X=dir>0?-16:W+16-176;
  const h=170+lvl*26;
  if(dir<0){cg.translate(W,0);cg.scale(-1,1);}
  const x0=-16;
  archBlock(cg,x0,HOME_WL,176,h,C.terra,C.terra2,{aw:.52,ah:h*.7,hole:'#b4634f',top:'#e5a082',line:'rgba(255,220,190,.6)'});
  if(lvl>=2)archBlock(cg,x0+10,HOME_WL-h-4,120,lvl*16+10,'#d68468','#b9654f',{aw:.4,ah:(lvl*16+10)*.65,hole:'#a85a48',top:'#e39c7e'});
  if(lvl>=3){cg.strokeStyle=C.brass;cg.lineWidth=2.5;const ty=HOME_WL-h-lvl*16-24;cg.beginPath();cg.moveTo(60,ty+22);cg.lineTo(60,ty);cg.stroke();cg.fillStyle=C.brass;cg.beginPath();cg.arc(60,ty-3,5,0,TAU);cg.fill()}
  if(lvl>=4){archBlock(cg,x0+170,HOME_WL,60,h*.55,'#d98a6c','#bf6e58',{aw:.5,hole:'#b4634f',top:'#e5a082'})}
  if(lvl>=5){const gl=cg.createRadialGradient(56,HOME_WL-h*.4,4,56,HOME_WL-h*.4,70);gl.addColorStop(0,'rgba(255,214,140,.55)');gl.addColorStop(1,'rgba(255,214,140,0)');cg.fillStyle=gl;cg.fillRect(-20,HOME_WL-h,160,h)}
  if(!ghost){cg.fillStyle='rgba(60,25,35,.18)';for(let i=1;i<5;i++)cg.fillRect(x0,HOME_WL-i*(h/5),176*.8,1.5)}
  cg.restore();
  if(!ghost)wheelPost(cg,dir>0?152:W-152,HOME_WL,1,dir>0?1:-1);
  else{cg.save();cg.globalAlpha=.3;wheelPost(cg,dir>0?152:W-152,HOME_WL,1,dir>0?1:-1);cg.restore()}
}
function shrineArt(cg,lvl,ghost,X,Y){
  cg.save();if(ghost)cg.globalAlpha=.34;
  cg.fillStyle=C.plum;cg.fillRect(X-62,Y-5,124,6);
  const pil=(x)=>{cg.fillStyle=C.terra;cg.fillRect(x-4,Y-5-62-lvl*4,8,62+lvl*4);cg.fillStyle=C.terra2;cg.fillRect(x+1,Y-5-62-lvl*4,3,62+lvl*4)};
  pil(X-30);pil(X+30);const top=Y-5-62-lvl*4;
  cg.fillStyle=C.terra;cg.beginPath();cg.moveTo(X-50,top-4);cg.quadraticCurveTo(X,top+4,X+50,top-4);cg.lineTo(X+46,top+6);cg.quadraticCurveTo(X,top+12,X-46,top+6);cg.fill();
  cg.fillStyle=C.terra2;cg.fillRect(X-38,top+14,76,6);
  if(lvl>=2){cg.fillStyle=C.brass;cg.beginPath();cg.arc(X,top+26,5,0,TAU);cg.fill();cg.strokeStyle=C.brass;cg.lineWidth=1.5;cg.beginPath();cg.moveTo(X,top+20);cg.lineTo(X,top+14);cg.stroke()}
  if(lvl>=3){cg.fillStyle=C.terra3;cg.fillRect(X-24,Y-9,48,4);cg.fillRect(X-18,Y-13,36,4)}
  if(lvl>=4)for(const s of[-1,1]){cg.fillStyle='rgba(255,210,130,.9)';cg.beginPath();cg.ellipse(X+s*46,Y-18,5,7,0,0,TAU);cg.fill();cg.fillStyle=C.plum2;cg.fillRect(X+s*46-1,Y-12,2,8)}
  if(lvl>=5){const gl=cg.createRadialGradient(X,top-14,2,X,top-14,34);gl.addColorStop(0,'rgba(255,220,150,.9)');gl.addColorStop(1,'rgba(255,220,150,0)');cg.fillStyle=gl;cg.fillRect(X-40,top-50,80,70)}
  cg.restore();
}
function drawHomeWorld(){
  const cg=cgH;cg.clearRect(0,0,W,HOME_WL);cg.drawImage(TOP_HOME,0,0,W,HOME_WL);drawClouds(cg,HOME_WL);drawBirds(cg,320,330);
  towerLeft(cg,Math.max(1,G.b.dojo),!G.b.dojo,1);towerLeft(cg,Math.max(1,G.b.workshop),!G.b.workshop,-1);
  // plank
  cg.fillStyle=C.plum2;cg.fillRect(196,HOME_WL,150,9);cg.fillStyle=C.plum;cg.fillRect(196,HOME_WL,150,3);
  drawHero(cg,272,HOME_WL+1,.98,tm,hero.pose,hero.p,heroCos(),0,gearTier());
}
function islet(x,y,w,ghost){
  g.save();if(ghost)g.globalAlpha=.4;
  g.fillStyle='rgba(60,45,60,.25)';g.beginPath();g.ellipse(x+w/2,y+26,w*.62,9,0,0,TAU);g.fill();
  g.fillStyle=C.terra;rr(g,x,y,w,14,4);g.fill();g.fillStyle=C.terra3;g.fillRect(x,y+10,w,16);g.fillStyle='rgba(255,230,210,.25)';g.fillRect(x+4,y+1,w-8,2);
  g.fillStyle='rgba(247,226,206,.5)';g.fillRect(x-6,y+24,w+12,2);g.restore();
}
function tree(x,y,s,col){g.fillStyle=C.plum2;g.fillRect(x-2*s,y-18*s,4*s,18*s);g.fillStyle=col;for(let i=0;i<4;i++){const r=(14-i*2.5)*s;g.beginPath();g.arc(x+(i%2?5:-5)*s,y-26*s-i*7*s,r,0,TAU);g.fill()}g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.arc(x-6*s,y-34*s,5*s,0,TAU);g.fill()}
function drawGardenIslet(){
  const l=G.b.garden,x=24,y=690,w=190;islet(x,y,w,!l);if(!l)return;
  const cols=['#e99a86','#ec8a74','#f0a28f'];
  tree(x+54,y,1+l*.06,cols[0]);if(l>=2)tree(x+138,y,.9+l*.05,cols[1]);if(l>=3)tree(x+98,y,.75,cols[2]);
  if(l>=2){g.fillStyle=C.plum;g.fillRect(x+90,y-16,6,16);g.fillStyle='#ffd28a';g.fillRect(x+88,y-26,10,10);g.fillStyle=C.plum2;g.fillRect(x+86,y-28,14,3)}
  if(l>=4){g.fillStyle='#6f9a8a';g.beginPath();g.ellipse(x+110,y+6,18,4,0,0,TAU);g.fill()}
  for(let i=0;i<l*2;i++){const a=tm*.5+i*1.3;g.fillStyle='#f2c9bd';g.globalAlpha=.7;g.beginPath();g.ellipse(x+30+((a*20+i*37)%160),y-10-((a*9+i*21)%50),2.4,1.6,a,0,TAU);g.fill();g.globalAlpha=1}
  const st=gardenStored();if(st>0){icon('coins',x+w-14,y-26+Math.sin(tm*3)*2,1.1);text(String(st),x+w-26,y-26,14,C.cream,'right','bold',3)}
}
function drawWardrobeIslet(){
  const l=G.b.wardrobe,x=326,y=690,w=190;islet(x,y,w,!l);if(!l)return;
  g.fillStyle=C.terra2;g.fillRect(x+30,y-70,6,70);g.fillRect(x+w-36,y-70,6,70);g.fillStyle=C.terra;g.fillRect(x+22,y-76,w-44,8);
  const sc=COS.scarf;for(let i=0;i<Math.min(5,l+1);i++){const bx=x+46+i*25,s=sc[(i+G.cos.scarf)%sc.length];g.fillStyle=s.a;g.beginPath();g.moveTo(bx,y-68);g.lineTo(bx+16,y-68);g.lineTo(bx+16+Math.sin(tm*2+i)*3,y-32);g.lineTo(bx+8,y-38);g.lineTo(bx+Math.sin(tm*2+i)*3,y-32);g.closePath();g.fill()}
}
function pin(x,y,lvl,affordable,id){
  const by=y+Math.sin(tm*2+x)*2;g.save();
  if(affordable&&lvl<MAXB){g.fillStyle='rgba(255,226,150,.28)';g.beginPath();g.arc(x,by,22+Math.sin(tm*4)*2.5,0,TAU);g.fill()}
  g.fillStyle=lvl?C.panel2:'rgba(60,40,54,.9)';g.beginPath();g.arc(x,by,16,0,TAU);g.fill();g.strokeStyle=C.brass;g.lineWidth=2;g.stroke();
  text(lvl?String(lvl):'+',x,by+1,lvl?16:22,C.brass2,'center');text(BUILD[id].n,x,by+28,12,'#fbe9d6','center','bold',3.5);g.restore();
}
const HOME_BUILD=[['dojo',[0,260,210,300],[88,HOME_WL-215]],['workshop',[330,260,210,300],[452,HOME_WL-215]],['shrine',[205,620,130,130],[270,614]],['garden',[20,630,200,110],[118,650]],['wardrobe',[322,630,200,110],[424,650]]];
function renderHome(){
  homeT+=0;drawHomeWorld();g.drawImage(COMP_HOME,0,0,W,HOME_WL);drawWater(g,COMP_HOME,HOME_WL,tm);
  drawGardenIslet();drawWardrobeIslet();
  g.save();g.translate(270,742);g.scale(1.35,1.35);g.fillStyle='rgba(60,45,60,.25)';g.beginPath();g.ellipse(0,2,70,7,0,0,TAU);g.fill();shrineArt(g,G.b.shrine,!G.b.shrine,0,0);g.fillStyle='rgba(247,226,206,.5)';g.fillRect(-60,1,120,1.5);g.restore();
  if(!sheet){
    for(const[id,r,p]of HOME_BUILD){hit(r[0],r[1],r[2],r[3],()=>{openSheet('build',id);},'b'+id);const lv=G.b[id],can=lv<MAXB&&canPay(bcost(id,lv));pin(p[0],p[1],lv,can,id)}
    hit(205,HOME_WL-170,140,172,()=>openSheet('hero',null,'stats'),'hero');
  }
  // top bar
  g.fillStyle='rgba(40,26,40,.55)';g.fillRect(0,0,W,52);
  RES.forEach((k,i)=>{icon(k,24+i*132,26,1);text(String(G[k]),42+i*132,26,18,C.cream,'left','bold',3)});
  // level / xp
  const need=xpNeed(G.clv);text('INK',W/2,92,40,'#f6e3d0','center','bold',0);g.letterSpacing='0px';
  text('Lv '+G.clv+(G.name?'  '+G.name:''),20,66,16,C.brass2,'left','bold',3);rr(g,62,79,130,12,6);g.fillStyle='rgba(30,18,30,.6)';g.fill();rr(g,62,79,Math.max(6,130*G.xp/need),12,6);g.fillStyle=C.brass;g.fill();
  if(G.pts>0)text(G.pts+' stat points',20,106,14,'#ffd9a8','left','bold',3);
  hit(486,66,40,40,()=>{settings=true;sfx.ui()},'gear');g.fillStyle=C.panel2;g.beginPath();g.arc(506,86,17,0,TAU);g.fill();g.strokeStyle=C.brass;g.lineWidth=2;g.stroke();
  g.fillStyle=C.brass2;for(let i=0;i<8;i++){const a=i*TAU/8;g.fillRect(506+Math.cos(a)*9-2,86+Math.sin(a)*9-2,4,4)}g.fillStyle=C.panel2;g.beginPath();g.arc(506,86,5,0,TAU);g.fill();
  // bottom controls
  if(!sheet){
    const gx=W/2;button('prev',22,850,52,64,'‹',()=>{selLv=Math.max(1,selLv-1);sfx.ui()},{enabled:selLv>1,size:30,kind:'ghost'});
    button('next',W-74,850,52,64,'›',()=>{selLv=Math.min(G.lv,selLv+1);sfx.ui()},{enabled:selLv<G.lv,size:30,kind:'ghost'});
    button('play',gx-120,844,240,76,'',()=>{initAudio();startLevel(selLv)},{});
    text('SET SAIL',gx,870,26,'#fff6e4','center','bold',4);text('Level '+selLv+(selLv===G.lv?'':'  (replay)'),gx,900,15,'#ffe7c8','center','bold',3);
    const hb=G.pts>0;button('hero',22,772,104,44,'Hero',()=>openSheet('hero',null,'stats'),{size:18,kind:'ghost'});if(hb){g.fillStyle=C.coral;g.beginPath();g.arc(120,776,10,0,TAU);g.fill();text('!',120,777,14,'#fff','center')}
  }
}

// ---------- PLAY ----------
function abilGlyph(k,x,y,col){
  g.save();g.translate(x,y);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=2;g.lineCap='round';
  if(k==='strike'){g.beginPath();g.moveTo(-5,5);g.lineTo(5,-5);g.stroke();g.beginPath();g.moveTo(-6,-1);g.lineTo(-1,4);g.stroke()}
  if(k==='shield'){g.beginPath();g.moveTo(0,-6);g.lineTo(5,-3);g.lineTo(4,3);g.lineTo(0,6);g.lineTo(-4,3);g.lineTo(-5,-3);g.closePath();g.fill()}
  if(k==='heal'){g.fillRect(-1.6,-6,3.2,12);g.fillRect(-6,-1.6,12,3.2)}
  if(k==='drain'){g.beginPath();g.moveTo(-5,-6);g.lineTo(5,-6);g.lineTo(0,0);g.closePath();g.moveTo(-5,6);g.lineTo(5,6);g.lineTo(0,0);g.closePath();g.fill()}
  g.restore();
}
const ABIL_COL={strike:'#ff9a86',shield:'#9fd8d0',heal:'#b6d89a',drain:'#d8b8ff'};
function renderPlay(){
  const cg=cgP,e=B.enemy,f=B.foe,hs=B.hero;
  cg.clearRect(0,0,W,PLAY_WL);cg.drawImage(TOP_PLAY,0,0,W,PLAY_WL);drawClouds(cg,PLAY_WL,.8);drawBirds(cg,300,200);
  cg.fillStyle=C.plum2;cg.fillRect(8,PLAY_WL,250,9);cg.fillStyle=C.plum;cg.fillRect(8,PLAY_WL,250,3);
  drawHero(cg,118,PLAY_WL+1,1.04,tm,hs.pose,hs.p,heroCos(),hs.flash,gearTier());
  if(f.dead<1){
    const warn=e.abs.some(a=>a.cd===1)&&!B.result;
    cg.save();cg.globalAlpha=1-f.dead;cg.translate(B.ex-(f.lunge||0)*150,B.ey);const sc=1+f.dead*.25;cg.scale(sc,sc);
    if(warn){cg.strokeStyle='rgba(255,110,90,'+(.45+.35*Math.sin(tm*9))+')';cg.lineWidth=4;cg.beginPath();cg.arc(0,0,B.er*1.45,0,TAU);cg.stroke()}
    drawEnemy(cg,0,0,B.er,tm,e.kind,e.boss,f.flash,ENEMY_EYE[e.kind]);
    if(e.shield>0){cg.strokeStyle='rgba(159,216,208,.85)';cg.lineWidth=3;cg.setLineDash([10,7]);cg.beginPath();cg.arc(0,0,B.er*1.38,tm,tm+TAU);cg.stroke();cg.setLineDash([])}
    cg.restore()}
  g.drawImage(COMP_PLAY,0,0,W,PLAY_WL);drawWater(g,COMP_PLAY,PLAY_WL,tm,.1);
  g.save();if(B.shake>0)g.translate((Math.random()-.5)*10*B.shake,(Math.random()-.5)*10*B.shake);
  // top HUD
  g.fillStyle='rgba(40,26,40,.5)';g.fillRect(0,0,W,54);
  button('back',10,8,40,40,'',()=>{sfx.ui();goHome()},{kind:'ghost',r:20});g.strokeStyle=C.cream;g.lineWidth=2.4;g.beginPath();g.moveTo(21,19);g.lineTo(39,37);g.moveTo(39,19);g.lineTo(21,37);g.stroke();
  text('Level '+B.n,W/2,18,20,C.cream,'center','bold',3);text(LEVEL_NAMES[B.type],W/2,40,13,'#f0cf9a','center','bold',3);
  panelBox(W-118,10,108,36,C.panel2);text('Moves',W-106,28,12,'#e8c9a0','left','bold');text(String(Math.max(0,B.moves)),W-22,28,22,B.moves<=4?'#ff8d7c':C.cream,'right','bold',3);
  // objective panel (collect / blot)
  if(B.type==='collect'){B.coll.forEach((q,i)=>{const x=W-200+i*100,y=62;panelBox(x,y,92,44,'rgba(40,26,40,.75)');g.drawImage(TILES[q.c],x+4,y+2,40,40);text(Math.min(q.got,q.need)+'/'+q.need,x+48,y+23,17,q.got>=q.need?C.sage:C.cream,'left','bold',3)})}
  if(B.type==='blot'){const x=W-150,y=62;panelBox(x,y,140,44,'rgba(40,26,40,.75)');g.fillStyle=C.ink;g.beginPath();g.arc(x+24,y+22,14,0,TAU);g.fill();g.fillStyle='#4a3347';g.beginPath();g.arc(x+20,y+18,6,0,TAU);g.fill();text(B.blotsLeft+' blots',x+46,y+23,17,C.cream,'left','bold',3)}
  // bars under the arena
  const by=PLAY_WL+20;
  bar(22,by,236,16,B.hp/B.maxhp,'#7fc0a0',(G.name||'Painter')+'  '+Math.ceil(B.hp)+'/'+B.maxhp);
  let lab;if(B.type==='foe')lab=e.name+'  '+Math.ceil(Math.max(0,f.shown))+'/'+e.max;
  else if(B.type==='blot')lab=e.name+' · clear the ink blots: '+B.blotsLeft+' left';
  else{let n=0,d=0;for(const q of B.coll){n+=Math.min(q.got,q.need);d+=q.need}lab=e.name+' · pigments '+n+'/'+d}
  bar(282,by,236,16,barFrac(),e.shield>0?'#9fd8d0':C.coral,lab);
  if(e.shield>0){g.fillStyle='rgba(159,216,208,.9)';rr(g,282,by-3,236*clamp(e.shield/e.max,0,1),4,2);g.fill()}
  // enemy ability chips
  let cx=282;for(const a of e.abs){const warn=a.cd===1;rr(g,cx,by+22,72,24,12);g.fillStyle=warn?'rgba(120,40,40,.9)':'rgba(40,26,40,.82)';g.fill();g.strokeStyle=warn?'#ff9a86':C.line;g.lineWidth=1.4;g.stroke();
    abilGlyph(a.k,cx+14,by+34,ABIL_COL[a.k]);text(ABIL_NAME[a.k]+' '+a.cd,cx+26,by+35,12,warn?'#ffd0c4':C.cream,'left','bold');cx+=78}
  g.restore();
  drawBoard();drawSkills();
  // projectiles: ink comets flying to the enemy
  for(const q of FX.proj){const p=clamp(q.t/q.d,0,1);const cx_=(q.x0+q.x1)/2,cy_=Math.min(q.y0,q.y1)-90;
    for(let k=7;k>=0;k--){const pp=clamp(p-k*.035,0,1),u=1-pp,x=u*u*q.x0+2*u*pp*cx_+pp*pp*q.x1,y=u*u*q.y0+2*u*pp*cy_+pp*pp*q.y1,r=(q.big?9:6)*(1-k/9);
      g.globalAlpha=.9-k*.1;g.fillStyle=k===0?'#fff4dc':(q.big?C.brass2:'#2c1d29');g.beginPath();g.arc(x,y,Math.max(1,r),0,TAU);g.fill();if(k<3){g.fillStyle='rgba(233,114,90,.5)';g.beginPath();g.arc(x,y,r*1.7,0,TAU);g.fill()}}g.globalAlpha=1}
  for(const q of FX.beams){const a=Math.min(1,q.l*4);g.save();g.globalAlpha=a;g.fillStyle=C.brass2;
    if(q.k==='row')g.fillRect(B.ox,B.oy+q.y*B.cs+B.cs*.3,B.w*B.cs,B.cs*.4);if(q.k==='col')g.fillRect(B.ox+q.x*B.cs+B.cs*.3,B.oy,B.cs*.4,B.h*B.cs);
    if(q.k==='ring'||q.k==='orb'){const p=cellPos(q.x,q.y);g.strokeStyle=C.brass2;g.lineWidth=6;g.beginPath();g.arc(p.x,p.y,B.cs*(q.k==='orb'?3:2)*(1-q.l*1.5),0,TAU);g.stroke()}
    if(q.k==='sq'){const k=1+(.55-q.l)*1.4,cx0=B.ox+(q.x+1)*B.cs,cy0=B.oy+(q.y+1)*B.cs,sz=B.cs*k;g.strokeStyle=C.brass2;g.lineWidth=5;g.strokeRect(cx0-sz,cy0-sz,sz*2,sz*2)}
    g.restore()}
  if(B.intro>0){g.save();g.globalAlpha=Math.min(1,B.intro*1.2);panelBox(50,150,440,128,'rgba(46,30,42,.92)');text('Level '+B.n,W/2,180,30,C.cream,'center','bold',0);text(e.name+' appears!',W/2,214,20,'#ffb89e','center','bold');text(B.type==='blot'?'Clear tiles ON the dark blots to cleanse them':B.type==='collect'?'Collect the pigments shown at the top':ENEMY_TIP[e.kind],W/2,244,13,'#f0cf9a','center','bold');g.restore()}
  if(B.n<=2&&B.intro<=0&&!B.busy&&B.moves>=B.movesMax-1)text('Swipe to swap · match 3, or a 2×2 square for a bonus!',W/2,950,14,C.cream,'center','bold',4);
  if(B.skillMode)text('Tap a tile for '+SKILLS[B.skillMode].n,W/2,362,17,C.brass2,'center','bold',4);
  if(B.result)drawResult();
}
function bar(x,y,w,h,p,col,label){rr(g,x,y,w,h,h/2);g.fillStyle='rgba(30,18,30,.65)';g.fill();rr(g,x,y,Math.max(h,w*clamp(p,0,1)),h,h/2);g.fillStyle=col;g.fill();g.strokeStyle=C.line;g.lineWidth=1.2;rr(g,x,y,w,h,h/2);g.stroke();if(label)text(label,x+w/2,y+h/2+1,11,'#fff6e4','center','bold',3)}
function drawBoard(){
  const cs=B.cs;
  for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){if(!B.mask[y][x])continue;const px=B.ox+x*cs,py=B.oy+y*cs;
    g.fillStyle='rgba(44,29,41,.9)';g.fillRect(px+1,py+1,cs-2,cs-2);g.fillStyle=(x+y)%2?'rgba(255,230,210,.045)':'rgba(255,230,210,.0)';g.fillRect(px+1,py+1,cs-2,cs-2);
    g.strokeStyle='rgba(240,207,122,.12)';g.lineWidth=1;g.strokeRect(px+.5,py+.5,cs-1,cs-1)}
  g.strokeStyle=C.line;g.lineWidth=2.4;g.lineCap='round';g.beginPath();
  for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){if(!B.mask[y][x])continue;const px=B.ox+x*cs,py=B.oy+y*cs;
    if(!inb(x,y-1)){g.moveTo(px,py);g.lineTo(px+cs,py)}if(!inb(x,y+1)){g.moveTo(px,py+cs);g.lineTo(px+cs,py+cs)}if(!inb(x-1,y)){g.moveTo(px,py);g.lineTo(px,py+cs)}if(!inb(x+1,y)){g.moveTo(px+cs,py);g.lineTo(px+cs,py+cs)}}
  g.stroke();
  // blots
  for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){if(!B.blot[y][x])continue;const p=cellPos(x,y),r=cs*.46;g.fillStyle='rgba(20,10,22,.78)';g.beginPath();for(let i=0;i<14;i++){const a=i/14*TAU,rr_=r*(.8+.22*Math.sin(i*2.7+x*3+y));i?g.lineTo(p.x+Math.cos(a)*rr_,p.y+Math.sin(a)*rr_):g.moveTo(p.x+Math.cos(a)*rr_,p.y+Math.sin(a)*rr_)}g.closePath();g.fill()}
  // tiles
  for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){const t=B.tiles[y][x];if(t)drawTile(t)}
  for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){if(!B.blot[y][x])continue;const p=cellPos(x,y),r=cs*.47,pu=.5+.5*Math.sin(tm*4+x+y);
    g.fillStyle='rgba(22,10,26,.62)';g.beginPath();for(let i=0;i<14;i++){const a=i/14*TAU,rr_=r*(.82+.2*Math.sin(i*2.7+x*3+y));i?g.lineTo(p.x+Math.cos(a)*rr_,p.y+Math.sin(a)*rr_):g.moveTo(p.x+Math.cos(a)*rr_,p.y+Math.sin(a)*rr_)}g.closePath();g.fill();
    g.strokeStyle='rgba(233,114,90,'+(.45+.4*pu)+')';g.lineWidth=2.4;g.setLineDash([5,4]);g.beginPath();g.arc(p.x,p.y,cs*.46,tm*.8,tm*.8+TAU);g.stroke();g.setLineDash([])}
  if(B.sel){const p=cellPos(B.sel[0],B.sel[1]);g.strokeStyle=C.brass2;g.lineWidth=3;rr(g,p.x-cs/2+2,p.y-cs/2+2,cs-4,cs-4,8);g.stroke()}
  if(B.hint&&!B.busy){const al=.5+.4*Math.sin(tm*6);g.strokeStyle='rgba(255,226,150,'+al+')';g.lineWidth=3;for(const h of B.hint){const p=cellPos(h[0],h[1]);rr(g,p.x-cs/2+3,p.y-cs/2+3,cs-6,cs-6,8);g.stroke()}}
  // particles & popups
  for(const q of FX.parts){g.globalAlpha=Math.min(1,q.l*2.2);g.fillStyle=q.col;if(q.kind==='petal'){g.save();g.translate(q.x,q.y);g.rotate(q.rot);g.beginPath();g.ellipse(0,0,q.r,q.r*.5,0,0,TAU);g.fill();g.restore()}else{g.beginPath();g.arc(q.x,q.y,Math.max(.4,q.r),0,TAU);g.fill()}}g.globalAlpha=1;
  for(const q of FX.pops){g.globalAlpha=Math.min(1,q.l*2);text(q.s,q.x,q.y,q.size,q.col,'center','bold',4)}g.globalAlpha=1;
}
function drawTile(t){
  const cs=B.cs,px=B.ox+(t.x+.5)*cs,py=B.oy+(t.y+.5)*cs-(t.bounce?Math.sin(t.bounce*30)*t.bounce*14:0);
  let a=t.a;if(t.y<t.ty-.001||t.intro)a*=clamp(t.y-t.top+1,0,1);if(a<=.01)return;
  const sz=cs*.96*t.s;g.save();g.globalAlpha=a;g.translate(px,py);if(t.rot)g.rotate(t.rot);
  if(t.sp===4){const r=sz*.4;g.fillStyle=C.cloud;g.beginPath();g.arc(0,0,r*1.05,0,TAU);g.fill();g.fillStyle=C.plum2;g.beginPath();g.arc(r*.14,-r*.1,r*.88,0,TAU);g.fill();
    g.strokeStyle=C.brass2;g.lineWidth=2.4;g.beginPath();g.arc(0,0,r*1.25+Math.sin(tm*4)*1.2,0,TAU);g.stroke();g.fillStyle='rgba(255,220,150,.5)';g.beginPath();g.arc(0,0,r*1.7,0,TAU);g.globalAlpha=a*(.12+.08*Math.sin(tm*4));g.fill();g.globalAlpha=a}
  else{g.drawImage(TILES[t.c],-sz/2,-sz/2,sz,sz);
    if(t.sp){const pulse=1+.05*Math.sin(tm*5);g.strokeStyle=C.brass2;g.lineWidth=2.6;rr(g,-sz*.46*pulse,-sz*.46*pulse,sz*.92*pulse,sz*.92*pulse,sz*.18);g.stroke();
      g.fillStyle=C.brass2;g.strokeStyle='rgba(60,30,20,.8)';g.lineWidth=1.2;
      const ar=(dx,dy)=>{g.save();g.translate(dx*sz*.34,dy*sz*.34);g.rotate(Math.atan2(dy,dx));g.beginPath();g.moveTo(5,0);g.lineTo(-3,-5);g.lineTo(-3,5);g.closePath();g.fill();g.stroke();g.restore()};
      if(t.sp===1){ar(-1,0);ar(1,0)}if(t.sp===2){ar(0,-1);ar(0,1)}
      if(t.sp===3){for(let i=0;i<4;i++)ar(Math.cos(i*Math.PI/2+Math.PI/4)*1.0,Math.sin(i*Math.PI/2+Math.PI/4)*1.0)}}}
  g.restore();
}
function drawSkills(){
  const eq=G.skEq.filter(id=>G.sk[id]).slice(0,3),w=158,gap=11,x0=(W-(eq.length*w+(eq.length-1)*gap))/2;
  eq.forEach((id,i)=>{const x=x0+i*(w+gap),y=872,cd=B.cd[id]||0,on=!cd&&!B.busy&&!B.result,act=B.skillMode===id;
    hit(x,y,w,64,()=>{if(!on)return;if(id==='mend'||id==='gust'){useSkill(id)}else{B.skillMode=act?null:id;sfx.ui()}},'sk'+id);
    rr(g,x,y,w,64,12);g.fillStyle=act?'#8e4a44':C.panel2;g.fill();g.strokeStyle=act?C.brass2:C.line;g.lineWidth=act?3:1.6;g.stroke();
    text(SKILLS[id].n,x+w/2,y+22,16,cd?'#a8949f':C.cream,'center','bold',2);text(cd?'ready in '+cd:'READY',x+w/2,y+44,12,cd?'#d0a690':C.sage,'center','bold');
    if(cd){g.fillStyle='rgba(30,18,30,.5)';rr(g,x,y,w,64,12);g.fill()}});
  if(!eq.length)text('Equip skills at the Shrine / Hero menu',W/2,900,14,C.cream,'center','bold',3);
}
function drawResult(){
  const R=B.result,dl=R.win?1.3:.5;if(B.resultT<dl)return;const t=Math.min(1,(B.resultT-dl)*2.5);
  g.fillStyle='rgba(24,14,26,'+.62*t+')';g.fillRect(0,0,W,H);hit(0,0,W,H,()=>{},'resbg');
  const rows=[R.coins,R.wood,R.stone,R.ink].filter(Boolean).length,x=40,w=460,h=R.win?(122+rows*36+34+(R.up?34:0)+(R.gear?100:0)+84):340,y=(H-h)/2-30;
  g.save();g.globalAlpha=t;g.translate(0,(1-t)*40);panelBox(x,y,w,h);
  text(R.win?'VICTORY':'DEFEAT',W/2,y+44,38,R.win?C.brass2:'#ff9a86','center','bold',0);
  text(R.win?(G.name||'The painter')+' cleanses the ink.':'The ink spirits prevail...',W/2,y+80,15,'#e8c9a0','center','bold');
  let ry=y+122;const row=(k,v)=>{if(!v)return;icon(k,W/2-70,ry,1.1);text('+'+v,W/2-48,ry,22,C.cream,'left','bold',3);ry+=36};
  row('coins',R.coins);row('wood',R.wood);row('stone',R.stone);row('ink',R.ink);
  text('+'+R.xp+' XP',W/2-60,ry,20,'#cfe9d6','left','bold',3);ry+=34;
  if(R.up)text('LEVEL UP!  +'+R.up*2+' stat points',W/2,ry,18,C.brass2,'center','bold',3),ry+=34;
  if(R.gear){const it=R.gear;panelBox(x+40,ry,w-80,86,C.panel2,RAR_COL[it.rar]);text(it.name,W/2,ry+24,17,RAR_COL[it.rar],'center','bold',2);text(RAR[it.rar]+' '+SLOT_NAME[it.slot]+'  ·  '+statLine(it.st),W/2,ry+50,13,C.cream,'center','bold');if(it.relic)text(RELICS[it.relic].n+': '+RELICS[it.relic].d,W/2,ry+70,11,'#e8c9a0','center','bold');ry+=100}
  const by=y+h-76;
  if(R.win){button('rnext',x+24,by,(w-60)/2,52,'Next Level',()=>{sfx.ui();startLevel(Math.min(B.n+1,G.lv))},{size:17});button('rhome',x+w/2+6,by,(w-60)/2,52,'Home',()=>{sfx.ui();goHome()},{size:17,kind:'ghost'})}
  else{button('rretry',x+24,by,(w-60)/2,52,'Try Again',()=>{sfx.ui();startLevel(B.n)},{size:17});button('rhome',x+w/2+6,by,(w-60)/2,52,'Home',()=>{sfx.ui();goHome()},{size:17,kind:'ghost'})}
  g.restore();
}
const statLine=st=>Object.keys(st).map(k=>'+'+st[k]+' '+STAT_NAME[k]).join(' ');

// ---------- SHEETS (hero + buildings) ----------
let SX=12,SY=118,SW=516,SH=780;
function sheetFrame(title,sub){
  hit(0,0,W,H,()=>closeSheet(),'sheetbg');g.fillStyle='rgba(24,14,26,.55)';g.fillRect(0,0,W,H);
  const k=ease(Math.min(1,sheet.t*5)),oy=(1-k)*60;g.save();g.translate(0,oy);
  hit(SX,SY,SW,SH,()=>{},'sheetbody');panelBox(SX,SY,SW,SH);
  if(title){text(title,SX+22,SY+30,26,C.cream,'left','bold',0);if(sub)text(sub,SX+22,SY+56,13,'#e8c9a0','left','bold')}
  button('sclose',SX+SW-52,SY+10,40,40,'',()=>closeSheet(),{kind:'ghost',r:20});g.strokeStyle=C.cream;g.lineWidth=2.4;g.beginPath();g.moveTo(SX+SW-41,SY+21);g.lineTo(SX+SW-23,SY+39);g.moveTo(SX+SW-23,SY+21);g.lineTo(SX+SW-41,SY+39);g.stroke();
  return oy;
}
function renderSheet(){
  sheet.t+=1/60;
  if(sheet.k==='hero'){SY=34;SH=892;heroSheet()}else{SY=118;SH=780;buildSheet()}
  g.restore();
}
function tabs(list,y){const w=(SW-28)/list.length;list.forEach(([id,label],i)=>{const x=SX+14+i*w,on=sheet.tab===id;hit(x,y,w-6,38,()=>{sheet.tab=id;sheet.sel=null;sheet.scroll=0;sfx.ui()},'tab'+id);
  rr(g,x,y,w-6,38,10);g.fillStyle=on?'#c4624e':C.panel2;g.fill();g.strokeStyle=on?C.brass2:C.line;g.lineWidth=on?2:1.2;g.stroke();text(label,x+(w-6)/2,y+20,15,on?'#fff6e4':'#d9c3b4','center','bold',on?2:0)})}
function slotGlyph(sl,x,y,col){
  g.save();g.translate(x,y);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=2.4;g.lineCap='round';
  if(sl==='brush'){g.beginPath();g.moveTo(-10,10);g.lineTo(6,-6);g.stroke();g.beginPath();g.moveTo(6,-6);g.quadraticCurveTo(14,-14,10,-12);g.quadraticCurveTo(12,-6,6,-6);g.fill();g.beginPath();g.ellipse(9,-9,4,7,.8,0,TAU);g.fill()}
  if(sl==='robe'){g.beginPath();g.moveTo(-5,-11);g.lineTo(5,-11);g.lineTo(13,-4);g.lineTo(9,0);g.lineTo(9,11);g.lineTo(-9,11);g.lineTo(-9,0);g.lineTo(-13,-4);g.closePath();g.fill();g.strokeStyle='rgba(30,18,30,.7)';g.lineWidth=1.6;g.beginPath();g.moveTo(0,-11);g.lineTo(0,11);g.stroke()}
  if(sl==='charm'){g.beginPath();g.arc(0,-3,8,0,TAU);g.stroke();g.beginPath();g.moveTo(0,5);g.lineTo(0,12);g.stroke();g.beginPath();g.arc(0,-3,2.4,0,TAU);g.fill()}
  g.restore();
}
function heroSheet(){
  const st=stats();sheetFrame(null);
  const fx=SX+12,fy=SY+12,fw=SW-24,fh=330,sh=272,k=fw/540;
  g.save();rr(g,fx,fy,fw,fh,14);g.clip();
  g.drawImage(TOP_HOME,0,HOME_WL-sh/k,540,sh/k,fx,fy,fw,sh);
  let gr=g.createLinearGradient(0,fy+sh,0,fy+fh);gr.addColorStop(0,'#a3b8b4');gr.addColorStop(1,'#5b8186');g.fillStyle=gr;g.fillRect(fx,fy+sh,fw,fh-sh);
  g.fillStyle='rgba(247,226,206,.5)';g.fillRect(fx,fy+sh,fw,1.5);
  g.fillStyle=C.plum2;g.fillRect(fx+fw/2-120,fy+sh,240,8);g.fillStyle=C.plum;g.fillRect(fx+fw/2-120,fy+sh,240,3);
  drawHero(g,fx+fw/2+6,fy+sh+3,1.3,tm,sheet.pose||'idle',sheet.pp||0,heroCos(),0,gearTier());
  gr=g.createLinearGradient(0,fy+fh-100,0,fy+fh);gr.addColorStop(0,'rgba(30,18,30,0)');gr.addColorStop(1,'rgba(30,18,30,.82)');g.fillStyle=gr;g.fillRect(fx,fy+fh-100,fw,100);
  g.restore();rr(g,fx,fy,fw,fh,14);g.strokeStyle=C.line;g.lineWidth=2;g.stroke();
  // name plate (tap to rename)
  hit(fx+fw/2-130,fy+fh-70,260,50,()=>openNameDialog(false),'nameplate');
  text(G.name||'Nameless',fx+fw/2,fy+fh-50,28,C.cream,'center','bold',4);
  text('Wandering Painter  ·  Level '+G.clv+(G.pts?'  ·  '+G.pts+' pts':''),fx+fw/2,fy+fh-26,13,'#f0cf9a','center','bold',3);
  bar(fx+18,fy+fh-12,fw-36,7,G.xp/xpNeed(G.clv),C.brass,null);
  // equipment slots (left) + stat chips (right)
  SLOTS.forEach((sl,i)=>{const it=gearOf(sl),x=fx+12,y=fy+14+i*66;hit(x,y,58,58,()=>{sheet.tab='gear';sheet.sel=it?it.id:null;sfx.ui()},'slot'+sl);
    rr(g,x,y,58,58,12);g.fillStyle='rgba(36,22,36,.8)';g.fill();g.strokeStyle=it?RAR_COL[it.rar]:C.line;g.lineWidth=it?2.6:1.4;g.stroke();
    slotGlyph(sl,x+29,y+25,it?RAR_COL[it.rar]:'#7d6a76');text(it?RAR[it.rar]:SLOT_NAME[sl],x+29,y+49,10,it?RAR_COL[it.rar]:'#a8949f','center','bold')});
  [['Brush',st.dmg.toFixed(1)+' dmg'],['Spirit',st.hp+' HP'],['Moves','+'+st.extra],['Luck',String(st.luck)]].forEach(([l,v],i)=>{const x=fx+fw-122,y=fy+62+i*50;rr(g,x,y,110,42,10);g.fillStyle='rgba(36,22,36,.8)';g.fill();g.strokeStyle=C.line;g.lineWidth=1.2;g.stroke();text(l,x+10,y+14,11,'#e8c9a0','left','bold');text(v,x+10,y+30,16,C.cream,'left','bold')});
  if(st.relics.length)text(st.relics.map(r=>RELICS[r].n).join(' · '),fx+fw/2,fy+14,12,C.brass2,'center','bold',3);
  tabs([['stats','Stats'],['gear','Gear'],['skills','Skills'],['style','Style']],SY+358);
  const cy=SY+406,ch=SH-418;
  if(sheet.tab==='stats')statsTab(cy);if(sheet.tab==='gear')gearTab(cy,ch);if(sheet.tab==='skills')skillsTab(cy);if(sheet.tab==='style')styleTab(cy);
}
function statsTab(y){
  const st=stats();['brush','tide','spirit','luck'].forEach((k,i)=>{const yy=y+i*84;panelBox(SX+14,yy,SW-28,74,C.panel2);
    text(STAT_NAME[k],SX+32,yy+24,20,C.cream,'left','bold',0);text(STAT_DESC[k],SX+32,yy+50,13,'#e8c9a0','left','bold');
    text(String(st[k]),SX+SW-130,yy+37,28,C.brass2,'center','bold',0);if(G.stat[k]!==st[k])text('('+G.stat[k]+' base)',SX+SW-130,yy+60,11,'#e8c9a0','center','bold');
    button('st'+k,SX+SW-84,yy+12,56,50,'+',()=>{if(G.pts>0){G.pts--;G.stat[k]++;save();sfx.coin()}},{enabled:G.pts>0,size:26})});
  text('Earn 2 points per level, plus Dojo upgrades. Gear adds to these totals.',SX+SW/2,y+350,13,'#d9c3b4','center','bold');
}
function gearTab(y,ch){
  // equipped
  SLOTS.forEach((sl,i)=>{const it=gearOf(sl),x=SX+14+i*166,w=158;hit(x,y,w,96,()=>{if(it){sheet.sel=it.id}},'eq'+sl);panelBox(x,y,w,96,C.panel2,it?RAR_COL[it.rar]:C.line);
    text(SLOT_NAME[sl],x+10,y+16,12,'#e8c9a0','left','bold');if(it){text(it.name,x+w/2,y+42,13,RAR_COL[it.rar],'center','bold');text(statLine(it.st),x+w/2,y+64,11,C.cream,'center','bold');if(it.relic)text(RELICS[it.relic].n,x+w/2,y+82,11,C.brass2,'center','bold')}else text('empty',x+w/2,y+54,14,'#a8949f','center','bold')});
  const ay=y+108,ah=ch-108-(sheet.sel!=null?128:0)-6;
  text('Inventory ('+G.gear.length+')',SX+18,ay+8,14,'#e8c9a0','left','bold');
  const gy=ay+22,gh=ah-22,cols=5,cw=92,rows=Math.ceil(G.gear.length/cols),maxS=Math.max(0,rows*98-gh);sheet.scroll=clamp(sheet.scroll,0,maxS);sheet.area=[SX+14,gy,SW-28,gh];
  g.save();g.beginPath();g.rect(SX+14,gy,SW-28,gh);g.clip();
  G.gear.forEach((it,i)=>{const cx=SX+14+(i%cols)*98,cy=gy+Math.floor(i/cols)*98-sheet.scroll;if(cy+92<gy||cy>gy+gh)return;const eqd=G.eq[it.slot]===it.id,sel=sheet.sel===it.id;
    hit(cx,Math.max(cy,gy),92,Math.min(92,gy+gh-Math.max(cy,gy)),()=>{sheet.sel=it.id;sfx.ui()},'it'+it.id);
    rr(g,cx,cy,92,92,10);g.fillStyle=sel?'#6a4256':C.panel2;g.fill();g.strokeStyle=RAR_COL[it.rar];g.lineWidth=sel?3:1.6;g.stroke();
    text(SLOT_NAME[it.slot],cx+46,cy+16,11,'#e8c9a0','center','bold');text(RAR[it.rar],cx+46,cy+38,12,RAR_COL[it.rar],'center','bold');text('Lv '+it.lvl,cx+46,cy+58,12,C.cream,'center','bold');if(eqd)text('equipped',cx+46,cy+78,10,C.sage,'center','bold');if(it.relic)text('★',cx+80,cy+14,12,C.brass2,'center')});
  if(!G.gear.length)text('No gear yet — win levels or craft at the Workshop.',SX+SW/2,gy+50,14,'#a8949f','center','bold');
  g.restore();
  const it=G.gear.find(i=>i.id===sheet.sel);
  if(it){const dy=y+ch-128;panelBox(SX+14,dy,SW-28,122,C.panel2,RAR_COL[it.rar]);text(it.name,SX+30,dy+22,18,RAR_COL[it.rar],'left','bold');text(RAR[it.rar]+' '+SLOT_NAME[it.slot]+' · Lv '+it.lvl,SX+30,dy+44,12,'#e8c9a0','left','bold');text(statLine(it.st),SX+30,dy+66,14,C.cream,'left','bold');
    if(it.relic)text(RELICS[it.relic].n+': '+RELICS[it.relic].d,SX+30,dy+86,12,C.brass2,'left','bold');
    const eqd=G.eq[it.slot]===it.id;button('geq',SX+SW-200,dy+10,170,40,eqd?'Unequip':'Equip',()=>{if(eqd)G.eq[it.slot]=null;else G.eq[it.slot]=it.id;save();sfx.ui()},{size:16});
    button('gsal',SX+SW-200,dy+60,170,40,'Salvage',()=>{const ink=salvage(it);sheet.sel=null;toast('Salvaged: +'+ink+' ink');sfx.coin()},{size:16,kind:'ghost'})}
}
function skillsTab(y){
  const slots=Math.min(3,1+G.b.shrine);text('Equipped '+G.skEq.filter(i=>G.sk[i]).length+'/'+slots+' skill slots (Shrine unlocks more)',SX+SW/2,y+4,13,'#e8c9a0','center','bold');
  Object.keys(SKILLS).forEach((id,i)=>{const s=SKILLS[id],yy=y+22+i*104,lv=G.sk[id],cost=skillUpCost(id),locked=G.b.shrine<s.unl,eqd=G.skEq.includes(id);
    panelBox(SX+14,yy,SW-28,96,C.panel2);text(s.n,SX+30,yy+22,19,locked?'#a8949f':C.cream,'left','bold');text(lv?'Lv '+lv+' · cooldown '+skillCd(id)+' moves':'Not learned',SX+30,yy+46,12,'#e8c9a0','left','bold');text(s.d,SX+30,yy+70,12,'#d9c3b4','left','bold');
    if(lv)button('ske'+id,SX+SW-204,yy+8,86,36,eqd?'Unequip':'Equip',()=>{if(eqd)G.skEq=G.skEq.filter(k=>k!==id);else if(G.skEq.filter(k=>G.sk[k]).length<slots)G.skEq.push(id);else toast('No free slot — upgrade the Shrine');save();sfx.ui()},{size:13,kind:'ghost'});
    if(locked)text('Shrine Lv '+s.unl,SX+SW-80,yy+26,14,'#d09a8a','center','bold');
    else if(lv<6){button('sku'+id,SX+SW-112,yy+8,90,36,lv?'Upgrade':'Learn',()=>{if(canPay(cost)){pay(cost);G.sk[id]++;if(!lv&&G.skEq.filter(k=>G.sk[k]).length<slots)G.skEq.push(id);save();sfx.coin()}else toast('Not enough resources')},{size:13,enabled:true});
      costRow(cost,SX+SW-152,yy+66,'left')}});
}
function styleTab(y){
  const cats=[['robe','Robe'],['scarf','Scarf'],['ink','Brush Ink'],['hat','Headwear']];
  text('Wardrobe level '+G.b.wardrobe+' — higher levels unlock finer styles',SX+SW/2,y+4,13,'#e8c9a0','center','bold');
  cats.forEach(([k,label],ri)=>{const yy=y+24+ri*(ri===3?0:0)+ri*100;text(label,SX+24,yy+10,16,C.cream,'left','bold');
    COS[k].forEach((o,i)=>{const x=SX+30+i*78,own=G.own[k].includes(i),sel=G.cos[k]===i,need=i<3?0:i<5?1:3,lock=G.b.wardrobe<need,price=i*45+25;
      hit(x-26,yy+26,64,62,()=>{if(lock){toast('Needs Wardrobe Lv '+need);return}if(own){G.cos[k]=i;save();sfx.ui()}else if(G.coins>=price){G.coins-=price;G.own[k].push(i);G.cos[k]=i;save();sfx.coin()}else toast('Not enough coins')},'cos'+k+i);
      if(k==='hat'){rr(g,x-24,yy+30,52,30,8);g.fillStyle=C.panel2;g.fill();text(o.n.split(' ')[0],x+2,yy+46,12,C.cream,'center','bold')}
      else{g.strokeStyle='rgba(240,225,200,.55)';g.lineWidth=1.5;g.beginPath();g.arc(x,yy+44,18.5,0,TAU);g.stroke();g.fillStyle=o.a;g.beginPath();g.arc(x,yy+44,18,0,TAU);g.fill();g.fillStyle=o.b;g.beginPath();g.arc(x,yy+44,18,Math.PI*.2,Math.PI*1.2);g.fill();g.fillStyle=o.a;g.beginPath();g.arc(x-2,yy+42,14,0,TAU);g.fill()}
      if(sel){g.strokeStyle=C.brass2;g.lineWidth=3;if(k==='hat'){rr(g,x-27,yy+27,58,36,10);g.stroke()}else{g.beginPath();g.arc(x,yy+44,23,0,TAU);g.stroke()}}
      if(lock)text('Lv'+need,x,yy+78,11,'#d09a8a','center','bold');else if(!own){icon('coins',x-12,yy+78,.6);text(String(price),x-2,yy+78,12,G.coins>=price?C.cream:'#ff8d7c','left','bold')}})});
}
function buildSheet(){
  const id=sheet.id,b=BUILD[id],lv=G.b[id],max=lv>=MAXB;
  sheetFrame(b.n,lv?'Level '+lv+' / '+MAXB:'Not built yet');
  text(b.d,SX+SW/2,SY+92,14,'#e8c9a0','center','bold');
  // upgrade card
  const y=SY+116;panelBox(SX+14,y,SW-28,140,C.panel2);
  text(max?'Fully upgraded':lv?'Upgrade to Level '+(lv+1):'Build it',SX+32,y+26,19,C.cream,'left','bold');
  const cost=bcost(id,lv);if(!max)costRow(cost,SX+34,y+66,'left');
  const eff={dojo:'+5 max Spirit and +1 stat point per level.',garden:'Produces '+(gardenRate()+1.5).toFixed(1)+' coins/min while away.',workshop:'Crafts rarer gear each level.',shrine:'Unlocks skills and an extra skill slot.',wardrobe:'Unlocks finer cosmetics.'}[id];
  if(!max)text('Next: '+eff,SX+32,y+96,12,'#d9c3b4','left','bold');
  button('bup',SX+SW-190,y+80,160,44,max?'Max':lv?'Upgrade':'Build',()=>{if(max)return;if(canPay(cost)){pay(cost);G.b[id]++;if(id==='dojo')G.pts++;if(id==='garden'&&lv===0)G.gt=Date.now();save();sfx.coin();toast(b.n+' is now Lv '+G.b[id])}else toast('Not enough resources')},{enabled:!max,size:17});
  const ey=y+156;
  if(id==='garden'){const st=gardenStored();panelBox(SX+14,ey,SW-28,110,C.panel2);text('Garden harvest',SX+32,ey+26,18,C.cream,'left','bold');icon('coins',SX+40,ey+62,1.2);text(String(st),SX+58,ey+62,26,C.brass2,'left','bold',0);
    text(lv?'Grows '+gardenRate().toFixed(1)+' coins/min (up to 4h)':'Build the garden to start growing coins.',SX+32,ey+92,12,'#d9c3b4','left','bold');
    button('gcol',SX+SW-190,ey+34,160,44,'Collect',()=>{const s=gardenStored();if(s>0){G.coins+=s;G.gt=Date.now();save();sfx.coin();toast('+'+s+' coins')}},{enabled:lv>0&&st>0,size:17})}
  if(id==='workshop'){const cc=craftCost();text('Craft gear',SX+18,ey+10,18,C.cream,'left','bold');costRow(cc,SX+18,ey+40,'left');
    SLOTS.forEach((sl,i)=>{button('cr'+sl,SX+14+i*166,ey+62,158,50,'Craft '+SLOT_NAME[sl],()=>{if(!G.b.workshop){toast('Build the Workshop first');return}if(!canPay(cc)){toast('Not enough resources');return}pay(cc);const it=genGear(sl,Math.max(1,G.clv),G.b.workshop+1);G.gear.push(it);sheet.crafted=it;save();sfx.coin()},{enabled:true,size:15})});
    const it=sheet.crafted;if(it){panelBox(SX+14,ey+126,SW-28,104,C.panel2,RAR_COL[it.rar]);text('Crafted: '+it.name,SX+30,ey+150,18,RAR_COL[it.rar],'left','bold');text(RAR[it.rar]+' '+SLOT_NAME[it.slot]+'  ·  '+statLine(it.st),SX+30,ey+176,13,C.cream,'left','bold');if(it.relic)text(RELICS[it.relic].n+': '+RELICS[it.relic].d,SX+30,ey+198,12,C.brass2,'left','bold');
      button('cqeq',SX+SW-170,ey+150,140,40,'Equip',()=>{equip(it);sfx.ui()},{size:15,kind:'ghost'})}
    button('cgear',SX+14,ey+250,SW-28,44,'Open Hero Gear',()=>openSheet('hero',null,'gear'),{kind:'ghost',size:15})}
  if(id==='shrine')button('shs',SX+14,ey+10,SW-28,50,'Open Hero Skills',()=>openSheet('hero',null,'skills'),{size:16});
  if(id==='wardrobe')button('wst',SX+14,ey+10,SW-28,50,'Open Hero Style',()=>openSheet('hero',null,'style'),{size:16});
  if(id==='dojo')button('dst',SX+14,ey+10,SW-28,50,'Train — Open Hero Stats ('+G.pts+' points)',()=>openSheet('hero',null,'stats'),{size:16});
}
function renderSettings(){
  hit(0,0,W,H,()=>{settings=false;confirmReset=0},'setbg');g.fillStyle='rgba(24,14,26,.6)';g.fillRect(0,0,W,H);
  const x=60,y=300,w=420,h=330;hit(x,y,w,h,()=>{},'setbody');panelBox(x,y,w,h);text('Settings',W/2,y+36,26,C.cream,'center','bold',0);
  button('snd',x+30,y+70,w-60,52,G.snd?'Sound: ON':'Sound: OFF',()=>{initAudio();setSound(!G.snd);sfx.ui()},{size:18,kind:'ghost'});
  button('rst',x+30,y+138,w-60,52,confirmReset?'Tap again to erase everything':'Reset progress',()=>{if(confirmReset){resetSave();selLv=1;confirmReset=0;settings=false;toast('Progress reset')}else confirmReset=1},{size:17,c1:'#a85a50',c2:'#7a3a3a'});
  text('Progress saves in this browser only.',W/2,y+222,13,'#d9c3b4','center','bold');
  button('sdone',x+30,y+250,w-60,52,'Close',()=>{settings=false;confirmReset=0},{size:18});
}

// ---------- main ----------
function step(dt){
  tm+=dt;updateFX(dt);
  if(scr==='home'){if(hero.pose!=='idle'){hero.p+=dt*2;if(hero.p>=1)hero.pose='idle'}}
  if(B&&scr==='play'){
    const h=B.hero;if(h.pose==='victory')h.p=Math.min(1,h.p+dt*1.2);else if(h.pose!=='idle'){h.p+=dt*(h.pose==='attack'?2.6:2);if(h.p>=1){h.pose='idle';h.p=0}}
    h.flash=Math.max(0,h.flash-dt*2);B.foe.flash=Math.max(0,B.foe.flash-dt*2.5);B.shake=Math.max(0,B.shake-dt*2);B.intro=Math.max(0,B.intro-dt);
    const f=B.foe;f.shown+=(f.target-f.shown)*Math.min(1,dt*7);f.shownP+=(progress()-f.shownP)*Math.min(1,dt*6);
    if(B.type==='foe'&&B.enemy.hp<=0&&f.target<=0&&f.shown<1&&!f.dead)f.dead=.001;
    if(f.dead>0&&f.dead<1){f.dead=Math.min(1,f.dead+dt*.8);if(Math.random()<dt*50)burst(B.ex+(Math.random()-.5)*B.er*1.4,B.ey+(Math.random()-.5)*B.er*1.4,'#2c1d29',3,120)}
    if(B.result)B.resultT+=dt;
    if(!B.busy&&!B.result&&B.intro<=0){B.idle+=dt;if(B.idle>6&&!B.hint){let m=findMoves();if(B.type==='blot'){const mb=m.filter(mv=>mv.some(c=>B.blot[c[1]][c[0]]));if(mb.length)m=mb}if(m.length)B.hint=m[Math.random()*m.length|0]}}
  }
  if(toastT>0)toastT-=dt;
}
function render(){
  hits=[];g.setTransform(S,0,0,S,0,0);g.clearRect(0,0,W,H);
  if(scr==='home')renderHome();else if(B)renderPlay();
  if(sheet)renderSheet();if(settings)renderSettings();
  if(toastT>0){g.globalAlpha=Math.min(1,toastT*2);panelBox(W/2-170,820,340,42,'rgba(30,18,30,.96)');text(toastMsg,W/2,841,15,C.cream,'center','bold');g.globalAlpha=1}
  g.drawImage(GRAIN,0,0,W,H);
}
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;for(let i=0;i<SPEED;i++)step(dt);render();requestAnimationFrame(frame)}

// ---------- input ----------
let ptr=null;
function pos(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]}
function topHit(x,y){for(let i=hits.length-1;i>=0;i--){const h=hits[i];if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h)return h}return null}
function cellAt(x,y){if(!B||!B.cs)return null;const cx=Math.floor((x-B.ox)/B.cs),cy=Math.floor((y-B.oy)/B.cs);return inb(cx,cy)?[cx,cy]:null}
cv.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();if(ac&&ac.state==='suspended')ac.resume();const[x,y]=pos(e);cv.setPointerCapture(e.pointerId);
  ptr={x,y,sx:x,sy:y,h:topHit(x,y),cell:null,moved:false,scroll0:sheet?sheet.scroll:0};pressed=ptr.h&&ptr.h.id;
  if(scr==='play'&&B&&!sheet&&!B.result&&!settings){const h=ptr.h;if(!h||!/^(sk|back)/.test(h.id||'')){ptr.cell=cellAt(x,y)}}
  if(sheet&&sheet.area){const a=sheet.area;if(x>=a[0]&&x<=a[0]+a[2]&&y>=a[1]&&y<=a[1]+a[3])ptr.scrollArea=true}
},{passive:false});
cv.addEventListener('pointermove',e=>{if(!ptr)return;const[x,y]=pos(e);
  if(Math.hypot(x-ptr.sx,y-ptr.sy)>8)ptr.moved=true;
  if(ptr.scrollArea&&ptr.moved&&sheet){sheet.scroll=ptr.scroll0-(y-ptr.sy);pressed=null}
  if(ptr.cell&&scr==='play'&&B&&!B.busy&&!B.result&&!B.skillMode){const dx=x-ptr.sx,dy=y-ptr.sy;
    if(Math.hypot(dx,dy)>B.cs*.42){const d=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)],a=ptr.cell,b=[a[0]+d[0],a[1]+d[1]];ptr.cell=null;ptr.used=true;tryMove(a,b)}}
},{passive:true});
function release(e){if(!ptr)return;const[x,y]=pos(e),p=ptr;ptr=null;pressed=null;
  if(p.used)return;
  if(scr==='play'&&B&&p.cell&&!B.result&&!B.busy&&!sheet){
    if(B.skillMode){useSkill(B.skillMode,p.cell);return}
    if(B.sel&&(Math.abs(B.sel[0]-p.cell[0])+Math.abs(B.sel[1]-p.cell[1])===1)){const a=B.sel;B.sel=null;tryMove(a,p.cell)}
    else if(B.sel&&B.sel[0]===p.cell[0]&&B.sel[1]===p.cell[1])B.sel=null;else{B.sel=p.cell;sfx.ui()}
    return}
  if(p.moved&&p.scrollArea)return;
  const h=topHit(x,y);if(h&&p.h&&h.id===p.h.id&&h.fn)h.fn();
}
cv.addEventListener('pointerup',release);cv.addEventListener('pointercancel',()=>{ptr=null;pressed=null});
cv.addEventListener('wheel',e=>{if(sheet&&sheet.area){sheet.scroll+=e.deltaY;e.preventDefault()}},{passive:false});
document.addEventListener('visibilitychange',()=>{last=performance.now()});

const NAMES=['Kaito','Ren','Haru','Sora','Akira','Takeshi','Yuki','Daichi','Mizu','Kenji','Hana','Rin','Sen','Mei','Raiden','Tsubasa'];
function openNameDialog(first){const d=document.getElementById('nm'),i=document.getElementById('nmi');i.value=G.name||'';document.getElementById('nmt').textContent=first?'Name your painter':'Rename your painter';d.style.display='flex';setTimeout(()=>{try{i.focus();i.select()}catch(e){}},60)}
function confirmName(){const i=document.getElementById('nmi');G.name=(i.value||'').trim().slice(0,14)||'Ronin';save();document.getElementById('nm').style.display='none';sfx.coin()}
document.getElementById('nmo').addEventListener('click',confirmName);
document.getElementById('nmr').addEventListener('click',()=>{document.getElementById('nmi').value=NAMES[Math.random()*NAMES.length|0];sfx.ui()});
document.getElementById('nmi').addEventListener('keydown',e=>{if(e.key==='Enter')confirmName();e.stopPropagation()});
load();selLv=Math.min(G.lv,G.lv);
if(!G.name)setTimeout(()=>openNameDialog(true),350);
if(!G.snd&&false)G.snd=1;
requestAnimationFrame(frame);
window.__ink={get G(){return G},get B(){return B},startLevel,goHome,tryMove,findMoves,useSkill,setSpeed:v=>{SPEED=v},openSheet,get scr(){return scr},stats,genLevel,openNameDialog};
