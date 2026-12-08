'use strict';
// ===== Ink — character art: the painter-samurai and the ink spirits =====
// Flat shapes with a soft shade gradient and a coral rim light from the eclipse (upper right), like the reference.
const RIM='#f4a37f',SKIN='#e9b99b',SKIN_S='#c98c74',HAIR='#1d1421',HAIR_S='#3a2a40';

function smooth(g,pts,closed=true){
  const n=pts.length,P=i=>closed?pts[((i%n)+n)%n]:pts[Math.max(0,Math.min(n-1,i))];
  g.moveTo(pts[0][0],pts[0][1]);const m=closed?n:n-1;
  for(let i=0;i<m;i++){const p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);
    g.bezierCurveTo(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,p2[0],p2[1])}
  if(closed)g.closePath();
}
function poly(g,pts){g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath()}
// filled shape with optional rim light (offset copy) and a horizontal shade gradient
function F(g,build,base,shade,rim,bb){
  if(rim){g.save();g.translate(1.6,-1.3);g.beginPath();build();g.fillStyle=rim;g.fill();g.restore()}
  g.beginPath();build();g.fillStyle=base;g.fill();
  if(shade){g.save();g.clip();const x0=bb?bb[0]:-30,x1=bb?bb[1]:30,gr=g.createLinearGradient(x0,0,x1,0);gr.addColorStop(0,shade+'e0');gr.addColorStop(.7,shade+'00');g.fillStyle=gr;g.fillRect(-400,-400,800,800);g.restore()}
}
function ribbonPath(g,pts,ws){
  const L=[],R=[];
  for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[Math.min(i+1,pts.length-1)],o=pts[Math.max(i-1,0)];let dx=q[0]-o[0],dy=q[1]-o[1];const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;const w=ws[i]/2;
    L.push([p[0]-dy*w,p[1]+dx*w]);R.push([p[0]+dy*w,p[1]-dx*w])}
  g.moveTo(L[0][0],L[0][1]);for(let i=1;i<L.length;i++)g.lineTo(L[i][0],L[i][1]);for(let i=R.length-1;i>=0;i--)g.lineTo(R[i][0],R[i][1]);g.closePath();
}
const lin=(n,a,b)=>Array.from({length:n},(_,i)=>lerp(a,b,n>1?i/(n-1):0));
function qpts(a,b,c,n){const cx=2*b[0]-(a[0]+c[0])/2,cy=2*b[1]-(a[1]+c[1])/2,o=[];for(let i=0;i<n;i++){const t=i/(n-1),u=1-t;o.push([u*u*a[0]+2*u*t*cx+t*t*c[0],u*u*a[1]+2*u*t*cy+t*t*c[1]])}return o}
function ik(S,H,l1,l2){
  let dx=H[0]-S[0],dy=H[1]-S[1],d=Math.hypot(dx,dy)||1;const mx=l1+l2-1;if(d>mx){dx*=mx/d;dy*=mx/d;d=mx}
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a)),ux=dx/d,uy=dy/d,m=[S[0]+ux*a,S[1]+uy*a];
  const e1=[m[0]-uy*h,m[1]+ux*h],e2=[m[0]+uy*h,m[1]-ux*h];return{e:e1[1]>e2[1]?e1:e2,h:[S[0]+dx,S[1]+dy]};
}
function wave(from,n,dx,dy,amp,t,ph,grow=1){const o=[];for(let i=0;i<n;i++)o.push([from[0]+dx*i,from[1]+dy*i+Math.sin(t*5.2-i*.5+ph)*(amp+i*.5*grow)]);return o}

