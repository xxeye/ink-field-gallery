(()=>{
"use strict";
const A=Object.freeze([4.2,5.4,6.1,9.8,2.3,7.6,6.4,8.2]);
const B=Object.freeze([4.2,5.4,6.1,2.3,9.8,6.4,8.2,7.6]);
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const {sin,cos,tanh,abs,atan2,hypot,PI}=Math;
const tau=2*PI;
const logistic=x=>.5+.5*tanh(x);
function makeGrid(w,h){
 const n=w*h, make=()=>new Float32Array(n),X=make(),Y=make(),DIR=make(),BASE=make(),G=make(),P=make(),BEND=make(),CAV=make();
 for(let i=0;i<n;i++){
  const x=(i%w+.5)/w,y=(Math.floor(i/w)+.5)/h;
  X[i]=x;Y[i]=y; DIR[i]=atan2(y-.47,x-.52);BASE[i]=4*x-3*y; G[i]=4*x+5*y;P[i]=.75+.25*sin(x*4+y*3);
  BEND[i]=7*y-4*x;CAV[i]=hypot((x-.58)*1.35,(y-.49)*1.1);
 }
 return {w,h,n,X,Y,DIR,BASE,G,P,BEND,CAV};
}
function geometry(grid,seq,v=20,offset=0){
 const {n,X,Y,DIR,BASE,G,P,BEND,CAV}=grid;
 const out=new Uint8Array(n*4);
 for(let i=0,j=0;i<n;i++,j+=4){
  const x=X[i],y=Y[i];
  let m=0,latch=0,force=0,ix=offset;
  for(let k=0;k<seq.length;k++){
   ix=offset+k; const p=seq[k];
   const locus=.54+.38*cos(BASE[i]+ix*.61)+.08*cos(3*DIR[i]+ix*.38);
   const leak=.52+.13*sin(G[i]+ix*.47);
   m=m*leak+(p-5.8)*locus;
   force=(.55+.45*sin(4*x+3*y))*cos(3.3*x-4.1*y+ix*.72);
   const drive=(p-6.8)*P[i];
   let front=tanh(1.8*cos(BEND[i]+ix*1.17));
   if(v>=12)front=lerp(front,tanh(1.58*cos(5*x+3*y-ix*.94)),v===12?.35:v===13?.51:v===17?.58:v>=18?.57:.32);
   const rate=clamp((abs(drive)-1.35)*.52)*clamp(1-abs(latch)*(v>=16?1.38:.98),.14,1);
   latch=lerp(latch,Math.sign(drive)*front,rate);
  }
  // Ten different sheet folds. Coarse regions, not contour stripes.
  let t=0;
  switch(v){
  case 11:t=.4*sin(5.5*x-4*y)+.26*cos(5*hypot(x-.2,1.342*(y-.7)));break;
  case 12:t=.38*cos(3.4*y+1.1*x)+.29*sin(4.2*y-3.2*x+.22);break;
  case 13:t=.44*cos(7.2*CAV[i]-1.8)+.22*sin(x*5.4+y*2.7);break;
  case 14:t=.44*cos(4*x+1.2*y+.5)*cos(y*4.9-.8)+.20*sin(7.2*x-2*y);break;
  case 15:t=.43*cos(5.3*(y+.13*cos(x*4.8)))+.20*cos(x*7.2-y*2.6);break;
  case 16:t=.28*cos(4.2*x+2.2*y+.8)+.43*cos(7*CAV[i]-1.74);break;
  case 17:t=.40*sin(5.3*x-2.7*y-.36)+.37*cos(7.3*CAV[i]-2.3);break;
  case 18:t=.38*sin(5.3*x-2.65*y-.34)+.35*cos(7.35*CAV[i]-2.33)+.052*cos(y*4-3*x);break;
  case 19:t=.39*sin(5.25*x-2.48*y-.33)+.32*cos(7.28*CAV[i]-2.32)+.115*cos(5.4*y-3.6*x)+.09*cos(12*x-4.4*y);break;
  default:t=.39*sin(5.35*x-2.51*y-.36)+.389*cos(7.51*CAV[i]-2.23)+.082*cos(5.5*y-3.5*x)+.065*cos(10.2*x-3.6*y);break;
  }
  let f=3.05*t+.29*m*force+(v>=16?2.66:2.48)*latch+(v>=15?.18:.29)*sin(3*y+7*x+ix*.19);
  if(v===15) f+=.46*cos(8.1*(y-.47)*Math.sign(x-.52));
  if(v>=16) f+=clamp((CAV[i]-.45)*2,-.25,.5)*(.29+.20*latch);
  out[j]=Math.round(255*logistic(f)); // phase, thresholded only in tests
  out[j+1]=Math.round(255*logistic(1.3*latch)); 
  out[j+2]=Math.round(255*logistic(.31*m)); out[j+3]=255;
 }
 return out;
}
const surface={
 11:[[32,24,34],[213,103,65]],12:[[42,30,40],[204,110,75]],13:[[38,30,38],[193,106,78]],
 14:[[36,20,37],[201,118,87]],15:[[29,26,39],[192,112,77]],16:[[27,24,30],[202,114,82]],
 17:[[23,19,27],[198,103,78]],18:[[24,20,29],[211,105,76]],19:[[27,20,30],[204,107,78]],20:[[24,19,29],[200,108,82]]
};
function flat(grid,a,b,mix=1,v=20,out){
 const {n,w,h,X,Y}=grid;
 const c=out||new Uint8ClampedArray(n*4),[lo,hi]=surface[v]||surface[20];
 const sample=(q,k=0)=>lerp(a[q*4+k],b[q*4+k],mix)/255;
 for(let i=0;i<n;i++){
  const x=X[i],y=Y[i],mid=sample(i),p=clamp(.5+(mid-.5)*(v>=18?6.6:v>=16?3.5:5.0));
  const dX=sample(i%w+1<w?i+1:i)-sample(i%w?i-1:i);
  const dY=sample(i+w<n?i+w:i)-sample(i>=w?i-w:i);
  const g=clamp(hypot(dX*w,dY*h)*.174);
  const domain=sample(i,1)-.5;
  const line=v<=12 ? x*.36+y*.8 : v===13 ? atan2(y-.49,x-.58)*.27 : x*.24+y*.79+.07*cos(8*x-4*y);
  const vline=v===15?x+.14*sin(8*y):x-.18*y;
  const u=tau*(line*(v>=16?62:53)+.075*g*domain),z=tau*(vline*66+g*.31);
  const woven=(.54*sin(u)+.46*sin(z))**4;
  const edgeWeight=clamp(1-abs(mid-.46)*3);
  const fibre=(woven-.18)*g*edgeWeight*(6+26*p);
  const fog=3.5*cos(x*6-y*9)+7*(sample(i,2)-.5);
  const rMid=mid-.48,drawn=g*clamp(.89-abs(rMid)*1.4,0,1);
  let gathered=0, relief=0;
  if(v>=19){
   const sel=clamp(.36+.71*sin(4*x+3*y+6*domain),.15,1);
   const warp=43*(y+.163*x+ .11*domain+.135*rMid*rMid)-.76*drawn*sel;
   const weft=51*(x-.25*y+.060*domain+.11*rMid*rMid)+.58*drawn*sel;
   const grain=.70*(.5+.5*sin(tau*warp))**3+.30*(.5+.5*sin(tau*weft))**3;
   const tangle=(.5+.5*cos(tau*(warp*.205-weft*.094+domain*.71)))**3;
   gathered=drawn*(sel*(grain-.22)*43-12*tangle)*(0.28+.72*p);
   relief=drawn*sel*21*(1-.65*abs(sin(18*domain+2.5*x)));
  }
  const thread=(v===14 ? (.5+.5*cos(74*mid+13*x))**2 : (0.5+0.5*sin(48*domain+5*x))**4)*g*edgeWeight*(v>=16?9:4);
  for(let k=0;k<3;k++) c[i*4+k]=clamp(lerp(lo[k],hi[k],p)+fibre+fog+thread+gathered-relief*(k===0?.73:k===1?1.03:1.02),0,255);
  c[i*4+3]=255;
 }
 return c;
}
const V_SOURCE="attribute vec2 a;\nvarying vec2 vUV;\nvoid main(){vUV=vec2((a.x+1.)*.5,(1.-a.y)*.5);gl_Position=vec4(a,0.,1.);}\n";
const F_SOURCE="precision highp float;\nuniform sampler2D uBefore,uAfter;\nuniform vec2 uSize;\nuniform float uMix,uTime,uDraft,uShade;\nvarying vec2 vUV;\nvec3 contact(vec2 p){return mix(texture2D(uBefore,clamp(p,0.,1.)).rgb,texture2D(uAfter,clamp(p,0.,1.)).rgb,uMix);}\nvoid main(){\n vec2 p=vUV;\n vec3 j=contact(p);\n vec2 s=1./uSize;\n float px=contact(p+vec2(s.x,0.)).r-contact(p-vec2(s.x,0.)).r;\n float py=contact(p+vec2(0.,s.y)).r-contact(p-vec2(0.,s.y)).r;\n vec2 grad=vec2(px,py)*uSize;\n float g=clamp(length(grad)*.174,0.,1.);\n float mid=j.r, ink=clamp(.5+(mid-.5)*6.6,0.,1.);\n vec3 lo=vec3(24.,19.,29.)/255.,hi=vec3(200.,108.,82.)/255.;\n if(uDraft<18.5){lo=vec3(24.,20.,29.)/255.;hi=vec3(211.,105.,76.)/255.;}\n else if(uDraft<19.5){lo=vec3(27.,20.,30.)/255.;hi=vec3(204.,107.,78.)/255.;}\n vec3 k=mix(lo,hi,ink);\n float a=(p.x*.24+p.y*.79+.07*cos(8.*p.x-4.*p.y))*62.+.075*g*(j.g-.5);\n float b=(p.x-.18*p.y)*66.+g*.31;\n float fibre=pow(abs(.54*sin(6.283185*a)+.46*sin(6.283185*b)),4.);\n float e=clamp(1.-abs(mid-.46)*3.,0.,1.);\n k+=((fibre-.18)*g*e*(6.+26.*ink)+3.5*cos(6.*p.x-9.*p.y)+7.*(j.b-.5)+pow(.5+.5*sin(48.*(j.g-.5)+5.*p.x),4.)*g*e*9.)/255.;\n if(uDraft>=18.5){\n  float rMid=mid-.48,domain=j.g-.5;\n  float drawn=g*clamp(.89-abs(rMid)*1.4,0.,1.);\n  float sel=clamp(.36+.71*sin(4.*p.x+3.*p.y+6.*domain),.15,1.);\n  float warp=43.*(p.y+.163*p.x+.11*domain+.135*rMid*rMid)-.76*drawn*sel;\n  float weft=51.*(p.x-.25*p.y+.060*domain+.11*rMid*rMid)+.58*drawn*sel;\n  float strand=.70*pow(.5+.5*sin(6.283185*warp),3.)+.30*pow(.5+.5*sin(6.283185*weft),3.);\n  float knot=pow(.5+.5*cos(6.283185*(warp*.205-weft*.094+domain*.71)),3.);\n  float scatter=drawn*(sel*(strand-.22)*43.-12.*knot)*(.28+.72*ink);\n  float stamp=drawn*sel*21.*(1.-.65*abs(sin(18.*domain+2.5*p.x)));\n  k+=(vec3(scatter)-stamp*vec3(.73,1.03,1.02))/255.;\n }\n if(uShade>.5){\n  float closed=smoothstep(.20,.64,length(grad)*.11)*exp(-abs(mid-.51)*9.);\n  vec3 n=normalize(vec3(grad*.19,1.));\n  vec3 l=normalize(vec3(-.55+.17*sin(uTime*.32),-.44,.72));\n  float edgeLight=dot(n,l)-l.z;\n  // Motion occurs on compressed strands alone, not an illumination sweep over the frame.\n  float shadow=.78+.22*cos(2.5*uTime+(b-a)*.38+11.*j.g);\n  float light=edgeLight*closed*shadow;\n  vec3 tint=vec3(.115,.086,.077);\n  if(uDraft<18.5){\n   k+=tint*light*1.81;\n  }else if(uDraft<19.5){\n   k+=vec3(.13,.09,.106)*light*1.22 + tint*closed*max(0.,edgeLight)*ink*.7;\n  }else{\n   k += tint*light*1.55 - vec3(.058,.038,.041)*closed*(1.-smoothstep(.22,.36,mid))*shadow;\n  }\n }\n gl_FragColor=vec4(clamp(k,0.,1.),1.);\n}\n";
let [cv,fv,poster,read,live]=['dense-gl','dense-flat','dense-poster','dense-read','dense-status'].map(id=>document.getElementById(id));
const buttons=[...document.querySelectorAll('[data-dense]')];
const prefers=matchMedia('(prefers-reduced-motion: reduce)');
const params=new URLSearchParams(location.search);
const grid=makeGrid(236,148), high=720;
const getGeometry=(values,offset=0)=>geometry(grid,values,20,offset);
let mode='live',running=!prefers.matches&&!params.has('reduce'),unlit=params.has('canvas'),gl=null,ctx=null,img=null,head=3,count=0,seq=A.slice(0,head),replay=A,absolute=0,lastFlat=-Infinity,last=performance.now(),mix=1,clock=0;
let to=getGeometry(seq),from=to, pulse=seq.at(-1);
let seed=params.has('fixture')?70073:Math.floor(Math.random()*1e9);
const pulseNext=()=>{seed=(seed*1664525+1013904223)>>>0;return +(2.5+6.8*seed/4294967296).toFixed(1);};
function init(){
 if(params.has('canvas'))return;
 try{
  gl=cv.getContext('webgl',{antialias:false,alpha:false,premultipliedAlpha:false,preserveDrawingBuffer:false});
  if(!gl)return;
  const stage=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('shader');return s;};
  let vs=stage(gl.VERTEX_SHADER,V_SOURCE),fs=stage(gl.FRAGMENT_SHADER,F_SOURCE);
  program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
  gl.useProgram(program);
  let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  tex=[gl.createTexture(),gl.createTexture()];
  uniforms=['uBefore','uAfter','uSize','uTime','uMix','uDraft','uShade'].reduce((m,k)=>(m[k]=gl.getUniformLocation(program,k),m),{});
  gl.uniform1i(uniforms.uBefore,0);gl.uniform1i(uniforms.uAfter,1);
  gl.uniform2f(uniforms.uSize,grid.w,grid.h);gl.uniform1f(uniforms.uDraft,20);gl.uniform1f(uniforms.uShade,1);
  cv.width=high;cv.height=451;gl.viewport(0,0,cv.width,cv.height);
 }catch(_){gl=null;}
}
let program,tex,uniforms;
function canvasInit(){
 try{fv.width=grid.w;fv.height=grid.h;ctx=fv.getContext('2d',{alpha:false});if(ctx)img=ctx.createImageData(grid.w,grid.h);}catch(_){}
}
function bind(){
 if(!gl)return;
 [from,to].forEach((q,j)=>{
  gl.activeTexture(gl.TEXTURE0+j);
  gl.bindTexture(gl.TEXTURE_2D,tex[j]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,grid.w,grid.h,0,gl.RGBA,gl.UNSIGNED_BYTE,q);
 });
}
let forcedCanvas=!gl;
const find=k=>buttons.find(b=>b.dataset.dense===k);
function show(){
 const lit=Boolean(gl)&&!unlit, ok=lit||Boolean(ctx);
 cv.hidden=!lit;fv.hidden=lit||!ctx;poster.hidden=ok;
 read.dataset.render=lit?'webgl':ctx?'canvas':'poster';
 find('flat').disabled=!gl;
 find('flat').setAttribute('aria-pressed',String(!lit));
 if(!ok){running=false;buttons.forEach(b=>b.disabled=true);}
}
function label(){
 const names={live:'連續模擬',A:'固定 A',B:'固定 B'};
 read.textContent=names[mode]+'｜第 '+count+' 筆'+(pulse!=null?' · '+pulse.toFixed(1):'');
 read.dataset.frame=String(count);read.dataset.mode=mode;read.dataset.running=String(running);
}
function tell(txt){
 label();
 live.textContent=txt;
 find('run').textContent=running?'暫停':'繼續';
 find('run').setAttribute('aria-pressed',String(!running));
}
function paint(force=false,n=performance.now()){
 if(gl&&!unlit){
  gl.uniform1f(uniforms.uTime,clock*.001);gl.uniform1f(uniforms.uMix,mix);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }else if(ctx&&(force||n-lastFlat>=32)){
  flat(grid,from,to,mix,20,img.data);ctx.putImageData(img,0,0);lastFlat=n;
 }
}
function forward(now){
 if(mode==='live'){
  pulse=pulseNext();
  seq=seq.concat([pulse]);if(seq.length>13){ seq.shift();absolute++; }
  count++;
 }else{
  if(head>=8){running=false;tell('固定序列播完；可重播或逐筆查看。');return;}
  pulse=replay[head++];seq=replay.slice(0,head);
  count=head;
 }
 from=to;to=getGeometry(seq,absolute);mix=0;last=now;bind();label();
}
function use(which){
 mode=which;absolute=0;
 replay=which==='B'?B:A;
 head=which==='live'?3:prefers.matches||params.has('reduce')?8:0;
 seq=replay.slice(0,head);count=which==='live'?0:head; pulse=seq.at(-1);
 to=getGeometry(seq);from=to;mix=1;last=performance.now();clock=0;
 running=!(prefers.matches||params.has('reduce'));
 bind();paint(true);tell(which==='live'?'連續模擬。':running?'重播固定序列 '+which+'。':'固定序列 '+which+' 的終局。');
}
function tick(n){
 if(running&&!document.hidden){
  clock+=Math.min(37,n-prev);
  if((n-last)>=200){
   mix=1;paint(false,n);forward(n);
  }else{
   const x=clamp((n-last)/180);
   mix=x*x*(3-2*x);
   paint(false,n);
  }
 }
 prev=n;requestAnimationFrame(tick);
}
init();canvasInit();forcedCanvas=!gl;
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;forcedCanvas=true;show();paint(true);tell('改用平面模式，資料不變。');});
prefers.addEventListener('change',e=>{if(e.matches){running=false;mix=1;paint(true);tell('依減少動態設定暫停。');}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=performance.now();prev=last;}});
for(const b of buttons)b.addEventListener('click',()=>{
 const k=b.dataset.dense;
 if(k==='run'){
  if(mode!=='live'&&head===8&&!running){use(mode);return;}
  running=!running;last=performance.now();if(!running)paint(true);tell(running?'繼續。':'暫停。');return;
 }
 if(k==='flat'){if(!forcedCanvas){unlit=!unlit;show();paint(true);tell(unlit?'已關閉側光。':'已打開接觸側光。');}return;}
 if(k==='step'){
  running=false;
  if(mode!=='live'&&head===8){head=0;count=0;seq=[];pulse=null;to=getGeometry(seq);from=to;bind();label();}
  else {forward(performance.now());}
  mix=1;paint(true);tell('逐筆。');return;
 }
 use(k);
});
let prev=performance.now();bind();show();paint(true);tell(running?'連續模擬已開始。':'已暫停；可逐筆查看。');requestAnimationFrame(tick);
})();
