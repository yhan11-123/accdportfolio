window.REG=[];
{
const W=240,H=280,TAU=Math.PI*2;
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
const mix=(a,b,k)=>{const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16),f=s=>(A>>s&255)+((B>>s&255)-(A>>s&255))*k;return `rgb(${f(16)|0},${f(8)|0},${f(0)|0})`};
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const fmt=s=>{s=Math.floor(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const easeBack=x=>{const c=1.7;return 1+(c+1)*(x-1)**3+c*(x-1)**2};
function seeded(s){return()=>{s=(s*16807)%2147483647;return s/2147483647}}

function fill(c,col){c.fillStyle=col;c.fillRect(0,0,W,H)}
function vgrad(c,a,b){const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H)}
let T=0;
function drift(x,y){const k=x*.137+y*.071;return [Math.sin(T*TAU/17+k)*7,Math.cos(T*TAU/23+k*1.3)*6,1+.05*Math.sin(T*TAU/11+k*.7)]}
function ambient(c,col,a){const [dx,dy]=drift(60,90),[ex,ey]=drift(190,210);aura(c,80+dx*4,90+dy*4,170,170,col,a);aura(c,170+ex*4,210+ey*4,150,150,col,a*.7)}
function aura(c,x,y,rx,ry,col,a){const [dx,dy,sc]=drift(x,y);x+=dx;y+=dy;rx*=sc;ry*=sc;c.save();c.translate(x,y);c.scale(1,ry/rx);const g=c.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,rgba(col,a));g.addColorStop(.45,rgba(col,a*.7));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.beginPath();c.arc(0,0,rx,0,TAU);c.fill();c.restore()}
function text(c,s,x,y,font,col,align='left',base='alphabetic'){c.font=font;c.fillStyle=col;c.textAlign=align;c.textBaseline=base;c.fillText(s,x,y)}
function head(){}
function foot(){}
function dotted(c,s,x,y,size){text(c,s,x,y,`200 ${size}px Inter`,'#fff','center','middle')}
function tri(c,x,y,col){c.fillStyle=col;c.beginPath();c.moveTo(x-6,y);c.lineTo(x+6,y);c.lineTo(x,y+10);c.closePath();c.fill()}
function ring(c,x,y,r,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()}
function glowDot(c,x,y,r,col,glow,blur){c.save();c.shadowColor=glow;c.shadowBlur=blur;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.restore()}
function metaball(c,x1,y1,r1,x2,y2,r2,v){const d=Math.hypot(x2-x1,y2-y1),maxD=(r1+r2)*1.9;if(d>maxD||d<=Math.abs(r1-r2)+.01)return;
  let u1=0,u2=0;if(d<r1+r2){u1=Math.acos(clamp((r1*r1+d*d-r2*r2)/(2*r1*d),-1,1));u2=Math.acos(clamp((r2*r2+d*d-r1*r1)/(2*r2*d),-1,1))}
  const an=Math.atan2(y2-y1,x2-x1),ms=Math.acos(clamp((r1-r2)/d,-1,1)),PI=Math.PI;
  const a1=an+u1+(ms-u1)*v,a2=an-u1-(ms-u1)*v,a3=an+PI-u2-(PI-u2-ms)*v,a4=an-PI+u2+(PI-u2-ms)*v;
  const P=(x,y,a,r)=>[x+Math.cos(a)*r,y+Math.sin(a)*r];
  const p1=P(x1,y1,a1,r1),p2=P(x1,y1,a2,r1),p3=P(x2,y2,a3,r2),p4=P(x2,y2,a4,r2);
  const fade=1-clamp((d-(r1+r2))/(maxD-(r1+r2))),dd=Math.min(v*2.4,Math.hypot(p1[0]-p3[0],p1[1]-p3[1])/(r1+r2))*Math.min(1,d*2/(r1+r2));
  const h1=r1*dd,h2=r2*dd,H=(p,a,h)=>[p[0]+Math.cos(a)*h,p[1]+Math.sin(a)*h];
  const c1=H(p1,a1-PI/2,h1),c3=H(p3,a3+PI/2,h2),c4=H(p4,a4-PI/2,h2),c2=H(p2,a2+PI/2,h1);
  c.save();c.globalAlpha=.4+.6*fade;c.beginPath();c.moveTo(p1[0],p1[1]);c.bezierCurveTo(c1[0],c1[1],c3[0],c3[1],p3[0],p3[1]);c.lineTo(p4[0],p4[1]);c.bezierCurveTo(c4[0],c4[1],c2[0],c2[1],p2[0],p2[1]);c.closePath();c.fill();c.restore()}
const mb={};
function drawCells(c,pos){if(!mb.cv){mb.cv=document.createElement('canvas');mb.cv.width=120;mb.cv.height=140;mb.x=mb.cv.getContext('2d');mb.img=mb.x.createImageData(120,140)}
  const d=mb.img.data,G=pos.map(g=>g.map(([x,y,r])=>[x*.5,y*.5,(r*.5)**2]));
  for(let y=0,o=0;y<140;y++){const yy=y+.5;for(let x=0;x<120;x++,o+=4){const xx=x+.5;let f=0;for(const g of G){let h=0;for(const q of g){const dx=xx-q[0],dy=yy-q[1];h+=q[2]/(dx*dx+dy*dy+.01)}if(h>f)f=h}
    let b=clamp((f-.82)/.36);b=b*b*(3-2*b);let g=clamp((f-.25)/.6);g=g*g*(3-2*g)*.32;const a=Math.max(b*.96,g);
    d[o]=94;d[o+1]=195;d[o+2]=255;d[o+3]=a*255}}
  mb.x.putImageData(mb.img,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(mb.cv,0,0,W,H)}
const ringCols=['#6E47D1','#9563E6','#C47FEA','#F08CC8','#C9F5B4','#E6FFA6'];
const ringStart=[0.2,2.5,4.4,1.3,3.6,5.5];
function ringProg(k,p){const e=clamp((p-k*.12)/.4);return e*e*(3-2*e)}
function drawDashRings(c,cx,cy,p,t){c.lineCap='round';c.lineWidth=4.2;
  for(let k=0;k<6;k++){const r=44+k*8.6,n=Math.round(TAU*r/14),step=TAU/n,dir=k%2?-1:1,rot=dir*t*.035*(1+k*.15)+ringStart[k],half=step*.26,pk=ringProg(k,p);
    for(let i=0;i<n;i++){const a=dir*i*step+rot,f=i/n,lit=clamp((pk-f)*n/1.2);
      c.strokeStyle='rgba(255,255,255,.16)';c.beginPath();c.arc(cx,cy,r,a-half,a+half);c.stroke();
      if(lit>0){c.globalAlpha=lit;c.strokeStyle=ringCols[k];c.beginPath();c.arc(cx,cy,r,a-half,a+half);c.stroke();c.globalAlpha=1}}}}
const edgeTicks=(()=>{const x0=0,y0=0,x1=240,y1=280,R=28,pts=[];const L=(a,b)=>{for(let k=0;k<=40;k++)pts.push([a[0]+(b[0]-a[0])*k/40,a[1]+(b[1]-a[1])*k/40])};const A=(cx,cy,a0,a1)=>{for(let k=0;k<=24;k++){const a=a0+(a1-a0)*k/24;pts.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R])}};
  L([120,y0],[x1-R,y0]);A(x1-R,y0+R,-Math.PI/2,0);L([x1,y0+R],[x1,y1-R]);A(x1-R,y1-R,0,Math.PI/2);L([x1-R,y1],[x0+R,y1]);A(x0+R,y1-R,Math.PI/2,Math.PI);L([x0,y1-R],[x0,y0+R]);A(x0+R,y0+R,Math.PI,Math.PI*1.5);L([x0+R,y0],[120,y0]);
  const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const tot=cum[cum.length-1],N=132,out=[];let j=1;
  for(let i=0;i<N;i++){const d=i/N*tot;while(cum[j]<d)j++;const a=pts[j-1],b=pts[j],u=(d-cum[j-1])/(cum[j]-cum[j-1]||1),x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l;out.push([x,y,-ty,tx])}return out})();
