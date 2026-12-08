'use strict';
// ===== Ink — state, progression, board engine =====
const SAVE_KEY='ink_save_v1';
const SLOTS=['brush','robe','charm'];
const SLOT_NAME={brush:'Brush',robe:'Robe',charm:'Charm'};
const STAT_NAME={brush:'Brush',tide:'Tide',spirit:'Spirit',luck:'Luck'};
const STAT_DESC={brush:'Damage per tile cleared',tide:'+1 move per 2 points',spirit:'Max health in battle',luck:'Loot and coin bonus'};
const RAR=['Plain','Fine','Rare','Legendary'];
const RAR_COL=['#cdbfae','#8fc7b8','#a98cc4','#efc65f'];
const RELICS={opening:{n:'Opening Stroke',d:'Start each level with a line tile.'},echo:{n:'Echo',d:'+25% damage on cascades.'},tidal:{n:'Tidal',d:'+2 moves each level.'},fortune:{n:'Fortune',d:'+15% coins from levels.'}};
const BUILD={
  dojo:{n:'Dojo',d:'Your home. Each level gives +5 max Spirit in battle and a bonus stat point.',c:[80,6,4,0]},
  garden:{n:'Garden',d:'Grows coins while you are away. Tap to collect.',c:[60,4,2,0]},
  workshop:{n:'Workshop',d:'Craft gear. Higher levels craft rarer items.',c:[100,5,8,0]},
  shrine:{n:'Shrine',d:'Teach your brush new skills. Higher levels unlock more.',c:[90,3,5,4]},
  wardrobe:{n:'Wardrobe',d:'Unlocks fine robes, scarves and inks for your painter.',c:[70,6,2,2]}
};
const SKILLS={
  stroke:{n:'Brush Stroke',d:'Tap a tile: sweep its whole row.',cd:4,unl:0},
  crane:{n:'Crane Strike',d:'Tap a tile: clear every tile of its colour.',cd:7,unl:1},
  gust:{n:'Gust',d:'Reshuffle the whole board.',cd:5,unl:2},
  mend:{n:'Mend',d:'Heal 30% Spirit and gain 2 moves.',cd:8,unl:3}
};
const MAXB=5;
function newSave(){return{v:1,name:'',lv:1,coins:120,wood:8,stone:6,ink:4,xp:0,clv:1,pts:2,stat:{brush:0,tide:0,spirit:0,luck:0},gear:[],eq:{brush:null,robe:null,charm:null},
  b:{dojo:1,garden:0,workshop:0,shrine:0,wardrobe:0},sk:{stroke:1,crane:0,gust:0,mend:0},skEq:['stroke'],cos:{robe:0,scarf:0,ink:0,hat:0},own:{robe:[0],scarf:[0],ink:[0],hat:[0]},gt:Date.now(),uid:1,snd:1}}
let G=newSave();
function load(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));if(s&&s.v===1)G=Object.assign(newSave(),s)}catch(e){}}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(G))}catch(e){}}
function resetSave(){G=newSave();save()}

const xpNeed=l=>Math.round(40*Math.pow(l,1.35));
const gearOf=sl=>G.gear.find(i=>i.id===G.eq[sl]);
function stats(){
  const s={brush:G.stat.brush,tide:G.stat.tide,spirit:G.stat.spirit,luck:G.stat.luck},relics=[];
  for(const sl of SLOTS){const it=gearOf(sl);if(it){for(const k in it.st)s[k]+=it.st[k];if(it.relic)relics.push(it.relic)}}
  s.relics=relics;s.dmg=2+s.brush*.8;s.hp=40+s.spirit*5+G.b.dojo*5;s.extra=Math.floor(s.tide/2)+(relics.includes('tidal')?2:0);return s;
}
function gainXP(n){let up=0;G.xp+=n;while(G.xp>=xpNeed(G.clv)){G.xp-=xpNeed(G.clv);G.clv++;G.pts+=2;up++}return up}
function bcost(id,lvl){const m=Math.pow(1.75,lvl),b=BUILD[id].c;return{coins:Math.round(b[0]*m),wood:Math.round(b[1]*m),stone:Math.round(b[2]*m),ink:Math.round(b[3]*Math.pow(1.5,lvl))}}
function canPay(c){return G.coins>=(c.coins||0)&&G.wood>=(c.wood||0)&&G.stone>=(c.stone||0)&&G.ink>=(c.ink||0)}
function pay(c){G.coins-=c.coins||0;G.wood-=c.wood||0;G.stone-=c.stone||0;G.ink-=c.ink||0}
const gardenRate=()=>G.b.garden*1.5;
function gardenStored(){return Math.floor(Math.min(240,(Date.now()-G.gt)/60000)*gardenRate())}
function skillCd(id){return Math.max(2,SKILLS[id].cd-(G.sk[id]-1))}
function skillUpCost(id){const l=G.sk[id];return{coins:l?40*l*l:60+SKILLS[id].unl*40,ink:l?2*l:2+SKILLS[id].unl,wood:0,stone:0}}
function craftCost(){return{coins:30+G.clv*12,wood:2+(G.clv>>1),stone:2+(G.clv>>1),ink:0}}

