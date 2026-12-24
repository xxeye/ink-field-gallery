import {Deposits,A,B,boot,synthetic} from './field.mjs';
const $=x=>document.getElementById(x), qs=new URLSearchParams(location.search);
const W=460,H=300,solver=new Deposits(W,H,20);
const pm=matchMedia('(prefers-reduced-motion: reduce)');
const pref=pm.matches||qs.get('still')==='1';
let paused=pref,kind='live',events=0,total=0,current=0,active=0,phase=2.6,transition=1,next=0,previousRoute=0,targetRoute=0,serial=0,pending=false,showGL=true;
const f0=new Uint8ClampedArray(W*H*4),pix=new Uint8ClampedArray(f0.length);
const flat=[$('plain').getContext('2d'),document.createElement('canvas').getContext('2d'), document.createElement('canvas').getContext('2d')];
flat.forEach(c=>{c.canvas.width=W;c.canvas.height=H;}); 
const live=$('lit');let gpu=null;
function setup(src){
 if(qs.get('flat')==='1')return;
 try{
 const gl=live.getContext('webgl',{antialias:false,premultipliedAlpha:false,alpha:false,desynchronized:true,preserveDrawingBuffer:false});
 if(!gl)return;
 const program=gl.createProgram();
 function compile(t,s){const i=gl.createShader(t);gl.shaderSource(i,s);gl.compileShader(i);if(!gl.getShaderParameter(i,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(i));gl.attachShader(program,i);}
 compile(gl.VERTEX_SHADER,'attribute vec2 point;void main(){gl_Position=vec4(point,0.,1.);}');
 compile(gl.FRAGMENT_SHADER,src);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;gl.useProgram(program);
 const v=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const u=Object.fromEntries(['field','oldField','fade','route','resolution','phase','edition'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const t=[gl.createTexture(),gl.createTexture()];
 function upload(idx,data){gl.activeTexture(gl.TEXTURE0+idx);gl.bindTexture(gl.TEXTURE_2D,t[idx]);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,data);}
 function draw(f,t0,az){
 const ww=Math.min(1100,Math.max(384,Math.round(live.clientWidth*Math.min(devicePixelRatio,1.6)))),hh=Math.round(ww*15/23);
 if(live.width!==ww||live.height!==hh){live.width=ww;live.height=hh;}gl.viewport(0,0,ww,hh);
 gl.uniform2f(u.resolution,ww,hh);gl.uniform1i(u.field,active);gl.uniform1i(u.oldField,1-active);gl.uniform1i(u.edition,20);
 gl.uniform1f(u.fade,f);gl.uniform1f(u.phase,t0);gl.uniform1f(u.route,az);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
 gpu={upload,draw};upload(0,f0);upload(1,f0);
 }catch{gpu=null;}
}
live.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;draw(true);controls();});
function selectNext(){
 active=1-active;
 solver.pack(f0,pix);flat[active+1].putImageData(new ImageData(pix,W,H),0,0);if(gpu)gpu.upload(active,f0);
 previousRoute=targetRoute;targetRoute=solver.angle;
 transition=0;
}
function prime(mode){
 serial++;pending=false;
 solver.reset();events=0;total=0;current=0;
 if(mode==='live')boot.forEach(q=>solver.push(q));
 else{
  // First three are a shared fixed foundation; subsequent pulses arrive one by one.
  A.slice(0,3).forEach(q=>{solver.push(q);events++;total+=q;current=q;});
 }
 selectNext();flat[2-active].drawImage(flat[active+1].canvas,0,0);if(gpu)gpu.upload(1-active,f0);
 previousRoute=targetRoute;transition=1;
}
function controls(){
 for(const k of ['live','a','b'])$(k).setAttribute('aria-pressed',String(kind===k));
 $('pause').textContent=paused?'播放':'暫停';$('pause').setAttribute('aria-pressed',String(paused));
 $('toggle').disabled=!gpu;$('toggle').textContent=gpu?'著色器':'平面模式';
 $('toggle').setAttribute('aria-pressed',String(!!gpu&&showGL));
}
function reading(){
 const q=kind==='live'?current.toFixed(1)+' · 新增 '+events+' 筆':kind.toUpperCase()+' '+events+'/8 · '+total.toFixed(1);
 $('reading').value=q;$('reading').dataset.sequence=String(events);$('reading').dataset.mode=kind;
}
function draw(force=false){
 const mode=!!gpu&&showGL;
 live.hidden=!mode;flat[0].canvas.hidden=mode;$('still').hidden=true;
 const f=transition<1?transition*transition*(3-2*transition):1;
 if(mode)gpu.draw(f,phase,previousRoute+(targetRoute-previousRoute)*f);
 else if(f<1||force||pending){
   flat[0].globalAlpha=1;flat[0].drawImage(flat[2-active].canvas,0,0);
   flat[0].globalAlpha=f;flat[0].drawImage(flat[active+1].canvas,0,0);flat[0].globalAlpha=1;
 }
 pending=transition<1;
}
function change(k,keep=false){
 kind=k;
 if(!keep)paused=false;
 prime(kind);
 next=performance.now()+(kind==='live'?200:760);draw(true);reading();controls();
}
function pause(){
 paused=!paused;next=performance.now()+(kind==='live'?200:760);controls();
}
$('pause').onclick=pause;$('live').onclick=()=>change('live');$('a').onclick=()=>change('a');$('b').onclick=()=>change('b');$('replay').onclick=()=>change(kind);$('toggle').onclick=()=>{showGL=!showGL;draw(true);controls();};
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!e.target.closest?.('button,a,input,textarea')){e.preventDefault();pause();}});
pm.addEventListener?.('change',e=>{if(e.matches&&!paused)pause();});
window.addEventListener('resize',()=>draw(true));
const req=fetch('bank.frag').then(x=>x.ok?x.text():Promise.reject()).catch(()=>null);
change('live',true);
req.then(s=>{if(s){setup(s);draw(true);controls();}});
let old=performance.now();
function frame(now){
 const dt=Math.min(90,now-old);old=now;
 if(!paused&&!document.hidden){
   phase+=dt*.001;
   if(now>=next){
     const seq=kind==='a'?A:B;next=now+(kind==='live'?200:760);
     if(kind==='live'||events<seq.length){current=kind==='live'?synthetic():seq[events];solver.push(current);selectNext();events++;total+=current;reading();}
   }
   transition=Math.min(1,transition+dt/(kind==='live'?185:610));draw();
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