function drawEdgeTicks(c,p){const N=edgeTicks.length,cur=p*N;edgeTicks.forEach(([x,y,nx,ny],i)=>{const d=Math.min(Math.abs(i-cur),N-Math.abs(i-cur)),m=clamp(1-d/1.8),past=clamp(cur-i+.5),base=.25+.5*past,len=8+8*m;
  c.strokeStyle=m>0?`rgba(246,232,107,${base+(1-base)*m})`:`rgba(255,255,255,${base})`;c.lineWidth=1.2+.6*m;c.lineCap='butt';c.beginPath();c.moveTo(x,y);c.lineTo(x+nx*len,y+ny*len);c.stroke()})}
const breath=t=>Math.sin(t*TAU/8);
const inhale=t=>Math.cos(t*TAU/8)>0;

// static layouts
const bubbles=(()=>{const r=seeded(3),a=[];for(let i=0;i<36;i++){const an=r()*TAU,rd=Math.pow(r(),.7)*62;a.push({x:126+Math.cos(an)*rd,y:150+Math.sin(an)*rd*.9,d:3+r()*11})}return a})();
const cellTree=(()=>{const r=seeded(9),cells=[],q=[];const root={parent:null,born:0,r0:4,rMax:13,gen:0,ang:0,sep:0,drift:0};cells.push(root);q.push(root);
 while(q.length&&cells.length<70){const c=q.shift();const go=c.gen<5&&r()<(c.gen<2?1:.75);if(!go){c.end=Infinity;continue}
  c.end=c.born+.07+r()*.12;if(c.end>.97){c.end=Infinity;continue}
  const a=r()*TAU;for(const ang of [a,a+Math.PI+(r()-.5)*.8]){const r0=c.rMax/1.26,far=r()<.18;const k={parent:c,born:c.end,r0,rMax:r0*(1.1+r()*.15),gen:c.gen+1,ang,sep:r0*2.1+r()*4,drift:far?45+r()*25:6+r()*16};cells.push(k);q.push(k)}}
 for(const c of cells)if(c.end==null)c.end=Infinity;return cells})();
function cellPos(c,tm){if(!c.parent)return [120,150];const b=cellPos(c.parent,c.born),age=tm-c.born,e=(v=>v*v*(3-2*v))(Math.min(1,age/.1)),d=c.sep*e+c.drift*Math.max(0,age);return [b[0]+Math.cos(c.ang)*d,b[1]+Math.sin(c.ang)*d]}
function cellR(c,tm){const age=tm-c.born,span=(c.end===Infinity?.25:c.end-c.born);const sm=v=>v*v*(3-2*v);let r=c.r0+(c.rMax-c.r0)*sm(Math.min(1,age/span));if(c.parent){const k=sm(Math.min(1,age/.12));r=c.parent.rMax*.707*(1-k)+r*k}return r}
const glowSprite=(()=>{const cv=document.createElement('canvas'),S=128;cv.width=cv.height=S;const g=cv.getContext('2d'),R=S/2;const gr=g.createRadialGradient(R,R,0,R,R,R);gr.addColorStop(0,'rgba(94,195,255,.55)');gr.addColorStop(.5,'rgba(94,195,255,.55)');gr.addColorStop(.56,'rgba(94,195,255,.32)');gr.addColorStop(1,'rgba(94,195,255,0)');g.fillStyle=gr;g.fillRect(0,0,S,S);return cv})();

const bloomDots=(()=>{const r=seeded(11),pts=[],cols=16,rows=17,pt=13,x0=(W-(cols-1)*pt)/2,y0=26;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=x0+i*pt,y=y0+j*pt;pts.push({x,y,d:Math.hypot(x-120,y-130)+r()*10})}return pts.sort((a,b)=>a.d-b.d)})();

const F=[
{id:'F1',name:'Breathe',note:'The green core swells with each 8-second breath; the waves draw further across as the sit goes on.',draw(c,p,t){
  fill(c,'#E8877A');const s=1+.06*breath(t);
  aura(c,120,140,(85+75*p)*s,(100+75*p)*s,'#2F7D33',1);aura(c,120,150,60*s,78*s,'#123F14',.8);
  head(c,'Breathe',inhale(t)?'Inhale':'Exhale');text(c,inhale(t)?'inhale':'exhale',120,122,'400 24px Gabarito','#fff','center','middle');
  c.lineWidth=1;c.strokeStyle='rgba(246,232,107,.22)';c.beginPath();c.moveTo(20,190);c.lineTo(220,190);c.stroke();
  const amp=9*(.8+.2*breath(t)),end=200*p;
  for(const [sg,o] of [[1,1],[-1,.7]]){c.strokeStyle=rgba('#F6E86B',o);c.lineWidth=1.5;c.beginPath();for(let x=0;x<=end;x+=1){const ss=v=>{v=clamp(v);return v*v*(3-2*v)},fade=ss(x/36)*ss((end-x)/48);const y=190+sg*Math.sin(x/200*Math.PI*3+t*.9)*amp*fade;x?c.lineTo(x+20,y):c.moveTo(20,y)}c.stroke()}
  foot(c,'Good','of 5:00')}},
{id:'F2',name:'Focus rings',note:'Six rings of dashes turn slowly in opposite directions. Each ring starts from its own point and fills all the way round, inner rings first, outer ring last.',draw(c,p,t){
  vgrad(c,'#8BE0BC','#3FA48E');aura(c,120,150,125,125,'#1A4E6E',.95);aura(c,60,60,100,95,'#C9F2D9',.6);
  head(c,'Focus','Quality');drawDashRings(c,120,147,p,t);
  text(c,String(Math.round(p*100)),120,147,'400 36px Gabarito','#fff','center','middle');foot(c,fmt(p*300),'5:00')}},
{id:'F3',name:'Calm pulse',note:'The colour field beats like a slow heart, sending one soft ring outward per beat. Ticks run around the edge of the screen and light up clockwise from the top.',draw(c,p,t){
  fill(c,'#D84B92');
  const per=1.7,age0=t%per,env=Math.exp(-age0*3.2);
  aura(c,40,40,100,100,'#F7A3C9',.55);
  aura(c,120,150,(100+8*env*(.5+p)),(140+10*env*(.5+p)),'#3A0A2C',.95);
  const life=3.4,str=.22+.45*p;
  for(let k=0;k<4;k++){for(const [off,w] of [[0,1]]){const age=age0+k*per-off;if(age<0||age>life)continue;const r=age*70,u=age/life,a=str*w*Math.sin(Math.PI*Math.min(1,u*1.0))*(1-u);
    const g=c.createRadialGradient(120,150,Math.max(0,r-34),120,150,r+34);g.addColorStop(0,'rgba(255,200,225,0)');g.addColorStop(.5,`rgba(255,200,225,${a})`);g.addColorStop(1,'rgba(255,200,225,0)');c.fillStyle=g;c.fillRect(0,0,W,H)}}
  c.save();c.translate(8,8);head(c,'Calm','Mood');c.restore();
  drawEdgeTicks(c,p);
  }},
{id:'F4',name:'Rising tide',note:'Blue light spreads up and outward from the bottom; how far it glows shows the time.',draw(c,p,t){
  fill(c,'#081436');const lv=280*(1-p);
  const sw=1+.04*Math.sin(t*TAU/8);aura(c,120,300,Math.max(60,120+110*p)*sw,Math.max(30,(300-lv)*1.15+30)*sw,'#3D7BFF',1);aura(c,120,300,(70+90*p)*sw,(50+110*p)*sw,'#9FD0FF',.75*clamp(p*6));
  head(c,'Tide','Rising');text(c,fmt(p*300),120,246,'400 22px Gabarito','#fff','center','middle');
  }},
{id:'F5',name:'Bloom cells',note:'One droplet splits like a dividing cell; the daughters pull apart, grow, drift and split again until the field blooms.',draw(c,p,t){
  fill(c,'#2F63E8');aura(c,120,150,140,150,'#020A24',1);head(c,'Bloom','Dividing');
  const live=cellTree.filter(k=>k.born<=p&&p<k.end);
  const sp=1+.45*p*p,wob=(k,i)=>{let [x,y]=cellPos(k,p);x=120+(x-120)*sp;y=150+(y-150)*sp;return [x+Math.sin(t*.5+i)*1.4,y+Math.cos(t*.43+i)*1.4,cellR(k,p)*(1+.04*Math.sin(t*1.1+i*1.7))]};
  const wp=live.map((k,i)=>wob(k,i)),used=new Set(),groups=[];
  live.forEach((k,i)=>{if(used.has(i))return;used.add(i);const g=[wp[i]];if(k.parent&&p-k.born<.15){const j=live.findIndex((o,jj)=>!used.has(jj)&&o.parent===k.parent);if(j>=0){used.add(j);g.push(wp[j])}}groups.push(g)});
  drawCells(c,groups);
  foot(c,fmt(p*300),'5:00')}},
{id:'F8',name:'Release light',note:'Forty light tubes radiate from the centre; all of them glow at once, their light swelling and ebbing in place in a slow wave around the circle.',draw(c,p,t){
  fill(c,'#F2A98F');aura(c,120,150,130,130,'#5B3FE0',.95);aura(c,120,150,60,60,'#24125E',.8);aura(c,200,50,100,90,'#FFE1C6',.7);head(c,'Release','Light');
  const N=40,ri=34,ro=96;c.lineCap='round';
  for(let i=0;i<N;i++){const th=i/N*TAU,a=th-Math.PI/2,cx=Math.cos(a),cy=Math.sin(a);
    c.strokeStyle='rgba(40,24,90,.22)';c.lineWidth=1.5;c.beginPath();c.moveTo(120+cx*ri,150+cy*ri);c.lineTo(120+cx*ro,150+cy*ro);c.stroke();
    const on=1;
    const w=clamp(.5+.6*Math.sin(th*3-t*1.05)*Math.cos(th*2+t*.6)+.18*Math.sin(t*1.6+i*2.1)),L=(ri+6)+(ro-ri-6)*(.08+.92*w)*on,x1=120+cx*ri,y1=150+cy*ri,x2=120+cx*L,y2=150+cy*L;
    for(const [lw,al] of [[18,.06],[10,.12],[5,.28],[2,1]]){c.strokeStyle=`rgba(225,240,255,${al*(.35+.65*w)})`;c.lineWidth=lw;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}}
  foot(c,fmt(p*300),'5:00')}},
];

