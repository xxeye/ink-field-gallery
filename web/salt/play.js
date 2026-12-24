(function(){
'use strict';
const S=window.SaltState,Q=window.SaltShader,g=document.getElementById.bind(document);
const still=g('still'),mat=g('matte'),gpu=g('gpu'),cx=mat.getContext('2d',{alpha:false});
const opts=new URLSearchParams(location.search), slow=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ed=[15,16,17,18].includes(+opts.get('r'))?+opts.get('r'):18;
let gl=null,U=null;
function gpuInit(){
 if(opts.get('flat')==='1')return;
 try{
  const x=gpu.getContext('webgl',{alpha:false,depth:false,antialias:false,failIfMajorPerformanceCaveat:true});
  if(!x)return;
  const p=x.createProgram();
  for(const [t,src] of [[x.VERTEX_SHADER,Q.vert],[x.FRAGMENT_SHADER,Q.frag]]){
    const s=x.createShader(t);x.shaderSource(s,src);x.compileShader(s);
    if(!x.getShaderParameter(s,x.COMPILE_STATUS))return;
    x.attachShader(p,s);
  }
  x.linkProgram(p);if(!x.getProgramParameter(p,x.LINK_STATUS))return;x.useProgram(p);
  const b=x.createBuffer();x.bindBuffer(x.ARRAY_BUFFER,b);x.bufferData(x.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),x.STATIC_DRAW);
  const a=x.getAttribLocation(p,'point');x.enableVertexAttribArray(a);x.vertexAttribPointer(a,2,x.FLOAT,false,0,0);
  U=Object.fromEntries(['weight','memory','impulse','clock','edition'].map(k=>[k,x.getUniformLocation(p,k)]));
  x.uniform1i(U.edition,ed);x.viewport(0,0,900,630);gl=x;
 }catch(error){gl=null;}
}
gpuInit();
const smooth=(a,b,x)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v);};
const taper=[.88,.98,1.12,.85], coords=[];
let im;
function sampleCoords(){
 if(!cx)return;
 im=cx.createImageData(mat.width,mat.height);
 let off=0;
 for(let y=0;y<mat.height;y++)for(let x=0;x<mat.width;x++,off+=4){
  const px=((x+.5)/mat.width-.5)*900/630,py=(y+.5)/mat.height-.5;
  const X=.97133797485*px-.23770262642*py,Y=.23770262642*px+.97133797485*py;
  const D=Math.max(Math.abs(X)-.43,Math.abs(Y)-.365,X+.92*Y-.495,-.88*X-Y-.475,.26*X-Y-.421);
  const m=1-smooth(-.003,.003,D), gn=Math.sin(Math.floor((px+.8)*650)*125.1+Math.floor((py+.5)*650)*64.19)*19773.11;
  const h=gn-Math.floor(gn),e=(1-smooth(.002,.009,Math.abs(D)))*m;
  const pxdata=im.data;pxdata[off]=18+m*13+(h-.5)*3+e*14;pxdata[off+1]=22+m*22+(h-.5)*3+e*15;pxdata[off+2]=26+m*30+(h-.5)*3+e*16;pxdata[off+3]=255;
  if(m>0)coords.push({u:X/.86,v:Y/.73,off,m,h,e});
 }
}
sampleCoords();
function mattePaint(st){
 if(!cx||!im)return;
 const ord=S.MODES, w=st.w.map((x,i)=>x*taper[i]);
 function field(u,v){
  const a=Math.PI*u,b=Math.PI*v;
  let res=.25*Math.sin(3.1*a+2.8*b+st.mem*.35)+.16*Math.cos(4.2*b-2.9*a);
  for(let i=0;i<4;i++){
   const [j,k]=ord[i];res+=w[i]*(Math.cos(j*a)*Math.cos(k*b)-Math.cos(k*a)*Math.cos(j*b));
  }
  return res;
 }
 for(const p of coords){
  const u=p.u+.085*Math.sin(p.v*4.3+st.mem*.22)+.04*p.v*p.v, v=p.v+.097*p.u+.026*st.mem, f=field(u,v);
  const dx=(field(u+.005,v)-f)/.005,dy=(field(u,v+.005)-f)/.005;
  const dis=Math.abs(f)/(.55+Math.sqrt(dx*dx+dy*dy));
  const d=Math.pow(1-smooth(.007,.046+Math.min(st.impulse*.0021,.012),dis),1.55)*(.57+.43*p.h)*p.m;
  im.data[p.off]=18+13*p.m+198*d+p.e*14;im.data[p.off+1]=22+22*p.m+170*d+p.e*15;im.data[p.off+2]=26+30*p.m+117*d+p.e*16;
 }
 cx.putImageData(im,0,0);
}
let mode='still', fixed=S.A, engine=S.run(S.A),from=engine,to=engine,current=engine;
let t=1,pause=slow,lit=Boolean(gl),seen=8,total=50,acc=0,age=0,when=0,now=0,lastPaint=0,last=0,dirty=true,needs=true,stopping=0;
const src=g('source'),meter=g('meter'),pauseButton=g('pause'),light=g('light');
function stats(){
 src.textContent=mode==='still'?'固定 A · 定格':(mode==='live'?'連續模擬':'固定 '+mode)+(pause?' · 已暫停':'');
 meter.textContent=seen+' 筆　／　合計 '+total.toFixed(1);pauseButton.textContent=pause?'繼續':'暫停';
 g('renderer').textContent=lit&&gl?'GLSL 側光':gl?'平面顆粒 · 側光已關':'無 WebGL · 平面形體照常';
 light.disabled=!gl;light.setAttribute('aria-pressed',String(lit&&!!gl));
}
function begin(n){
 clearTimeout(timer);mode=n;fixed=n==='B'?S.B:S.A;engine=S.state();from=to=current=engine;
 seen=total=age=stopping=0;t=1;acc=n==='live'?200:1000;pause=false;dirty=needs=true;stats();
}
function event(){
 if(mode==='live'&&seen>=48){
    engine=S.state();seen=total=0;
 }
 if(mode!=='live'&&seen>=fixed.length){pause=true;dirty=true;return;}
 const x=mode==='live'?Math.round((.4+Math.random()*10.8)*10)/10:fixed[seen];
 total=Math.round((total+x)*10)/10;seen++;
 from=current;engine=S.push(engine,x);to=engine;t=0;age=0;needs=dirty=true;
}
function draw(){
 still.hidden=true;gpu.hidden=!(gl&&lit);mat.hidden=!gpu.hidden;
 if(gl&&lit){
  gl.uniform4fv(U.weight,current.w);gl.uniform1f(U.memory,current.mem);gl.uniform1f(U.impulse,current.impulse);
  gl.uniform1f(U.clock,when*.001);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 } else if(needs){mattePaint(current);}
 needs=false;
}
function tick(ms){
 const dt=Math.min(75,ms-(last||ms));last=ms;
 if(!pause&&!document.hidden){
  when+=dt;
  if(mode!=='still'){
   acc+=dt;const int=mode==='live'?200:1000;
   if(acc>=int){acc=0;event();}
   if(t<1){
    age+=dt;t=Math.min(1,age/(slow?1:mode==='live'?185:730));
    current=S.blend(from,to,t*t*(3-2*t));needs=true;
   }
  }
 }
 if(ms-lastPaint>(lit?29:82)&&(dirty||needs||(lit&&gl&&!pause&&!slow))){draw();lastPaint=ms;if(dirty)stats();dirty=false;}
 requestAnimationFrame(tick);
}
const timer=(!slow&&opts.get('auto')!=='0')?setTimeout(()=>{if(!pause)begin('live');},2450):0;
g('live').onclick=()=>begin('live');g('aa').onclick=()=>begin('A');g('bb').onclick=()=>begin('B');
pauseButton.onclick=()=>{pause=!pause;stats();};
light.onclick=()=>{lit=!lit;dirty=needs=true;stats();};
gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;lit=false;dirty=needs=true;stats();});
stats();requestAnimationFrame(tick);
})();