// ---- gear ----
const GN={brush:['Pine-Hair Brush','Heron Quill','Moonlit Fude','Willow Brush','Ember Fude'],robe:['Traveler Robe','Dusk Haori','Mist Kimono','Crane Hakama','Eclipse Mantle'],charm:['Paper Charm','Brass Bell','Jade Bead','Fox Omamori','Tide Amulet']};
function genGear(slot,lvl,bonus=0){
  const w=[60-bonus*6,28+bonus*2,10+bonus*3,2+bonus],tot=w.reduce((a,b)=>a+b);let r=Math.random()*tot,rar=0;while(rar<3&&r>=w[rar]){r-=w[rar];rar++}
  const mult=[1,1.5,2.2,3.2][rar],pw=Math.max(1,Math.round((1+lvl*.55)*mult*(.8+Math.random()*.4))),st={};
  const main=slot==='brush'?'brush':slot==='robe'?'spirit':['tide','luck'][Math.random()*2|0];st[main]=slot==='robe'?Math.max(1,Math.round(pw*1.4)):pw;
  const others=['brush','tide','spirit','luck'].filter(k=>k!==main);
  for(let i=0;i<rar;i++){const k=others.splice(Math.random()*others.length|0,1)[0];st[k]=Math.max(1,Math.round(pw*.45))}
  let relic=null;if(rar>=2&&Math.random()<.6){const ks=Object.keys(RELICS);relic=ks[Math.random()*ks.length|0]}
  return{id:G.uid++,slot,rar,lvl,st,relic,name:GN[slot][Math.min(4,(rar+Math.random()*2|0))]};
}
function equip(it){G.eq[it.slot]=it.id;save()}
function salvage(it){G.gear=G.gear.filter(i=>i.id!==it.id);for(const s of SLOTS)if(G.eq[s]===it.id)G.eq[s]=null;const ink=1+it.rar;G.ink+=ink;G.coins+=5+it.rar*8;save();return ink}

// ---- level generation ----
const SHAPES=['rect','diamond','ring','cross','hourglass','stairs','twin','corners','bowl'];
function makeMask(shape,w,h){
  const cx=(w-1)/2,cy=(h-1)/2,m=[];
  for(let y=0;y<h;y++){m.push([]);for(let x=0;x<w;x++){let on=true;
    switch(shape){
      case'diamond':on=Math.abs(x-cx)/(w/2)+Math.abs(y-cy)/(h/2)<=1.02;break;
      case'ring':on=!(Math.abs(x-cx)<1.2&&Math.abs(y-cy)<1.6);break;
      case'cross':on=Math.abs(x-cx)<=w/6+.6||Math.abs(y-cy)<=h/6+.6;break;
      case'hourglass':on=Math.abs(x-cx)<=.6+Math.abs(y-cy)*(w/h)*.9+.3;break;
      case'stairs':on=x<=y+2;break;
      case'twin':on=!(Math.abs(x-cx)<.6&&y>0&&y<h-1)&&!(w>6&&Math.abs(x-cx)<1.1&&y>0&&y<h-1);break;
      case'corners':on=!((x<2||x>=w-2)&&(y<2||y>=h-2));break;
      case'bowl':on=y<h-2||(x>=(h-y)&&x<w-(h-y));break;
    }
    m[y].push(on?1:0)}}
  return m;
}
const ENEMIES=['wisp','shade','oni','warden','moth'];
const ENEMY_NAME={wisp:'Ink Wisp',shade:'Ink Shade',oni:'Stone Oni',warden:'Eclipse Warden',moth:'Dusk Moth'};
const ENEMY_EYE={wisp:'#e9725a',shade:'#e3ab3d',oni:'#5ea3a1',warden:'#e9725a',moth:'#a98cc4'};
const ENEMY_TIP={wisp:'Strikes now and then.',shade:'Strikes and heals itself.',oni:'Slow, but hits very hard.',warden:'Raises a ward that absorbs damage.',moth:'Drains your moves.'};
const ABIL_NAME={strike:'Strike',shield:'Ward',heal:'Heal',drain:'Drain'};
function genEnemy(n,type,boss,R){
  const kind=boss?['oni','warden','shade'][((n/10-1)|0)%3]:(n<=5?ENEMIES[(n-1)%5]:ENEMIES[Math.floor(R()*5)]);
  const d=2+n*.72,slow=n<6?1:0,obj=type!=='foe';
  let abs={wisp:[['strike',4,d]],shade:[['strike',4,d*.8],['heal',3,.1]],oni:[['strike',5,d*1.6]],warden:[['strike',4,d*.9],['shield',3,.14]],moth:[['drain',3,1],['strike',5,d*.7]]}[kind];
  if(obj)abs=abs.filter(a=>a[0]==='strike'||a[0]==='drain');
  abs=abs.map(([k,per,v])=>({k,per:Math.max(2,per+slow-(boss?1:0)),cd:0,v:k==='strike'?Math.max(1,Math.round(v*(boss?1.4:1))):v}));abs.forEach(a=>a.cd=a.per);
  if(boss&&!obj&&!abs.some(a=>a.k==='shield'))abs.push({k:'shield',per:4,cd:4,v:.1});
  const hp=Math.round((50*Math.pow(1.125,n)+12*n)*(boss?2.1:1));
  return{kind,name:(boss?'Boss ':'')+ENEMY_NAME[kind],hp,max:hp,shield:0,abs,boss,inv:obj};
}
function genLevel(n){
  const R=rng(n*7919+13),ri=k=>Math.floor(R()*k),boss=n%10===0;
  const type=n===1?'foe':n===2?'collect':n===3?'blot':boss?'foe':['foe','foe','collect','blot'][ri(4)];
  let shape=n===1?'rect':n===2?'corners':n===3?'ring':boss?'diamond':SHAPES[ri(SHAPES.length)];
  let w=n===1?7:n<=3?8:7+ri(3),h=n===1?7:n<=3?8:7+ri(3);
  if(boss){w=9;h=9}
  if(shape==='stairs'){w=h=Math.max(w,h)}
  if(shape==='twin')w=Math.max(7,w);
  let mask=makeMask(shape,w,h);
  if(mask.flat().reduce((a,b)=>a+b)<34){shape='rect';mask=makeMask('rect',w,h)}
  const ncol=n<6?5:6,L={n,type,w,h,mask,shape,ncol,boss,seed:n*31+7};
  L.moves=(type==='collect'?21:type==='blot'?25:22)+Math.min(7,n>>2);
  L.enemy=genEnemy(n,type,boss,R);
  if(type==='collect'){const cs=[...Array(ncol).keys()].sort(()=>R()-.5).slice(0,n<8?1:2),need=Math.round(14+n*2.4);L.coll=cs.map(c=>({c,need:Math.round(need/cs.length+5),got:0}))}
  if(type==='blot'){const cells=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y][x])cells.push([x,y]);
    const k=Math.min(cells.length-8,Math.round(7+n*.5));L.blots=[];for(let i=0;i<k;i++){const j=ri(cells.length);L.blots.push(cells.splice(j,1)[0])}}
  return L;
}
const LEVEL_NAMES={foe:'Banish the Ink Spirit',collect:'Gather the Pigments',blot:'Cleanse the Ink Blots'};