const G=[
{id:'G5',name:'Dot bloom',note:'Warm dots switch on from the centre outward, the newest ones twinkling.',draw(c,p,t){
  fill(c,'#101010');ambient(c,'#F5E6C8',0.05);const lit=p*bloomDots.length;
  bloomDots.forEach((d,i)=>{let col='#2A2A2A',a=1;if(i<lit){col='#F5E6C8';a=i>lit-14?.35+.3*(.5+.5*Math.sin(t*3+i)):1}c.fillStyle=col==='#2A2A2A'?col:rgba(col,a);c.beginPath();c.arc(d.x,d.y,2.5,0,TAU);c.fill()});
  text(c,fmt(p*300),120,258,'400 13px Gabarito','#8E8E93','center','middle')}},
{id:'G6',name:'Growing lines',note:'Thin lines grow up from the floor one after another, like grass.',draw(c,p,t){
  fill(c,'#0D1410');ambient(c,'#6E9A62',0.08);for(let i=0;i<28;i++){const x=19+i*7.5,k=clamp((p-i/28*.5)/.5),h=Math.max(2,200*k);c.fillStyle='rgba(168,198,159,.07)';c.fillRect(x,40,1.5,200);c.fillStyle=`rgba(168,198,159,${.35+.65*k})`;c.fillRect(x,240-h,1.5,h)}
  text(c,fmt(p*300),20,18,'400 13px Gabarito','rgba(168,198,159,.8)','left','top');text(c,'5:00',220,18,'400 13px Gabarito','rgba(168,198,159,.35)','right','top')}},
];

const PICK={F1:'meditation',F2:'meditation',F3:'meditation',F4:'meditation',F5:'meditation',F8:'meditation',G5:'meditation',G6:'meditation'};
const prog=t=>Math.min(1,(t%40)/36);
for(const s of [...F,...G])if(PICK[s.id])window.REG.push({id:s.id,set:PICK[s.id],draw:(c,ms,t)=>{T=t;s.draw(c,prog(t),t)}});
}

{
const W=240,H=280,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const sm=v=>{v=clamp(v);return v*v*(3-2*v)};
function seeded(s){return()=>{s=(s*16807)%2147483647;return s/2147483647}}
const fmts={};
function tz(ms,zone){const f=fmts[zone]||(fmts[zone]=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour12:false,year:'numeric',month:'short',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'}));
  const o={};for(const p of f.formatToParts(new Date(ms)))o[p.type]=p.value;const h=+o.hour%24,m=+o.minute,s=+o.second+(ms%1000)/1000;return {h,m,s,wd:o.weekday,mon:o.month,day:+o.day,year:+o.year}}
const pad=n=>String(n).padStart(2,'0');

function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function text(c,s,x,y,font,col,align='left',base='alphabetic'){c.font=font;c.fillStyle=col;c.textAlign=align;c.textBaseline=base;c.fillText(s,x,y)}
function line(c,x1,y1,x2,y2,col,w,cap='round'){c.strokeStyle=col;c.lineWidth=w;c.lineCap=cap;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}

// analog clock face
function analog(c,cx,cy,r,T,o){o=o||{};const face=o.face||'#FFFFFF',tick=o.tick||'#111',hand=o.hand||'#2BC46A',sec=o.sec||hand;
  if(face!=='none'){c.fillStyle=face;c.beginPath();c.arc(cx,cy,r,0,TAU);c.fill()}
  for(let i=0;i<60;i++){const a=i/60*TAU,big=i%5===0;const r1=r*(big?.78:.86),r2=r*.94;line(c,cx+Math.sin(a)*r1,cy-Math.cos(a)*r1,cx+Math.sin(a)*r2,cy-Math.cos(a)*r2,tick,big?(o.bigW||1.6):(o.smallW||.7),'butt')}
  const hr=(T.h%12+T.m/60+T.s/3600)/12*TAU,mn=(T.m+T.s/60)/60*TAU,sc=T.s/60*TAU;
  line(c,cx,cy,cx+Math.sin(hr)*r*.5,cy-Math.cos(hr)*r*.5,hand,o.hw||3);
  line(c,cx,cy,cx+Math.sin(mn)*r*.76,cy-Math.cos(mn)*r*.76,hand,o.mw||2.4);
  if(o.seconds!==false)line(c,cx-Math.sin(sc)*r*.14,cy+Math.cos(sc)*r*.14,cx+Math.sin(sc)*r*.84,cy-Math.cos(sc)*r*.84,sec,o.sw||1);
  c.fillStyle=hand;c.beginPath();c.arc(cx,cy,o.dot||2.6,0,TAU);c.fill()}

// 5x7 glyphs
const G={'0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','11110','00001','00001','10001','01110'],'6':['00110','01000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00010','01100']};
const dotRand=(()=>{const r=seeded(5),a=[];for(let i=0;i<200;i++)a.push(r());return a})();

// ---------- A1 halftone
const HT=(()=>{const blobs=[[70,74,28],[114,52,40],[160,62,30],[188,84,20]];
  const box=(x,y,x0,y0,x1,y1,r)=>{const cx=(x0+x1)/2,cy=(y0+y1)/2,hx=(x1-x0)/2-r,hy=(y1-y0)/2-r,qx=Math.abs(x-cx)-hx,qy=Math.abs(y-cy)-hy;return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r};
  return (x,y)=>{let d=box(x,y,44,68,206,104,18);for(const [cx,cy,r] of blobs)d=Math.min(d,Math.hypot(x-cx,y-cy)-r);return d}})();
const htNoise=(()=>{const r=seeded(21),a=[];for(let i=0;i<5000;i++)a.push(.88+r()*.24);return a})();
function halftone(c,ox,oy,t){const Wd=224,Hd=116,PT=3.2,MR=1.5,dx=Math.sin(t*TAU/40)*7;c.fillStyle='#fff';c.beginPath();let k=0;
  for(let j=0;j*PT<=Hd;j++)for(let i=0;i*PT<=Wd;i++,k++){const x=i*PT+(j%2?PT/2:0),y=j*PT,X=x-dx,dist=HT(X,y);let b;
    if(dist<0){const lx=.08+.92*sm((X-10)/165),ly=1-.7*sm((y-20)/88),rim=(dist>-6&&y<84&&X>80)?.35*(1+dist/6):0;b=Math.min(1,lx*ly+rim);if(dist>-2.2)b*=.7+.3*sm((X-60)/140)}
    else{if(X>110||y<58)continue;const reach=8+(110-X)*.22;b=.28*(1-dist/reach)*sm((X+40)/90);if(b<=0)continue}
    b*=htNoise[k%5000]*(1+.16*Math.sin(x*.07+t*.7)*Math.cos(y*.09-t*.45));
    const r=MR*Math.sqrt(clamp(b));if(r<.3)continue;c.moveTo(ox+x+r,oy+y);c.arc(ox+x,oy+y,r,0,TAU)}
  c.fill()}

// ---------- dot-matrix helpers (D3, D4)
const DM={cols:30,rows:21,pt:6.5,d:5,x0:16+(208-(29*6.5+5))/2,y0:16+(150-(20*6.5+5))/2};
function matrix(c,valFn){const {cols,rows,pt,d,x0,y0}=DM;for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){const v=valFn(q,r);c.fillStyle=`rgba(255,255,255,${.13+.87*clamp(v)})`;c.fillRect(x0+q*pt,y0+r*pt,d,d)}}
const stars=(()=>{const r=seeded(17),a=[];for(let i=0;i<16;i++){const q=Math.floor(r()*30),w=Math.floor(r()*21);if(Math.hypot(q-11,w-10)>10)a.push([q,w,r()*TAU,.25+r()*.45])}return a})();

