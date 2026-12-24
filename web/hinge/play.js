(function(){
'use strict';
const H=window.Hinge,Q=window.HingeShader,g=document.getElementById.bind(document);
const gpu=g('gpu'),mat=g('matte'),still=g('still'),cx=mat.getContext('2d',{alpha:false});
const opts=new URLSearchParams(location.search), slow=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ed=[15,16,17,18].includes(+opts.get('r'))?+opts.get('r'):18;
let gl=null,U;
function init(){
 if(opts.get('flat')==='1')return;
 try{
  const x=gpu.getContext('webgl',{alpha:false,depth:false,antialias:false,failIfMajorPerformanceCaveat:true});
  if(!x)return;
  const p=x.createProgram();
  for(const [kind,src] of [[x.VERTEX_SHADER,Q.vert],[x.FRAGMENT_SHADER,Q.frag]]){
   const s=x.createShader(kind);x.shaderSource(s,src);x.compileShader(s);if(!x.getShaderParameter(s,x.COMPILE_STATUS))return;x.attachShader(p,s);
  }
  x.linkProgram(p);if(!x.getProgramParameter(p,x.LINK_STATUS))return;x.useProgram(p);
  const b=x.createBuffer();x.bindBuffer(x.ARRAY_BUFFER,b);x.bufferData(x.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),x.STATIC_DRAW);
  const a=x.getAttribLocation(p,'point');x.enableVertexAttribArray(a);x.vertexAttribPointer(a,2,x.FLOAT,false,0,0);
  U=Object.fromEntries(['blades[0]','span[0]','inks[0]','edition','clock','count'].map(k=>[k,x.getUniformLocation(p,k)]));
  x.uniform1i(U.edition,ed);x.uniform3fv(U['inks[0]'],new Float32Array(H.mats.flat()));x.viewport(0,0,900,630);gl=x;
 }catch(e){gl=null;}
}
init();
let mode='still',paused=slow,lit=Boolean(gl),vals=H.A.slice(),display=H.form(vals),from=display,to=display,phase=1;
let waits=0,age=0,clock=0,elapsed=0,seen=8,sum=50,earlier=0,prev=0,refresh=true,geom=true,seq=H.A;
const btn=g('pause'),lg=g('light');
function words(){
 const pre=mode==='live'?'連續模擬':mode==='still'?'固定 A · 定格':'固定 '+mode;
 g('source').textContent=pre+(paused&&mode!=='still'?' · 已暫停':'');
 g('meter').textContent=mode==='live'?vals.length+' 片 ／ '+seen+' 筆 ／ 合計 '+sum.toFixed(1):seen+' 片 ／ 合計 '+sum.toFixed(1);
 g('renderer').textContent=lit&&gl?'GLSL 投影':gl?'平面薄板 · 投影已關':'無 WebGL · 平面薄板照常';
 btn.textContent=paused?'繼續':'暫停';lg.disabled=!gl;lg.setAttribute('aria-pressed',String(lit&&!!gl));
}
function begin(which){
 clearTimeout(timer);mode=which;seq=which==='B'?H.B:H.A;
 vals=[];display=from=to=[];phase=1;refresh=geom=true;seen=sum=age=clock=0;paused=false;elapsed=which==='live'?200:1000;words();
}
function event(){
 if(mode==='live'){
  if(seen>=32){seen=sum=0;vals=[];display=[];}
  const x=Math.round((.28+Math.random()*2.62)*10)/10;
  if(seen%4===0)vals.push(x);else vals[vals.length-1]=Math.round((vals[vals.length-1]+x)*10)/10;
  sum=Math.round((sum+x)*10)/10;
 }else{
  if(seen>=seq.length){paused=true;refresh=true;return;}
  vals.push(seq[seen]);sum+=seq[seen];
 }
 seen++;from=display;to=H.form(vals);phase=age=0;waits=slow?1:mode==='live'?182:720;refresh=geom=true;
}
const blade=new Float32Array(32),span=new Float32Array(32);
function paint(){
 if(!gl&&!cx)return;
 if(mode==='still'&&slow&&!gl&&opts.get('flat')!=='1'){still.hidden=false;gpu.hidden=mat.hidden=true;return;}
 still.hidden=true;gpu.hidden=!(lit&&gl);mat.hidden=!gpu.hidden;
 if(lit&&gl){
  blade.fill(0);span.fill(0);
  display.forEach((p,i)=>{blade.set(p.slice(0,4),i*4);span.set(p.slice(4,8),i*4);});
  gl.uniform4fv(U['blades[0]'],blade);gl.uniform4fv(U['span[0]'],span);
  gl.uniform1i(U.count,display.length);gl.uniform1f(U.clock,clock/1000);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }else if(geom&&cx)H.paint(cx,display,14,mat.width,mat.height);
 geom=false;
}
function frame(t){
 const dt=Math.min(75,t-(earlier||t));earlier=t;
 if(!paused&&!document.hidden){
  if(!slow)clock+=dt;
  if(mode!=='still'){
   elapsed+=dt;if(elapsed>=(mode==='live'?200:1000)){elapsed=0;event();}
   if(phase<1){age+=dt;phase=Math.min(1,age/waits);display=H.blend(from,to,phase*phase*(3-2*phase));geom=true;}
  }
 }
 if(t-prev>(lit?28:30)&&(refresh||geom||(lit&&gl&&!paused&&!slow&&!document.hidden))){prev=t;paint();if(refresh)words();refresh=false;}
 requestAnimationFrame(frame);
}
const timer=(!slow&&opts.get('auto')!=='0')?setTimeout(()=>{if(!paused)begin('live');},3800):0;
g('live').onclick=()=>begin('live');g('aa').onclick=()=>begin('A');g('bb').onclick=()=>begin('B');
btn.onclick=()=>{paused=!paused;refresh=true;words();};lg.onclick=()=>{lit=!lit;geom=refresh=true;words();};
gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;lit=false;geom=refresh=true;words();});
words();requestAnimationFrame(frame);
})();