// ===================== Battle / board engine =====================
let B=null,tileUid=0;
const FX={tweens:[],waits:[],parts:[],pops:[],beams:[],proj:[]};
let SPEED=1;
function tween(ms,fn){return new Promise(res=>{FX.tweens.push({t:0,d:ms/1000,fn,res})})}
function waitFor(cond){return new Promise(res=>{FX.waits.push({cond,res})})}
function updateFX(dt){
  for(let i=FX.tweens.length-1;i>=0;i--){const q=FX.tweens[i];q.t+=dt;const p=Math.min(1,q.t/q.d);q.fn(p);if(p>=1){FX.tweens.splice(i,1);q.res()}}
  for(let i=FX.waits.length-1;i>=0;i--){const q=FX.waits[i];if(q.cond()){FX.waits.splice(i,1);q.res()}}
  for(let i=FX.parts.length-1;i>=0;i--){const q=FX.parts[i];q.l-=dt;if(q.l<=0){FX.parts.splice(i,1);continue}q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=(q.g||0)*dt;q.r*=q.sh||1;q.rot+=(q.vr||0)*dt}
  for(let i=FX.pops.length-1;i>=0;i--){const q=FX.pops[i];q.l-=dt;q.y-=30*dt;if(q.l<=0)FX.pops.splice(i,1)}
  for(let i=FX.beams.length-1;i>=0;i--){const q=FX.beams[i];q.l-=dt;if(q.l<=0)FX.beams.splice(i,1)}
  for(let i=FX.proj.length-1;i>=0;i--){const q=FX.proj[i];q.t+=dt;if(q.t>=q.d){FX.proj.splice(i,1);onProjLand(q)}}
  if(B){for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){const t=B.tiles[y][x];if(!t)continue;
    if(t.y<t.ty){t.vy+=55*dt;t.y=Math.min(t.ty,t.y+t.vy*dt);if(t.y>=t.ty){t.y=t.ty;t.vy=0;t.bounce=.12}}
    if(t.bounce){t.bounce=Math.max(0,t.bounce-dt*.9)}}}
}
const inb=(x,y)=>B&&x>=0&&y>=0&&x<B.w&&y<B.h&&B.mask[y][x];
const T=(x,y)=>inb(x,y)?B.tiles[y][x]:null;
const tileK=k=>T(k&15,k>>4);
const KEY=(x,y)=>y*16+x;
function newTile(c,x,y){return{c,sp:0,x,y,gx:x,gy:y,ty:y,vy:0,s:1,a:1,top:0,id:++tileUid,bounce:0}}
function randC(){return Math.floor(Math.random()*B.ncol)}