const SKY=[[0,'#121A3A'],[4.5,'#2B2B5E'],[6,'#8E6FA8'],[7,'#F2A48A'],[8.5,'#9CCDF0'],[12,'#6FB3F0'],[15.5,'#8EC2EC'],[16.6,'#F2B66B'],[17.4,'#E2747E'],[18.3,'#6A4C8E'],[19.5,'#2A2E66'],[24,'#121A3A']];
function hexRgb(h){const n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255]}
function sky(h){h=((h%24)+24)%24;for(let i=0;i<SKY.length-1;i++){const [a,ca]=SKY[i],[b,cb]=SKY[i+1];if(h>=a&&h<=b){const k=sm((h-a)/(b-a)),A=hexRgb(ca),B=hexRgb(cb);return `rgb(${A.map((v,j)=>Math.round(v+(B[j]-v)*k)).join(',')})`}}return SKY[0][1]}
function lum(rgb){const m=rgb.match(/\d+/g).map(Number);return (.299*m[0]+.587*m[1]+.114*m[2])/255}
function clockSword(c,cx,cy,r,T,tick,hand,out){for(let k=0;k<60;k++){const a=k/60*TAU,big=k%5===0;const r1=r*(big?.74:.84),r2=r*.96;line(c,cx+Math.sin(a)*r1,cy-Math.cos(a)*r1,cx+Math.sin(a)*r2,cy-Math.cos(a)*r2,tick,big?1.6:.7,'butt')}
  const hr=(T.h%12+T.m/60+T.s/3600)/12*TAU,mn=(T.m+T.s/60)/60*TAU,sc=T.s/60*TAU;
  const sword=(a,len,w)=>{c.save();c.translate(cx,cy);c.rotate(a);c.beginPath();c.moveTo(-w/2,-r*.12);c.lineTo(-w/2,-len*r*.82);c.lineTo(0,-len*r);c.lineTo(w/2,-len*r*.82);c.lineTo(w/2,-r*.12);c.closePath();c.fillStyle=hand;c.fill();c.strokeStyle=out;c.lineWidth=1.2;c.stroke();c.restore()};
  sword(hr,.55,4.2);sword(mn,.82,3.4);line(c,cx-Math.sin(sc)*r*.18,cy+Math.cos(sc)*r*.18,cx+Math.sin(sc)*r*.9,cy-Math.cos(sc)*r*.9,hand==='#FFFFFF'?'#FFFFFF':hand,1);
  c.fillStyle=out;c.beginPath();c.arc(cx,cy,3.6,0,TAU);c.fill();c.fillStyle=hand;c.beginPath();c.arc(cx,cy,1.8,0,TAU);c.fill()}
function sunArrow(c,x,y,dir,off){c.strokeStyle='#111';c.fillStyle='#111';c.lineWidth=2;c.lineCap='round';
  line(c,x-20,y+8,x+20,y+8,'#111',2);c.save();c.beginPath();c.rect(x-14,y-8,28,16);c.clip();c.beginPath();c.arc(x,y+8,8,0,TAU);c.fill();c.restore();
  for(const a of [-150,-120,-60,-30]){const r=a*Math.PI/180;line(c,x+Math.cos(r)*11,y+8+Math.sin(r)*11,x+Math.cos(r)*15,y+8+Math.sin(r)*15,'#111',2)}
  const ay=y-12+off;if(dir>0){line(c,x,ay+4,x,ay-8,'#111',2);line(c,x-4,ay-4,x,ay-8,'#111',2);line(c,x+4,ay-4,x,ay-8,'#111',2)}else{line(c,x,ay-8,x,ay+4,'#111',2);line(c,x-4,ay,x,ay+4,'#111',2);line(c,x+4,ay,x,ay+4,'#111',2)}}
