const A=[4.2,6.8,8,11.2,3.8,5.1,6.4,4.5],B=[4.2,6.8,8,3.8,11.2,5.1,6.4,4.5];
function pulses(seq){
 const state=[];let shift=0;
 function prev(X,Y){
  let dx=0;
  for(const {x,y,q,d} of state){
   const w=(X-x)/(77+q*3),h=(Y-y)/(54+q*3);
   dx+=Math.exp(-w*w-h*h)*(q-5.9+d*.21)*3.3;
  }
  return dx;
 }
 seq.forEach((q,i)=>{
   const x=82+56*i+shift*3.15,y=220-17*i+17*Math.sin(i*.66)+shift*1.08;
   const d=prev(Math.max(0,Math.min(559,Math.trunc(x))),Math.max(0,Math.min(354,Math.trunc(y))));
   shift=.37*shift+.54*(q-5.9)+.17*d;state.push({x,y,q,d});
 });
 const vectors={};
 for(const field of ['x','y','q','d'])vectors[field.toUpperCase()]=Float32Array.from({length:8},(_,i)=>state[i]?.[field]??0);
 return vectors;
}

const art=document.querySelector('[data-screen-player]');
const main=art.querySelector('canvas'), backup=art.querySelector('[data-backup]'), img=art.querySelector('img');
const tools=art.closest('main').querySelector('[data-screen-controls]'), status=tools.querySelector('[data-status]');
const media=matchMedia('(prefers-reduced-motion: reduce)'), forced=new URLSearchParams(location.search).has('canvas');
const ranged=(a,b,x)=>Math.max(a,Math.min(b,x));const unit=x=>ranged(0,1,x),lerp=(a,b,x)=>a+(b-a)*x;
const ease=x=>x*x*(3-2*x),fract=x=>x-Math.floor(x);
const vec=(a,b,k)=>Object.fromEntries(Object.keys(a).map(j=>[j,Float32Array.from(a[j],(v,i)=>{
 if(!a.Q[i]&&b.Q[i]) {
  if(j==='Q')return lerp(5.9,b.Q[i],k);
  if(j==='D')return lerp(0,b.D[i],k);
  return b[j][i];
 }
 return lerp(v,b[j][i],k);
})]));
const screen=backup.getContext('2d'), target=document.createElement('canvas'),prev=document.createElement('canvas');
target.width=prev.width=280;target.height=prev.height=178;
const tc=target.getContext('2d'),pc=prev.getContext('2d');let rt=null,painted=false;
function cpu(vectors){
 if(!tc)return;
 const p=tc.createImageData(280,178),dd=p.data, pal=[[229,210,181],[166,85,53],[51,81,84],[28,32,43]];
 for(let y=0;y<178;y++)for(let x=0;x<280;x++){
  const X=x*2+1,Y=(y+.5)*355/178;let dx=0,dy=0;
  for(let i=0;i<8;i++){const q=vectors.Q[i];if(q<.01)continue;const ax=(X-vectors.X[i])/(77+3*q),ay=(Y-vectors.Y[i])/(54+3*q),f=Math.exp(-ax*ax-ay*ay);dx+=f*(q-5.9+vectors.D[i]*.21)*3.3;dy+=f*(q-5.9-vectors.D[i]*.11)*1.21;}
  const xx=X-280,yy=Y-174,u=xx+dx-yy*.24,v=yy+dy+.37*xx,a=v+.17*u,b=u-.29*v,wave=28*Math.sin(b/104)+18*unit(b/117);
  const pupil=Math.min(86+26*unit(b/195)-Math.abs(a-wave),114+b*.75+dx*1.34);
  const outer=Math.max(Math.min(a+45+.19*b,287-Math.abs(xx)),Math.min(-a-97-.17*b,174-b*.26));
  const d0=unit((Math.min(outer,-pupil)+2)/4);
  const re1=Math.min(v+3+8*Math.sin(b/83)-.18*b-3.6*Math.sin(b*.027)+11*Math.sin(b/44),-(v-68-.21*b)+ranged(-18,18,dx)*.64,340-X+12*Math.sin(Y/59)+dx);
  const re2=Math.min(-v-23+18*Math.cos(b/98)+.25*b-26*unit((b-10)/80),-(b+32)-v*.48+ranged(-20,20,dy)*1.03,179-Y+v*.32+dy*.87);
  const alpha=(m,w)=>unit((w-Math.abs(fract(m)-.5))*7.0+.5);
  const f0=alpha((u+.1*v+19*Math.sin(v/112)+.31*dx)*(.8+.2/(1+Math.exp(-(v+37)/44)))/8.4,(.35+.13*unit((a+70)/170))*.5)*d0;
  const f1=alpha((.64*u-.94*v+22*Math.sin(b/163))*(.83+.18/(1+Math.exp(-(X-193)/71)))/10.2,.24)*unit((re1+1)/2)*(.87+.13*unit((Y-130)/135));
  const f2=alpha((.92*u+.41*v-16*Math.cos(a/127))/8.6,.18)*unit((re2+1)/2)*(.79+.21*unit((X-160)/190));
  const gl=.26*d0+.23*d0*Math.exp(0-((X-284)/181)**2-((Y-210)/144)**2);
  const j=(y*280+x)*4;for(let k=0;k<3;k++){
   const c=lerp(lerp(lerp(pal[0][k],pal[1][k],f2),pal[2][k],f1),pal[3][k],f0);
   dd[j+k]=lerp(c,[34,44,51][k],gl);
  }dd[j+3]=255;
 }
 if(painted){pc.clearRect(0,0,280,178);pc.drawImage(target,0,0);}
 tc.putImageData(p,0,0);if(!painted){pc.drawImage(target,0,0);painted=true;}
}
function attach(){
 if(forced)return;
 const g=main.getContext('webgl',{alpha:false,preserveDrawingBuffer:false,antialias:false});if(!g)return;
 const body=(kind,id)=>{const s=g.createShader(kind);g.shaderSource(s,art.querySelector(id).textContent.trim());g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s;};
 const p=g.createProgram();g.attachShader(p,body(g.VERTEX_SHADER,'[data-vs]'));g.attachShader(p,body(g.FRAGMENT_SHADER,'[data-fs]'));g.linkProgram(p);
 if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
 g.useProgram(p);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
 const pos=g.getAttribLocation(p,'point');g.enableVertexAttribArray(pos);g.vertexAttribPointer(pos,2,g.FLOAT,false,0,0);
 const loc=Object.fromEntries(['uSize','usLive','usLight','usMode',...['X','Y','Q','D'].map(x=>'us'+x+'[0]')].map(x=>[x,g.getUniformLocation(p,x)]));
 rt={g,loc};
}
let source=A.slice(),from=pulses(source),to=from,clock=0,epoch=-1,idx=0,mode='live',isPaused=media.matches,light=true,reading=4.5,ticks=0,prior=0,animFrom=0;
let sim=1812;
function rng(){sim=(Math.imul(sim,1664525)+1013904223)>>>0;return sim/4294967296;}
function say(){
 const badge=rt?'WebGL':screen?'Canvas 無光備援':'靜圖備援';
 art.dataset.mode=mode;art.dataset.backend=badge;art.dataset.ticks=String(ticks);art.dataset.paused=String(isPaused);
 status.textContent=`${mode==='live'?'持續模擬':mode==='A'?'對照 A':'對照 B'} · 第 ${(mode==='live'?ticks:idx)} 筆 · ${reading.toFixed(1)} · ${badge}`;
 tools.querySelector('[data-pause]').textContent=isPaused?'繼續':'暫停';
 tools.querySelector('[data-light]').setAttribute('aria-pressed',String(light&&!!rt));
 tools.querySelector('[data-light]').disabled=!rt;
 for(const button of tools.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
}
function frameFallback(f){if(!screen||!painted)return;screen.globalAlpha=1;screen.drawImage(prev,0,0,backup.width,backup.height);screen.globalAlpha=f;screen.drawImage(target,0,0,backup.width,backup.height);screen.globalAlpha=1;}
function draw(k){
 if(rt){const {g,loc}=rt,w=main.width,h=main.height;g.viewport(0,0,w,h);g.uniform2f(loc.uSize,w,h);
  const v=vec(from,to,k);for(const j of Object.keys(v))g.uniform1fv(loc['us'+j+'[0]'],v[j]);
  g.uniform1f(loc.usLive,clock/1000);g.uniform1f(loc.usLight,light?1:0);g.uniform1f(loc.usMode,0);g.drawArrays(g.TRIANGLE_STRIP,0,4);
 }else frameFallback(k);
}
function backend(){
 main.hidden=!rt;backup.hidden=!!rt||!screen;img.hidden=!!rt||!!screen;
 if(!rt&&screen){cpu(to);frameFallback(1);}say();
}
function resize(){const w=Math.round(ranged(320,1060,art.clientWidth*Math.min(1.5,devicePixelRatio||1)));main.width=w;main.height=Math.round(w*355/560);draw(1);}
function begin(key){
 mode=key;clock=0;ticks=0;idx=0;epoch=-1;animFrom=0;source=key==='live'?A.slice():A.slice(0,3);
 reading=source.at(-1);
 to=pulses(source);from=to;isPaused=media.matches;
 if(!rt&&screen){painted=false;cpu(to);}draw(1);say();
}
function next(){
 if(mode==='live'){reading=Math.round((3.1+8.0*rng())*10)/10;source.shift();source.push(reading);ticks++;}
 else{const a=mode==='A'?A:B;if(idx>=5){isPaused=true;say();return;}source.push(a[3+idx++]);reading=source.at(-1);}
 from=to;to=mode==='live'?vec(to,pulses(source),.24):pulses(source);animFrom=clock;
 if(!rt&&screen)cpu(to);
 say();
}
function loop(ms){
 const dt=Math.min(50,ms-(prior||ms));prior=ms;
 if(!isPaused){
  clock+=dt;const step=mode==='live'?200:1250;
  const i=Math.floor(clock/step);
  if(i>epoch&&i>0){epoch=i;next();}
  const k=ease(unit((clock-animFrom)/(mode==='live'?193:560)));
  draw(k);
 }
 requestAnimationFrame(loop);
}
try{attach();}catch(err){rt=null;}
backend();resize();
main.addEventListener('webglcontextlost',e=>{e.preventDefault();rt=null;backend();});
new ResizeObserver(resize).observe(art);
tools.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-mode'))begin(b.dataset.mode);
 if(b.hasAttribute('data-pause')){isPaused=!isPaused;say();}
 if(b.hasAttribute('data-light')){light=!light;draw(1);say();}
});
media.addEventListener('change',()=>{if(media.matches){isPaused=true;say();}});
requestAnimationFrame(loop);
