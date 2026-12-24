const VERT="attribute vec2 p;\nvarying vec2 uv;\nvoid main(){uv=vec2((p.x+1.)*.5,(1.-p.y)*.5);gl_Position=vec4(p,0.,1.);}\n";
const FRAG="// Geometry itself is evaluated in the shader. No image or post-processing texture.\nprecision highp float;\nvarying vec2 uv;\nuniform vec2 uSize;\nuniform vec4 uEvents[9]; // center.xy, radius, signed angle\nuniform float uLight;\nvec2 inverseMap(vec2 p, out mat2 J){\n J=mat2(1.,0.,0.,1.);\n for(int i=8;i>=0;i--){\n  vec4 e=uEvents[i];if(e.w==0.)continue;\n  vec2 d=p-e.xy;float r2=max(.00001,e.z*e.z);\n  float x=max(0.,1.-dot(d,d)/r2);if(x<=0.)continue;\n  float ang=-e.w*x*x*x;\n  float c=cos(ang),s=sin(ang);\n  mat2 R=mat2(c,s,-s,c);\n  vec2 g=6.*e.w*x*x*d/r2;\n  vec2 kd=vec2(-d.y,d.x);\n  mat2 local=R*mat2(1.+kd.x*g.x,kd.y*g.x,kd.x*g.y,1.+kd.y*g.y);\n  J=local*J;\n  p=e.xy+R*d;\n }\n return p;\n}\nvec3 paper(vec2 p){\n mat2 J;vec2 q=inverseMap(p,J);\n float f=max(q.y+.36*q.x-.15,-q.y-.6*q.x-.26);\n vec3 c0=vec3(22.,34.,38.)/255.;\n vec3 c1=vec3(204.,184.,142.)/255.;\n vec3 c2=vec3(186.,61.,45.)/255.;\n vec3 c3=vec3(80.,121.,125.)/255.;\n vec3 c4=vec3(239.,231.,208.)/255.;\n bool in0=f>=0.;\n bool in3=f>-.12 && f<-.07;\n bool in2=q.x>.21 && q.x<.53 && q.y>-.43 && q.y<.36 && f>.02;\n vec3 c=in0?c0:c1;\n if(in3)c=c3;\n if(in2)c=c2;\n vec2 dx=J[0],dy=J[1];\n float frob=dot(dx,dx)+dot(dy,dy);\n float stretch=sqrt(max(1.,(frob+sqrt(max(0.,frob*frob-4.)))*.5));\n float logS=log2(stretch);\n float g=abs(sin(f*68.+q.x*2.));\n float width=max(.06,.23-.07*logS);\n float strength=clamp((2.5-logS)*.5,0.,1.);\n if(!in0&&!in3&&!in2){\n  if(g<width)c=mix(c,c4,.36*strength);\n  c=mix(c,c3,clamp((logS-1.75)*.5,0.,.52));\n }\n if(in3)c=mix(c,c0,(g<width?.21*strength:0.));\n // weak local relief only on actual current deformation, no sweeping animation\n float strain=clamp((logS-.4)*.65,0.,1.);\n float normal=clamp((dx.x-dy.y)*.035,-.03,.03);\n if(!in0)c+=uLight*strain*normal;\n return clamp(c,0.,1.);\n}\nvoid main(){\n vec2 p=(uv-.5)*uSize/min(uSize.x,uSize.y);\n float h=.25/min(uSize.x,uSize.y);\n vec3 c=(paper(p+vec2(h,h))+paper(p-vec2(h,h)))*.5;\n gl_FragColor=vec4(c,1.);\n}\n";
const ENGINE="// This source is included in the offline viewer and CPU fallback worker.\n// Fixed slot centers; absolute event index and previous known value determine each local twist.\nconst sites=[[-.47,.03,.50],[.35,.22,.65],[-.1,-.20,.58],[.15,.06,.80],[-.41,.26,.51],[.41,-.31,.61],[.0,.24,.55],[-.25,-.3,.68]];\nconst A=[4.4,7.1,3.5,5.7,9.6,2.8,10.8,6.1], B=[4.4,7.1,3.5,9.6,2.8,10.8,6.1,5.7];\nfunction event(q,idx,previous) {\n  let [x,y,r]=sites[idx%8],a=q===null?0:.19*q*(1+.23*Math.tanh((previous===null?0:q-previous)/4))*2.45*((idx%2)?-1:1);\n  return {q,idx,x,y,r,a};\n}\nfunction history(seq){\n let prev=null;return seq.map((q,i)=>{let e=event(q,i,prev);if(q!==null)prev=q;return e});\n}\nfunction eventsFor(old,next,alpha){\n let list=old.slice();\n if(next){list=list.concat(next);if(list.length>8)list[0]={...list[0],a:list[0].a*(1-alpha)};list[list.length-1]={...next,a:next.a*alpha};}\n return list.filter(e=>e.a!==0);\n}\nfunction twistMap(x,y,events){\n let j00=1,j01=0,j10=0,j11=1;\n for(let i=events.length-1;i>=0;i--){\n  const e=events[i],dx=x-e.x,dy=y-e.y,r2=e.r*e.r;\n  const p=1-(dx*dx+dy*dy)/r2;if(p<=0||e.a===0)continue;\n  const phi=-e.a*p*p*p,c=Math.cos(phi),s=Math.sin(phi), gx=6*e.a*p*p*dx/r2,gy=6*e.a*p*p*dy/r2;\n  const m00=1-dy*gx,m01=-dy*gy,m10=dx*gx,m11=1+dx*gy;\n  const l00=c*m00-s*m10,l01=c*m01-s*m11,l10=s*m00+c*m10,l11=s*m01+c*m11;\n  const k00=l00*j00+l01*j10,k01=l00*j01+l01*j11,k10=l10*j00+l11*j10,k11=l10*j01+l11*j11;\n  j00=k00;j01=k01;j10=k10;j11=k11;x=e.x+dx*c-dy*s;y=e.y+dx*s+dy*c;\n }\n return [x,y,j00,j01,j10,j11];\n}\nconst palette=[[22,34,38],[204,184,142],[186,61,45],[80,121,125],[239,231,208]];\nconst clamp=(v,l,h)=>Math.max(l,Math.min(h,v));\nfunction color(x,y,events,light){\n const [u,v,j00,j01,j10,j11]=twistMap(x,y,events);\n const f=Math.max(v+.36*u-.15,-v-.6*u-.26);\n const in0=f>=0,in3=f>-.12&&f<-.07,in2=u>.21&&u<.53&&v>-.43&&v<.36&&f>.02;\n const base=palette[in2?2:in3?3:in0?0:1];\n const f2=j00*j00+j01*j01+j10*j10+j11*j11, logS=Math.log2(Math.sqrt(Math.max(1,(f2+Math.sqrt(Math.max(0,f2*f2-4)))*.5)));\n const g=Math.abs(Math.sin(f*68+u*2)),width=Math.max(.06,.23-.07*logS),strength=clamp((2.5-logS)*.5,0,1);\n const c=base.slice();\n const blend=(pal,v)=>{for(let j=0;j<3;j++)c[j]=c[j]*(1-v)+palette[pal][j]*v;};\n if(!in0&&!in3&&!in2){if(g<width)blend(4,.36*strength);blend(3,clamp((logS-1.75)*.5,0,.52))}\n if(in3&&g<width)blend(0,.21*strength);\n if(!in0&&light){const d=255*clamp((logS-.4)*.65,0,1)*clamp((j00-j11)*.035,-.03,.03);for(let i=0;i<3;i++)c[i]+=d;}\n return c.map(x=>clamp(x,0,255));\n}\nfunction frame(events,w,h,light){\n const p=new Uint8ClampedArray(w*h*4),s=Math.min(w,h),dd=.25/s;\n for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=(i+.5-w*.5)/s,y=(j+.5-h*.5)/s;\n const a=color(x+dd,y+dd,events,light),b=color(x-dd,y-dd,events,light),k=4*(i+j*w);\n p[k]=(a[0]+b[0])*.5;p[k+1]=(a[1]+b[1])*.5;p[k+2]=(a[2]+b[2])*.5;p[k+3]=255;\n }\n return p;\n}\n";
// This source is included in the offline viewer and CPU fallback worker.
// Fixed slot centers; absolute event index and previous known value determine each local twist.
const sites=[[-.47,.03,.50],[.35,.22,.65],[-.1,-.20,.58],[.15,.06,.80],[-.41,.26,.51],[.41,-.31,.61],[.0,.24,.55],[-.25,-.3,.68]];
const A=[4.4,7.1,3.5,5.7,9.6,2.8,10.8,6.1], B=[4.4,7.1,3.5,9.6,2.8,10.8,6.1,5.7];
function event(q,idx,previous) {
  let [x,y,r]=sites[idx%8],a=q===null?0:.19*q*(1+.23*Math.tanh((previous===null?0:q-previous)/4))*2.45*((idx%2)?-1:1);
  return {q,idx,x,y,r,a};
}
function history(seq){
 let prev=null;return seq.map((q,i)=>{let e=event(q,i,prev);if(q!==null)prev=q;return e});
}
function eventsFor(old,next,alpha){
 let list=old.slice();
 if(next){list=list.concat(next);if(list.length>8)list[0]={...list[0],a:list[0].a*(1-alpha)};list[list.length-1]={...next,a:next.a*alpha};}
 return list.filter(e=>e.a!==0);
}
function twistMap(x,y,events){
 let j00=1,j01=0,j10=0,j11=1;
 for(let i=events.length-1;i>=0;i--){
  const e=events[i],dx=x-e.x,dy=y-e.y,r2=e.r*e.r;
  const p=1-(dx*dx+dy*dy)/r2;if(p<=0||e.a===0)continue;
  const phi=-e.a*p*p*p,c=Math.cos(phi),s=Math.sin(phi), gx=6*e.a*p*p*dx/r2,gy=6*e.a*p*p*dy/r2;
  const m00=1-dy*gx,m01=-dy*gy,m10=dx*gx,m11=1+dx*gy;
  const l00=c*m00-s*m10,l01=c*m01-s*m11,l10=s*m00+c*m10,l11=s*m01+c*m11;
  const k00=l00*j00+l01*j10,k01=l00*j01+l01*j11,k10=l10*j00+l11*j10,k11=l10*j01+l11*j11;
  j00=k00;j01=k01;j10=k10;j11=k11;x=e.x+dx*c-dy*s;y=e.y+dx*s+dy*c;
 }
 return [x,y,j00,j01,j10,j11];
}
const palette=[[22,34,38],[204,184,142],[186,61,45],[80,121,125],[239,231,208]];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function color(x,y,events,light){
 const [u,v,j00,j01,j10,j11]=twistMap(x,y,events);
 const f=Math.max(v+.36*u-.15,-v-.6*u-.26);
 const in0=f>=0,in3=f>-.12&&f<-.07,in2=u>.21&&u<.53&&v>-.43&&v<.36&&f>.02;
 const base=palette[in2?2:in3?3:in0?0:1];
 const f2=j00*j00+j01*j01+j10*j10+j11*j11, logS=Math.log2(Math.sqrt(Math.max(1,(f2+Math.sqrt(Math.max(0,f2*f2-4)))*.5)));
 const g=Math.abs(Math.sin(f*68+u*2)),width=Math.max(.06,.23-.07*logS),strength=clamp((2.5-logS)*.5,0,1);
 const c=base.slice();
 const blend=(pal,v)=>{for(let j=0;j<3;j++)c[j]=c[j]*(1-v)+palette[pal][j]*v;};
 if(!in0&&!in3&&!in2){if(g<width)blend(4,.36*strength);blend(3,clamp((logS-1.75)*.5,0,.52))}
 if(in3&&g<width)blend(0,.21*strength);
 if(!in0&&light){const d=255*clamp((logS-.4)*.65,0,1)*clamp((j00-j11)*.035,-.03,.03);for(let i=0;i<3;i++)c[i]+=d;}
 return c.map(x=>clamp(x,0,255));
}
function frame(events,w,h,light){
 const p=new Uint8ClampedArray(w*h*4),s=Math.min(w,h),dd=.25/s;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=(i+.5-w*.5)/s,y=(j+.5-h*.5)/s;
 const a=color(x+dd,y+dd,events,light),b=color(x-dd,y-dd,events,light),k=4*(i+j*w);
 p[k]=(a[0]+b[0])*.5;p[k+1]=(a[1]+b[1])*.5;p[k+2]=(a[2]+b[2])*.5;p[k+3]=255;
 }
 return p;
}