function startBattle(n){
  const L=genLevel(n),st=stats();
  B=Object.assign(L,{tiles:[],blot:[],st,moves:L.moves+st.extra,hp:st.hp,maxhp:st.hp,busy:true,sel:null,skillMode:null,result:null,score:0,dmgTotal:0,turn:0,
    cd:{},hero:{pose:'idle',p:0,flash:0},foe:{flash:0,hit:0,dead:0,shown:L.enemy.hp,target:L.enemy.hp,shownP:1,lunge:0},shake:0,intro:2.4,chain:0,hint:null,idle:0});
  B.movesMax=B.moves;
  for(const id of G.skEq){if(G.sk[id])B.cd[id]=Math.ceil(skillCd(id)/2)}
  for(let y=0;y<B.h;y++){B.tiles.push(Array(B.w).fill(null));B.blot.push(Array(B.w).fill(false))}
  if(L.blots){B.blotsLeft=L.blots.length;for(const[x,y]of L.blots)B.blot[y][x]=true}
  let tries=0;do{fillBoard();tries++}while(!findMoves().length&&tries<60);
  if(st.relics.includes('opening')){const cs=[];for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++)if(T(x,y))cs.push(T(x,y));const t=cs[Math.random()*cs.length|0];t.sp=Math.random()<.5?1:2}
  // drop-in intro
  for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){const t=T(x,y);if(t){t.y=t.gy-B.h-2-x*.15;t.ty=t.gy;t.top=0;t.a=1;t.intro=true}}
  waitFor(()=>allSettled()).then(()=>{if(B){B.busy=false;for(const row of B.tiles)for(const t of row)if(t)t.intro=false}});
  return B;
}
function allSettled(){for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){const t=B.tiles[y][x];if(t&&t.y<t.ty-1e-4)return false}return true}
function fillBoard(){
  for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){B.tiles[y][x]=null}
  for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){if(!B.mask[y][x])continue;let c,k=0;
    do{c=randC();k++}while(k<20&&((x>=2&&T(x-1,y)&&T(x-2,y)&&T(x-1,y).c===c&&T(x-2,y).c===c)||(y>=2&&T(x,y-1)&&T(x,y-2)&&T(x,y-1).c===c&&T(x,y-2).c===c)||(x>=1&&y>=1&&T(x-1,y)&&T(x,y-1)&&T(x-1,y-1)&&T(x-1,y).c===c&&T(x,y-1).c===c&&T(x-1,y-1).c===c)));
    B.tiles[y][x]=newTile(c,x,y)}
}
function runLen(x,y,dx,dy,c){let n=0;while(T(x,y)&&T(x,y).c===c){n++;x+=dx;y+=dy}return n}
function sameSq(x,y){const t=T(x,y);if(!t||t.c<0)return false;const c=t.c;for(const[dx,dy]of[[1,0],[0,1],[1,1]]){const o=T(x+dx,y+dy);if(!o||o.c!==c)return false}return true}
function matchesAt(x,y){const t=T(x,y);if(!t||t.c<0)return false;const c=t.c;
  if(runLen(x,y,1,0,c)+runLen(x,y,-1,0,c)-1>=3||runLen(x,y,0,1,c)+runLen(x,y,0,-1,c)-1>=3)return true;
  return sameSq(x,y)||sameSq(x-1,y)||sameSq(x,y-1)||sameSq(x-1,y-1)}
