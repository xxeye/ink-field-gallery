/* Draw the same ranked paths on Canvas, then add local surface relief in WebGL. */
(()=>{
'use strict';
const W=960,H=608,k=.8, el=document.getElementById('artwork'), canvas=document.getElementById('surface'),
 fallback=document.getElementById('fallback'), caption=document.getElementById('status'),poster=document.getElementById('turn-poster'), UI=document.getElementById('play-controls');
const newCanvas=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
const mk=(read=false)=>{const c=newCanvas();return c.getContext('2d',read?{willReadFrequently:true}:undefined)};
const plates=[mk(),mk()], slab=mk(true), bronze=mk(true), blurSource=mk(), mark=mk(), under=mk(), top=mk(), out=fallback.getContext('2d');
let gl=null, gr=null, shader=true, alive=0, phase=0, present=0, queued=0, size=0, prev=0, now=1, count=0, sum=0,
 run=[], timeStart=performance.now(), nextAt=timeStart+135, mode='live', pause=false, seed=3915;
let live=null;
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduced){pause=true;shader=false;}
const fill=a=>'rgb('+a.join(',')+')';
const path=(ctx,z)=>{
 ctx.beginPath();
 for(let i=0;i<z.p.length;i++){const [x,y]=z.p[i];if(i===0)ctx.moveTo(x*k,y*k);else ctx.lineTo(x*k,y*k);}
 ctx.lineWidth=Math.max(.4,z.w*k);ctx.stroke();
};
function amps(ctx,segments,blur,lo){
 ctx.globalCompositeOperation='source-over';
 ctx.clearRect(0,0,W,H);
 blurSource.clearRect(0,0,W,H);blurSource.strokeStyle='#fff';blurSource.lineCap='round';blurSource.lineJoin='round';
 for(const z of segments)path(blurSource,z);
 ctx.filter='blur('+blur*k+'px)';ctx.drawImage(blurSource.canvas,0,0);ctx.filter='none';
 const image=ctx.getImageData(0,0,W,H),d=image.data;
 for(let i=3;i<d.length;i+=4)d[i]=Math.max(0,Math.min(255,(d[i]-lo)*4));
 ctx.putImageData(image,0,0);
}
function make(s,i){
 const dst=plates[i];dst.globalCompositeOperation='source-over';dst.fillStyle=fill(s.paper);dst.fillRect(0,0,W,H);
 amps(slab,s.slabs,s.blur,62);
 amps(bronze,s.slabs.filter(z=>z.k===1),8.5,86);
 bronze.globalCompositeOperation='source-in';bronze.fillStyle='#67382c';bronze.fillRect(0,0,W,H);
 slab.globalCompositeOperation='source-in';slab.fillStyle=fill(s.solid);slab.fillRect(0,0,W,H);
 dst.drawImage(slab.canvas,0,0);dst.globalAlpha=.84;dst.drawImage(bronze.canvas,0,0);dst.globalAlpha=1;
 for(const [target,tint] of [[under,'c'],[top,'light']]){
  target.globalCompositeOperation='source-over';target.clearRect(0,0,W,H);target.lineJoin='round';target.lineCap='round';
  for(const z of s.paths){target.strokeStyle=fill(z[tint]);path(target,z);}
 }
 top.globalCompositeOperation='destination-in';top.drawImage(slab.canvas,0,0);
 under.globalCompositeOperation='destination-out';under.drawImage(slab.canvas,0,0);
 dst.drawImage(under.canvas,0,0);dst.drawImage(top.canvas,0,0);
 for(const z of s.dots){dst.fillStyle=fill(z.c);dst.fillRect((z.x-z.s)*k,(z.y-z.s*.35)*k,2*z.s*k,z.s*.7*k);}
 mark.fillStyle='black';mark.fillRect(0,0,W,H);mark.lineCap='round';
 for(const z of s.masks){mark.strokeStyle=fill([Math.round(z.phase*255),255,0]);path(mark,z);}
}
function init(source){
 try{
  gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if(!gl)return;
  const get=(type,str)=>{const q=gl.createShader(type);gl.shaderSource(q,str);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q};
  const p=gl.createProgram();gl.attachShader(p,get(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));gl.attachShader(p,get(gl.FRAGMENT_SHADER,source));
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);gl.viewport(0,0,W,H);
  const names=['plate','before','gates'], tex=names.map((name,i)=>{
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.uniform1i(gl.getUniformLocation(p,name),i);return t;});
  const u=Object.fromEntries(['tick','ease','version','shade'].map(n=>[n,gl.getUniformLocation(p,n)]));
  gr={tex,u};
 }catch(e){gr=null;}
}
function send(){
 if(!gr)return;
 try{
  [plates[now].canvas,plates[prev].canvas,mark.canvas].forEach((image,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gr.tex[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);});
  if(gl.getError()!==gl.NO_ERROR)gr=null;
 }catch(e){gr=null;}
}
function draw(t,mix){
 if(gr){
  gl.uniform1f(gr.u.tick,t);gl.uniform1f(gr.u.ease,mix);gl.uniform1f(gr.u.version,20);gl.uniform1f(gr.u.shade,shader?1:0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }else{
  out.globalAlpha=1;out.drawImage(plates[prev].canvas,0,0);out.globalAlpha=mix;out.drawImage(plates[now].canvas,0,0);out.globalAlpha=1;
  if(shader&&t<.66){out.globalCompositeOperation='screen';out.globalAlpha=.24*Math.exp(-4*t);out.drawImage(mark.canvas,0,0);out.globalAlpha=1;out.globalCompositeOperation='source-over';}
 }
 canvas.hidden=!gr;fallback.hidden=!!gr;el.dataset.render=gr?'webgl':'canvas';
}
function state(v=null){
 const fixed=mode==='A'||mode==='B';
 const label=fixed?'固定 '+mode:'連續模擬';
 caption.value=label+'｜'+(run.length?run.at(-1).toFixed(1):'–')+' / '+sum.toFixed(1)+'｜'+(pause?'已暫停':reduced?'靜止':'')+(gr?' 著色器':' 平面退路');
 el.dataset.count=String(count);el.dataset.sum=sum.toFixed(1);el.dataset.mode=mode;el.dataset.paused=pause?'yes':'no';el.dataset.motion=reduced?'still':'on';el.dataset.ready='yes';
 for(const b of UI.querySelectorAll('[data-case]:not([data-case=replay])'))b.setAttribute('aria-pressed',String((['live','A','B'].includes(b.dataset.case)&&b.dataset.case===mode)||(b.dataset.case==='pause'&&pause)||(b.dataset.case==='still'&&reduced)||(b.dataset.case==='shade'&&shader)));
}
function show(stamp, first=false){
 if(!first){prev=now;now=1-now;}
 const s=Turnout.scene(run,20,mode==='live'?live:null);make(s,now);if(first){plates[prev].drawImage(plates[now].canvas,0,0);}
 send();present=stamp;phase=0;draw(0,first||reduced?1:0);poster.hidden=true;state();
}
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
function event(stamp){
 if(mode==='live'){
  const x=Math.round((2.2+random()*10.7)*10)/10;run=[x];live=Turnout.update([x],live,count);count++;sum+=x;
 }else{
  const data=Turnout[mode];if(run.length>=8){pause=true;state();return;}
  const x=data[run.length];run.push(x);count++;sum+=x;
 }
 show(stamp);
}
function loop(stamp){
 if(!pause&&!reduced&&stamp>=nextAt){event(stamp);nextAt=stamp+(mode==='live'?200:570);}
 if(!pause&&!reduced){
  phase=(stamp-present)*.001;const e=Math.min(1,Math.max(0,phase/.18));draw(phase,e*e*(3-2*e));
 }
 requestAnimationFrame(loop);
}
function toggle(){
 pause=!pause;if(!pause){present=performance.now()-phase*1000;nextAt=performance.now()+120;if(reduced){event(performance.now());pause=true;draw(1,1);}}
 state();
}
function command(x){
 if(x==='pause'){toggle();return;}
 if(x==='shade'){shader=!shader;draw(phase,1);state();return;}
 if(x==='still'){reduced=!reduced;pause=reduced;nextAt=performance.now()+100;draw(reduced?1:phase,1);state();return;}
 if(['A','B','live','replay'].includes(x)){
  mode=x==='replay'?mode:x;run=[];sum=0;count=0;live=null;seed=3915;pause=false;
  show(performance.now(),true);nextAt=performance.now()+135;
  if(reduced){for(let i=0;i<(mode==='live'?3:8);i++){const a=mode==='live'?[4.2,6.1,5.7]:Turnout[mode];run.push(a[i]);sum+=a[i];count++;}if(mode==='live')live=Turnout.update(run);pause=true;show(performance.now(),true);}
 }
}
const source=document.getElementById('turn-shader').textContent;
init(source);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gr=null;draw(phase,1);state();});
UI.addEventListener('click',e=>{const b=e.target.closest('button[data-case]');if(b)command(b.dataset.case);});
el.addEventListener('keydown',e=>{if((e.code==='Space'||e.key===' '||e.key==='Spacebar')&&e.target===el){e.preventDefault();toggle();}});
timeStart=performance.now();show(timeStart,true);nextAt=timeStart+135;requestAnimationFrame(loop);
})();