const LA='America/Los_Angeles',SEL='Asia/Seoul',LDN='Europe/London';
const SCREENS={A:[
{id:'A1',name:'Weather · Halftone',note:'The halftone cloud drifts sideways and its dots swell and shrink like moving light.',draw(c,ms,t){
  c.fillStyle='#000';c.fillRect(0,0,W,H);
  text(c,'61°',18,22,'100 40px "JetBrains Mono"','#fff','left','top');
  text(c,'No rain expected',222,27,'400 12px Inter','#fff','right','top');c.font='600 12px Inter';const w2=c.measureText('2 hours').width;text(c,'2 hours',222,43,'600 12px Inter','#fff','right','top');text(c,'in the next ',222-w2,43,'400 12px Inter','#fff','right','top');
  halftone(c,4,76,t);
  const T=tz(ms,LA);for(let i=0;i<5;i++){const x=18+i*58,hh=(T.h+1+i)%24;if(i)c.fillStyle='rgba(255,255,255,.22)',c.fillRect(x-9,212,1,40);
    text(c,pad(hh)+':00',x,212,'400 11px "JetBrains Mono"','rgba(255,255,255,.5)','left','top');text(c,['63°','64°','63°','61°','58°'][i],x,230,'100 17px "JetBrains Mono"','#fff','left','top')}
  const g=c.createLinearGradient(184,0,240,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.85,'#000');c.fillStyle=g;c.fillRect(184,204,56,60)}},
{id:'A2',name:'Clocks',note:'Seoul on top, Los Angeles below; the green second hand sweeps smoothly.',draw(c,ms,t){
  c.fillStyle='#000';c.fillRect(0,0,W,H);const S=tz(ms,SEL),L=tz(ms,LA);
  c.fillStyle='#EDEDED';rr(c,10,10,220,88,18);c.fill();
  text(c,'SEL',24,22,'700 22px Inter','#111','left','top');text(c,`${S.wd}, ${S.mon} ${S.day}`,24,54,'400 12px Inter','#222','left','top');text(c,'UTC +9',24,70,'400 12px Inter','#222','left','top');
  analog(c,186,54,32,S,{face:'#fff',tick:'#111',hand:'#22B55E',hw:2.6,mw:2,dot:2});
  c.fillStyle='#0B0B0B';rr(c,10,106,220,164,22);c.fill();c.strokeStyle='#333';c.lineWidth=1;c.stroke();
  analog(c,120,188,72,L,{face:'none',tick:'#fff',hand:'#3DDC84',hw:4,mw:3.2,sw:1.2,bigW:2.2,smallW:.8,dot:3.5});
  for(const [v,a] of [['60',0],['15',90],['30',180],['45',270]]){const r=a*Math.PI/180;text(c,v,120+Math.sin(r)*46,188-Math.cos(r)*46,'500 11px Inter','#fff','center','middle')}
  text(c,`${L.day} ${L.mon}`,120,208,'500 10px Inter','#fff','center','middle')}},
{id:'A3',name:'Time · Dot watch',note:'When a minute turns, the old dots fade out one by one and the new digit fills in.',draw(c,ms,t){
  c.fillStyle='#000';c.fillRect(0,0,W,H);const L=tz(ms,LA),S=tz(ms,SEL),Lp=tz(ms-1000*A3fade,LA);
  pill(c,28,112,`${L.wd} · ${L.mon} ${L.day}`);pill(c,252,148,'');cloudIcon(c,63,246.5);text(c,'61° Few clouds',83,252,'500 12px "JetBrains Mono"','#fff','left','middle');
  // daylight ring
  const now=L.h*60+L.m+L.s/60,pr=clamp((now-417)/(1012-417));const cx=58,cy=96,R=38;
  c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,R,0,TAU);c.stroke();
  const a0=Math.PI*.75,a1=a0+Math.PI*1.5*pr;c.strokeStyle='#F05A35';c.lineWidth=2.2;c.beginPath();c.arc(cx,cy,R,a0,a1);c.stroke();c.fillStyle='#F05A35';c.beginPath();c.arc(cx+Math.cos(a1)*R,cy+Math.sin(a1)*R,2.5,0,TAU);c.fill();
  sunIcon(c,cx,cy-22,t);const day=now>=417&&now<1012,left=Math.round(day?1012-now:((417-now)+1440)%1440);text(c,`${Math.floor(left/60)}:${pad(left%60)}`,cx,cy+2,'500 20px "JetBrains Mono"','#fff','center','middle');text(c,day?'to sunset':'to sunrise',cx,cy+20,'400 10px Inter','rgba(255,255,255,.55)','center','middle');
  // seoul ticks
  const c2y=184,hh=(S.h*60+S.m+S.s/60)/30;for(let i=0;i<48;i++){const a=-Math.PI/2+i/48*TAU,r1=34,r2=i%4===0?41:39,past=i<Math.floor(hh),cur=i===Math.floor(hh);const al=cur?.55+.45*Math.sin(t*TAU/2):1;c.strokeStyle=past?'#F05A35':cur?`rgba(255,255,255,${al})`:'rgba(255,255,255,.2)';c.lineWidth=1.6;c.lineCap='round';c.beginPath();c.moveTo(cx+Math.cos(a)*r1,c2y+Math.sin(a)*r1);c.lineTo(cx+Math.cos(a)*r2,c2y+Math.sin(a)*r2);c.stroke()}
  text(c,'SEOUL',cx,c2y-15,'500 9px "JetBrains Mono"','rgba(255,255,255,.55)','center','middle');text(c,`${pad(S.h)}:${pad(S.m)}`,cx,c2y+2,'500 17px "JetBrains Mono"','#fff','center','middle');text(c,S.wd,cx,c2y+18,'400 10px Inter','rgba(255,255,255,.55)','center','middle');
  // dot digits with per-dot transition
  const fadeT=clamp((L.s%60)/A3fade);
  dotDigits(c,pad(L.h),pad(Lp.h),124,62,'#F05A35',L.m===0&&L.s<A3fade?fadeT:1);
  dotDigits(c,pad(L.m),pad(Lp.m),124,142,'#FFFFFF',L.s<A3fade?fadeT:1)}},
{id:'A5',name:'Sunrise · Sunset',note:'A 24-hour sun dial shows the day arc and where the sun is now; the sunrise and sunset arrows drift gently up and down.',draw(c,ms,t){
  c.fillStyle='#000';c.fillRect(0,0,W,H);const L=tz(ms,LA),now=L.h*60+L.m+L.s/60,day=now>=417&&now<1012,pr=clamp((now-417)/595);
  const card=(x,y,w,h,r,col)=>{c.fillStyle=col;rr(c,x,y,w,h,r);c.fill();c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=2.5;rr(c,x+1.25,y+1.25,w-2.5,h-2.5,r-1);c.stroke()};
  card(10,10,220,128,24,'#E8492A');
  text(c,'Daylight',22,24,'700 22px Inter','#111','left','top');text(c,'9h 55m',22,62,'400 12px Inter','#111','left','top');
  const dl=Math.round(1012-now);text(c,day?`${Math.floor(dl/60)}h ${pad(dl%60)}m left`:'Night',22,78,'400 12px Inter','#111','left','top');
  // 24h dial: noon at top
  const cx=176,cy=74,R=46,ang=m=>Math.PI/2+m/1440*TAU;
  c.strokeStyle='rgba(255,226,170,.55)';c.lineWidth=9;c.lineCap='butt';c.beginPath();c.arc(cx,cy,R-10,ang(417),ang(1012));c.stroke();
  for(let k=0;k<96;k++){const a=k/96*TAU,big=k%4===0;const r1=R*(big?.84:.9),r2=R;line(c,cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,cx+Math.cos(a)*r2,cy+Math.sin(a)*r2,'#111',big?1.5:.6,'butt')}
  text(c,'12',cx,cy-R+14,'600 8px Inter','#111','center','middle');text(c,'0',cx,cy+R-13,'600 8px Inter','#111','center','middle');
  const a=ang(now),tx=cx+Math.cos(a)*(R-10),ty=cy+Math.sin(a)*(R-10);line(c,cx,cy,tx,ty,'#111',2.2);
  if(day){c.fillStyle='#FFE08A';c.beginPath();c.arc(tx,ty,5,0,TAU);c.fill();c.strokeStyle='#111';c.lineWidth=1.4;c.stroke()}else{c.fillStyle='#111';c.beginPath();c.arc(tx,ty,4,0,TAU);c.fill()}
  c.fillStyle='#111';c.beginPath();c.arc(cx,cy,3.2,0,TAU);c.fill();
  card(10,146,108,124,24,'#F08A2E');sunArrow(c,64,184,1,Math.sin(t*TAU/3)*2);text(c,'06:57',64,236,'500 26px Inter','#111','center','middle');
  c.fillStyle='#F2C230';c.beginPath();c.arc(175,208,55,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=2.5;c.beginPath();c.arc(175,208,53.75,0,TAU);c.stroke();
  sunArrow(c,175,190,-1,Math.sin(t*TAU/3+Math.PI)*2);text(c,'16:52',175,232,'500 24px Inter','#111','center','middle')}},
{id:'A6',name:'World clocks',note:'Navy, vermilion and yellow cards; outlined hands sweep in each city\'s colour.',draw(c,ms,t){
  c.fillStyle='#000';c.fillRect(0,0,W,H);
  const rows=[['LA',LA,'UTC −8','#14213F','#E6E6E6','#FFFFFF','#E8492A','#14213F'],['SEL',SEL,'UTC +9','#E0261B','#111111','#111111','#FFFFFF','#111111'],['LDN',LDN,'UTC +0','#F2C230','#111111','#111111','#14213F','#F2C230']];
  rows.forEach(([n,z,u,bg,fg,tick,hand,out],i)=>{const y=8+i*90,T=tz(ms,z);c.fillStyle=bg;rr(c,10,y,220,82,18);c.fill();c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=2.5;rr(c,11.25,y+1.25,217.5,79.5,17);c.stroke();
    text(c,n,22,y+12,'700 22px Inter',fg,'left','top');text(c,`${T.wd}, ${T.mon} ${T.day}`,22,y+44,'400 11px Inter',fg,'left','top');text(c,u,22,y+59,'400 11px Inter',fg,'left','top');
    clockSword(c,188,y+41,31,T,tick,hand,out)})}},
{id:'A7',name:'Big hour',note:'A huge thin hour with the minutes tucked beside it; new minutes slide up softly, and the line below shows the next sunrise or sunset.',draw(c,ms,t){
  c.fillStyle='#000';c.fillRect(0,0,W,H);const L=tz(ms,LA),P=tz(ms-1000*.9,LA),h12=L.h%12||12;
  c.font='500 138px Jost';c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle='#fff';const hx=16,hy=176;c.fillText(String(h12),hx,hy);const hw=c.measureText(String(h12)).width;
  const mx=hx+hw+4,k=L.s<.9?sm(L.s/.9):1;
  c.save();c.beginPath();c.rect(mx-4,hy-52,120,60);c.clip();c.font='300 48px Jost';c.fillStyle='#D9B79A';
  if(k<1){c.globalAlpha=1-k;c.fillText(pad(P.m),mx,hy-k*40);c.globalAlpha=k;c.fillText(pad(L.m),mx,hy+(1-k)*40)}else c.fillText(pad(L.m),mx,hy);c.restore();c.globalAlpha=1;
  const now=L.h*60+L.m,day=now<1012,nm=day?'4:52 PM':'6:57 AM',lab=day?'Sunset in Los Angeles':'Sunrise tomorrow';
  text(c,nm,20,206,'500 13px Jost','#fff','left','alphabetic');text(c,lab,20,224,'500 14px Jost','#fff','left','alphabetic');
  text(c,`${pad(L.day)} ${L.mon.toUpperCase()} ${L.year}`,20,258,'300 13px Jost','#fff','left','alphabetic');text(c,'61°',220,258,'300 13px Jost','#fff','right','alphabetic')}},
],D:[
{id:'D2',name:'Terminal',note:'The command types itself, the status lines print in, values tick, then it starts again.',draw(c,ms,t){
  c.fillStyle='#050805';c.fillRect(0,0,W,H);const G1='#7CFF6A',G2='rgba(124,255,106,.55)';
  text(c,'DESK-BUDDY v0.3',20,22,'400 13px VT323',G2,'left','middle');c.fillStyle=G2;c.fillRect(20,32,200,1);
  const cyc=16,u=t%cyc,cmd='status',typed=Math.min(cmd.length,Math.max(0,Math.floor((u-.6)/.11)));
  text(c,'yhan11@buddy:~$ '+cmd.slice(0,typed),20,54,'400 18px VT323',G1,'left','middle');
  const L=tz(ms,LA),up=3*86400+2*3600+14*60+Math.floor(t),cpu=(48.2+Math.sin(t*.9)*.6+Math.sin(t*2.7)*.2).toFixed(1),load=Math.round(6+2*Math.sin(t*.6)),wifi=-48+Math.round(Math.sin(t*.4)*2);
  const rows=[['cpu',cpu+'°C'],['up',`3d ${pad(Math.floor(up/3600)%24)}:${pad(Math.floor(up/60)%60)}`],['ip','192.168.1.42'],['wifi',wifi+' dBm'],['load','['+'#'.repeat(load)+'-'.repeat(10-load)+']'],['temp','61°F LOS ANGELES']];
  const t0=.6+cmd.length*.11+.4;let shown=0;rows.forEach(([k,v],i)=>{if(u<t0+i*.22)return;shown++;const y=80+i*26;text(c,k,20,y,'400 18px VT323',G1,'left','middle');text(c,v,78,y,'400 18px VT323',G1,'left','middle')});
  const done=shown===rows.length,cy=done?80+rows.length*26:54;
  if(done)text(c,'yhan11@buddy:~$',20,cy,'400 18px VT323',G1,'left','middle');
  c.font='400 18px VT323';const cxp=done?20+c.measureText('yhan11@buddy:~$ ').width:20+c.measureText('yhan11@buddy:~$ '+cmd.slice(0,typed)).width;
  if((t%1)<.55||(!done&&typed<cmd.length&&u>.6)){c.fillStyle=G1;c.fillRect(cxp,cy-8,9,16)}
  if(u>cyc-.5){c.fillStyle=`rgba(5,8,5,${(u-(cyc-.5))/.5})`;c.fillRect(0,0,W,H)}}},
]};

