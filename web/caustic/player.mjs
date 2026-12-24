import {field,flat,step,state,empty,W,H,A,B} from './model.mjs';
const find=id=>document.getElementById(id), art=find('artwork'), canvas=find('flat'),gpu=find('gpu'), output=find('reading'),ctx=canvas.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let prev,next,scene,events=[], mode='live',running=!reduce.matches,shade=true,age=0,accepted=0,liveSum=0,due=0,start=0,drawn=false,gl=null,fx=null, textures=[],oldImage,newImage,ready=false;
const F=200;
function describe(value){
 art.dataset.count=String(mode==='live'?accepted:events.length);art.dataset.sum=(mode==='live'?liveSum:events.reduce((x,y)=>x+y,0)).toFixed(1);
 art.dataset.mode=mode;art.dataset.running=running?'yes':'no';art.dataset.engine=(fx&&shade)?'webgl':'canvas';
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
 gl.viewport(0,0,W,H);const u={};for(const n of ['plate','before','tick','ease','version','shade'])u[n]=gl.getUniformLocation(p,n);
 gl.uniform1f(u.version,20);gl.uniform1f(u.shade,1);
 textures=[gl.createTexture(),gl.createTexture()];
 return u;
}
function upload(){
 if(!fx)return;
 [next,prev].forEach((a,i)=>{
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);
  for(const [x,y] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,x,y);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,a);
 });
 gl.uniform1i(fx.plate,0);gl.uniform1i(fx.before,1);
}
const buf1=document.createElement('canvas'),buf2=document.createElement('canvas');for(const c of [buf1,buf2]){c.width=W;c.height=H;}
function bitmaps(){
 oldImage=new ImageData(flat(prev),W,H);newImage=new ImageData(flat(next),W,H);
 buf1.getContext('2d').putImageData(oldImage,0,0);buf2.getContext('2d').putImageData(newImage,0,0);upload();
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
 if(kind==='still'){events=[...A];scene=state(A);prev=next=field(scene)}
 else{
   events=[];scene=kind==='live'?state([4.2,7.6,5.2]):empty();
   prev=next=field(scene);
 }
 bitmaps();start=performance.now();due=start+(kind==='live'?132:260);draw(650);describe(events.at(-1));
}
function value(){
 if(mode!=='live')return (mode==='A'?A:B)[events.length];
 return Math.round((2.3+Math.random()*6.9)*10)/10;
}
function accept(v,now){
 scene=step(scene,v);prev=next;next=field(scene);events.push(v);accepted++;liveSum+=v;
 if(mode==='live'&&events.length===120){events=events.slice(-60);}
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
reset('live');requestAnimationFrame(cycle);ready=true;
if(!new URLSearchParams(location.search).has('flat')){
 fetch('./caustic.frag').then(r=>{if(!r.ok)throw Error('shader unavailable');return r.text();}).then(s=>{fx=makeGL(s);if(fx){upload();draw(age);describe(events.at(-1));}}).catch(()=>{fx=null;draw(age);describe(events.at(-1));});
}