const W=600,H=380;
const canvas=document.getElementById('ink-canvas'),fallback=document.getElementById('ink-fallback'),display=document.getElementById('ink-count'),status=document.getElementById('ink-status');
const pause=document.getElementById('ink-pause'),lights=document.getElementById('ink-light');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches||new URLSearchParams(location.search).get('still')==='1';
let gl=null,prog=null,eventLoc=null,sizeLoc=null,lightLoc=null,worker=null,pending=false,light=true;
let mode='live',running=!reduced,old=history(A),next=null,prev=A[A.length-1],idx=8,start=0,lastTick=performance.now(),lastFrame=0,interval=200,queue=[],rng=731852;
function setStatus(s){status.textContent=s}
function compile(type,source){const q=gl.createShader(type);gl.shaderSource(q,source);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q}
function initGL(){
 try{
  gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL unavailable');
  prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,VERT));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  eventLoc=gl.getUniformLocation(prog,'uEvents[0]');sizeLoc=gl.getUniformLocation(prog,'uSize');lightLoc=gl.getUniformLocation(prog,'uLight');
  canvas.width=600;canvas.height=380;gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(sizeLoc,canvas.width,canvas.height);
  canvas.hidden=false;fallback.hidden=true;return true;
 }catch(err){gl=null;return false}
}
function initFallback(){
 if(worker){worker.terminate();worker=null;pending=false;}gl=null;canvas.hidden=true;fallback.hidden=false;
 fallback.width=360;fallback.height=228;const ctx=fallback.getContext('2d');
 // Worker keeps controls responsive; main-thread fallback if Blob workers are unavailable.
 try{
 const url=URL.createObjectURL(new Blob([ENGINE+'\nself.onmessage=e=>{const d=e.data;const p=frame(d.events,d.w,d.h,d.light);let hash=2166136261;for(let i=0;i<p.length;i++)hash=Math.imul(hash^p[i],16777619);self.postMessage({p,w:d.w,h:d.h,id:d.id,hash:hash>>>0},[p.buffer])};'],{type:'text/javascript'}));
 worker=new Worker(url);worker.onmessage=e=>{pending=false;const d=e.data;ctx.putImageData(new ImageData(new Uint8ClampedArray(d.p),d.w,d.h),0,0);if(!fallback.dataset.firstMs)fallback.dataset.firstMs=performance.now().toFixed(1);fallback.dataset.drawn=String(d.id);fallback.dataset.hash=String(d.hash);};
 worker.onerror=()=>{if(worker)worker.terminate();worker=null;pending=false;};URL.revokeObjectURL(url);
 }catch(err){worker=null;}
}
let frameId=0;
function draw(events,force=false){
 if(gl){const data=new Float32Array(36);for(let i=0;i<9;i++){const e=events[i];data.set(e?[e.x,e.y,e.r,e.a]:[0,0,1,0],4*i)}gl.uniform4fv(eventLoc,data);gl.uniform1f(lightLoc,light?1:0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(!canvas.dataset.firstMs)canvas.dataset.firstMs=performance.now().toFixed(1);canvas.dataset.drawn=String(++frameId);}
 else {if(pending)return false;if(worker){pending=true;worker.postMessage({events,w:fallback.width,h:fallback.height,light,id:++frameId});}else{const pixels=frame(events,fallback.width,fallback.height,light);fallback.getContext('2d').putImageData(new ImageData(pixels,fallback.width,fallback.height),0,0);if(!fallback.dataset.firstMs)fallback.dataset.firstMs=performance.now().toFixed(1);fallback.dataset.drawn=String(++frameId);let hash=2166136261;for(let i=0;i<pixels.length;i++)hash=Math.imul(hash^pixels[i],16777619);fallback.dataset.hash=String(hash>>>0);}}
 return true;
}
function report(alpha){let rec=old.concat(next?[next]:[]).slice(-8);let total=rec.reduce((s,e)=>s+(e.q===null?0:e.q),0);display.textContent=total.toFixed(1)+' / '+String(rec.filter(e=>e.q!==null).length).padStart(2,'0');display.dataset.state=mode+'|'+idx+'|'+alpha.toFixed(3);setStatus((gl?'WebGL 真生成':'Canvas 平面生成')+' · '+(mode==='live'?'模擬資料':mode+' 固定重播')+(running?' · 播放中':' · 暫停')+' · 近八筆已記錄')}
function done(){if(next){old=old.concat(next).slice(-8);if(next.q!==null)prev=next.q;next=null}}
function begin(q,now){next=event(q,idx++,prev);start=now}
function newSample(){rng=(Math.imul(1664525,rng)+1013904223)>>>0;return Math.round((2+(rng/4294967296)*9)*10)/10}
function tick(now){
 if(running){
  if(!next){
   if(mode==='live')begin(newSample(),now);
   else if(queue.length)begin(queue.shift(),now);
   else {running=false;pause.textContent='繼續';dirty=true;}
  }
  if(next&&now-start>=interval){done();if(mode==='live')begin(newSample(),now);else if(queue.length)begin(queue.shift(),now);else{running=false;pause.textContent='繼續';dirty=true}}
 }
 const alpha=next?Math.min(1,Math.max(0,((running?now:pausedAt)-start)/interval)):1;
 if((running&&now-lastFrame>(gl?33:100))||(!running&&dirty)){if(draw(eventsFor(old,next,alpha))){report(alpha);lastFrame=now;dirty=false}}
 requestAnimationFrame(tick)
}
let dirty=true,pausedAt=performance.now();
function toggle(){if(running){pausedAt=performance.now();running=false;pause.textContent='繼續'}else{if(next)start+=performance.now()-pausedAt;running=true;pause.textContent='暫停';if(mode!=='live'&&!next&&!queue.length){replay(mode==='A'?A:B,mode);return}}dirty=true}
pause.addEventListener('click',toggle);lights.addEventListener('click',()=>{light=!light;lights.textContent=light?'關閉材面光':'開啟材面光';lights.setAttribute('aria-pressed',String(light));dirty=true});
function replay(seq,name){old=[];prev=null;idx=0;next=null;queue=seq.slice();interval=570;mode=name;running=true;pause.textContent='暫停';dirty=true}
document.getElementById('ink-a').onclick=()=>replay(A,'A');document.getElementById('ink-b').onclick=()=>replay(B,'B');
document.getElementById('ink-live').onclick=()=>{old=history(A);prev=A[7];idx=8;next=null;queue=[];interval=200;mode='live';running=true;pause.textContent='暫停';dirty=true};
document.getElementById('ink-flat').onclick=()=>{initFallback();dirty=true;};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();initFallback();dirty=true});
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!['BUTTON','INPUT'].includes(document.activeElement.tagName)){e.preventDefault();toggle()}});
if(!initGL())initFallback();pause.textContent=running?'暫停':'繼續';lights.setAttribute('aria-pressed',String(light));draw(eventsFor(old,null,1));report(1);requestAnimationFrame(tick);
