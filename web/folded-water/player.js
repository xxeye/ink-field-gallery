(()=>{'use strict';
const host=document.querySelector('[data-fold-player]');if(!host)return;
const canvas=host.querySelector('canvas[data-gl]'),fallback=host.querySelector('canvas[data-flat]'),poster=host.querySelector('img');
const bar=document.querySelector('[data-fold-controls]'),status=bar.querySelector('[data-status]'),pause=bar.querySelector('[data-pause]'),lightButton=bar.querySelector('[data-light]');
const A=[3.2,7.4,2.8,8.6,4.1,6.7,9.3,7.9],B=[3.2,7.4,2.8,4.1,8.6,6.7,7.9,9.3];
let mode='live',isPaused=matchMedia('(prefers-reduced-motion: reduce)').matches,light=true,gl=null,program,locations={},time=0,next=0,last=performance.now(),count=0,seq=A,values=A.slice(),from=A.slice(),change=0,period=.2,seed=20261222,liveIndex=0;
const forced=new URLSearchParams(location.search).has('canvas');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sm=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const center=[[-.35,-.20],[.37,.16],[-.08,.28],[.32,-.23],[-.42,.24],[.06,-.12],[.44,.26],[-.21,-.32]];
const sign=[1,-1,1,-1,1,1,-1,-1],pal=[[11,17,25],[40,67,74],[162,130,87],[239,222,180]];
const warp=center.map(([x,y],i)=>{let cx=(x*.95+.065*Math.sin(i*2.4))*.89-.09,cy=(y*.95+.055*Math.cos(i*2.7))*1.10;if(i===2||i===5)cy-=.12;if(i===6)cy+=.08;if(i===3)cx+=.11;return[cx,cy]});
let backend='靜圖',flatCtx=null,old=document.createElement('canvas'),fresh=document.createElement('canvas'),cpuLast=-100,cpuTime=0,frameReady=false,lastCPUVersion=-1,version=0;
old.width=fresh.width=320;old.height=fresh.height=203;
const oldCtx=old.getContext('2d'),freshCtx=fresh.getContext('2d');
function makeGL(){
 if(forced)return false;
 try{
  const g=canvas.getContext('webgl',{alpha:false,antialias:false});if(!g)return false;
  const shader=(kind,sel)=>{let s=g.createShader(kind);g.shaderSource(s,host.querySelector(sel).textContent.trim());g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s};
  const p=g.createProgram();g.attachShader(p,shader(g.VERTEX_SHADER,'[data-vs]'));g.attachShader(p,shader(g.FRAGMENT_SHADER,'[data-fs]'));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
  const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);let loc=g.getAttribLocation(p,'point');g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);
  for(let name of ['uSize','uValue[0]','uTime','uLight','uVariant'])locations[name]=g.getUniformLocation(p,name);
  gl=g;program=p;backend='WebGL';canvas.hidden=false;fallback.hidden=true;poster.hidden=true;return true;
 }catch(e){console.warn('WebGL unavailable:',e);return false}
}
function makeFlat(){
 gl=null;try{flatCtx=fallback.getContext('2d');if(!flatCtx||!freshCtx||!oldCtx)throw Error('Canvas unavailable');backend='Canvas 無光備援';cpuLast=-100;frameReady=false;canvas.hidden=true;fallback.hidden=false;poster.hidden=true;}catch(e){backend='靜圖';canvas.hidden=true;fallback.hidden=true;poster.hidden=false;flatCtx=null}
}
function points(v){return v.map((q,i)=>{let s=.175+.055*clamp(q/10);s*=([0,1,4].includes(i)?1.26:([2,5].includes(i)?.83:.99));return [warp[i][0],warp[i][1],-sign[i]*.59*q,1/(s*s)]})}
function field(x,y,p){
 for(let i=7;i>=0;i--){const [cx,cy,a0,iv]=p[i];if(!a0)continue;const dx=x-cx,dy=y-cy,a=a0*Math.exp(-(dx*dx+dy*dy)*iv),c=Math.cos(a),s=Math.sin(a);x=cx+c*dx-s*dy;y=cy+s*dx+c*dy}
 const g=x-.42*y+.08*Math.sin(6*y);
 let f=y+.25*x+.12*Math.sin(4.9*x+.2)+.04*Math.cos(7*x+3*y)+.06*Math.sin(6*g+1.1)+.12*Math.exp(-((x+.37)**2+(y-.05)**2)/.1);
 f+=.045*Math.sin(14*g+3*f)+.06*Math.exp(-((x-.38)**2+(y+.1)**2)/.065);
 return[f+.025*Math.sin(11*g),g];
}
function tone(z){
 const [q,g]=z;
 let shade=.075+.75*sm(-.058,.018,q)-.49*(1-sm(.025,.082,Math.abs(q-.185-.07*Math.sin(7*g))))*sm(-.42,.18,g);
 shade+=.11*(1-sm(.023,.059,Math.abs(q+.18-.043*Math.sin(g*4))));
 shade+=.14*(1-sm(-.25,-.05,q))*(1-sm(-.1,.2,g));
 const fine=sm(.70,.98,Math.sin(120*q+1.25*Math.sin(9*g)))*(.55+.45*sm(-.6,.55,Math.sin(26*g+2*q)));
 const dens=.05+.49*Math.exp(-((q/.14)**2))+.18*Math.exp(-(((q-.2)/.11)**2));
 return clamp(shade+(fine-.4)*dens);
}
function raster(v){
 const img=freshCtx.createImageData(320,203),d=img.data,p=points(v);
 for(let y=0;y<203;y++)for(let x=0;x<320;x++){
  const t=tone(field((x+.5-160)/203,(y+.5-101.5)/203,p)),i=t<.32?0:t<.66?1:2,u=i===0?t/.32:i===1?(t-.32)/.34:(t-.66)/.34;
  const n=(y*320+x)*4;for(let c=0;c<3;c++)d[n+c]=pal[i][c]+u*(pal[i+1][c]-pal[i][c]);d[n+3]=255;
 }
 if(frameReady){oldCtx.clearRect(0,0,320,203);oldCtx.drawImage(fresh,0,0);}
 freshCtx.putImageData(img,0,0);
 if(!frameReady){oldCtx.drawImage(fresh,0,0);frameReady=true;}
}
function select(m){
 mode=m;time=0;next=0;count=0;liveIndex=0;change=0;
 if(m==='live'){seq=A;values=A.slice();from=values.slice();period=.2;next=period}
 else {seq=m==='A'?A:B;values=Array(8).fill(0);from=values.slice();period=.58;next=.12}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches&&m!=='live'){
  values=seq.slice();from=values.slice();count=8;isPaused=true;
 }
 version++;cpuLast=-100;updateStatus();draw(performance.now(),true);
}
function updateStatus(){
 let v=values.reduce((a,b)=>a+b,0);
 status.textContent=(mode==='live'?'持續模擬 · 5 Hz':('固定 '+mode+' · '+count+'/8'))+' · 合成量 '+v.toFixed(1)+' · '+backend+(isPaused?' · 已暫停':'');
 pause.textContent=isPaused?'繼續':'暫停';pause.setAttribute('aria-pressed',String(isPaused));lightButton.setAttribute('aria-pressed',String(light));lightButton.disabled=backend!=='WebGL';
 bar.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
}
function advance(){
 if(mode!=='live'&&count>=8)return;
 from=values.slice();change=time;
 if(mode==='live'){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const j=liveIndex++%8;
  values[j]=Math.round(clamp(values[j]+((seed/4294967296)-.5)*1.8,1.2,10.0)*10)/10;
 }else {values[count]=seq[count];count++}
 version++;updateStatus();
}
function draw(now,force=false){
 const t=sm(0,Math.min(.19,period),time-change),v=values.map((q,i)=>from[i]+(q-from[i])*t);
 if(gl){
  try {
   const width=Math.min(1080,Math.max(390,Math.round(host.clientWidth*Math.min(devicePixelRatio||1,1.5)))),height=Math.round(width*684/1080);
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
   gl.viewport(0,0,width,height);gl.useProgram(program);gl.uniform2f(locations.uSize,width,height);gl.uniform1fv(locations['uValue[0]'],new Float32Array(v));gl.uniform1f(locations.uTime,time);gl.uniform1f(locations.uLight,light?1:0);gl.uniform1f(locations.uVariant,1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }catch(e){makeFlat();updateStatus();}
 }
 if(flatCtx){
  // Canvas produces target geometry once per received event, then crossfades frames. No shader or extra light.
  if(force||lastCPUVersion!==version){raster(values);cpuTime=time;lastCPUVersion=version;cpuLast=now}
  flatCtx.globalAlpha=1;flatCtx.drawImage(old,0,0,fallback.width,fallback.height);flatCtx.globalAlpha=force?1:sm(0,.18,time-cpuTime);flatCtx.drawImage(fresh,0,0,fallback.width,fallback.height);flatCtx.globalAlpha=1;
 }
}
function frame(now){
 const dt=Math.min(.10,Math.max(0,(now-last)/1000));last=now;
 if(!isPaused){
  time+=dt;
  if(time>=next&&(mode==='live'||count<8)){advance();next=time+period}
  draw(now)
 }
 requestAnimationFrame(frame)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();makeFlat();updateStatus();draw(performance.now(),true)});
bar.addEventListener('click',e=>{
 let t=e.target.closest('button');if(!t)return;
 if(t.dataset.mode){isPaused=false;select(t.dataset.mode)}
 else if(t.hasAttribute('data-pause')){isPaused=!isPaused;updateStatus();draw(performance.now(),true)}
 else if(t.hasAttribute('data-light')){light=!light;updateStatus();draw(performance.now(),true)}
});
if(!makeGL())makeFlat();
select('live');
requestAnimationFrame(frame);
})();
