(function(){
'use strict';
const W=window.Wash,Q=window.WashShader,g=document.getElementById.bind(document);
const gpu=g('gpu'),mat=g('matte'),still=g('still'),cx=mat.getContext('2d',{alpha:false});
const opts=new URLSearchParams(location.search), slow=matchMedia('(prefers-reduced-motion: reduce)').matches, modes=[15,16,17,18];
const ed=modes.includes(+opts.get('r'))?+opts.get('r'):18;
const rawRGB=[[130,113,76],[46,65,64],[92,112,98],[153,57,39],[168,87,56],[139,119,71],[34,56,61],[78,103,87]];
const paper=[234,222,196], clamp=(x)=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3.-2.*t);};
let gl=null,U=null;
function gpuInit(){
 if(opts.get('flat')==='1')return;
 try{
  const x=gpu.getContext('webgl',{alpha:false,depth:false,antialias:false,failIfMajorPerformanceCaveat:true});
  if(!x)return;const p=x.createProgram();
  for(const [kind,source] of [[x.VERTEX_SHADER,Q.vert],[x.FRAGMENT_SHADER,Q.frag]]){
   const s=x.createShader(kind);x.shaderSource(s,source);x.compileShader(s);if(!x.getShaderParameter(s,x.COMPILE_STATUS))return;x.attachShader(p,s);
  }
  x.linkProgram(p);if(!x.getProgramParameter(p,x.LINK_STATUS))return;x.useProgram(p);
  const b=x.createBuffer();x.bindBuffer(x.ARRAY_BUFFER,b);x.bufferData(x.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),x.STATIC_DRAW);
  const a=x.getAttribLocation(p,'point');x.enableVertexAttribArray(a);x.vertexAttribPointer(a,2,x.FLOAT,false,0,0);
  U=Object.fromEntries(['drops[0]','clock','count','edition'].map(k=>[k,x.getUniformLocation(p,k)]));
  x.uniform1i(U.edition,ed);x.viewport(0,0,900,630);gl=x;
 }catch(e){gl=null;}
}
gpuInit();
const forceFlat=opts.get('flat')==='1';
const XY=Array.from({length:mat.width*mat.height},(_,i)=>[((i%mat.width+.5)/mat.width-.5)*900/630,(Math.floor(i/mat.width)+.5)/mat.height-.5]);
const rough=XY.map(([x,y])=>{const a=Math.sin(Math.floor((x+.75)*378)*167.81+Math.floor((y+.55)*378)*83.92)*22538.12;return a-Math.floor(a);});
const proj=Array.from({length:8},(_,i)=>{const a=-.44+.21*(i%4)-.072*i;return [Math.cos(a),Math.sin(a)];});
const im=cx?.createImageData(mat.width,mat.height);
function flatPaint(rows){
 if(!cx||!im)return;
 for(let p=0;p<XY.length;p++){
  const [x,y]=XY[p],h=rough[p];let R=paper[0],G=paper[1],B=paper[2],em=0;
  for(let i=0;i<rows.length;i++){
   const [sx,sy,rad,load]=rows[i];
   if(rad<.003||Math.abs(x-sx)>rad*1.77||Math.abs(y-sy)>rad*1.7)continue;
   const [c,s]=proj[i];const dx=x-sx,dy=y-sy;
   const a=(c*dx+s*dy)/(1.23*rad),b=(-s*dx+c*dy)/(.86*rad),u=Math.atan2(b,a+1e-5);
   const d=Math.pow(Math.pow(Math.abs(a),2.7)+Math.pow(Math.abs(b),2.7),1/2.7)-1-.146*(.56*Math.cos(3*u+.83*i)+.44*Math.sin(5*u+1.24*i)+.44*Math.sin(22*x-31*y+.87*i));
   const f=1-smooth(-.044,.035,d),q=f*(.71+.225*load), tint=.10+.17*(1-load),[mr,mg,mb]=rawRGB[i];
   R=R*(1-q)+(mr*(1-tint)+paper[0]*tint)*q;
   G=G*(1-q)+(mg*(1-tint)+paper[1]*tint)*q;
   B=B*(1-q)+(mb*(1-tint)+paper[2]*tint)*q;
   em=em*(1-.96*f)+.30*(.53+.47*h)*Math.exp(-(((d+.043)/.036)**2));
  }
  const j=p*4,grain=(h-.5)*4;im.data[j]=R-70*em+grain;im.data[j+1]=G-59*em+grain;im.data[j+2]=B-49*em+grain;im.data[j+3]=255;
 }
 cx.putImageData(im,0,0);
}
let mode='still',paused=slow,lit=Boolean(gl),vals=W.A.slice(),display=W.drops(vals),from=display,to=display,phase=1;
let waits=0,age=0,clock=0,elapsed=0,seen=8,sum=50,earlier=0,prev=0,refresh=true,geom=true,seq=W.A;
const btn=g('pause'),lg=g('light');
function words(){
 const pre=mode==='live'?'連續模擬':mode==='still'?'固定 A · 定格':'固定 '+mode;
 g('source').textContent=pre+(paused&&mode!=='still'?' · 已暫停':'');
 g('meter').textContent=mode==='live'?display.length+' 滴　／　'+seen+' 筆　／　合計 '+sum.toFixed(1):seen+' 滴　／　合計 '+sum.toFixed(1);
 g('renderer').textContent=lit&&gl?'GLSL 側光':gl?'平面墨漬 · 側光已關':'無 WebGL · 平面形體照常';
 btn.textContent=paused?'繼續':'暫停';lg.disabled=!gl;lg.setAttribute('aria-pressed',String(lit&&!!gl));
}
function begin(which){
 clearTimeout(timer);mode=which;seq=which==='B'?W.B:W.A;
 vals=[];display=from=to=[];phase=1;refresh=geom=true;seen=sum=age=clock=0;paused=false;elapsed=which==='live'?200:1000;words();
}
function event(){
 if(mode==='live'){
  if(seen>=32){seen=sum=0;vals=[];display=[];}
  const x=Math.round((.15+Math.random()*3.1)*10)/10;
  if(seen%4===0)vals.push(x);else vals[vals.length-1]=Math.round((vals[vals.length-1]+x)*10)/10;
  sum=Math.round((sum+x)*10)/10;
 }else{
  if(seen>=seq.length){paused=true;refresh=true;return;}
  vals.push(seq[seen]);sum+=seq[seen];
 }
 seen++;from=display;to=W.drops(vals);phase=age=0;waits=slow?1:mode==='live'?186:741;refresh=geom=true;
}
function paint(){
 still.hidden=true;gpu.hidden=!(lit&&gl);mat.hidden=!gpu.hidden;
 if(lit&&gl){
  const d=display.length?display.flat():[0,0,0,0];
  gl.uniform4fv(U['drops[0]'],new Float32Array(d));gl.uniform1i(U.count,display.length);gl.uniform1f(U.clock,clock/1000);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }else if(geom)flatPaint(display);
 geom=false;
}
function frame(t){
 const dt=Math.min(75,t-(earlier||t));earlier=t;
 if(!paused&&!document.hidden){
  clock+=dt;
  if(mode!=='still'){
   elapsed+=dt;if(elapsed>=(mode==='live'?200:1000)){elapsed=0;event();}
   if(phase<1){age+=dt;phase=Math.min(1,age/waits);display=W.blend(from,to,phase*phase*(3-2*phase));geom=true;}
  }
 }
 if(t-prev>(lit?28:79)&&(refresh||geom||(lit&&gl&&!paused&&!slow))){prev=t;paint();if(refresh)words();refresh=false;}
 requestAnimationFrame(frame);
}
const timer=(!slow&&opts.get('auto')!=='0')?setTimeout(()=>{if(!paused)begin('live');},2500):0;
g('live').onclick=()=>begin('live');g('aa').onclick=()=>begin('A');g('bb').onclick=()=>begin('B');
btn.onclick=()=>{paused=!paused;words();};lg.onclick=()=>{lit=!lit;geom=refresh=true;words();};
gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;lit=false;geom=refresh=true;words();});
words();requestAnimationFrame(frame);
})();