// ===================== HERO =====================
let HT=null;
function drawHero(g,X,Y,sc,t,pose,p,cs,flash,gear){
  if(flash>.02){if(!HT)HT=mk(420,420);const[c,x]=HT;x.setTransform(S,0,0,S,0,0);x.clearRect(0,0,420,420);x.save();x.translate(210,370);x.scale(sc,sc);heroBody(x,t,pose,p,cs,gear);x.restore();
    x.globalCompositeOperation='source-atop';x.fillStyle='rgba(255,236,220,'+flash+')';x.fillRect(0,0,420,420);x.globalCompositeOperation='source-over';g.drawImage(c,X-210,Y-370,420,420);return}
  g.save();g.translate(X,Y);g.scale(sc,sc);heroBody(g,t,pose,p,cs,gear);g.restore();
}
function heroBody(g,t,pose,p,cs,gear){
  cs=cs||{robe:0,scarf:0,ink:0,hat:0};gear=gear||{};
  const rb=COS.robe[cs.robe]||COS.robe[0],sf=COS.scarf[cs.scarf]||COS.scarf[0],ik_=COS.ink[cs.ink]||COS.ink[0];
  const bob=Math.sin(t*2)*1.1;
  // ---- pose ----
  let lean=0,stepx=0,crouch=0,tilt=0,ba=-.95,G=[20,-108],wv=1;
  if(pose==='attack'){
    if(p<.28){const e=ease(p/.28);ba=lerp(-.95,-2.5,e);G=[lerp(20,4,e),lerp(-108,-146,e)];lean=-6*e;crouch=3*e}
    else if(p<.5){const e=ease((p-.28)/.22);ba=lerp(-2.5,.9,e);G=[lerp(4,28,e),lerp(-146,-100,e)];lean=lerp(-6,12,e);stepx=8*e;crouch=lerp(3,7,e);wv=1.6}
    else{const e=ease((p-.5)/.5);ba=lerp(.9,-.95,e);G=[lerp(28,20,e),lerp(-100,-108,e)];lean=lerp(12,0,e);stepx=lerp(8,0,e);crouch=lerp(7,0,e);wv=1.3}
  }
  if(pose==='hurt'){const s=Math.sin(p*Math.PI);lean=-13*s;ba=-.35;G=[16,-92];tilt=-.35*s;crouch=4*s;wv=1.8}
  if(pose==='victory'){const s=Math.min(1,p*3);ba=lerp(-.95,-1.62,s);G=[lerp(20,12,s),lerp(-108,-152,s)];lean=-2*s;wv=1.2}
  const U=(x,y)=>[x+stepx+lean*Math.max(0,(-y-80)/60),y+crouch*Math.min(1,-y/80)+(y<-80?bob:0)];
  const UP=a=>a.map(q=>U(q[0],q[1]));
  const hasTrim=gear.robe>=1,gold=gear.robe>=3;
  // ground shadow
  g.fillStyle='rgba(28,14,28,.28)';g.beginPath();g.ellipse(stepx,1,38,5,0,0,TAU);g.fill();
  const N=U(3,-133);
  // ---- trailing cloth (behind everything) ----
  const sN=20,sP=wave(N,sN,-6.0*wv,.45,1.2,t,0,.8);
  F(g,()=>ribbonPath(g,sP.map(q=>[q[0],q[1]+4]),lin(sN,8,1.5)),sf.b,null,null);
  F(g,()=>ribbonPath(g,sP,lin(sN,8,1.5)),sf.a,sf.b,null,[-170,0]);
  g.strokeStyle='rgba(120,70,50,.25)';g.lineWidth=.8;g.beginPath();sP.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke();
  const ob0=U(-12,-91),oP=wave(ob0,12,-4.4*wv,.9,1,t,1.3);
  F(g,()=>ribbonPath(g,oP.map(q=>[q[0],q[1]+6]),lin(12,7,2)),sf.b,null,null);
  F(g,()=>ribbonPath(g,oP,lin(12,8,2.5)),sf.a,null,null);
  // ---- legs / hakama ----
  const hk=UP([[-13,-86],[16,-86],[23,-52],[33,-6],[37,0],[13,0],[5,-36],[-3,0],[-20,0],[-41,0],[-31,-8],[-21,-52]]);
  F(g,()=>poly(g,hk),rb.b,'#120a12',null,[-40,35]);
  g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=1.2;g.beginPath();for(const[a,b]of[[[-6,-84],[-8,-4]],[[5,-84],[5,-36]],[[22,-70],[26,-4]],[[-18,-76],[-30,-6]]]){const A=U(a[0],a[1]),B=U(b[0],b[1]);g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1])}g.stroke();
  g.fillStyle='rgba(255,215,190,.12)';g.beginPath();poly(g,UP([[16,-86],[23,-52],[33,-6],[37,0],[31,0],[19,-52],[12,-86]]));g.fill();
  for(const fx of[-27,29]){g.fillStyle=C.ink;g.beginPath();g.roundRect(fx-9,-3,19,4.2,2);g.fill();g.fillStyle=C.cream;g.fillRect(fx+4,-5,8,2.2)}
  // ---- torso (haori) ----
  const to=UP([[-12,-82],[-13,-98],[-11,-124],[-3,-134],[9,-133],[18,-126],[19,-108],[15,-92],[16,-80]]);
  F(g,()=>smooth(g,to),rb.a,rb.b,RIM,[-14,20]);
  // haori skirt
  const sk=UP([[-14,-90],[17,-90],[22,-66],[-19,-64]]);F(g,()=>poly(g,sk),rb.a,rb.b,null,[-20,22]);
  g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1.4;g.beginPath();let q0=U(5,-90),q1=U(7,-64);g.moveTo(q0[0],q0[1]);g.lineTo(q1[0],q1[1]);g.stroke();
  // inner kimono lapel
  F(g,()=>poly(g,UP([[7,-134],[12,-129],[8,-100],[3,-100]])),C.cream,'#c9ad86',null,[0,12]);
  // obi
  const ob=UP([[-14,-99],[17,-99],[17,-86],[-14,-86]]);F(g,()=>poly(g,ob),sf.b,null,null);F(g,()=>poly(g,UP([[-14,-99],[17,-99],[17,-95.5],[-14,-95.5]])),sf.a,null,null);
  const bk=U(11,-96);g.fillStyle=C.brass;g.fillRect(bk[0],bk[1],5,8);g.fillStyle=C.brass2;g.fillRect(bk[0]+1,bk[1]+1,1.6,6);
  // eclipse crest
  const cr=U(-3,-114);g.fillStyle=C.cream;g.beginPath();g.arc(cr[0],cr[1],5.4,0,TAU);g.fill();g.fillStyle=rb.b;g.beginPath();g.arc(cr[0]+1.7,cr[1]-1,4.4,0,TAU);g.fill();
  if(hasTrim){g.strokeStyle=gold?C.brass2:C.brass;g.lineWidth=gold?1.8:1.2;g.beginPath();let a=U(7,-134),b=U(3,-100);g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);a=U(-19,-64);b=U(22,-66);g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
    if(gold){g.fillStyle=C.brass2;for(let i=0;i<4;i++){const q=U(-12+i*9,-72);g.beginPath();g.arc(q[0],q[1],1.4,0,TAU);g.fill()}}}
  // neck + head
  F(g,()=>poly(g,UP([[1,-132],[9,-132],[9,-140],[2,-140]])),SKIN,SKIN_S,null,[0,10]);
  const Hc=U(9,-151);g.save();g.translate(Hc[0],Hc[1]);g.rotate(tilt);
  headArt(g,t,cs,sf,wv,gear);g.restore();
  // ---- far arm (darker) ----
  const d=[Math.cos(ba),Math.sin(ba)],H2=[G[0]-d[0]*10,G[1]-d[1]*10],H1=[G[0]+d[0]*10,G[1]+d[1]*10];
  const Sb=U(-4,-125),Sf=U(15,-125),a2=ik(Sb,U(H2[0],H2[1]),24,24);
  arm(g,Sb,a2.e,a2.h,rb.b,'#120a12',sf,true,t,wv);
  // ---- brush shaft ----
  const hand1=U(H1[0],H1[1]),hand2=a2.h,dd=[hand1[0]-hand2[0],hand1[1]-hand2[1]],dl=Math.hypot(dd[0],dd[1])||1,ux=dd[0]/dl,uy=dd[1]/dl;
  const A0=[hand2[0]-ux*34,hand2[1]-uy*34],A1=[hand1[0]+ux*46,hand1[1]+uy*46],tip=[A1[0]+ux*36,A1[1]+uy*36];
  if(pose==='attack'&&p>.26&&p<.85){const a0=-2.5,a1=ba,n=16,arc=[];for(let i=0;i<=n;i++){const a=lerp(a0,Math.max(a1,a0),i/n);arc.push([Sf[0]+Math.cos(a)*(84),Sf[1]+Math.sin(a)*(84)])}
    const al=1-Math.max(0,(p-.3)/.55);g.save();g.globalAlpha=Math.max(0,al);F(g,()=>ribbonPath(g,arc,lin(n+1,1,17)),ik_.a,null,null);g.globalAlpha=Math.max(0,al)*.8;F(g,()=>ribbonPath(g,arc.map(q=>[q[0]+1.5,q[1]-1]),lin(n+1,1,6)),ik_.b,null,null);g.restore()}
  // shaft
  g.lineCap='round';g.strokeStyle='#5a3a26';g.lineWidth=5.4;g.beginPath();g.moveTo(A0[0],A0[1]);g.lineTo(A1[0],A1[1]);g.stroke();
  g.strokeStyle='#a8744a';g.lineWidth=3.6;g.beginPath();g.moveTo(A0[0],A0[1]);g.lineTo(A1[0],A1[1]);g.stroke();
  g.strokeStyle='#e0a56c';g.lineWidth=1;g.beginPath();g.moveTo(A0[0]+uy*1.2,A0[1]-ux*1.2);g.lineTo(A1[0]+uy*1.2,A1[1]-ux*1.2);g.stroke();
  for(const s of[.1,.5,.85]){const q=[lerp(A0[0],A1[0],s),lerp(A0[1],A1[1],s)];g.strokeStyle=C.brass;g.lineWidth=2.6;g.beginPath();g.moveTo(q[0]-uy*3.3,q[1]+ux*3.3);g.lineTo(q[0]+uy*3.3,q[1]-ux*3.3);g.stroke()}
  g.strokeStyle=C.brass2;g.lineWidth=5.6;g.beginPath();g.moveTo(A1[0]-ux*5,A1[1]-uy*5);g.lineTo(A1[0]+ux*1,A1[1]+uy*1);g.stroke();
  // butt tassel
  g.strokeStyle=sf.b;g.lineWidth=1.6;g.beginPath();g.moveTo(A0[0],A0[1]);const tw=Math.sin(t*4)*3;g.quadraticCurveTo(A0[0]-ux*8+tw,A0[1]-uy*8+8,A0[0]-ux*6+tw*1.5,A0[1]-uy*6+16);g.stroke();
  g.fillStyle=sf.a;g.beginPath();g.ellipse(A0[0]-ux*6+tw*1.5,A0[1]-uy*6+19,2.6,5,0,0,TAU);g.fill();
  // tuft
  const ang=Math.atan2(uy,ux),brk=gear.brush||0;
  g.save();g.translate(A1[0],A1[1]);g.rotate(ang);
  if(brk>=1){const gl=g.createRadialGradient(24,0,2,24,0,40+brk*8);gl.addColorStop(0,ik_.b+(brk>=2?'aa':'66'));gl.addColorStop(1,ik_.b+'00');g.fillStyle=gl;g.beginPath();g.arc(24,0,40+brk*8,0,TAU);g.fill()}
  const tf=[[0,-3.2],[9,-8],[22,-8.6],[34,-3.5],[41,0],[34,3.5],[22,8.6],[9,8],[0,3.2]];
  const tg=g.createLinearGradient(0,0,40,0);tg.addColorStop(0,ik_.a);tg.addColorStop(.6,ik_.a);tg.addColorStop(1,ik_.b);
  g.fillStyle=RIM;g.save();g.translate(1,-1.6);g.beginPath();smooth(g,tf);g.fill();g.restore();
  g.beginPath();smooth(g,tf);g.fillStyle=tg;g.fill();
  g.strokeStyle='rgba(255,235,215,.28)';g.lineWidth=.9;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(8,i*2.6);g.quadraticCurveTo(24,i*3.2,38,i*.6);g.stroke()}
  g.restore();
  // ink drips
  const dr=(t*1.4)%1,tipx=tip[0]+ux*4,tipy=tip[1]+uy*4;g.fillStyle=ik_.b;g.globalAlpha=1-dr;g.beginPath();g.ellipse(tipx,tipy+4+dr*24,1.8,2.8,0,0,TAU);g.fill();g.globalAlpha=1;
  // ---- near arm over the shaft ----
  const a1=ik(Sf,hand1,24,24);
  arm(g,Sf,a1.e,a1.h,rb.a,rb.b,sf,false,t,wv);
  // shoulder guard (sode)
  guard(g,[Sf[0]-3,Sf[1]-4],hasTrim,gold);
  // gold / rarity sparkle
  if(gold){g.fillStyle='rgba(255,230,160,.9)';for(let i=0;i<5;i++){const a=t*1.3+i*1.7,q=[tip[0]+Math.cos(a)*22,tip[1]+Math.sin(a*1.2)*22];g.beginPath();g.arc(q[0],q[1],1.4,0,TAU);g.fill()}}
}
function arm(g,S,E,Hn,col,shade,sf,far,t,wv){
  const sw=Math.sin(t*3+(far?1:0))*2.6*wv;
  // hanging sleeve
  const slv=[[S[0]-6,S[1]-1],[E[0]-10,E[1]+4],[E[0]-7+sw,E[1]+21+(far?-3:0)],[E[0]+9+sw,E[1]+18],[E[0]+9,E[1]+2],[S[0]+7,S[1]-3]];
  F(g,()=>smooth(g,slv),far?shade:col,shade,far?null:RIM,[S[0]-14,S[0]+14]);
  g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=1.2;g.beginPath();g.moveTo(E[0]-2,E[1]+6);g.lineTo(E[0]+sw*.6,E[1]+24);g.stroke();
  // forearm
  const fp=qpts(E,[(E[0]+Hn[0])/2,(E[1]+Hn[1])/2],Hn,8);
  F(g,()=>ribbonPath(g,fp,lin(8,11,8)),far?shade:col,shade,far?null:RIM,[E[0]-12,E[0]+12]);
  // cuff
  const ca=Math.atan2(Hn[1]-E[1],Hn[0]-E[0]);g.save();g.translate(Hn[0],Hn[1]);g.rotate(ca);g.fillStyle=sf.a;g.fillRect(-9,-5.2,5,10.4);g.fillStyle=sf.b;g.fillRect(-9,-5.2,1.6,10.4);
  g.fillStyle=far?SKIN_S:SKIN;g.beginPath();g.arc(1,0,4.6,0,TAU);g.fill();g.strokeStyle=SKIN_S;g.lineWidth=.9;g.beginPath();g.moveTo(0,-2);g.lineTo(5,-2);g.moveTo(0,1);g.lineTo(5,1);g.stroke();g.restore();
}
function guard(g,S,trim,gold){
  const ps=[[-10,-4],[-12,5],[-10,13],[12,13],[14,4],[10,-5]];
  for(let i=0;i<3;i++){const y0=S[1]-6+i*6.4,w=11-i*.8;
    F(g,()=>{g.roundRect(S[0]-w-1,y0,w*2+2,7.4,2.4)},i%2?'#3d2a3a':'#4a3445','#1a0f19',RIM,[S[0]-14,S[0]+14]);
    g.strokeStyle=trim?C.brass2:'#9c7a3a';g.lineWidth=1;g.beginPath();g.moveTo(S[0]-w,y0+7);g.lineTo(S[0]+w,y0+7);g.stroke();
    g.fillStyle=C.coral;for(let k=-1;k<=1;k++){g.beginPath();g.arc(S[0]+k*6,y0+3.4,1.1,0,TAU);g.fill()}}
}
function headArt(g,t,cs,sf,wv,gear){
  const hat=cs.hat|0;
  // ponytail + loose strands (behind)
  const bun=[-7,-14],pt=wave(bun,13,-3.6*wv,1.6,1,t,2.1);
  F(g,()=>ribbonPath(g,pt,lin(13,6,1)),HAIR,HAIR_S,null,[-50,0]);
  for(const o of[0,1]){const sp=wave([-9,-6+o*4],9,-3*wv,1.1,.7,t,o*1.7+.5);F(g,()=>ribbonPath(g,sp,lin(9,3,.6)),HAIR,null,null)}
  if(hat===2){const hp=wave([-11,-6],12,-3.4*wv,1.2,.8,t,.9);F(g,()=>ribbonPath(g,hp.map(q=>[q[0],q[1]+3]),lin(12,5,1.5)),sf.b,null,null);F(g,()=>ribbonPath(g,hp,lin(12,5,1.8)),sf.a,null,null)}
  // neck shade handled outside; face
  const face=[[-2,-12],[7,-11],[12,-6],[13.5,-2],[16.5,2],[13,4.2],[12.6,7],[10,11.5],[4,14],[-4,12.5],[-9,7],[-11.5,-2],[-8,-9]];
  F(g,()=>smooth(g,face),SKIN,SKIN_S,RIM,[-12,14]);
  g.fillStyle='rgba(233,114,90,.22)';g.beginPath();g.ellipse(5.4,5,3.4,2.2,0,0,TAU);g.fill();
  g.fillStyle=SKIN_S;g.beginPath();g.ellipse(-3.4,3,2,3,0,0,TAU);g.fill();
  // hair cap
  if(hat!==1){const hc=[[-12.5,3],[-12.5,-6],[-8,-13],[1,-15],[9,-12.6],[12.4,-7],[7.5,-9.4],[2,-7.6],[-2,-3],[-5.4,3],[-7,10],[-12,9]];
    F(g,()=>smooth(g,hc),HAIR,HAIR_S,RIM,[-14,12]);
    F(g,()=>{g.ellipse(-7.5,-17.5,4.8,5.8,-.3,0,TAU)},HAIR,HAIR_S,RIM,[-14,0]);g.strokeStyle=C.coral;g.lineWidth=1.8;g.beginPath();g.moveTo(-11,-14.5);g.lineTo(-4.5,-13.2);g.stroke()}
  // eye, brow, mouth
  g.fillStyle=C.ink;g.beginPath();g.moveTo(4.2,-3.4);g.quadraticCurveTo(7.8,-5.3,10.6,-2.4);g.quadraticCurveTo(7.6,-3.4,4.2,-1.6);g.fill();
  g.fillStyle='#fff';g.fillRect(8,-3.5,1.2,1.1);
  g.strokeStyle=HAIR;g.lineWidth=1.7;g.lineCap='round';g.beginPath();g.moveTo(3.4,-7.4);g.lineTo(10.8,-5.6);g.stroke();
  g.strokeStyle='#8a4a40';g.lineWidth=1.2;g.beginPath();g.moveTo(9,8);g.quadraticCurveTo(11,8.6,13,7.2);g.stroke();
  if(hat===2){g.fillStyle=sf.b;g.beginPath();g.roundRect(-12,-9,24,4.8,2);g.fill();g.fillStyle=sf.a;g.fillRect(-12,-9,24,1.8);g.fillStyle=C.brass;g.beginPath();g.arc(9.5,-6.6,1.7,0,TAU);g.fill()}
  if(hat===1){g.strokeStyle=C.ink;g.lineWidth=.9;g.beginPath();g.moveTo(-9,-4);g.lineTo(-6,12);g.moveTo(11,-5);g.lineTo(7,13);g.stroke();
    F(g,()=>poly(g,[[-36,-7],[38,-7],[3,-36]]),'#d9b46e','#8a6a38',RIM,[-40,40]);
    g.strokeStyle='rgba(90,60,30,.45)';g.lineWidth=.9;for(let i=1;i<6;i++){g.beginPath();g.moveTo(3,-36);g.lineTo(-36+i*12.3,-7);g.stroke()}
    g.fillStyle='#b4894c';g.fillRect(-36,-8.5,74,2.6)}
}

