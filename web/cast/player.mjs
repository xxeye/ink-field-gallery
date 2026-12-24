import {scene as plate,A,B} from './cast.mjs';
const W=600,H=380;
const find=id=>document.getElementById(id), art=find('artwork'), canvas=find('flat'),gpu=find('gpu'), output=find('reading'),ctx=canvas.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let next,events=[],batch=[], mode='live',running=!reduce.matches,shade=true,age=0,accepted=0,liveSum=0,due=0,start=0,drawn=false,gl=null,fx=null, textures=[];
const F=200;
function describe(value){
 art.dataset.count=String(mode==='live'?accepted:events.length);art.dataset.sum=(mode==='live'?liveSum:events.reduce((x,y)=>x+y,0)).toFixed(1);
 art.dataset.mode=mode;art.dataset.interval=String(F);art.dataset.running=running?'yes':'no';art.dataset.engine=(fx&&shade)?'webgl':'canvas';
 output.textContent=(mode==='live'?'合成現場':mode==='still'?'固定定格':`固定 ${mode}`)+` · 第 ${art.dataset.count} 筆`+
   (value===undefined?'':` · ${value.toFixed(1)}`)+` · 累計 ${art.dataset.sum}`;
 find('pause').textContent=running?'暫停':'繼續';find('pause').setAttribute('aria-pressed',String(!running));
 find('shader').textContent=shade?'著色：開':'著色：關';find('shader').setAttribute('aria-pressed',String(shade));
}
const clip=x=>Math.max(0,Math.min(1,x));
function makeGL(src){
 gl=gpu.getContext('webgl',{antialias:false,preserveDrawingBuffer:false});
 if(!gl)return null;
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const p=gl.createProgram();
 gl.attachShader(p,compile(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 v; void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
 gl.attachShader(p,compile(gl.FRAGMENT_SHADER,src));gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 gl.viewport(0,0,W,H);const u={};for(const n of ['plate','before','gates','tick','ease','version','shade'])u[n]=gl.getUniformLocation(p,n);
 gl.uniform1f(u.version,20);gl.uniform1f(u.shade,1);
 textures=[gl.createTexture(),gl.createTexture(),gl.createTexture()];
 return u;
}
function upload(){
 if(!fx)return;
 [buf2,buf1,gateBuf].forEach((a,i)=>{
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);
  for(const [x,y] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,x,y);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a);
 });
 gl.uniform1i(fx.plate,0);gl.uniform1i(fx.before,1);gl.uniform1i(fx.gates,2);
}
const buf1=document.createElement('canvas'),buf2=document.createElement('canvas'),gateBuf=document.createElement('canvas');
for(const c of [buf1,buf2,gateBuf]){c.width=W;c.height=H;}
function paint(surface,s,mask){
 const c=surface.getContext('2d',{alpha:false});
 c.setTransform(1,0,0,1,0,0);
 c.fillStyle=mask?'#000':`rgb(${s.bg.join(',')})`;c.fillRect(0,0,W,H);
 c.setTransform(W/1200,0,0,H/760,0,0);
 for(const [p,col,g] of s.polys){
  c.beginPath();c.moveTo(...p[0]);for(let j=1;j<p.length;j++)c.lineTo(...p[j]);c.closePath();
  c.fillStyle=`rgb(${(mask?g:col).join(',')})`;c.fill();
 }
}
function bitmaps(reset=false){
 if(reset)paint(buf1,next,false);
 else{const c=buf1.getContext('2d');c.setTransform(1,0,0,1,0,0);c.drawImage(buf2,0,0);}
 paint(buf2,next,false);
 if(fx)paint(gateBuf,next,true);
 upload();
}
function draw(t){
 age=t; const f=clip(t/(mode==='live'?166:265));const e=f*f*(3-2*f);
 if(fx&&shade){
  canvas.hidden=true;gpu.hidden=false;
  gl.uniform1f(fx.ease,e);gl.uniform1f(fx.tick,clip(t/(mode==='live'?188:430)));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }else{
  gpu.hidden=true;canvas.hidden=false;
  ctx.globalAlpha=1;ctx.drawImage(buf1,0,0);
  ctx.globalAlpha=e;ctx.drawImage(buf2,0,0);ctx.globalAlpha=1;
 }
 art.dataset.ready='yes';drawn=true;
}
function reset(kind){
 mode=kind;running=kind!=='still'&&!reduce.matches;accepted=0;liveSum=0;
 events=kind==='still'?[...A]:[];
 batch=kind==='live'?[4.4,6.8,5.2]:[...events];
 next=plate(batch);
 bitmaps(true);start=performance.now();due=start+(kind==='live'?150:260);draw(650);describe(events.at(-1));
}
function value(){
 if(mode!=='live')return (mode==='A'?A:B)[events.length];
 return Math.round((2.3+Math.random()*6.9)*10)/10;
}
function accept(v,now){
 if(mode==='live'&&batch.length>=26)batch=[4.4,6.8,5.2];
 batch.push(v);next=plate(batch);events.push(v);accepted++;liveSum+=v;
 if(mode==='live'&&events.length===120)events=events.slice(-60);
 bitmaps();start=now;draw(0);describe(v);
}
function cycle(now){
 if(running&&mode!=='still'){
  const v=mode==='live' ? (now>=due ? value() : null) : value();
  if(now>=due&&v!==undefined){accept(v,now);due=now+(mode==='live'?F:620);}
  else if(!drawn||age<570)draw(Math.min(650,now-start));
  if(v===undefined&&now-start>650){running=false;describe(events.at(-1));}
 }
 requestAnimationFrame(cycle);
}
function pause(){
 if(mode==='still')return;
 if(!running&&mode!=='live'&&events.length>=8){reset(mode);if(!running){running=true;describe();}return;}
 running=!running;
 if(running){const n=performance.now();start=n-Math.max(0,age);due=n+F;}
 describe(events.at(-1));
}
find('pause').onclick=pause;find('replay').onclick=()=>reset(mode==='still'?'A':mode);
 for(const k of ['live','A','B','still'])find(k).onclick=()=>reset(k);
find('shader').onclick=()=>{shade=!shade;draw(age);describe(events.at(-1));};
document.addEventListener('keydown',e=>{if((e.code==='Space'||e.key===' ')&&!e.repeat&&!e.target.closest('button,a,input,textarea,select')){e.preventDefault();pause();}});
reduce.addEventListener('change',e=>{if(e.matches&&running)pause();});
gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();fx=null;draw(age);describe(events.at(-1));});
reset('live');requestAnimationFrame(cycle);
if(!new URLSearchParams(location.search).has('flat')){
 fetch('./cast.frag').then(r=>{if(!r.ok)throw Error('shader unavailable');return r.text();}).then(s=>{fx=makeGL(s);if(fx){paint(gateBuf,next,true);upload();draw(age);describe(events.at(-1));}}).catch(()=>{fx=null;draw(age);describe(events.at(-1));});
}