const A3fade=1.4;
function pill(c,cy,w,s){c.save();c.setLineDash([2,2]);c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;rr(c,120-w/2,cy-12,w,24,12);c.stroke();c.restore();if(s)text(c,s,120,cy,'500 12px "JetBrains Mono"','#fff','center','middle')}
function cloudIcon(c,x,y){c.fillStyle='#fff';c.beginPath();c.arc(x+5,y+6.5,3.6,0,TAU);c.arc(x+8.6,y+4.2,4.2,0,TAU);c.arc(x+12.2,y+7,3.1,0,TAU);c.fill();c.fillRect(x+4,y+7,9,3.5)}
function sunIcon(c,x,y,t){c.strokeStyle='#fff';c.lineWidth=1.3;c.beginPath();c.arc(x,y,2.6,0,TAU);c.stroke();for(let i=0;i<8;i++){const a=i/8*TAU+t*.3;line(c,x+Math.cos(a)*4.6,y+Math.sin(a)*4.6,x+Math.cos(a)*6.2,y+Math.sin(a)*6.2,'#fff',1.3)}}
function sunHalf(c,x,y,t,col){c.save();c.beginPath();c.rect(x-14,y-14,28,14.5);c.clip();c.fillStyle=col;c.beginPath();c.arc(x,y,6,0,TAU);c.fill();for(let i=0;i<9;i++){const a=Math.PI+i/8*Math.PI+Math.sin(t*.6)*.06;line(c,x+Math.cos(a)*8.5,y+Math.sin(a)*8.5,x+Math.cos(a)*12,y+Math.sin(a)*12,col,1.6)}c.restore();line(c,x-14,y+1,x+14,y+1,col,1.6)}
function dotDigits(c,str,prev,x0,y0,col,k){const PT=9.2,D=7.6;let idx=0;[...str].forEach((ch,i)=>{const pc=prev[i];G[ch].forEach((row,ri)=>[...row].forEach((b,ci)=>{const was=G[pc][ri][ci]==='1',is=b==='1';idx++;if(!was&&!is)return;
  let a=1;if(was!==is){const tt=clamp((k-dotRand[idx%200]*.6)/.4);a=is?sm(tt):1-sm(tt)}if(a<=0.01)return;c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.arc(x0+(i*6+ci)*PT+D/2,y0+ri*PT+D/2,D/2*(.6+.4*a),0,TAU);c.fill();c.globalAlpha=1}))})}

const PICK=['A1','A2','A3','A5','A6','A7','D2'];for(const s of [...SCREENS.A,...SCREENS.D])if(PICK.includes(s.id))window.REG.push({id:s.id,set:'clocks',draw:(c,ms,t)=>s.draw(c,ms,t)});
}

