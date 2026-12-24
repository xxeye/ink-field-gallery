const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),fract=x=>x-Math.floor(x);
function maps(seq){
 const cx=[-.46,.24,-.12,.42],cy=[-.08,.09,.20,-.21],r=[.72,.67,.68,.64],sg=[1,-1,-1,1],th=[-.32,1.1,2.62,.55];
 return [...seq].reverse().map((v,j)=>{let i=seq.length-1-j,k=i%4,t=i%2,ex=Math.cos(th[k]),ey=Math.sin(th[k]);return [t,cx[k]+(t===0?.035*Math.sin(v):0),cy[k],r[k],-sg[k]*(t===0?1.20+v*.11:.11+v*.044),ex,ey]});
}
function mapped(x,y,ts){
 for(const [kind,cx,cy,R,a,ex,ey] of ts){
   let u=x-cx,v=y-cy;
   if(!kind){let f=Math.max(0,1-(u*u+v*v)/(R*R)),t=a*f*f,c=Math.cos(t),s=Math.sin(t); x=cx+c*u-s*v;y=cy+s*u+c*v;}
   else{let z=(-ey*u+ex*v)/R,f=Math.max(0,1-z*z),t=a*f*f;x+=ex*t;y+=ey*t;}
 }return [x,y]
}
function material(x,y){
 let u=x+.27*y,v=y-.19*x,m=v<.11+.09*Math.tanh(4*u)?2:0;
 if(m>0&&u<-.22)m=1;
 if(m>0&&v<-.24&&u>-.18)m=3;
 if(m>0&&fract((v+.7)*24)<.12&&u<-.3)m=3;
 if(u>-.22&&u<.45&&v>.08&&v<.30)m=3;
 return m
}
function render(w,h,seq,light=true,time=0){
 const ts=maps(seq),pixels=new Uint8ClampedArray(w*h*4),base=[[.045,.055,.070],[.11,.19,.29],[.82,.84,.72],[.72,.31,.10]],e=.002;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const px=(i+.5-w*.5)*2/w,py=(j+.5-h*.5)*2/w,q=mapped(px,py,ts),m=material(...q);let c;
  if(!m)c=base[0];
  else if(!light)c=Array(3).fill([0,71,224,137][m]/255);
  else{
   let a=mapped(px+e,py,ts),b=mapped(px,py+e,ts),dx=[(a[0]-q[0])/e,(a[1]-q[1])/e],dy=[(b[0]-q[0])/e,(b[1]-q[1])/e];
   let st=Math.log(1+dx[0]**2+dx[1]**2+dy[0]**2+dy[1]**2),sh=clamp(st/6,0,1);
   let ox=dx[1]+.000001,oy=dy[1]+.000001,l=Math.hypot(ox,oy)||1;ox/=l;oy/=l;
   let edge=Math.abs(ox*Math.cos(.50+time*.12)+oy*Math.sin(.50+time*.12))**8,ink=.5+.5*Math.sin((q[1]-.19*q[0])*480),rel=ink*(.055+.19*sh)*edge;
   c=base[m].map((x,k)=>clamp(x*(.80+.16*(1-sh)+.20*edge)+rel*[.82,.74,.62][k]+(m===1?sh*[.055,.12,.12][k]:0),0,1))
  }
  let k=(j*w+i)*4;pixels[k]=c[0]*255;pixels[k+1]=c[1]*255;pixels[k+2]=c[2]*255;pixels[k+3]=255;
 }return pixels
}