function swapTiles(a,b){const ta=T(a[0],a[1]),tb=T(b[0],b[1]);B.tiles[a[1]][a[0]]=tb;B.tiles[b[1]][b[0]]=ta;if(tb){tb.gx=a[0];tb.gy=a[1]}if(ta){ta.gx=b[0];ta.gy=b[1]}}
function validSwap(a,b){
  const ta=T(a[0],a[1]),tb=T(b[0],b[1]);if(!ta||!tb)return false;
  if(ta.sp||tb.sp)return true;
  swapTiles(a,b);const ok=matchesAt(a[0],a[1])||matchesAt(b[0],b[1]);swapTiles(a,b);return ok;
}
function findMoves(){
  const out=[];for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){if(!T(x,y))continue;
    for(const[dx,dy]of[[1,0],[0,1]]){const a=[x,y],b=[x+dx,y+dy];if(T(b[0],b[1])&&validSwap(a,b))out.push([a,b])}}
  return out;
}
function findMatches(sw){
  const hr=[],vr=[];
  for(let y=0;y<B.h;y++){let x=0;while(x<B.w){const t=T(x,y);if(!t||t.c<0){x++;continue}let e=x+1;while(T(e,y)&&T(e,y).c===t.c)e++;if(e-x>=3)hr.push({x0:x,y0:y,x1:e-1,y1:y,len:e-x,c:t.c});x=e}}
  for(let x=0;x<B.w;x++){let y=0;while(y<B.h){const t=T(x,y);if(!t||t.c<0){y++;continue}let e=y+1;while(T(x,e)&&T(x,e).c===t.c)e++;if(e-y>=3)vr.push({x0:x,y0:y,x1:x,y1:e-1,len:e-y,c:t.c});y=e}}
  const cells=new Set(),sp=new Map(),cnt=new Map();
  const cellsOf=r=>{const o=[];for(let y=r.y0;y<=r.y1;y++)for(let x=r.x0;x<=r.x1;x++)o.push([x,y]);return o};
  const pivot=r=>{const cs=cellsOf(r);if(sw)for(const s of sw)for(const c of cs)if(c[0]===s[0]&&c[1]===s[1])return c;return cs[cs.length>>1]};
  const put=(c,v,pr)=>{const k=KEY(c[0],c[1]),o=sp.get(k);if(!o||o.pr<pr)sp.set(k,{sp:v,pr,c:T(c[0],c[1]).c})};
  for(const r of hr.concat(vr)){for(const c of cellsOf(r)){const k=KEY(c[0],c[1]);cells.add(k);cnt.set(k,(cnt.get(k)||0)+1)}
    if(r.len>=5)put(pivot(r),4,3);else if(r.len===4)put(pivot(r),r.y0===r.y1?1:2,1)}
  for(const[k,n]of cnt)if(n>=2)put([k&15,k>>4],3,2);
  const squares=[];
  for(let y=0;y<B.h-1;y++)for(let x=0;x<B.w-1;x++)if(sameSq(x,y)){squares.push([x,y]);for(const[dx,dy]of[[0,0],[1,0],[0,1],[1,1]])cells.add(KEY(x+dx,y+dy))}
  return{cells,sp,squares};
}
function mostCommon(){const n={};for(const row of B.tiles)for(const t of row)if(t&&t.c>=0)n[t.c]=(n[t.c]||0)+1;let b=0,bn=-1;for(const k in n)if(n[k]>bn){bn=n[k];b=+k}return b}

const cellPos=(x,y)=>({x:B.ox+(x+.5)*B.cs,y:B.oy+(y+.5)*B.cs});
function burst(x,y,col,n=8,sp=140){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=sp*(.3+Math.random());FX.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,g:260,l:.5+Math.random()*.4,r:2+Math.random()*4,sh:.985,col,rot:0,vr:0,kind:'ink'})}}
function petals(x,y,n=6){for(let i=0;i<n;i++){FX.parts.push({x,y,vx:(Math.random()-.5)*160,vy:-50-Math.random()*120,g:120,l:.9+Math.random()*.6,r:3+Math.random()*3,sh:1,col:'#f2c9bd',rot:Math.random()*6,vr:(Math.random()-.5)*8,kind:'petal'})}}
function popup(x,y,s,col,size){FX.pops.push({x,y,s,col:col||C.cream,l:.9,size:size||20})}