{
const W=240,H=280,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const sm=v=>{v=clamp(v);return v*v*(3-2*v)};
const pad=n=>String(n).padStart(2,'0');
function seeded(s){return()=>{s=(s*16807)%2147483647;return s/2147483647}}
const LA='America/Los_Angeles';const fm=new Intl.DateTimeFormat('en-US',{timeZone:LA,hour12:false,year:'numeric',month:'short',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'});
function tz(ms){const o={};for(const p of fm.formatToParts(new Date(ms)))o[p.type]=p.value;return {h:+o.hour%24,m:+o.minute,s:+o.second+(ms%1000)/1000,wd:o.weekday,mon:o.month,day:+o.day,year:+o.year}}
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const doy=T=>{const m=MON.indexOf(T.mon);return Math.round((Date.UTC(T.year,m,T.day)-Date.UTC(T.year,0,1))/864e5)+1};
const yearLen=y=>(y%4===0&&y%100!==0)||y%400===0?366:365;
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function text(c,s,x,y,font,col,align='left',base='alphabetic'){c.font=font;c.fillStyle=col;c.textAlign=align;c.textBaseline=base;c.fillText(s,x,y)}
function line(c,x1,y1,x2,y2,col,w,cap='round'){c.strokeStyle=col;c.lineWidth=w;c.lineCap=cap;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
function lg(c,x0,y0,x1,y1,stops){const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([p,col])=>g.addColorStop(p,col));return g}
const nowMin=T=>T.h*60+T.m+T.s/60;
const RISE=417,SET=1012;

const B=[];

const stars=(()=>{const r=seeded(9),a=[];for(let i=0;i<40;i++)a.push([r()*240,r()*180,r()*TAU,.5+r()]);return a})();
const craters=[[-.35,-.32,.15],[-.1,.15,.1],[-.42,.25,.12],[.12,-.5,.07],[-.15,-.1,.06]];
const E=[
{id:'E3',name:'Year progress',note:'One dot per day of the year; a soft wave of light runs through the days already lived and today\'s dot pulses red.',draw(c,ms,t){
  const T=tz(ms),d=doy(T),Y=yearLen(T.year),pct=(d-1+nowMin(T)/1440)/Y;c.fillStyle='#000';c.fillRect(0,0,W,H);
  text(c,String(T.year),20,34,'500 24px Inter','#fff','left','middle');text(c,(pct*100).toFixed(1)+'%',220,32,'500 13px Inter','#F5A623','right','middle');
  const cols=19,pt=9.5,ds=5.5,x0=(W-(cols-1)*pt-ds)/2,wave=(t*30)%420;for(let i=0;i<Y;i++){const q=i%cols,r=Math.floor(i/cols),x=x0+q*pt,y=58+r*pt;if(y>250)break;
    if(i<d-1){const dd=(q+r)*9.5,w=Math.max(0,1-Math.abs(dd-wave)/40);c.fillStyle=`rgba(${245},${166+60*w},${35+120*w},1)`}else if(i===d-1){const a=.55+.45*Math.sin(t*TAU/1.6);c.fillStyle=`rgba(255,74,42,${a})`}else c.fillStyle='#2C2C2E';
    c.beginPath();c.arc(x+ds/2,y+ds/2,ds/2,0,TAU);c.fill()}
  text(c,`${Y-d} days left`,20,264,'400 11px Inter','#8E8E93','left','middle')}},
];

for(const s of E)window.REG.push({id:s.id,set:'clocks',draw:(c,ms,t)=>s.draw(c,ms,t)});
}

{
const W=240,H=280,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const sm=v=>{v=clamp(v);return v*v*(3-2*v)};
const back=v=>{v=clamp(v);const c=1.7;return 1+(c+1)*(v-1)**3+c*(v-1)**2};
const pad=n=>String(n).padStart(2,'0');
function seeded(s){return()=>{s=(s*16807)%2147483647;return s/2147483647}}
const fm=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour12:false,year:'numeric',month:'short',day:'numeric',weekday:'long',hour:'2-digit',minute:'2-digit',second:'2-digit'});
function tz(ms){const o={};for(const p of fm.formatToParts(new Date(ms)))o[p.type]=p.value;return {h:+o.hour%24,m:+o.minute,s:+o.second+(ms%1000)/1000,wd:o.weekday,mon:o.month,day:+o.day,year:+o.year}}
const ONES=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'],TENS=['','','twenty','thirty','forty','fifty'];
const h12=h=>h%12||12;
function text(c,s,x,y,font,col,align='left',base='alphabetic'){c.font=font;c.fillStyle=col;c.textAlign=align;c.textBaseline=base;c.fillText(s,x,y)}
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function fuzzy(T){const m=T.m,h=T.h;if(m<5)return ['exactly',ONES[h12(h)]];if(m<25)return ['past',ONES[h12(h)]];if(m<35)return ['half past',ONES[h12(h)]];if(m<53)return ['going on',ONES[h12(h+1)]];return ['almost',ONES[h12(h+1)]]}

// pixel blob
const C12=12;const blobNoise=(s)=>{const r=seeded(s),a=[];for(let i=0;i<480;i++)a.push([(r()-.5)*.75,r()*TAU]);return a};
const nzA=blobNoise(5),nzB=blobNoise(17);
function blob(c,ox,oy,rx,ry,col,nz,solid,t){c.fillStyle=col;for(let j=0;j<24;j++)for(let i=0;i<20;i++){const k=j*20+i,cx=i*C12+6,cy=j*C12+6,v=((cx-ox)/rx)**2+((cy-oy)/ry)**2,[n,ph]=nz[k];const live=n+.22*Math.sin(t*.9+ph);const inS=cx>solid[0]&&cx<solid[2]&&cy>solid[1]&&cy<solid[3];if(v<1+live||inS)c.fillRect(i*C12,j*C12,C12,C12)}}
function grid(c){c.strokeStyle='rgba(255,255,255,.07)';c.lineWidth=1;c.beginPath();for(let x=C12;x<W;x+=C12){c.moveTo(x+.5,0);c.lineTo(x+.5,H)}for(let y=C12;y<H;y+=C12){c.moveTo(0,y+.5);c.lineTo(W,y+.5)}c.stroke()}
function chev(c,x,y,col,t){for(let k=0;k<2;k++){const a=.35+.65*clamp(Math.sin(t*TAU/1.4-k*.9)*.5+.5);c.fillStyle=col;c.globalAlpha=a;const ox=x+k*11;for(let r=0;r<7;r++){const d=r<4?r:6-r;c.fillRect(ox+d*2,y+r*2,2,2)}c.globalAlpha=1}}

// chips
const K='#111111',CY='#5CC8F0',PU='#7B5CE0',WH='#F4F3EE';
function chipPath(c,x,y,w,h,k){c.beginPath();c.moveTo(x+k,y);c.lineTo(x+w-k,y);c.lineTo(x+w,y+k);c.lineTo(x+w,y+h-k);c.lineTo(x+w-k,y+h);c.lineTo(x+k,y+h);c.lineTo(x,y+h-k);c.lineTo(x,y+k);c.closePath()}

const C=[
{id:'C1',name:'Word clock',note:'The time in words; when the phrase changes the old words fade and the new ones rise in, and the orange dot keeps a slow beat.',draw(c,ms,t){
  const T=tz(ms),P=tz(ms-1500),[q,hw]=fuzzy(T),[pq,phw]=fuzzy(P),k=(q+hw!==pq+phw)?sm((T.s%60)/1.5):1;c.fillStyle='#111';c.fillRect(0,0,W,H);
  text(c,'it is',22,78,'300 24px Inter','rgba(255,255,255,.4)','left','middle');
  const draw=(a,b,al,dy)=>{c.globalAlpha=al;text(c,a,22,126+dy,'700 38px Inter','#fff','left','middle');text(c,b,22,178+dy,'700 38px Inter','#fff','left','middle');c.font='700 38px Inter';const w=c.measureText(b).width;c.fillStyle='#FF5A1F';c.globalAlpha=al*(.55+.45*Math.sin(t*TAU/2.4));c.beginPath();c.arc(22+w+9,186+dy,4.5,0,TAU);c.fill();c.globalAlpha=1};
  if(k<1){draw(pq,phw,1-k,-10*k);draw(q,hw,k,10*(1-k))}else draw(q,hw,1,0);
  c.fillStyle='rgba(255,255,255,.18)';c.fillRect(22,232,196,1);text(c,`${pad(T.h)}:${pad(T.m)}`,22,252,'400 11px "JetBrains Mono"','rgba(255,255,255,.55)','left','middle');text(c,`${T.wd.slice(0,3)} ${T.day} ${T.mon}`,218,252,'400 11px "JetBrains Mono"','rgba(255,255,255,.55)','right','middle')}},
{id:'C2',name:'Giant hour',note:'The cropped orange hour drifts slowly like it is too big for the screen; minutes roll up when they change.',draw(c,ms,t){
  const T=tz(ms),P=tz(ms-1000);c.fillStyle='#EFEBE4';c.fillRect(0,0,W,H);const dy=Math.sin(t*TAU/14)*5,dx=Math.sin(t*TAU/19)*3;
  text(c,String(h12(T.h)),-14+dx,92+dy,'500 250px Inter','#FF5A1F','left','middle');
  text(c,'DEC'.replace('DEC',T.mon.toUpperCase()),176,50,'500 11px "JetBrains Mono"','#111','left','middle');text(c,`${T.wd.slice(0,3).toUpperCase()} ${T.day}`,176,66,'500 11px "JetBrains Mono"','#111','left','middle');
  const k=T.s<.8?sm(T.s/.8):1;c.save();c.beginPath();c.rect(120,214,80,44);c.clip();if(k<1){c.globalAlpha=1-k;text(c,pad(P.m),196,242-k*26,'800 36px Inter','#111','right','middle');c.globalAlpha=k;text(c,pad(T.m),196,242+(1-k)*26,'800 36px Inter','#111','right','middle')}else text(c,pad(T.m),196,242,'800 36px Inter','#111','right','middle');c.restore();c.globalAlpha=1;
  text(c,'min',200,248,'500 10px Inter','#111','left','middle')}},
{id:'C3',name:'Vertical date',note:'A soft light passes down the tall weekday letter by letter, and the divider draws itself in.',draw(c,ms,t){
  const T=tz(ms);c.fillStyle='#F2EFE8';c.fillRect(0,0,W,H);const wd=T.wd.toUpperCase();
  c.font='700 58px "Archivo Narrow"';c.textAlign='left';c.textBaseline='middle';let fs=58,mt=c.measureText(wd);if(mt.actualBoundingBoxRight>248){fs=58*248/mt.actualBoundingBoxRight;c.font=`700 ${fs}px "Archivo Narrow"`;mt=c.measureText(wd)}const tw=mt.actualBoundingBoxRight;c.save();c.translate(52,16+tw);c.rotate(-Math.PI/2);c.font=`700 ${fs}px "Archivo Narrow"`;c.textBaseline='middle';c.textAlign='left';let x=0;const u=(t%8)/8*(wd.length+4)-2;
  for(let i=0;i<wd.length;i++){const ch=wd[i],w=c.measureText(ch).width,l=Math.max(0,1-Math.abs(i-u)/1.6);c.fillStyle=`rgb(${17+120*l},${17+90*l},${17+70*l})`;c.fillText(ch,x,0);x+=w}c.restore();
  text(c,String(T.day),118,90,'700 72px Inter','#111','left','middle');const dl=sm(((t%8)-.2)/1.2);c.fillStyle='#111';c.fillRect(118,140,98*dl,2);
  text(c,T.mon.toUpperCase(),118,170,'500 26px "JetBrains Mono"','#111','left','middle');text(c,String(T.year),118,204,'400 28px Inter','#9A9A9A','left','middle');text(c,'61° Los Angeles',218,258,'400 11px Inter','#666','right','middle')}},
{id:'C4',name:'Weekday',note:'The weekday split into two giant staggered lines, each sized to fill the width and cropped by opposite edges.',draw(c,ms,t){
  const T=tz(ms),wd=(window.__wd||T.wd).toUpperCase(),a=wd.replace(/DAY$/,''),b='DAY';c.fillStyle='#000';c.fillRect(0,0,W,H);
  const fit=(str,max,target)=>{c.font=`800 ${max}px Inter`;const w=c.measureText(str).width;return Math.min(max,max*target/w)};const sa=fit(a,116,262),sb=116;const yD=228,cap=.727,gapL=18;text(c,b,W+26,yD,`800 ${sb}px Inter`,'#fff','right','alphabetic');text(c,a,-14,yD-cap*sb-gapL,`800 ${sa}px Inter`,'#fff','left','alphabetic');
  text(c,`${pad(T.day)}.${pad(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(T.mon)+1)}.${String(T.year).slice(2)}`,22,256,'400 11px "JetBrains Mono"','rgba(255,255,255,.6)','left','middle');text(c,`${pad(T.h)}:${pad(T.m)}`,218,256,'500 11px "JetBrains Mono"','#fff','right','middle')}},
];

const HH=[
{id:'H1',name:'Pixel blob weather',note:'The lime blob\'s edge pixels switch on and off, so it slowly wriggles; the chevrons blink in turn.',draw(c,ms,t){
  c.fillStyle='#050505';c.fillRect(0,0,W,H);grid(c);blob(c,118,152,96,104,'#E6FF5C',nzA,[36,72,204,228],t);
  text(c,'LOS ANGELES',18,24,'500 10px Inter','#E6FF5C','left','middle');text(c,'61°',42,116,'500 58px Inter','#000','left','middle');text(c,'Few',46,166,'500 24px Inter','#000','left','middle');text(c,'clouds',46,190,'500 24px Inter','#000','left','middle');chev(c,170,206,'#000',t)}},
{id:'H2',name:'Pixel blob time',note:'The dark blob wriggles around the live time, and the lime accent pixels blink softly.',draw(c,ms,t){
  const T=tz(ms);c.fillStyle='#050505';c.fillRect(0,0,W,H);grid(c);blob(c,124,144,98,100,'#1C1C1C',nzB,[36,84,210,216],t);
  const a=.5+.5*Math.sin(t*TAU/2.2);c.fillStyle=`rgba(230,255,92,${.4+.6*a})`;c.fillRect(24,36,12,12);c.fillStyle=`rgba(230,255,92,${1-.6*a})`;c.fillRect(192,240,12,12);
  text(c,T.wd.toUpperCase(),18,24,'500 10px Inter','#E6FF5C','left','middle');text(c,`${pad(T.h)}:${pad(T.m)}`,46,124,'500 54px Inter','#E6FF5C','left','middle');text(c,`${T.mon} ${T.day}, ${T.year}`,48,170,'500 18px Inter','#E6FF5C','left','middle');chev(c,172,198,'#E6FF5C',t)}},
{id:'H5',name:'Chips · Status',note:'The word chips pop in one after another to build the sentence, hold, then clear and start again.',draw(c,ms,t){
  const T=tz(ms);c.fillStyle='#ECEBE4';c.fillRect(0,0,W,H);const toks=[['<',K,WH],[T.wd.slice(0,3).toUpperCase(),CY,K],['=',PU,WH],[`${T.mon.toUpperCase()} ${T.day}`,K,PU],['+',K,PU],[`${pad(T.h)}:${pad(T.m)}`,PU,WH],['+',CY,PU],['61°',CY,WH],['CLOUDS',CY,PU],['>',K,CY]];
  const Hh=36,gap=6,maxW=212;c.font='500 21px Inter';const items=toks.map(([s,bg,fg])=>{const tw=c.measureText(s).width;return {s,bg,fg,w:Math.round(Math.max(Hh,tw+(s.length<=1?0:s.length<=3?16:22)))}});
  const lines=[[]];let lw=0;for(const it of items){if(lw+it.w>maxW&&lines[lines.length-1].length){lines.push([]);lw=0}lines[lines.length-1].push(it);lw+=it.w+gap}
  const u=t%12,out=sm((u-11.2)/.6);let y=(H-(lines.length*Hh+(lines.length-1)*8))/2,idx=0;
  for(const ln of lines){let x=14;for(const it of ln){const k=back((u-.2-idx*.16)/.4)*(1-out);if(k>0.01){c.save();c.translate(x+it.w/2,y+Hh/2);c.scale(k,k);c.fillStyle=it.bg;chipPath(c,-it.w/2,-Hh/2,it.w,Hh,7);c.fill();text(c,it.s,0,1,'500 21px Inter',it.fg,'center','middle');c.restore()}x+=it.w+gap;idx++}y+=Hh+8}}},
{id:'H6',name:'Bars · Word clock',note:'Each coloured bar wipes open in place, one after another, to spell the time in words; then they wipe closed and start again.',draw(c,ms,t){
  const T=tz(ms);c.fillStyle='#EFEEE8';c.fillRect(0,0,W,H);const m=T.m;let w1,w2;if(m===0){w1="o'clock";w2='exactly'}else if(m<10){w1='oh';w2=ONES[m]}else if(m<20){w1=ONES[m];w2='past'}else{w1=TENS[Math.floor(m/10)];w2=m%10?ONES[m%10]:'sharp'}
  const RE=['#E8553B','#F28A72'],BU=['#3D34EE','#8A86F6'];const u=t%14,outk=sm((u-13.2)/.7);
  const rev=i=>{const kin=sm((u-.2-i*.16)/.55),kout=sm((u-13.1+i*.08)/.5);return {kin,kout}};
  const g=(x0,x1,cs)=>{const gr=c.createLinearGradient(x0,0,x1,0);gr.addColorStop(0,cs[0]);gr.addColorStop(1,cs[1]);return gr};
  const bars=[[22,30,118,20,RE,null,-1],[30,50,178,38,BU,`it's ${ONES[h12(T.h)]} /`,1],[78,92,162,38,[K,K],w1,-1],[46,134,150,38,RE,w2,1],[44,176,166,38,BU,T.wd.toLowerCase(),-1],[72,218,156,26,[K,K],'los angeles · 61°',1]];
  bars.forEach(([x,y,w,h,cs,s,dir],i)=>{const {kin,kout}=rev(i);if(kin<=0||kout>=1)return;const x0=dir>0?x+w*kout:x,x1=dir>0?x+w*kin:x+w*(1-kout);const cx0=dir>0?x0:x+w*(1-kin),cx1=dir>0?x1:x1;c.save();c.beginPath();c.rect(Math.min(cx0,cx1),y,Math.abs(cx1-cx0),h);c.clip();c.fillStyle=g(x,x+w,cs);c.fillRect(x,y,w,h);if(s){if(i===5)text(c,s,x+10,y+h/2,'500 13px "JetBrains Mono"','#fff','left','middle');else text(c,s,x+16,y+h/2,'500 23px Inter','#fff','left','middle')}c.restore()});
  const ck=(x,y,n,s,col)=>{const ph=Math.floor(t*2)%2;c.fillStyle=col;for(let j=0;j<n;j++)for(let i=0;i<n;i++)if((i+j+ph)%2===0)c.fillRect(x+i*s,y+j*s,s,s)};
  const k1=sm((u-1.4)/.4)*(1-outk);c.globalAlpha=k1;ck(188,34,4,4,'#3D34EE');ck(206,132,4,4,K);c.fillStyle='#3D34EE';c.fillRect(196,152,20,20);c.fillStyle=K;c.fillRect(14,176,30,22);ck(17,177,3,6,'#fff');c.globalAlpha=1}},
];

for(const s of [...C,...HH])window.REG.push({id:s.id,set:'type',draw:(c,ms,t)=>s.draw(c,ms,t)});
}
