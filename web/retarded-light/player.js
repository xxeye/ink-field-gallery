const A=[5,7.5,4.5,8,3,6.5,7,8.5],B=[5,7.5,4.5,3,8,6.5,8.5,7];
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
function step(s,v,i){let q=(v-6.25)/3.5;return s.map((x,j)=>.75*x+.25*q*[1,Math.cos((i+1)*1.1),Math.sin((i+1)*1.3),i%2?-1:1][j])}
function state(seq){return seq.reduce((s,v,i)=>step(s,v,i),[0,0,0,0])}
function source(s){
 const [a,b,c,d]=s,z=[];
 const add=(cx,cy,sx,sy,t,amp)=>{let co=Math.cos(t),si=Math.sin(t),aa=1/(sx*sx),bb=1/(sy*sy);z.push([cx,cy,co*co*aa+si*si*bb,si*si*aa+co*co*bb,co*si*(aa-bb),amp])}
 for(let i=0;i<15;i++){let t=(i+.5)/15,cy=.55*Math.cos(t*3.2)-.18*Math.sin(t*7)+.22*b*Math.sin(t*5)+.17*d*t;add(-1.6+3.1*t,cy,.38-.08*t,.16-.05*t,-.6*Math.sin(t*3.1)+.4*c,.12*(1+.42*a+.2*Math.sin(t*4)))}
 for(let i=0;i<9;i++){let t=(i+.5)/9;add(-.65+2*t,-.96+1.45*t+.3*a*t,.3,.13,1.1+.25*d,-.078*(1+.7*b))}
 for(let i=0;i<6;i++){let t=(i+.5)/6;add(-1.3+1.6*t,-.29+.3*t+.12*c,.35,.18,.25+.15*b,.055*(1+.6*c))}
 for(let i=0;i<5;i++){let t=(i+.5)/5;add(.12+1.05*t,.75-.50*t+.16*d,.34,.09,-.46+.2*a,-.036*(1+.65*c))}
 return z;
}
function harmonic(s){
 const [a,b,c,d]=s,complex=(m,t)=>[m*Math.cos(t),m*Math.sin(t)],plus=(u,v)=>[u[0]+v[0],u[1]+v[1]];
 return [complex(1.3+.9*a,.7+.6*b),plus(complex(5.2+.7*c,-.8+.4*d),complex(1.6+.5*c,1.4+.4*d)),plus(complex(2.7+.8*b,.9+.7*a),complex(1.4+.4*b,-.7+.3*c)),complex(1+.6*d,-.4+.5*c),complex(.9+.3*a,1.3+.4*d)];
}
function field(x,y,z,H){
 let xx=0,yy=0,xy=0;
 for(let i=0;i<z.length;i++){
  let [cx,cy,mxx,myy,mxy,amp]=z[i],dx=x-cx,dy=y-cy,gx=mxx*dx+mxy*dy,gy=mxy*dx+myy*dy,g=amp*Math.exp(-.5*(dx*gx+dy*gy));
  xx+=g*(gx*gx-mxx);yy+=g*(gy*gy-myy);xy+=g*(gx*gy-mxy)
 }
 let re=0,im=0,zr=1,zi=0,px=x/1.75,py=y/1.75;
 for(let i=0;i<5;i++){re+=H[i][0]*zr-H[i][1]*zi;im+=H[i][0]*zi+H[i][1]*zr;let r=zr*px-zi*py;zi=zr*py+zi*px;zr=r;}
 xx+=re;yy-=re;xy-=im;
 return [yy-xx,-2*xy]
}
function renderCpu(w,h,s,light,time,mode=0){
 const z=source(s),H=harmonic(s),data=new Uint8ClampedArray(w*h*4),rot=.35+.17*Math.sin(time*.36);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let [p,q]=field((i+.5)/w*3.6-1.8,(.5-(j+.5)/h)*2.28,z,H),r=Math.hypot(p,q);
  let tone=.15+.77/(1+Math.exp(clamp(-2*q/2.7,-40,40))),f=Math.abs(Math.sin(r*3.4)),a=clamp((f-.11)/.19,0,1),edge=a*a*(3-2*a);
  let col;
  if(mode===2)col=[q>=0?1:0,q>=0?1:0,q>=0?1:0];
  else if(mode===1)col=[r/35,r/35,r/35];
  else if(!light){let b=tone*(.18+.82*edge);col=[b,b,b]}
  else{
    let angle=Math.sin(Math.atan2(q,p)-2*rot)**2;
    let near=angle*Math.sin(r*.78*630/450)**2,far=angle*Math.sin(r*.78)**2,g=angle*Math.sin(r*.78*630/540)**2;
    let orient=1/(1+Math.exp(clamp(-2*q/3.5,-40,40)));
    col=[0,1,2].map(k=>{let base=[.012,.019,.035][k]+([.31,.25,.17][k]-[.012,.019,.035][k])*tone*.44;
    return (base+[.12,.24,.47][k]*near*(1.05-.55*orient)+[.87,.50,.23][k]*far*(.16+.82*orient)+[.22,.34,.38][k]*g*.52)*(.83+.17*edge)})
  }
  const k=4*(j*w+i);for(let l=0;l<3;l++)data[k+l]=Math.round(clamp(col[l],0,1)*255);data[k+3]=255;
 }
 return data;
}