// ---- clearing ----
async function clearSet(seed,spMap,chain,opts={}){
  const clear=new Set(seed);
  for(const[k,v]of spMap){const t=tileK(k);if(t&&!t.sp)clear.delete(k)}
  const q=[...clear],seen=new Set();
  while(q.length){const k=q.pop();if(seen.has(k))continue;seen.add(k);const t=tileK(k);if(!t||!t.sp)continue;
    const x=k&15,y=k>>4,add=[];
    if(t.sp===1){for(let i=0;i<B.w;i++)add.push([i,y]);FX.beams.push({k:'row',y,l:.38})}
    else if(t.sp===2){for(let j=0;j<B.h;j++)add.push([x,j]);FX.beams.push({k:'col',x,l:.38})}
    else if(t.sp===3){for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)+Math.abs(dy)<=2)add.push([x+dx,y+dy]);FX.beams.push({k:'ring',x,y,l:.4})}
    else if(t.sp===4){const col=t.tc!=null?t.tc:mostCommon();for(let j=0;j<B.h;j++)for(let i=0;i<B.w;i++){const o=T(i,j);if(o&&o.c===col)add.push([i,j])}FX.beams.push({k:'orb',x,y,l:.45})}
    for(const[ax,ay]of add){if(!inb(ax,ay)||!T(ax,ay))continue;const kk=KEY(ax,ay);if(!clear.has(kk)){clear.add(kk);q.push(kk)}}}
  // goals / damage
  let dmg=0,n=0,cx=0,cy=0;const st=B.st;
  const per=st.dmg*(1+.25*(chain-1))*(chain>=2&&st.relics.includes('echo')?1.25:1);
  for(const k of clear){const t=tileK(k);if(!t)continue;n++;const x=k&15,y=k>>4,p=cellPos(x,y);cx+=p.x;cy+=p.y;
    if(B.type==='foe')dmg+=per*(t.sp?1.6:1);
    if(B.coll&&t.c>=0)for(const g of B.coll)if(g.c===t.c)g.got++;
    if(B.blot[y][x]){B.blot[y][x]=false;B.blotsLeft--;burst(p.x,p.y,'#2c1d29',10,160)}
    B.score+=10*chain;}
  if(!n)return 0;
  cx/=n;cy/=n;
  if(opts.sfx!==false)sfx.match(chain);
  if(chain>1)popup(cx,cy-6,'Combo x'+chain,C.brass2,16+Math.min(12,chain*2));
  if(dmg>0)sendProj(cx,cy,Math.round(dmg),chain);else if(B.type!=='foe')sendProj(cx,cy,0,chain);
  if(chain>1)B.shake=Math.max(B.shake,.12*chain);
  attackAnim();
  const list=[];for(const k of clear){const t=tileK(k);if(t)list.push([k,t])}
  for(const[k,t]of list){const x=k&15,y=k>>4,p=cellPos(x,y);t.dying=true;burst(p.x,p.y,t.c>=0?TILE_COL[t.c]:C.cream,7,170);if(Math.random()<.4)petals(p.x,p.y,1)}
  await tween(210,p=>{for(const[k,t]of list){t.s=1-p*.85;t.a=1-p;t.rot=p*.8}});
  for(const[k,t]of list)B.tiles[k>>4][k&15]=null;
  // special creation
  for(const[k,v]of spMap){if(clear.has(k))continue;const t=tileK(k);if(!t)continue;t.sp=v.sp;if(v.sp===4)t.c=-1;const p=cellPos(k&15,k>>4);burst(p.x,p.y,C.brass2,12,200);sfx.special();
    tween(220,pp=>{t.s=1+.45*Math.sin(pp*Math.PI)})}
  return n;
}
function hitFoe(d){const e=B.enemy;let sh=0;if(e.shield>0){sh=Math.min(e.shield,d);e.shield-=sh;d-=sh}
  e.hp=Math.max(0,e.hp-d);B.dmgTotal+=d;return{hp:d,sh}}
