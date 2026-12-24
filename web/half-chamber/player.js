const A=[4.2,7.5,3.1,8.4,5.2,9.6,6.8,5.2],B=[4.2,7.5,3.1,5.2,8.4,6.8,9.6,5.2];
const D=[8,7.4,.57,.66],VIEW=[.17,-.31,3.12];
function step(s,v){let z=(v-6)/2.8,a=.66*s[0]+.34*z,b=.74*s[1]+.48*(z-a),c=.57*s[2]+.44*z*b;return [a,b,c]}
function state(seq){return seq.reduce(step,[0,0,0])}
function mix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function series(mode){return mode==='A'?A:mode==='B'?B:null;}

const WORKER_SOURCE="const A=[4.2,7.5,3.1,8.4,5.2,9.6,6.8,5.2],B=[4.2,7.5,3.1,5.2,8.4,6.8,9.6,5.2];\nconst D=[8,7.4,.57,.66],VIEW=[.17,-.31,3.12];\nfunction step(s,v){let z=(v-6)/2.8,a=.66*s[0]+.34*z,b=.74*s[1]+.48*(z-a),c=.57*s[2]+.44*z*b;return [a,b,c]}\nfunction state(seq){return seq.reduce(step,[0,0,0])}\nfunction mix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}\nfunction clamp(x,a,b){return Math.max(a,Math.min(b,x))}\nfunction series(mode){return mode==='A'?A:mode==='B'?B:null;}\n\nfunction map(x,y,z,s){\n const [a,b,c]=s;let taper=.87-.15*x+.20*Math.sin(x*1.9);\n let domain=Math.max(Math.abs(x)-1.7,Math.abs(y+.22*x)-taper,Math.abs(z+.22*x)-(.73+.12*x),z+.55*x-.54,.50-y-.38*x-.20*z-1.1);\n let scoop=Math.hypot((x+.85),(y+.67)*1.2,(z-.55)*.84)-(.83+.10*a);\n domain=Math.max(domain,-scoop,z-.70*y+.15*x-(.42+.20*c-.15*b));\n let qx=x*7.4+.34*a+1.3*y*z+2.05*x*x+1.2*b;\n let qy=(y*7.4+.30*b+.9*x*z)*(1+.22*x)+1.4*a;\n let qz=(z*7.4+.26*c+.32*x*y+.22*b*x+1.5*x*y+.5*a*y)*(1+.19*x)+1.1*c+.8*a*y;\n let g=Math.sin(qx)*Math.cos(qy)+Math.sin(qy)*Math.cos(qz)+Math.sin(qz)*Math.cos(qx);\n let band=.57+.10*Math.sin(x*1.9+.30*a)+.050*c+.17*Math.sin(2.5*x+1.8*y+.6*b)+.11*x+.11*b+.10*c*Math.sin(x*2.5);\n let cut=z+.66*x+.25*y-(.78+.10*a-.15*b);\n return [Math.max(Math.abs(g)-band,domain*2,cut*2), Math.max(domain*2,cut*2)];\n}\nconst cy=Math.cos(VIEW[0]),sy=Math.sin(VIEW[0]),cp=Math.cos(VIEW[1]),sp=Math.sin(VIEW[1]);\nfunction rot(x,y,z){let a=cy*x-sy*z,b=sy*x+cy*z;return [a,cp*y-sp*b,sp*y+cp*b]}\nconst dir=rot(0,0,-1); const bg=[15,18,20];\nfunction normal(x,y,z,s){\n let e=.006;\n let a=map(x+e,y,z,s)[0]-map(x-e,y,z,s)[0],b=map(x,y+e,z,s)[0]-map(x,y-e,z,s)[0],c=map(x,y,z+e,s)[0]-map(x,y,z-e,s)[0],l=Math.hypot(a,b,c)||1;return [a/l,b/l,c/l]\n}\nfunction renderCpu(w,h,s,light,time=0){\n const pixels=new Uint8ClampedArray(w*h*4);\n let lx=-.54+.18*Math.sin(time*.4),ly=.81,lz=.75,L=Math.hypot(lx,ly,lz);lx/=L;ly/=L;lz/=L;\n for(let y=0;y<h;y++)for(let x=0;x<w;x++){\n  let i=(y*w+x)*4,o=rot(((x+.5)/w-.5)*w/h*VIEW[2],(.5-(y+.5)/h)*VIEW[2],3),hit=false,depth=0,px=0,py=0,pz=0,face=false;\n  // Finer than coarse first drafts, lower-resolution CPU approximation.\n  for(let j=13;j<139;j++){\n   let t=j*.035,xx=o[0]+dir[0]*t,yy=o[1]+dir[1]*t,zz=o[2]+dir[2]*t;\n   if(Math.abs(xx)>1.72||Math.abs(yy)>1.75||Math.abs(zz)>1.38)continue;\n   if(map(xx,yy,zz,s)[0]<0){let lo=t-.035,hi=t;for(let k=0;k<4;k++){let mid=(lo+hi)*.5;if(map(o[0]+dir[0]*mid,o[1]+dir[1]*mid,o[2]+dir[2]*mid,s)[0]<0)hi=mid;else lo=mid}\n    px=o[0]+dir[0]*hi;py=o[1]+dir[1]*hi;pz=o[2]+dir[2]*hi;depth=clamp((hi-1.65)/2.65,0,1);face=map(px,py,pz,s)[1]>-.025;hit=true;break}\n  }\n  if(!hit){pixels.set([bg[0],bg[1],bg[2],255],i);continue}\n  let n=normal(px,py,pz,s),f=.83+.17*Math.abs((.4*n[0]+.85*n[1]+.22*n[2])/.97);\n  let r=(.78+(.10-.78)*depth)*f,g=(.91+(.34-.91)*depth)*f,b=(.88+(.41-.88)*depth)*f;\n  if(face){r=.32*r+.68*.89;g=.32*g+.68*.62;b=.32*b+.68*.31}\n  let coord=face?(px-.43*py+.26*pz)*32:(py+.17*px)*18;\n  let fr=Math.abs(coord-Math.floor(coord)-.5),t=clamp((fr-.035)/.05,0,1),groove=.88+.12*t*t*(3-2*t);r*=groove;g*=groove;b*=groove;\n  if(light){let dif=Math.max(0,n[0]*lx+n[1]*ly+n[2]*lz);let nd=n[0]*lx+n[1]*ly+n[2]*lz;let rx=-lx+2*nd*n[0],ry=-ly+2*nd*n[1],rz=-lz+2*nd*n[2];let spec=Math.pow(Math.max(0,-(rx*dir[0]+ry*dir[1]+rz*dir[2])),18);\n   let brightness=.46+.70*dif;r=r*brightness+.30*spec+.035;g=g*brightness+.22*spec+.050;b=b*brightness+.12*spec+.055;\n  }\n  pixels.set([r*255,g*255,b*255,255],i);\n }\n return pixels;\n}\n\nself.onmessage=e=>{let {s,light,time,generation,w,h}=e.data;let pixels=renderCpu(w,h,s,light,time);self.postMessage({pixels:pixels.buffer,light,generation,w,h},[pixels.buffer]);};";
(()=>{
const root=document.querySelector('[data-chamber]'),tools=document.querySelector('[data-chamber-controls]');
if(!root||!tools)return;
const glCanvas=root.querySelector('[data-gl]'),canvas=root.querySelector('[data-flat]'),poster=root.querySelector('img'),status=tools.querySelector('[data-status]'),pause=tools.querySelector('[data-pause]'),lightBtn=tools.querySelector('[data-light]');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||new URLSearchParams(location.search).has('still');
let mode='live',paused=reduced,light=true,count=0,total=0,last=0,curr=state(A),target=curr.slice(),lastFeed=performance.now(),lastFrame=performance.now(),time=1.1,seen=false,renderMode='備援',bufferReady=false,worker=null,busy=false,dirty=true;
let ctx=canvas.getContext('2d',{alpha:false});canvas.width=540;canvas.height=343;
let old=document.createElement('canvas'),next=document.createElement('canvas');old.width=next.width=360;old.height=next.height=228;let blendStart=0,have=false,lastQuality=0;
function setupGL(){
 const g=glCanvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!g)throw Error('WebGL unavailable');
 function compile(kind,src){let s=g.createShader(kind);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s}
 let prog=g.createProgram();g.attachShader(prog,compile(g.VERTEX_SHADER,root.querySelector('[data-vs]').textContent));g.attachShader(prog,compile(g.FRAGMENT_SHADER,root.querySelector('[data-fs]').textContent));g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));g.useProgram(prog);
 let buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
 let loc=g.getAttribLocation(prog,'point');g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);
 const u=Object.fromEntries(['uSize','uState','uDesign','uView','uTime','uLight','uMode'].map(k=>[k,g.getUniformLocation(prog,k)]));
 g.uniform4fv(u.uDesign,D);g.uniform3fv(u.uView,VIEW);g.uniform1f(u.uMode,4);
 return (s,t,on)=>{let w=Math.min(660,Math.max(390,Math.round(root.clientWidth*.78))),h=Math.round(w*686/1080);if(glCanvas.width!==w||glCanvas.height!==h){glCanvas.width=w;glCanvas.height=h;g.viewport(0,0,w,h);g.uniform2f(u.uSize,w,h)}
 g.uniform3fv(u.uState,s);g.uniform1f(u.uTime,t);g.uniform1f(u.uLight,on?3:0);g.drawArrays(g.TRIANGLE_STRIP,0,4);if(g.getError()!==g.NO_ERROR)throw Error('draw error');
 }
}
let drawGL=null;
try{drawGL=setupGL();drawGL(curr,time,light);glCanvas.hidden=false;poster.hidden=true;renderMode='WebGL';seen=true;}catch(e){drawGL=null;}
function activateCpu(){
 if(worker)return;
 try{worker=new Worker(URL.createObjectURL(new Blob([WORKER_SOURCE],{type:'text/javascript'})));
 worker.onmessage=e=>{busy=false;let img=new ImageData(new Uint8ClampedArray(e.data.pixels),e.data.w,e.data.h);
 if(have)old.getContext('2d').drawImage(next,0,0);
 let temp=document.createElement('canvas');temp.width=e.data.w;temp.height=e.data.h;temp.getContext('2d').putImageData(img,0,0);next.getContext('2d').drawImage(temp,0,0,360,228);lastQuality=e.data.w;
 if(!have){old.getContext('2d').drawImage(next,0,0);have=true}
 blendStart=performance.now();bufferReady=true;canvas.hidden=false;glCanvas.hidden=true;poster.hidden=true;seen=true;renderMode='低解析備援';dirty=(e.data.light!==light||e.data.generation!==count);updateStatus();};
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
 pause.textContent=paused?'繼續':'暫停';pause.setAttribute('aria-pressed',String(paused));lightBtn.setAttribute('aria-pressed',String(light));lightBtn.textContent=light?'關閉照明':'開啟照明';
 for(let b of tools.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
}
function feed(v){last=v;target=step(target,v);count++;total+=v;dirty=true;updateStatus()}
function reset(name){mode=name;count=0;total=0;last=0;paused=false;curr=target=[0,0,0];lastFeed=performance.now();dirty=true;
 if(name!=='live')feed(series(name)[0]);updateStatus();}
for(let b of tools.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>reset(b.dataset.mode));
pause.addEventListener('click',()=>{paused=!paused;lastFeed=performance.now();dirty=true;updateStatus()});
lightBtn.addEventListener('click',()=>{light=!light;dirty=true;updateStatus()});
function frame(now){
 const dt=Math.min(.10,(now-lastFrame)/1000);lastFrame=now;
 if(!paused){
  time+=dt;const gap=mode==='live'?200:670;
  if(now-lastFeed>=gap){lastFeed=now;
   if(mode==='live'){feed(Math.round((2+Math.random()*8)*10)/10)}
   else if(count<8)feed(series(mode)[count]);
  }
  const alpha=1-Math.exp(-dt*10);
  curr=mix(curr,target,alpha);
  if(Math.max(...curr.map((v,i)=>Math.abs(v-target[i])))<.0001)curr=target.slice();
 }
 if(drawGL){try{if(!paused||dirty){drawGL(curr,time,light);dirty=false}}catch(e){drawGL=null;glCanvas.hidden=true;poster.hidden=false;activateCpu()}}
 else if(worker){
  if(!busy&&(!paused||dirty||!have||lastQuality<360)&&now-blendStart>130){
   let w=paused?360:mode!=='live'&&count>=8?300:192,h=Math.round(w*686/1080);busy=true;worker.postMessage({s:curr.slice(),light,time,generation:count,w,h});
  }
  if(have){
   let f=paused&&dirty?1:clamp((now-blendStart)/130,0,1);ctx.globalAlpha=1;ctx.imageSmoothingEnabled=true;ctx.drawImage(old,0,0,canvas.width,canvas.height);ctx.globalAlpha=f;ctx.drawImage(next,0,0,canvas.width,canvas.height);ctx.globalAlpha=1;
  }
 }
 requestAnimationFrame(frame)
}
updateStatus();requestAnimationFrame(frame);
})();