// ===================== ENEMIES =====================
let ET=null;
function drawEnemy(g,X,Y,r,t,kind,boss,flash,eye){
  if(flash>.02){if(!ET)ET=mk(640,640);const[c,x]=ET;x.setTransform(S,0,0,S,0,0);x.clearRect(0,0,640,640);x.save();x.translate(320,320);enemyBody(x,r,t,kind,boss,eye);x.restore();
    x.globalCompositeOperation='source-atop';x.fillStyle='rgba(255,230,210,'+flash+')';x.fillRect(0,0,640,640);x.globalCompositeOperation='source-over';g.drawImage(c,X-320,Y-320,640,640);return}
  g.save();g.translate(X,Y);enemyBody(g,r,t,kind,boss,eye);g.restore();
}
const INK1='#2f202d',INK2='#1b111b',INK3='#4a3347';
function glowEye(g,x,y,w,h,col,rot=0){
  g.save();g.translate(x,y);g.rotate(rot);g.shadowColor=col;g.shadowBlur=14;g.fillStyle=col;g.beginPath();g.moveTo(-w,0);g.quadraticCurveTo(0,-h*1.4,w,-h*.2);g.quadraticCurveTo(0,h*.5,-w,0);g.fill();g.shadowBlur=0;g.fillStyle='#fff3dc';g.beginPath();g.ellipse(w*.2,-h*.2,w*.22,h*.28,0,0,TAU);g.fill();g.restore();
}
function flecks(g,r,t,n=8,rad=1.25){for(let i=0;i<n;i++){const a=t*.6+i*(TAU/n),d=r*(rad+.18*Math.sin(t+i*2));g.globalAlpha=.75;g.fillStyle=INK1;g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d*.75-r*.1,1.6+i%3*1.2,0,TAU);g.fill()}g.globalAlpha=1}
function enemyBody(g,r,t,kind,boss,eye){
  const ec=eye||C.coral,bob=Math.sin(t*1.6)*4;g.translate(0,bob);
  if(boss){ // eclipse halo
    const gl=g.createRadialGradient(0,-r*.2,r*.7,0,-r*.2,r*1.8);gl.addColorStop(0,'rgba(246,152,112,.5)');gl.addColorStop(1,'rgba(246,152,112,0)');g.fillStyle=gl;g.beginPath();g.arc(0,-r*.2,r*1.8,0,TAU);g.fill();
    g.strokeStyle=C.cloud;g.lineWidth=r*.07;g.beginPath();g.arc(0,-r*.2,r*1.28,0,TAU);g.stroke();g.strokeStyle='rgba(255,215,170,.5)';g.lineWidth=r*.025;g.beginPath();g.arc(0,-r*.2,r*1.35,Math.PI*.7,Math.PI*1.4);g.stroke()}
  const K={wisp,shade,oni,warden,moth}[kind]||wisp;K(g,r,t,ec,boss);
  flecks(g,r,t,boss?12:8);
}
function wisp(g,r,t,ec,boss){
  for(let i=0;i<4;i++){const s=wave([-r*.3+i*r*.16,r*.7],14,-r*.06-i*.5,r*.06,2,t,i*1.4,1.2);F(g,()=>ribbonPath(g,s,lin(14,r*.2-i*2,1)),INK1,null,null)}
  const sw=Math.sin(t*2.2)*r*.07;
  const b=[[.2+sw/r,-1.42],[.34,-1.0],[.64,-.5],[.78,.1],[.64,.66],[.26,1.0],[-.12,1.06],[-.52,.86],[-.8,.4],[-.8,-.15],[-.58,-.65],[-.28,-1.0]].map(q=>[q[0]*r,q[1]*r*.92]);
  F(g,()=>smooth(g,b),INK1,INK2,RIM,[-r,r*.8]);
  const inner=[[.12,-.95],[.4,-.4],[.5,.15],[.36,.6],[0,.78],[-.4,.55],[-.52,.05],[-.36,-.5]].map(q=>[q[0]*r,q[1]*r]);
  g.fillStyle=INK3;g.beginPath();smooth(g,inner);g.fill();
  glowEye(g,-r*.26,-r*.08,r*.2,r*.11,ec,-.2);glowEye(g,r*.28,-r*.08,r*.2,r*.11,ec,.2);
  g.strokeStyle=ec;g.lineWidth=2;g.beginPath();g.moveTo(-r*.2,r*.26);for(let i=0;i<7;i++)g.lineTo(-r*.2+i*r*.07,r*.26+(i%2?r*.06:0));g.stroke();
  if(boss)for(const s of[-1,1]){F(g,()=>{g.moveTo(s*r*.4,-r*.85);g.quadraticCurveTo(s*r*.95,-r*1.1,s*r*.75,-r*1.6);g.quadraticCurveTo(s*r*.6,-r*1.05,s*r*.18,-r*.8)},INK2,null,RIM)}
}
function shade(g,r,t,ec,boss){
  // tattered cloak
  const cl=[];const n=10;for(let i=0;i<=n;i++){const u=i/n;cl.push([lerp(-r*.85,r*.85,u),r*(.9+(i%2?.28:0)+.08*Math.sin(t*2+i))])}
  const body=[[0,-1.2],[.5,-1.0],[.75,-.4],[.9,.5],...cl.slice().reverse().map(q=>[q[0]/r,q[1]/r]),[-.9,.5],[-.75,-.4],[-.5,-1.0]].map(q=>[q[0]*r,q[1]*r]);
  F(g,()=>smooth(g,body.map((q,i)=>i>=4&&i<4+cl.length?[q[0],q[1]]:q),true),INK1,INK2,RIM,[-r,r]);
  // hood inner shadow + mask
  g.fillStyle=INK2;g.beginPath();g.ellipse(0,-r*.35,r*.5,r*.58,0,0,TAU);g.fill();
  const mk_=[[0,-.78],[.34,-.6],[.4,-.2],[.28,.18],[0,.34],[-.28,.18],[-.4,-.2],[-.34,-.6]].map(q=>[q[0]*r,q[1]*r-r*.1]);
  F(g,()=>smooth(g,mk_),'#efe0c4','#b99a78',null,[-r*.4,r*.4]);
  g.strokeStyle=C.coral;g.lineWidth=2;g.beginPath();g.moveTo(-r*.3,-r*.28);g.quadraticCurveTo(-r*.2,-r*.5,-r*.06,-r*.4);g.moveTo(r*.3,-r*.28);g.quadraticCurveTo(r*.2,-r*.5,r*.06,-r*.4);g.stroke();
  g.fillStyle=C.coral;g.beginPath();g.ellipse(0,-r*.55,r*.05,r*.08,0,0,TAU);g.fill();
  glowEye(g,-r*.17,-r*.28,r*.1,r*.05,ec,.15);glowEye(g,r*.17,-r*.28,r*.1,r*.05,ec,-.15);
  g.strokeStyle='#7a3a3a';g.lineWidth=1.6;g.beginPath();g.moveTo(-r*.1,r*.02);g.quadraticCurveTo(0,r*.09,r*.1,r*.02);g.stroke();
  // spectral hands
  for(const s of[-1,1]){const sw=Math.sin(t*2+s)*5,hp=qpts([s*r*.7,r*.1],[s*r*1.0,r*.35+sw],[s*r*1.15,r*.7+sw],7);F(g,()=>ribbonPath(g,hp,lin(7,r*.22,r*.1)),INK1,null,RIM);
    g.strokeStyle='#efe0c4';g.lineWidth=1.8;for(let k=-1;k<=1;k++){g.beginPath();g.moveTo(hp[6][0],hp[6][1]);g.lineTo(hp[6][0]+s*6+k*4,hp[6][1]+12+Math.abs(k)*-2);g.stroke()}}
  if(boss)for(const s of[-1,1]){F(g,()=>{g.moveTo(s*r*.35,-r*1.02);g.quadraticCurveTo(s*r*.9,-r*1.2,s*r*.7,-r*1.7);g.quadraticCurveTo(s*r*.55,-r*1.15,s*r*.15,-r*.95)},INK2,null,RIM)}
}
function oni(g,r,t,ec,boss){
  // mane of ink strands
  for(let i=0;i<9;i++){const a=-Math.PI*.95+i*(Math.PI*.9/8),s=[[Math.cos(a)*r*.55,Math.sin(a)*r*.5],[Math.cos(a)*r*(1.1+.1*Math.sin(t*2+i)),Math.sin(a)*r*(1.0+.1*Math.sin(t*2+i))],[Math.cos(a)*r*1.35,Math.sin(a)*r*1.3+6*Math.sin(t*3+i)]];F(g,()=>ribbonPath(g,qpts(s[0],s[1],s[2],8),lin(8,r*.2,1)),INK1,null,i<5?null:RIM)}
  // head
  const hd=[[0,-.85],[.55,-.78],[.9,-.3],[.92,.25],[.62,.8],[.2,1.0],[-.2,1.0],[-.62,.8],[-.92,.25],[-.9,-.3],[-.55,-.78]].map(q=>[q[0]*r,q[1]*r*.95]);
  F(g,()=>smooth(g,hd),'#4e2c40','#26141f',RIM,[-r,r]);
  // horns
  for(const s of[-1,1])F(g,()=>{g.moveTo(s*r*.3,-r*.78);g.quadraticCurveTo(s*r*.75,-r*1.05,s*r*.55,-r*1.5);g.quadraticCurveTo(s*r*.6,-r*1.05,s*r*.15,-r*.7)},'#e8cfae','#a68a6a',RIM,[-r,r]);
  // brow
  F(g,()=>poly(g,[[-r*.8,-r*.32],[0,-r*.12],[r*.8,-r*.32],[r*.7,-r*.5],[0,-r*.3],[-r*.7,-r*.5]]),'#1d101a',null,null);
  glowEye(g,-r*.38,-r*.12,r*.22,r*.1,ec,.28);glowEye(g,r*.38,-r*.12,r*.22,r*.1,ec,-.28);
  g.fillStyle='#2a1522';g.beginPath();g.ellipse(0,r*.22,r*.1,r*.07,0,0,TAU);g.fill();
  // maw + tusks
  g.fillStyle='#14090f';g.beginPath();g.moveTo(-r*.5,r*.45);g.quadraticCurveTo(0,r*.72+Math.sin(t*3)*2,r*.5,r*.45);g.quadraticCurveTo(0,r*.6,-r*.5,r*.45);g.fill();
  g.fillStyle='#f1e1c1';for(const s of[-1,1]){g.beginPath();g.moveTo(s*r*.34,r*.46);g.lineTo(s*r*.44,r*.18);g.lineTo(s*r*.22,r*.5);g.fill()}
  g.fillStyle='rgba(233,114,90,.5)';g.beginPath();g.arc(-r*.06,-r*.06,r*.9,Math.PI*1.08,Math.PI*1.45);g.arc(r*0,-r*.02,r*.8,Math.PI*1.45,Math.PI*1.08,true);g.fill();
  // ink drips
  g.fillStyle=INK1;for(let i=0;i<4;i++){const x=-r*.4+i*r*.27,l=(t*.8+i*.3)%1;g.beginPath();g.ellipse(x,r*.95+l*r*.5,2.4,3.6,0,0,TAU);g.fill()}
}
function warden(g,r,t,ec,boss){
  const hv=Math.sin(t*1.4)*3;
  // floating pauldrons
  for(const s of[-1,1]){g.save();g.translate(s*r*.95,r*.55+hv*s);g.rotate(s*.2+Math.sin(t+s)*.05);
    for(let i=0;i<3;i++)F(g,()=>{g.roundRect(-r*.34+i*s*2,-r*.1+i*r*.18,r*.68,r*.17,r*.05)},i%2?'#3d2a3a':'#4a3445','#150c14',RIM,[-r*.4,r*.4]);
    g.strokeStyle=C.brass;g.lineWidth=1.6;g.beginPath();g.moveTo(-r*.3,r*.5);g.lineTo(r*.3,r*.5);g.stroke();g.restore()}
  // helmet
  const hm=[[0,-.9],[.55,-.78],[.85,-.2],[.78,.45],[.5,.9],[0,1.0],[-.5,.9],[-.78,.45],[-.85,-.2],[-.55,-.78]].map(q=>[q[0]*r*.82,q[1]*r*.82]);
  F(g,()=>smooth(g,hm),'#3d2a3a','#150c14',RIM,[-r,r]);
  // neck guard flare
  F(g,()=>poly(g,[[-r*.95,r*.1],[-r*.62,r*.62],[r*.62,r*.62],[r*.95,r*.1],[r*.8,r*.4],[-r*.8,r*.4]]),'#4a3445','#150c14',null,[-r,r]);
  g.strokeStyle=C.brass;g.lineWidth=2;g.beginPath();g.moveTo(-r*.7,-r*.5);g.quadraticCurveTo(0,-r*.35,r*.7,-r*.5);g.stroke();
  // face void + eyes
  g.fillStyle='#0f0810';g.beginPath();g.moveTo(-r*.52,-r*.28);g.lineTo(r*.52,-r*.28);g.lineTo(r*.4,r*.42);g.lineTo(-r*.4,r*.42);g.closePath();g.fill();
  glowEye(g,-r*.22,-r*.04,r*.15,r*.06,ec,.1);glowEye(g,r*.22,-r*.04,r*.15,r*.06,ec,-.1);
  // crescent maedate
  g.fillStyle=C.brass2;g.beginPath();g.arc(0,-r*1.0,r*.5,Math.PI*1.1,Math.PI*1.9);g.arc(0,-r*.88,r*.46,Math.PI*1.9,Math.PI*1.1,true);g.fill();
  g.fillStyle=C.brass;g.beginPath();g.arc(0,-r*.82,r*.08,0,TAU);g.fill();
  g.strokeStyle='rgba(247,226,206,.18)';g.lineWidth=1;for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(i*r*.18,r*.5);g.lineTo(i*r*.18,r*.4);g.stroke()}
  // shield ring
  g.strokeStyle='rgba(240,207,122,.55)';g.lineWidth=2.4;g.setLineDash([8,6]);g.beginPath();g.arc(0,0,r*1.18,t*.4,t*.4+TAU);g.stroke();g.setLineDash([]);
}
function moth(g,r,t,ec,boss){
  const fl=Math.sin(t*7)*.22;
  for(const s of[-1,1]){g.save();g.scale(s*(1-Math.abs(fl)*.35),1);g.rotate(-fl*.5);
    const up=[[.1,-.1],[.5,-.8],[1.25,-1.0],[1.55,-.45],[1.15,.1],[.5,.15]].map(q=>[q[0]*r,q[1]*r]),lo=[[.1,.05],[.9,.2],[1.25,.75],[.85,1.2],[.35,.8]].map(q=>[q[0]*r,q[1]*r]);
    F(g,()=>smooth(g,up),INK1,INK2,s>0?RIM:null,[0,r*1.5]);F(g,()=>smooth(g,lo),INK3,INK2,s>0?RIM:null,[0,r*1.2]);
    g.fillStyle=ec;g.globalAlpha=.9;g.beginPath();g.ellipse(r*.95,-r*.5,r*.2,r*.16,.4,0,TAU);g.fill();g.fillStyle=C.plum2;g.beginPath();g.ellipse(r*.98,-r*.5,r*.09,r*.09,0,0,TAU);g.fill();g.fillStyle='#fff3dc';g.beginPath();g.arc(r*.94,-r*.54,r*.03,0,TAU);g.fill();g.globalAlpha=1;
    g.strokeStyle='rgba(233,114,90,.5)';g.lineWidth=1.2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(r*.3,-r*.1+i*r*.1);g.quadraticCurveTo(r*.9,-r*.45+i*r*.2,r*1.3,-r*.6+i*r*.3);g.stroke()}g.restore()}
  // body
  F(g,()=>{g.ellipse(0,r*.1,r*.26,r*.7,0,0,TAU)},INK1,INK2,RIM,[-r*.3,r*.3]);
  F(g,()=>{g.ellipse(0,-r*.55,r*.3,r*.3,0,0,TAU)},INK3,INK2,RIM,[-r*.3,r*.3]);
  g.strokeStyle=C.cream;g.lineWidth=1.8;g.beginPath();g.moveTo(-r*.08,-r*.8);g.quadraticCurveTo(-r*.4,-r*1.1,-r*.3-Math.sin(t*3)*3,-r*1.3);g.moveTo(r*.08,-r*.8);g.quadraticCurveTo(r*.4,-r*1.1,r*.3+Math.sin(t*3)*3,-r*1.3);g.stroke();
  glowEye(g,-r*.11,-r*.55,r*.1,r*.05,ec,.2);glowEye(g,r*.11,-r*.55,r*.1,r*.05,ec,-.2);
  g.strokeStyle='rgba(240,207,122,.4)';g.lineWidth=1;g.beginPath();for(let i=0;i<5;i++){g.moveTo(-r*.24,-r*.1+i*r*.16);g.lineTo(r*.24,-r*.1+i*r*.16)}g.stroke();
}