function sendProj(x,y,dmg,chain){
  const res=dmg>0?hitFoe(dmg):null;
  FX.proj.push({x0:x,y0:y,x1:B.ex,y1:B.ey,t:0,d:.32+Math.random()*.08,dmg,chain,big:chain>=3,res,hpAfter:B.enemy.hp,col:chain>1?C.brass2:'#f2c9bd'});
}
function onProjLand(q){
  if(!B)return;B.foe.flash=.55;B.foe.hit=.4;B.foe.target=q.hpAfter;sfx.hit&&sfx.hit();
  burst(q.x1,q.y1,q.big?C.brass2:'#f2c9bd',q.big?18:9,200);B.shake=Math.max(B.shake,q.big?.35:.1);
  if(q.res){if(q.res.hp>0)popup(q.x1+(Math.random()-.5)*40,q.y1-34,'-'+q.res.hp,q.chain>1?C.brass2:C.cream,20+Math.min(14,q.chain*3));
    if(q.res.sh>0)popup(q.x1,q.y1-62,'Ward -'+q.res.sh,'#9fd8d0',16)}
}
function barFrac(){return B.type==='foe'?clamp(B.foe.shown/B.enemy.max,0,1):clamp(B.foe.shownP,0,1)}
function progress(){if(B.type==='collect'){let n=0,d=0;for(const q of B.coll){n+=Math.min(q.got,q.need);d+=q.need}return 1-n/d}if(B.type==='blot')return B.blotsLeft/B.blots.length;return 1}
function attackAnim(){if(B.hero.pose!=='attack'){B.hero.pose='attack';B.hero.p=0}}
async function gravity(){
  for(let x=0;x<B.w;x++){let y=B.h-1;
    while(y>=0){if(!B.mask[y][x]){y--;continue}let y1=y;while(y>=0&&B.mask[y][x])y--;const y0=y+1; // segment y0..y1
      const have=[];for(let j=y1;j>=y0;j--)if(B.tiles[j][x])have.push(B.tiles[j][x]);
      for(let j=y0;j<=y1;j++)B.tiles[j][x]=null;
      let j=y1;for(const t of have){B.tiles[j][x]=t;t.gx=x;t.gy=j;t.ty=j;t.top=y0;j--}
      const nNew=j-y0+1;for(let i=0;i<nNew;i++){const row=y0+i,t=newTile(randC(),x,row-nNew-1);t.gy=row;t.ty=row;t.top=y0;t.y=row-nNew-1;B.tiles[row][x]=t}}}
  await waitFor(allSettled);
}
async function resolve(sw){
  let chain=0;
  while(true){const m=findMatches(sw);sw=null;if(!m.cells.size)break;chain++;B.chain=Math.max(B.chain,chain);
    if(m.squares.length){const k=Math.min(2,m.squares.length),sq=m.squares[0],p=cellPos(sq[0]+.5,sq[1]+.5);B.moves+=k;for(const id in B.cd)B.cd[id]=Math.max(0,B.cd[id]-1);
      popup(p.x,p.y-26,'Square! +'+k+' move'+(k>1?'s':''),'#ffe08a',22);FX.beams.push({k:'sq',x:sq[0],y:sq[1],l:.55});sfx.special();burst(p.x,p.y,C.brass2,16,220)}
    await clearSet(m.cells,m.sp,chain);await gravity()}
  return chain;
}
function shuffleBoard(){
  const ts=[];for(const row of B.tiles)for(const t of row)if(t)ts.push(t);
  const cells=ts.map(t=>[t.gx,t.gy]);let tries=0;
  do{for(let i=cells.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[cells[i],cells[j]]=[cells[j],cells[i]]}
    for(let y=0;y<B.h;y++)B.tiles[y].fill(null);ts.forEach((t,i)=>{B.tiles[cells[i][1]][cells[i][0]]=t});tries++;
  }while(tries<80&&(findMatches().cells.size||!findMoves().length));
  const from=ts.map(t=>[t.x,t.y]);ts.forEach((t,i)=>{t.gx=cells[i][0];t.gy=cells[i][1];t.ty=t.gy});
  return tween(380,p=>{const e=ease(p);ts.forEach((t,i)=>{t.x=lerp(from[i][0],t.gx,e);t.y=lerp(from[i][1],t.gy,e)})}).then(()=>ts.forEach(t=>{t.x=t.gx;t.y=t.gy}));
}
async function swapAnim(a,b,ms=150){
  const ta=T(a[0],a[1]),tb=T(b[0],b[1]);
  await tween(ms,p=>{const e=ease(p);ta.x=lerp(a[0],b[0],e);ta.y=lerp(a[1],b[1],e);tb.x=lerp(b[0],a[0],e);tb.y=lerp(b[1],a[1],e)});
}
// ---- player move ----
async function tryMove(a,b){
  if(!B||B.busy||B.result)return;
  if(!inb(a[0],a[1])||!inb(b[0],b[1])||!T(a[0],a[1])||!T(b[0],b[1]))return;
  B.busy=true;B.sel=null;B.hint=null;B.idle=0;
  const ta=T(a[0],a[1]),tb=T(b[0],b[1]);
  await swapAnim(a,b);
  if(!validSwapPre(ta,tb,a,b)){sfx.bad();await swapAnim(b,a,150);ta.x=a[0];ta.y=a[1];tb.x=b[0];tb.y=b[1];B.busy=false;return}
  swapTiles(a,b);ta.x=ta.gx;ta.y=ta.gy;tb.x=tb.gx;tb.y=tb.gy;sfx.swap();
  B.moves--;
  // special activation by swap
  const seed=new Set();
  if(ta.sp||tb.sp){
    const s4a=ta.sp===4,s4b=tb.sp===4;
    if(s4a&&s4b){for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++)if(T(x,y))seed.add(KEY(x,y))}
    else if(s4a||s4b){const o=s4a?tb:ta,s4=s4a?ta:tb;
      if(o.sp){const col=mostCommon();for(const row of B.tiles)for(const t of row)if(t&&t.c===col&&!t.sp)t.sp=o.sp;s4.tc=col;seed.add(KEY(s4.gx,s4.gy))}
      else{s4.tc=o.c;seed.add(KEY(s4.gx,s4.gy))}}
    else{if(ta.sp)seed.add(KEY(ta.gx,ta.gy));if(tb.sp)seed.add(KEY(tb.gx,tb.gy))}
    B.chain=0;let chain=1;await clearSet(seed,new Map(),chain);await gravity();
  }
  B.chain=Math.max(B.chain,0);
  await resolve(ta.sp||tb.sp?null:[a,b]);
  await postMove();
}
function validSwapPre(ta,tb,a,b){if(ta.sp||tb.sp)return true;swapTiles(a,b);const ok=matchesAt(a[0],a[1])||matchesAt(b[0],b[1]);swapTiles(a,b);return ok}
async function postMove(){
  for(const id in B.cd)if(B.cd[id]>0)B.cd[id]--;
  await ensureMoves();
  await enemyTurn();
  checkEnd();B.busy=false;
}
async function ensureMoves(){if(!findMoves().length){popup(B.ox+B.w*B.cs/2,B.oy+B.h*B.cs/2,'The tide turns...',C.cream,22);await shuffleBoard()}}
async function enemyTurn(){
  const e=B.enemy;if(!e||B.result)return;if(B.type==='foe'&&e.hp<=0)return;
  for(const a of e.abs){a.cd--;if(a.cd<=0){a.cd=a.per;await doAbility(a);if(B.hp<=0||B.moves<=0)break}}
}
async function doAbility(a){
  const e=B.enemy;
  if(a.k==='strike')return foeAttack(a.v);
  if(a.k==='drain'){B.foe.lunge=1;sfx.hurt();await tween(260,p=>{B.foe.lunge=Math.sin(p*Math.PI)});B.foe.lunge=0;B.moves=Math.max(0,B.moves-1);B.hero.flash=.5;popup(150,B.arenaY-90,'-1 Move','#d8b8ff',24);await tween(320,()=>{})}
  if(a.k==='shield'){e.shield=Math.round(e.max*a.v);popup(B.ex,B.ey-20,'Ward '+e.shield,'#9fd8d0',22);sfx.skill();await tween(480,()=>{})}
  if(a.k==='heal'){const h=Math.round(e.max*a.v);e.hp=Math.min(e.max,e.hp+h);B.foe.target=e.hp;popup(B.ex,B.ey-20,'+'+h,C.sage,22);petals(B.ex,B.ey,12);sfx.skill();await tween(480,()=>{})}
}
async function foeAttack(d){
  B.foe.lunge=1;sfx.hurt();
  await tween(260,p=>{B.foe.lunge=Math.sin(p*Math.PI)});B.foe.lunge=0;
  B.hp=Math.max(0,B.hp-d);B.hero.pose='hurt';B.hero.p=0;B.hero.flash=.7;B.shake=.5;popup(150,B.arenaY-90,'-'+d,'#ff9a86',26);burst(150,B.arenaY-60,'#ff9a86',12,200);
  await tween(420,p=>{});
}
function checkEnd(){
  if(B.result)return;
  let win=false;
  if(B.type==='foe')win=B.enemy.hp<=0;
  if(B.type==='collect')win=B.coll.every(g=>g.got>=g.need);
  if(B.type==='blot')win=B.blotsLeft<=0;
  if(win)finish(true);else if(B.hp<=0||B.moves<=0)finish(false);
}
function finish(win){
  const st=B.st,n=B.n,R={win,coins:0,xp:0,wood:0,stone:0,ink:0,gear:null,up:0};
  if(win){
    const lb=1+st.luck*.02+(st.relics.includes('fortune')?.15:0),spare=Math.max(0,B.moves);
    R.coins=Math.round((14+n*4+spare)*lb*(B.type==='foe'?1.15:1));R.xp=Math.round(18+n*5+spare*2);
    R.wood=1+Math.floor(Math.random()*(2+n/10));R.stone=1+Math.floor(Math.random()*(2+n/10));R.ink=B.boss?3:(Math.random()<.5?1:0);
    if(Math.random()<.16+st.luck*.012+(B.boss?.6:0)){R.gear=genGear(SLOTS[Math.random()*3|0],Math.max(1,Math.round(n*.9)),G.b.workshop);G.gear.push(R.gear);if(G.gear.length>40){const w=G.gear.filter(i=>!SLOTS.some(s=>G.eq[s]===i.id)).sort((a,b)=>a.rar-b.rar)[0];if(w)G.gear=G.gear.filter(i=>i!==w)}}
    if(n>=G.lv)G.lv=n+1;
  }else{R.coins=3+n;R.xp=4+n}
  G.coins+=R.coins;G.wood+=R.wood;G.stone+=R.stone;G.ink+=R.ink;R.up=gainXP(R.xp);save();
  if(win){B.foe.target=0;if(B.type!=='foe'){B.foe.dead=B.foe.dead||.001}B.hero.pose='victory';B.hero.p=0}
  B.result=R;B.resultT=0;win?sfx.win():sfx.lose();
}
// ---- skills ----
async function useSkill(id,cell){
  if(!B||B.busy||B.result||!G.sk[id]||B.cd[id]>0)return;
  B.busy=true;B.skillMode=null;B.hint=null;
  if(id==='mend'){B.hp=Math.min(B.maxhp,B.hp+Math.ceil(B.maxhp*.3));B.moves+=2;B.cd[id]=skillCd(id);popup(150,B.arenaY-100,'+Spirit',C.sage,22);petals(150,B.arenaY-60,14);sfx.skill();B.busy=false;return}
  if(id==='gust'){B.cd[id]=skillCd(id);sfx.skill();await shuffleBoard();await resolve(null);await ensureMoves();checkEnd();B.busy=false;return}
  const t=T(cell[0],cell[1]);if(!t){B.busy=false;return}
  B.cd[id]=skillCd(id);sfx.skill();const seed=new Set();
  if(id==='stroke'){for(let i=0;i<B.w;i++)if(T(i,cell[1]))seed.add(KEY(i,cell[1]));FX.beams.push({k:'row',y:cell[1],l:.4})}
  if(id==='crane'){const c=t.c>=0?t.c:mostCommon();for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++)if(T(x,y)&&T(x,y).c===c)seed.add(KEY(x,y))}
  await clearSet(seed,new Map(),1);await gravity();await resolve(null);await ensureMoves();checkEnd();B.busy=false;
}