const WORKER_SOURCE="const A=[5,7.5,4.5,8,3,6.5,7,8.5],B=[5,7.5,4.5,3,8,6.5,8.5,7];\nconst clamp=(x,l,h)=>Math.min(h,Math.max(l,x));\nfunction step(s,v,i){let q=(v-6.25)/3.5;return s.map((x,j)=>.75*x+.25*q*[1,Math.cos((i+1)*1.1),Math.sin((i+1)*1.3),i%2?-1:1][j])}\nfunction state(seq){return seq.reduce((s,v,i)=>step(s,v,i),[0,0,0,0])}\nfunction source(s){\n const [a,b,c,d]=s,z=[];\n const add=(cx,cy,sx,sy,t,amp)=>{let co=Math.cos(t),si=Math.sin(t),aa=1/(sx*sx),bb=1/(sy*sy);z.push([cx,cy,co*co*aa+si*si*bb,si*si*aa+co*co*bb,co*si*(aa-bb),amp])}\n for(let i=0;i<15;i++){let t=(i+.5)/15,cy=.55*Math.cos(t*3.2)-.18*Math.sin(t*7)+.22*b*Math.sin(t*5)+.17*d*t;add(-1.6+3.1*t,cy,.38-.08*t,.16-.05*t,-.6*Math.sin(t*3.1)+.4*c,.12*(1+.42*a+.2*Math.sin(t*4)))}\n for(let i=0;i<9;i++){let t=(i+.5)/9;add(-.65+2*t,-.96+1.45*t+.3*a*t,.3,.13,1.1+.25*d,-.078*(1+.7*b))}\n for(let i=0;i<6;i++){let t=(i+.5)/6;add(-1.3+1.6*t,-.29+.3*t+.12*c,.35,.18,.25+.15*b,.055*(1+.6*c))}\n for(let i=0;i<5;i++){let t=(i+.5)/5;add(.12+1.05*t,.75-.50*t+.16*d,.34,.09,-.46+.2*a,-.036*(1+.65*c))}\n return z;\n}\nfunction harmonic(s){\n const [a,b,c,d]=s,complex=(m,t)=>[m*Math.cos(t),m*Math.sin(t)],plus=(u,v)=>[u[0]+v[0],u[1]+v[1]];\n return [complex(1.3+.9*a,.7+.6*b),plus(complex(5.2+.7*c,-.8+.4*d),complex(1.6+.5*c,1.4+.4*d)),plus(complex(2.7+.8*b,.9+.7*a),complex(1.4+.4*b,-.7+.3*c)),complex(1+.6*d,-.4+.5*c),complex(.9+.3*a,1.3+.4*d)];\n}\nfunction field(x,y,z,H){\n let xx=0,yy=0,xy=0;\n for(let i=0;i<z.length;i++){\n  let [cx,cy,mxx,myy,mxy,amp]=z[i],dx=x-cx,dy=y-cy,gx=mxx*dx+mxy*dy,gy=mxy*dx+myy*dy,g=amp*Math.exp(-.5*(dx*gx+dy*gy));\n  xx+=g*(gx*gx-mxx);yy+=g*(gy*gy-myy);xy+=g*(gx*gy-mxy)\n }\n let re=0,im=0,zr=1,zi=0,px=x/1.75,py=y/1.75;\n for(let i=0;i<5;i++){re+=H[i][0]*zr-H[i][1]*zi;im+=H[i][0]*zi+H[i][1]*zr;let r=zr*px-zi*py;zi=zr*py+zi*px;zr=r;}\n xx+=re;yy-=re;xy-=im;\n return [yy-xx,-2*xy]\n}\nfunction renderCpu(w,h,s,light,time,mode=0){\n const z=source(s),H=harmonic(s),data=new Uint8ClampedArray(w*h*4),rot=.35+.17*Math.sin(time*.36);\n for(let j=0;j<h;j++)for(let i=0;i<w;i++){\n  let [p,q]=field((i+.5)/w*3.6-1.8,(.5-(j+.5)/h)*2.28,z,H),r=Math.hypot(p,q);\n  let tone=.15+.77/(1+Math.exp(clamp(-2*q/2.7,-40,40))),f=Math.abs(Math.sin(r*3.4)),a=clamp((f-.11)/.19,0,1),edge=a*a*(3-2*a);\n  let col;\n  if(mode===2)col=[q>=0?1:0,q>=0?1:0,q>=0?1:0];\n  else if(mode===1)col=[r/35,r/35,r/35];\n  else if(!light){let b=tone*(.18+.82*edge);col=[b,b,b]}\n  else{\n    let angle=Math.sin(Math.atan2(q,p)-2*rot)**2;\n    let near=angle*Math.sin(r*.78*630/450)**2,far=angle*Math.sin(r*.78)**2,g=angle*Math.sin(r*.78*630/540)**2;\n    let orient=1/(1+Math.exp(clamp(-2*q/3.5,-40,40)));\n    col=[0,1,2].map(k=>{let base=[.012,.019,.035][k]+([.31,.25,.17][k]-[.012,.019,.035][k])*tone*.44;\n    return (base+[.12,.24,.47][k]*near*(1.05-.55*orient)+[.87,.50,.23][k]*far*(.16+.82*orient)+[.22,.34,.38][k]*g*.52)*(.83+.17*edge)})\n  }\n  const k=4*(j*w+i);for(let l=0;l<3;l++)data[k+l]=Math.round(clamp(col[l],0,1)*255);data[k+3]=255;\n }\n return data;\n}\n\nself.onmessage=e=>{let {s,light,time,generation,w,h,epoch}=e.data;let pixels=renderCpu(w,h,s,light,time);self.postMessage({pixels:pixels.buffer,light,generation,w,h,epoch},[pixels.buffer]);};";
(()=>{
const root=document.querySelector('[data-stress]'),tools=document.querySelector('[data-stress-controls]');
if(!root||!tools)return;
const glCanvas=root.querySelector('[data-gl]'),canvas=root.querySelector('[data-flat]'),poster=root.querySelector('img'),status=tools.querySelector('[data-status]'),pause=tools.querySelector('[data-pause]'),lightBtn=tools.querySelector('[data-light]');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||new URLSearchParams(location.search).has('still');
let mode='live',paused=reduced,light=true,count=8,total=50,last=A[7],curr=state(A),target=curr.slice(),lastFeed=performance.now(),lastFrame=performance.now(),time=1.1,seen=false,renderMode='靜圖備援',worker=null,busy=false,dirty=true,epoch=0;
let ctx=canvas.getContext('2d',{alpha:false});canvas.width=540;canvas.height=344;
let old=document.createElement('canvas'),next=document.createElement('canvas');old.width=next.width=400;old.height=next.height=255;let blendStart=0,have=false,lastQuality=0;
function setupGL(){
 const g=glCanvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!g)throw Error('WebGL unavailable');
 function compile(kind,src){let s=g.createShader(kind);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s}
 let prog=g.createProgram();g.attachShader(prog,compile(g.VERTEX_SHADER,root.querySelector('[data-vs]').textContent));g.attachShader(prog,compile(g.FRAGMENT_SHADER,root.querySelector('[data-fs]').textContent));g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));g.useProgram(prog);
 let buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
 let loc=g.getAttribLocation(prog,'point');g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);
 const u=Object.fromEntries(['uSize','uState','uTime','uLight','uMode'].map(k=>[k,g.getUniformLocation(prog,k)]));g.uniform1f(u.uMode,0);
 return (s,t,on)=>{let w=Math.min(960,Math.max(390,Math.round(root.clientWidth*.82))),h=Math.round(w*688/1080);if(glCanvas.width!==w||glCanvas.height!==h){glCanvas.width=w;glCanvas.height=h;g.viewport(0,0,w,h);g.uniform2f(u.uSize,w,h)}
 g.uniform4fv(u.uState,s);g.uniform1f(u.uTime,t);g.uniform1f(u.uLight,on?5:0);g.drawArrays(g.TRIANGLE_STRIP,0,4);if(g.getError()!==g.NO_ERROR)throw Error('draw error');}
}
let drawGL=null;
try{drawGL=setupGL();drawGL(curr,time,light);glCanvas.hidden=false;poster.hidden=true;renderMode='WebGL';seen=true;}catch(e){drawGL=null;}
function activateCpu(){
 if(worker)return;
 try{worker=new Worker(URL.createObjectURL(new Blob([WORKER_SOURCE],{type:'text/javascript'})));
 worker.onmessage=e=>{busy=false;if(e.data.epoch!==epoch)return;let img=new ImageData(new Uint8ClampedArray(e.data.pixels),e.data.w,e.data.h);
 if(have)old.getContext('2d').drawImage(next,0,0);
 let temp=document.createElement('canvas');temp.width=e.data.w;temp.height=e.data.h;temp.getContext('2d').putImageData(img,0,0);next.getContext('2d').drawImage(temp,0,0,400,255);lastQuality=e.data.w;
 if(!have){old.getContext('2d').drawImage(next,0,0);have=true}
 blendStart=performance.now();canvas.hidden=false;glCanvas.hidden=true;poster.hidden=true;seen=true;renderMode='Canvas 備援';dirty=(e.data.light!==light||e.data.generation!==count);updateStatus();};
 worker.onerror=()=>{busy=false;worker.terminate();worker=null;canvas.hidden=true;poster.hidden=false;renderMode='靜圖備援';updateStatus();};
 }catch(e){renderMode='靜圖備援'}
}
if(!drawGL)activateCpu();
glCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();drawGL=null;glCanvas.hidden=true;poster.hidden=false;activateCpu()});
function updateStatus(){
 let replay=mode==='live'?'連續':'對照 '+mode;
 const phase=paused?'暫停':mode!=='live'&&count>=8?'完成':'進行中';
 status.textContent='合成資料 · '+renderMode+' · '+replay+' · '+count+(mode==='live'?' 筆':' / 8')+' · 最新 '+last.toFixed(1)+' · 合計 '+total.toFixed(1)+' · '+phase;
 status.dataset.count=String(count);status.dataset.total=total.toFixed(1);status.dataset.mode=mode;status.dataset.paused=String(paused);status.dataset.renderer=renderMode;status.dataset.value=last.toFixed(1);status.dataset.ready=String(seen);
 pause.textContent=paused?'繼續':'暫停';pause.setAttribute('aria-pressed',String(paused));lightBtn.setAttribute('aria-pressed',String(light));lightBtn.textContent=light?'關閉偏光':'開啟偏光';
 for(let b of tools.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
}
function feed(v){last=v;target=step(target,v,count);count++;total+=v;dirty=true;updateStatus()}
function reset(name){
 epoch++;mode=name;count=0;total=0;last=0;paused=false;curr=target=[0,0,0,0];lastFeed=performance.now();dirty=true;
 if(name==='live'){curr=target=state(A);count=8;total=50;last=A[7]}
 else feed((name==='A'?A:B)[0]);updateStatus();
}
for(let b of tools.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>reset(b.dataset.mode));
pause.addEventListener('click',()=>{paused=!paused;lastFeed=performance.now();dirty=true;updateStatus()});
lightBtn.addEventListener('click',()=>{light=!light;dirty=true;updateStatus()});
function frame(now){
 const dt=Math.min(.10,(now-lastFrame)/1000);lastFrame=now;
 if(!paused){
  time+=dt;const gap=mode==='live'?200:670;
  if(now-lastFeed>=gap){
   lastFeed=now;
   if(mode==='live')feed(Math.round((2+Math.random()*8)*10)/10);
   else if(count<8)feed((mode==='A'?A:B)[count])
  }
  const alpha=1-Math.exp(-dt*12);curr=curr.map((v,i)=>v+(target[i]-v)*alpha);
  if(Math.max(...curr.map((v,i)=>Math.abs(v-target[i])))<.0001)curr=target.slice();
 }
 if(drawGL){try{if(!paused||dirty){drawGL(curr,time,light);dirty=false}}catch(e){drawGL=null;glCanvas.hidden=true;poster.hidden=false;activateCpu()}}
 else if(worker){
  if(!busy&&(!paused||dirty||!have||lastQuality<400)&&now-blendStart>100){
   let w=paused?400:mode!=='live'&&count>=8?340:224,h=Math.round(w*688/1080);busy=true;worker.postMessage({s:curr.slice(),light,time,generation:count,w,h,epoch});
  }
  if(have){
   let f=paused&&dirty?1:clamp((now-blendStart)/120,0,1);ctx.globalAlpha=1;ctx.imageSmoothingEnabled=true;ctx.drawImage(old,0,0,canvas.width,canvas.height);ctx.globalAlpha=f;ctx.drawImage(next,0,0,canvas.width,canvas.height);ctx.globalAlpha=1;
  }
 }
 requestAnimationFrame(frame)
}
updateStatus();requestAnimationFrame(frame);
})();