(()=>{
const root=document.querySelector('[data-twist]'),glcan=root.querySelector('[data-gl]'),cpucan=root.querySelector('[data-flat]'),poster=root.querySelector('img'),status=document.querySelector('[data-status]'),controls=document.querySelector('[data-twist-controls]');
const A=[5.2,6.1,4.7,8,3.4,7.3,6.5,8.8],B=[5.2,6.1,4.7,3.4,8,7.3,8.8,6.5],fixed=matchMedia('(prefers-reduced-motion: reduce)').matches||new URLSearchParams(location.search).has('still');
let seq=A.slice(),from=A.slice(),target=A.slice(),mode='live',paused=fixed,light=true,total=50,count=8,time=0,dirty=true,lastSend=performance.now(),start=lastSend,frameTime=start, lastCPU=0,busy=false,hasGL=false,gen=0,token=0;
const vs=root.querySelector('[data-vs]').textContent,fs=root.querySelector('[data-fs]').textContent;
let gl=null,loc=null;
try{
 gl=glcan.getContext('webgl',{antialias:false,alpha:false});if(!gl)throw Error('WebGL unavailable');
 const shader=(type,code)=>{let s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 let prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('link failed');gl.useProgram(prog);
 let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);let pl=gl.getAttribLocation(prog,'point');gl.enableVertexAttribArray(pl);gl.vertexAttribPointer(pl,2,gl.FLOAT,false,0,0);
 loc=Object.fromEntries(['uSize','uA','uB','uCount','uTime','uLight','uMode'].map(k=>[k,gl.getUniformLocation(prog,k)]));hasGL=true;
}catch(e){hasGL=false;}
const ctx=cpucan.getContext('2d');
const source="const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),fract=x=>x-Math.floor(x);\nfunction maps(seq){\n const cx=[-.46,.24,-.12,.42],cy=[-.08,.09,.20,-.21],r=[.72,.67,.68,.64],sg=[1,-1,-1,1],th=[-.32,1.1,2.62,.55];\n return [...seq].reverse().map((v,j)=>{let i=seq.length-1-j,k=i%4,t=i%2,ex=Math.cos(th[k]),ey=Math.sin(th[k]);return [t,cx[k]+(t===0?.035*Math.sin(v):0),cy[k],r[k],-sg[k]*(t===0?1.20+v*.11:.11+v*.044),ex,ey]});\n}\nfunction mapped(x,y,ts){\n for(const [kind,cx,cy,R,a,ex,ey] of ts){\n   let u=x-cx,v=y-cy;\n   if(!kind){let f=Math.max(0,1-(u*u+v*v)/(R*R)),t=a*f*f,c=Math.cos(t),s=Math.sin(t); x=cx+c*u-s*v;y=cy+s*u+c*v;}\n   else{let z=(-ey*u+ex*v)/R,f=Math.max(0,1-z*z),t=a*f*f;x+=ex*t;y+=ey*t;}\n }return [x,y]\n}\nfunction material(x,y){\n let u=x+.27*y,v=y-.19*x,m=v<.11+.09*Math.tanh(4*u)?2:0;\n if(m>0&&u<-.22)m=1;\n if(m>0&&v<-.24&&u>-.18)m=3;\n if(m>0&&fract((v+.7)*24)<.12&&u<-.3)m=3;\n if(u>-.22&&u<.45&&v>.08&&v<.30)m=3;\n return m\n}\nfunction render(w,h,seq,light=true,time=0){\n const ts=maps(seq),pixels=new Uint8ClampedArray(w*h*4),base=[[.045,.055,.070],[.11,.19,.29],[.82,.84,.72],[.72,.31,.10]],e=.002;\n for(let j=0;j<h;j++)for(let i=0;i<w;i++){\n  const px=(i+.5-w*.5)*2/w,py=(j+.5-h*.5)*2/w,q=mapped(px,py,ts),m=material(...q);let c;\n  if(!m)c=base[0];\n  else if(!light)c=Array(3).fill([0,71,224,137][m]/255);\n  else{\n   let a=mapped(px+e,py,ts),b=mapped(px,py+e,ts),dx=[(a[0]-q[0])/e,(a[1]-q[1])/e],dy=[(b[0]-q[0])/e,(b[1]-q[1])/e];\n   let st=Math.log(1+dx[0]**2+dx[1]**2+dy[0]**2+dy[1]**2),sh=clamp(st/6,0,1);\n   let ox=dx[1]+.000001,oy=dy[1]+.000001,l=Math.hypot(ox,oy)||1;ox/=l;oy/=l;\n   let edge=Math.abs(ox*Math.cos(.50+time*.12)+oy*Math.sin(.50+time*.12))**8,ink=.5+.5*Math.sin((q[1]-.19*q[0])*480),rel=ink*(.055+.19*sh)*edge;\n   c=base[m].map((x,k)=>clamp(x*(.80+.16*(1-sh)+.20*edge)+rel*[.82,.74,.62][k]+(m===1?sh*[.055,.12,.12][k]:0),0,1))\n  }\n  let k=(j*w+i)*4;pixels[k]=c[0]*255;pixels[k+1]=c[1]*255;pixels[k+2]=c[2]*255;pixels[k+3]=255;\n }return pixels\n}\n\nonmessage=({data})=>{let {w,h,seq,light,time,gen}=data;let pixels=render(w,h,seq,light,time);postMessage({w,h,pixels:pixels.buffer,gen},[pixels.buffer]);};";
let worker=null;
try{worker=new Worker(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));worker.onmessage=({data})=>{busy=false;if(data.gen!==gen||hasGL){dirty=true;return;}if(cpucan.width!==data.w||cpucan.height!==data.h){cpucan.width=data.w;cpucan.height=data.h;}ctx.putImageData(new ImageData(new Uint8ClampedArray(data.pixels),data.w,data.h),0,0);poster.hidden=true;cpucan.hidden=false;glcan.hidden=true;};worker.onerror=()=>{worker.terminate();worker=null;busy=false;dirty=true;};}catch(e){worker=null;}
function updateStatus(){
 const fmt=seq.slice(0,Math.min(8,seq.length)).map(v=>v.toFixed(1)).join(' / ');
 status.dataset.mode=mode;status.dataset.count=String(count);status.dataset.total=total.toFixed(1);status.dataset.paused=paused?'yes':'no';status.dataset.light=light?'on':'off';
 status.textContent=(mode==='live'?'合成連續資料':mode+' 固定序列')+' · '+(mode==='live'?'累計 '+count+' 筆，最近8筆合計':count+'/8 筆，合計')+' '+total.toFixed(1)+' · '+(hasGL?'WebGL':'Canvas 備援')+(paused?' · 停止':'')+' · '+fmt;
 controls.querySelector('[data-action="pause"]').textContent=paused?'繼續':'暫停';
 controls.querySelector('[data-action="light"]').textContent=light?'關閉材質光':'開啟材質光';
}
function redraw(now){
 const dpr=Math.min(devicePixelRatio||1,1.8);
 if(hasGL){
   const w=Math.max(320,Math.min(1440,Math.round(root.clientWidth*dpr))),h=Math.round(w*684/1080);
   if(glcan.width!==w||glcan.height!==h){glcan.width=w;glcan.height=h;gl.viewport(0,0,w,h);}
   let u=seq.slice();while(u.length<8)u.push(0);
   gl.uniform2f(loc.uSize,w,h);gl.uniform4fv(loc.uA,u.slice(0,4));gl.uniform4fv(loc.uB,u.slice(4,8));gl.uniform1f(loc.uCount,seq.length);gl.uniform1f(loc.uTime,time);gl.uniform1f(loc.uLight,light?1:0);gl.uniform1f(loc.uMode,2);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   glcan.hidden=false;poster.hidden=true;cpucan.hidden=true;dirty=false;
 }else if(!busy&&(dirty||now-lastCPU>92)){
   lastCPU=now;dirty=false;let w=paused?420:224,h=Math.round(w*684/1080);
   if(worker){busy=true;worker.postMessage({w,h,seq:seq.slice(),light,time,gen});}
   else {let pixels=render(w,h,seq,light,time);cpucan.width=w;cpucan.height=h;ctx.putImageData(new ImageData(pixels,w,h),0,0);poster.hidden=true;cpucan.hidden=false;}
 }
}
function tick(now){
 if(!paused){
   time+=Math.min(.05,(now-frameTime)/1000);
   if(mode==='live'){
      if(now-lastSend>=200){from=seq.slice();target=target.slice(1).concat(Math.round((3+Math.random()*6)*10)/10);lastSend=now;count++;dirty=true;}
      let h=Math.min(1,(now-lastSend)/160);h=h*h*(3-2*h);seq=target.map((v,i)=>from[i]+(v-from[i])*h);total=seq.reduce((a,b)=>a+b,0);
   }else if(now-lastSend>=650&&count<8){let f=mode==='A'?A:B;count++;seq=f.slice(0,count);total=seq.reduce((a,b)=>a+b,0);lastSend=now;dirty=true;if(count===8)paused=true;}
 }
 frameTime=now;
 if(!paused||dirty){redraw(now);updateStatus()}
 requestAnimationFrame(tick);
}
function changed(){gen++;dirty=true;updateStatus()}
function select(m){mode=m;paused=false;lastSend=performance.now();if(m==='live'){seq=A.slice();from=seq.slice();target=seq.slice();count=8;total=50;}else{count=1;seq=(m==='A'?A:B).slice(0,1);total=seq[0];}changed();}
controls.addEventListener('click',e=>{let a=e.target.closest('button')?.dataset.action;if(a==='pause'){paused=!paused;lastSend=performance.now();changed();}else if(a==='light'){light=!light;changed();}else if(a==='A'||a==='B'||a==='live')select(a);});
glcan.addEventListener('webglcontextlost',e=>{e.preventDefault();hasGL=false;changed();});
addEventListener('resize',()=>{dirty=true;});
updateStatus();requestAnimationFrame(tick);
})();
