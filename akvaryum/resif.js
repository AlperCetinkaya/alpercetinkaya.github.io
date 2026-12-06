// Each sprite is drawn once per tail pose, using a grid of coloured characters.
const TAU = Math.PI * 2;
const {sin, cos, abs, min, max, hypot, exp} = Math;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const profiles = {
  clown:     {height:22, base:'#ff913e', fin:'#ffac59'},
  tang:      {height:25, base:'#478dff', fin:'#ffe465'},
  butterfly: {height:28, base:'#ffda59', fin:'#ffc85b'},
  angel:     {height:31, base:'#65dbd0', fin:'#86dcc6'},
  anthias:   {height:14, base:'#ff8cae', fin:'#fb789f'}
};
function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w); c.height = Math.ceil(h);
  return c;
}
function sprite(kind, pose) {
  const c = surface(204,144), g = c.getContext('2d');
  const fish = profiles[kind], b = fish.height, beat = sin(TAU*pose/12);
  g.scale(1.5,1.5); g.translate(75,49);
  g.font = 'bold 4.5px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let j=-12; j<=11; j++) {
    for (let i=-24; i<=15; i++) {
      const x=i*2.8, y=j*4, v=y-max(0,-x/44)**2*beat*3;
      const z=x/40, body=z*z+(v/(b*(1+.12*z)))**2;
      const taper=clamp((-x-28)/34,0,1);
      const tail=x<-28 && x>-62+abs(v)*.14 && abs(v)<3+taper*b*.76;
      const fork=(kind==='anthias'||kind==='tang') && x < -48-abs(v)*.52;
      let ink=null, glyph=':', light=1;
      if(tail && !fork){ink=fish.fin;glyph=abs(j)%3===0?'=':'/';}
      const crest=kind==='angel'? 21 : (kind==='butterfly'? 11:6);
      const edge=-(b+crest)*(1-clamp(abs(x+11)/41,0,1)**1.4);
      if(x<27 && x>-43 && v>edge && v<0){ink=fish.base;glyph='/';}
      if(kind==='angel' && x<10 && x>-46 && v>0 && v<b*(1.4-(x+32)**2/1700)){ink=fish.fin;glyph='|';}
      if(body<1) {
        ink=fish.base;
        light=.76+.24*Math.sqrt(1-body)-v*.003;
        glyph='nuo8#@'[(abs(i*7+j*3)%6)];
        if(kind==='clown'){
          const d=min(abs(x-22-v*v*.005),abs(x+4+v*.21),abs(x+29-v*.06));
          if(d<6.5) ink='#403342';
          if(d<4.7){ink='#fff6da';glyph='@';}
        } else if(kind==='tang'){
          if(abs(v+b*.45+2*sin(x/10))<3.7 || ((x+13)/17)**2+((v+2)/9)**2<1) ink='#193d85';
        } else if(kind==='angel'){
          if(cos((x-6*cos(v/13)+v*.18)/2.6)>.20) ink='#ffe785';
          if(abs(x-24-v*.42)<4.5) ink='#304861';
        } else if(kind==='butterfly'){
          if(cos((x-v*.32)/2.2)>.68) ink='#ffad4a';
          if(abs(x-24-v*.25)<4 || hypot(x+22,v+6)<6) ink='#343b4b';
        } else if(abs(v+3+x*.06)<3.3){ink='#ffcf82';glyph='=';}
        if(abs(x)<10 && abs(v-6+x*.23)<2.8){ink=fish.fin;glyph='/';}
      }
      if(kind==='butterfly' && x>34 && x<49 && abs(v-2)<(49-x)*.36){ink=fish.base;glyph='=';}
      const eye=hypot(x-27,v+b*.21);
      if(eye<5){ink='#ffe8b7';glyph='@';light=1;}
      if(eye<3.4){ink='#142a37';glyph='#';}
      if(ink){
        g.fillStyle=ink;
        g.globalAlpha=.27*light;g.fillRect(x-1.4,y-2,2.8,4);
        g.globalAlpha=clamp(light,0,1);g.fillText(glyph,x,y);
      }
    }
  }
  return c;
}
const sprites = Object.fromEntries(Object.keys(profiles).map(k=>[k,Array.from({length:12},(_,i)=>sprite(k,i))]));
const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
const toggle=document.querySelector('button');
const inhabitants = [
  ['clown',.26,.67,1.18],['tang',.34,.34,1.32],['butterfly',.71,.57,1],
  ['angel',.76,.30,1.25],...Array.from({length:6},(_,i)=>['anthias',.13+.075*i,.17+.037*(i%2),.52+.09*(i%3)])
];
const fish = inhabitants.map(([kind,homeX,homeY,size],i)=>({
  kind,homeX,homeY,size,seed:i*1.71, x:0,y:0,vx:0,vy:0,pose:i,face:i%2?1:-1,facing:i%2?1:-1,alarm:0
}));
const points=new Map(), rings=[];
let width=0,height=0,scale=1,reef,time=0,prev=0,raf=0;
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function randomSequence(seed) {
  return () => {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
function makeReef() {
  const c=surface(width,height), g=c.getContext('2d'), rand=randomSequence(9128);
  const water=g.createLinearGradient(0,0,width*.16,height);
  water.addColorStop(0,'#154955');water.addColorStop(.47,'#082e3c');water.addColorStop(1,'#071b2c');
  g.fillStyle=water;g.fillRect(0,0,width,height);
  g.font='8px monospace';g.textAlign='center';
  // Light filtering through the surface, drawn in broken bands.
  for(let i=0;i<width*height/350;i++){
    const x=rand()*width,y=rand()*height,wave=(1+cos(x*.035+y*.014))*.5;
    g.globalAlpha=(.06+.22*wave**6)*(1-y/height);
    g.fillStyle='#91e8df';g.fillText(rand()>.96?'+':'.',x,y);
  }
  g.globalAlpha=1;
  const bed=(x)=>height*(.884+.020*sin(x/66)+.016*cos(x/33));
  for(let x=0;x<width;x+=4)for(let y=bed(x);y<height+5;y+=6){
    const n=rand();g.fillStyle=n>.86?'#688c90':n>.48?'#354e63':'#243e51';
    g.fillText('.,:;%+'[Math.floor(rand()*6)],x,y);
  }
  function branch(x,y,len,angle,depth,color) {
    const dx=sin(angle)*len,dy=-cos(angle)*len;
    g.fillStyle=color;g.font=(depth+6)+'px monospace';
    for(let k=0;k<len;k+=4)g.fillText(depth>2?'#':'+',x+dx*k/len,y+dy*k/len);
    if(depth===0){g.fillStyle='#ffc3bb';g.fillText('*',x+dx,y+dy);return;}
    for(const sign of [-1,1])branch(x+dx,y+dy,len*(.56+.20*rand()),angle+sign*(.22+.46*rand()),depth-1,color);
  }
  branch(width*.92,height*.89,min(height*.085,59),-.2,5,'#f393a5');
  branch(width*.83,height*.91,min(height*.055,39),.1,4,'#a580b8');
  branch(width*.13,height*.90,min(height*.058,43),-.2,4,'#e89a76');
  g.font='bold 9px monospace';
  for(let i=0;i<28;i++){
    const x=width*.68+rand()*width*.11,y=bed(x)+rand()*14,h=8+rand()*35;
    g.fillStyle='#c98958';for(let j=0;j<h;j+=5)g.fillText('|',x+j*.08,y-j);
    g.fillStyle='#ffd68c';g.fillText('o',x+h*.08,y-h);
  }
  return c;
}
function sizeTank(){
  const rect=canvas.getBoundingClientRect();
  if(!rect.width || !rect.height)return;
  const oldW=width,oldH=height;
  width=clamp(rect.width,515,1250); scale=rect.width/width; height=rect.height/scale;
  const dpr=min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  fish.forEach(f=>{f.x=oldW?f.x/oldW*width:f.homeX*width;f.y=oldH?f.y/oldH*height:f.homeY*height;});
  reef=makeReef();points.clear();rings.length=0;draw();
}
function locationOf(e){
  const r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)*width/r.width,y:(e.clientY-r.top)*height/r.height};
}
function escapeVector(f,p) {
  const dx=f.x-p.x,dy=f.y-p.y,d=hypot(dx,dy);
  const radius=clamp(width*.17,104,170)+f.size*13;
  if(d>=radius)return null;
  let nx=d>.5?dx/d:cos(f.seed),ny=d>.5?dy/d:sin(f.seed);
  // Turn along the glass when a straight escape would enter a corner.
  if((f.x<62 && nx<0)||(f.x>width-62 && nx>0)){nx*=.18;ny+=f.y<height/2?.8:-.8;}
  if((f.y<40 && ny<0)||(f.y>height*.83 && ny>0)){ny*=.18;nx+=f.x<width/2?.8:-.8;}
  const length=hypot(nx,ny)||1;
  return {x:nx/length,y:ny/length,power:1-d/radius};
}
function disturb(p){
  if(paused)return;
  rings.push({...p,age:0});
  for(const f of fish){
    const away=escapeVector(f,p);
    if(away){const speed=100+160*away.power;f.vx=away.x*speed;f.vy=away.y*speed;f.alarm=1;}
  }
}
canvas.addEventListener('pointerdown',e=>{
  const p=locationOf(e);points.set(e.pointerId,p);
  canvas.setPointerCapture(e.pointerId);disturb(p);
});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'||points.has(e.pointerId))points.set(e.pointerId,locationOf(e));
});
canvas.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')points.set(e.pointerId,locationOf(e));});
canvas.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')points.delete(e.pointerId);});
for(const name of ['pointerleave','pointercancel','lostpointercapture']){
  canvas.addEventListener(name,e=>{if(name!=='lostpointercapture'||e.pointerType!=='mouse')points.delete(e.pointerId);});
}
window.addEventListener('blur',()=>points.clear());
function update(dt){
  time+=dt;
  for(const f of fish){
    const schooling=f.kind==='anthias',p=time*(schooling?.24:.18)+(schooling?0:f.seed);
    const destX=width*(f.homeX+(schooling?.21:.14)*sin(p)+.018*sin(time*.49+f.seed));
    const destY=height*(f.homeY+.058*cos(p*1.5)+.02*sin(time*.75+f.seed));
    let closest=null;
    for(const point of points.values()){
      const away=escapeVector(f,point);
      if(away && (!closest||away.power>closest.power))closest=away;
    }
    f.alarm=max(0,f.alarm-.95*dt);
    let vx=clamp((destX-f.x)*.95,-67,67),vy=clamp((destY-f.y)*.88,-51,51),steer=1.9;
    if(closest){
      const speed=72+195*closest.power;
      vx=closest.x*speed; vy=closest.y*speed;steer=8;
      f.alarm=max(f.alarm,.35+closest.power*.65);
    } else if(f.alarm>.24){steer=.8;}
    const a=1-exp(-steer*dt);
    f.vx+=(vx-f.vx)*a;f.vy+=(vy-f.vy)*a;
    const margin=54*f.size;
    f.x=clamp(f.x+f.vx*dt,margin,width-margin);f.y=clamp(f.y+f.vy*dt,29*f.size,height*.86);
    if(abs(f.vx)>5)f.face=Math.sign(f.vx);
    f.facing+=(f.face-f.facing)*(1-exp(-9*dt));
    f.pose+=dt*(1.1+f.alarm*3.4+hypot(f.vx,f.vy)*.010);
  }
  for(let i=rings.length-1;i>=0;i--){rings[i].age+=dt;if(rings[i].age>.65)rings.splice(i,1);}
}
function fronds(x,y,count,spread,len,color,anemone=false){
  ctx.font='bold 9px monospace';
  for(let i=0;i<count;i++){
    const s=i/(count-1)-.5, base=x+s*spread, h=len*(.65+.32*sin(i*7.2));
    for(let j=0;j<=12;j++){
      const z=j/12,tip=base+s*spread*z+z*10*sin(time*.85+i*.57+z*3);
      ctx.fillStyle=j===12 && anemone?'#f9c6ec':color;
      ctx.fillText(j===12&&anemone?'o':j%3?'|':'(',tip,y-h*z);
    }
  }
}
function draw(){
  ctx.drawImage(reef,0,0,width,height);
  ctx.font='9px monospace';ctx.textAlign='center';
  for(let i=0;i<34;i++){
    const phase=(i*.618+time*(.027+(i%5)*.002))%1;
    const x=width*((i%3)*.385+.075)+16*sin(i*3.3+phase*6);
    ctx.fillStyle=i%4?'#578d99':'#96c9ce';
    ctx.fillText(i%4?'°':'o',x,height*(.91-phase*.93));
  }
  fronds(width*.04,height*.91,16,64,min(174,height*.35),'#58a997');
  fronds(width*.30,height*.895,21,76,min(90,height*.17),'#b493bd',true);
  for(const f of fish){
    ctx.save();ctx.translate(f.x,f.y);
    const side=f.facing<0?-1:1;
    ctx.rotate(clamp(f.vy*.0022,-.4,.4)*side);
    ctx.scale(side*(.35+.65*abs(f.facing))*f.size,f.size);
    const sprite=sprites[f.kind][Math.floor(f.pose*12)%12];
    ctx.drawImage(sprite,-75,-49,136,96);ctx.restore();
  }
  for(const r of rings){
    ctx.strokeStyle='rgba(164,243,223,'+(.5*(1-r.age/.65))+')';
    ctx.beginPath();ctx.arc(r.x,r.y,5+r.age*66,0,TAU);ctx.stroke();
  }
}
function frame(now){
  raf=0;
  if(paused||document.hidden)return;
  if(!prev || now-prev>=1000/30-1){
    const dt=prev?min((now-prev)/1000,.06):0;
    prev=now;update(dt);draw();
  }
  raf=requestAnimationFrame(frame);
}
function resumeLoop(){
  prev=0;cancelAnimationFrame(raf);raf=0;
  if(!paused&&!document.hidden)raf=requestAnimationFrame(frame);
  toggle.textContent=paused?'▶ Oynat':'Ⅱ Duraklat';
}
toggle.addEventListener('click',()=>{paused=!paused;points.clear();resumeLoop();});
canvas.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();disturb({x:width*.5,y:height*.5});}
});
document.addEventListener('visibilitychange',()=>{points.clear();resumeLoop();});
new ResizeObserver(sizeTank).observe(canvas);
sizeTank();resumeLoop();
