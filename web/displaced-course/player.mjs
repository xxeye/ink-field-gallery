import {A,B,scene,paint} from './masonry.mjs';
const $=s=>document.querySelector(s), el=$('#loom'), canvas=$('#flat'), layer=$('#shade'), poster=$('#poster'), status=$('#values');
const w=480,h=304, dt=200, reduced=matchMedia('(prefers-reduced-motion: reduce)');
const cv=()=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const flat=canvas.getContext('2d',{alpha:false}), curr=cv(), prev=cv(), mask=cv(), c2=curr.getContext('2d'), p2=prev.getContext('2d'), m2=mask.getContext('2d');
canvas.width=layer.width=w; canvas.height=layer.height=h;
if(!flat||!c2||!p2||!m2) throw Error('no Canvas');
let board=null;
let boot=performance.now(),mode='live',list=[],total=0,count=0,last=0,time=boot,deadline=boot+dt,paused=reduced.matches,shaded=true,gl=null,frame=0,first=0;
const fixed=m=>m==='A'?A:B;
const drawState=()=>{
 p2.drawImage(curr,0,0); board=board?scene([last],20,board):scene(list);
 paint(c2,board,w,h); paint(m2,board,w,h,true);
 if(gl)gl.upload([curr,prev,mask]);
};
function update(){
 el.dataset.mode=mode;el.dataset.count=count;el.dataset.total=total.toFixed(1);el.dataset.first=first?Math.round(first-boot):'0';el.dataset.dt=dt;
 status.textContent=(mode==='live'?'合成牽引':('樣本 '+mode))+' · '+count+' 筆 · '+(count?last.toFixed(1):'—')+' · 累計 '+total.toFixed(1);
 $('#pause').textContent=paused?'繼續':'暫停';$('#pause').setAttribute('aria-pressed',String(paused));
 $('#light').textContent=shaded?'關閉著色':'開啟著色';$('#light').setAttribute('aria-pressed',String(shaded));
 el.dataset.renderer=gl&&shaded?'WebGL':'Canvas';
}
function reset(m,still=false){
 board=null;mode=m;list=[];total=count=last=0; if(still){list=[...fixed(m)];total=50;count=list.length;last=list.at(-1);}
 paused=still||reduced.matches; time=performance.now();deadline=time+dt;
 drawState();p2.drawImage(curr,0,0);if(gl)gl.upload([curr,prev,mask]);update();render(1,0);schedule();
}
function render(e,t){
 if(gl&&shaded){
  gl.draw(e,t);layer.hidden=false;canvas.hidden=true;
 }else{
  layer.hidden=true;canvas.hidden=false;
  flat.globalAlpha=1;flat.drawImage(prev,0,0);
  if(e>0){flat.globalAlpha=e*e*(3-2*e);flat.drawImage(curr,0,0);flat.globalAlpha=1;}
 }
 poster.hidden=true;
}
function schedule(){if(!frame&&!paused)frame=requestAnimationFrame(step)}
function step(now){
 frame=0;if(paused)return;
 if(now>=deadline && (mode==='live'||count<8)){
  last=mode==='live'?Math.round((2.20+7.45*Math.random())*10)/10:fixed(mode)[count];
  count++;total+=last;if(!first)first=now;
  drawState();time=now;deadline=now+dt;update();
 }
 render(Math.min(1,(now-time)/175),Math.max(0,(now-time)/1000));
 if(mode==='live'||count<8||now-time<800)schedule();
}
function pause(){
 paused=!paused; if(!paused){deadline=performance.now()+dt;if(mode!=='live'&&count===8)reset(mode);}
 else render(1,0);update();schedule();
}
$('#live').onclick=()=>reset('live');$('#sample-a').onclick=()=>reset('A');$('#sample-b').onclick=()=>reset('B');
$('#replay').onclick=()=>reset(mode==='live'?'A':mode);
$('#still').onclick=()=>reset(mode==='B'?'B':'A',true);$('#pause').onclick=pause;
$('#light').onclick=()=>{shaded=!shaded;update();render(1,0);};
el.addEventListener('keydown',e=>{if(e.target===el&&(e.code==='Space'||e.key===' ')){e.preventDefault();pause();}});
reduced.addEventListener?.('change',e=>{if(e.matches){paused=true;render(1,0);update();}});
reset('live',false);
const vertex='attribute vec2 p; varying vec2 v; void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
try{
 if(new URLSearchParams(location.search).has('flat'))throw Error('Canvas requested');
 const g=layer.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!g)throw Error('WebGL unavailable');
 const res=await fetch(new URL('course.frag',import.meta.url));if(!res.ok)throw Error('shader asset');
 const prog=g.createProgram();
 for(const [type,s] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,await res.text()]]){
  const sh=g.createShader(type);g.shaderSource(sh,s);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error('shader compile');g.attachShader(prog,sh);
 }
 g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error('shader link');
 g.useProgram(prog);const buffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
 const p=g.getAttribLocation(prog,'p');g.enableVertexAttribArray(p);g.vertexAttribPointer(p,2,g.FLOAT,false,0,0);
 const txt=['plate','before','gates'].map((k,i)=>{
  const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);
  for(const [key,val] of [[g.TEXTURE_MIN_FILTER,i===2?g.NEAREST:g.LINEAR],[g.TEXTURE_MAG_FILTER,i===2?g.NEAREST:g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,key,val);
  g.uniform1i(g.getUniformLocation(prog,k),i);return t;
 });
 const u=Object.fromEntries(['tick','ease','version','shade'].map(k=>[k,g.getUniformLocation(prog,k)]));
 gl={upload(arr){arr.forEach((c,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,txt[i]);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);});},
 draw(e,t){g.viewport(0,0,w,h);g.uniform1f(u.tick,t);g.uniform1f(u.ease,e);g.uniform1f(u.version,20);g.uniform1f(u.shade,1);g.drawArrays(g.TRIANGLE_STRIP,0,4);}};
 layer.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;update();render(1,0);});
 gl.upload([curr,prev,mask]);update();render(1,0);
}catch{gl=null;update();render(1,0);}


