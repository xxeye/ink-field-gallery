(()=>{
const A=[4.2,6.4,5.1,12.3,4.5,8.2,3.2,6.1],B=[4.2,6.4,5.1,3.2,8.2,4.5,12.3,6.1], W=540,H=342;
function step(q,i,v){
 const c=i%3;let s=q.slice();
 s[c]=.73*q[c]+(v-6)*.11+.31*Math.tanh(q[(c+2)%3]);
 s[(c+1)%3]+=.12*Math.tanh(s[c]);return s;
}
function state(seq){return seq.reduce((s,v,i)=>step(s,i,v),[0,0,0])}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function deposit(q,variant=0){
 const [a,b,c]=q, n=variant===3?2000:1200,m=variant===3?880:660;
 const width=variant===2?1.32:1.27, off=variant===2?.14:.18, tilt=variant===2?-.18:-.17, curve=variant===2?.40:.35, ripple=variant===2?.065:.09, ext=1.65;
 const fields=[new Float32Array(W*H),new Float32Array(W*H)];
 const sx=-.58+.35*b,sy=1.50+.21*c;
 function y(t){return .18+off+tilt*t+curve*t*t+ripple*Math.sin(5*t+a)+.035*Math.sin(7.4*t+.8*c)+.025*a*Math.exp(-(((t+.4)/.35)**2))+.060*Math.exp(-(((t-.36)/.23)**2))*(1+.6*c);}
 // Analytic reflection for the parametrized mirror in its own normalized coordinate system.
 for(let i=0;i<n;i++){
  const t=-1+2*i/(n-1),x=.5+width*t/2,yy=y(t),dx=width/2,dy=(y(t+.0001)-y(t-.0001))/.0002;
  const nn=Math.hypot(dx,dy),nx=-dy/nn,ny=dx/nn,ix=x-sx,iy=yy-sy,ii=Math.hypot(ix,iy),dot=(ix*nx+iy*ny)/ii,rx=(ix/ii-2*dot*nx),ry=(iy/ii-2*dot*ny);
  const field=fields[i<Math.floor(n*.44375)?0:1], xs=x*W-.5,ys=yy*H-.5,vx=rx*W,vy=ry*H;
  for(let j=0;j<m;j++){
   let l=.012+(ext-.012)*j/(m-1),px=xs+vx*l,py=ys+vy*l;
   if(px<0||py<0||px>=W-1||py>=H-1)continue;
   let k=Math.floor(px),z=Math.floor(py),fx=px-k,fy=py-z,p=z*W+k;
   // bilinear coverage, scaled by the original ray/path density, no frame autoexposure
   field[p]+=(1-fx)*(1-fy);field[p+1]+=fx*(1-fy);field[p+W]+=(1-fx)*fy;field[p+W+1]+=fx*fy;
  }
 }
 let d=new Uint8Array(W*H*4);
 const factor=1600*934/(n*m)/4;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const p=y*W+x,v=p*4;
   for(let k=0;k<2;k++){
     let f=fields[k],up=f[y?p-W:p],down=f[y<H-1?p+W:p],left=f[x?p-1:p],right=f[x<W-1?p+1:p];
     const z=(f[p]*4+up+down+left+right)/8*factor;
     d[v+k]=Math.round(clamp(z/8)*255);
   }d[v+3]=255;
 }
 return d;
}
const xs=[0,.08,.18,.35,.72,1.2,2.3,4.5],ys=[0,.01,.055,.13,.35,.61,.82,.975];
function lerp(x,ax,ay){for(let i=1;i<ax.length;i++)if(x<=ax[i])return ay[i-1]+(ay[i]-ay[i-1])*(x-ax[i-1])/(ax[i]-ax[i-1]);return ay.at(-1)}
function tone(a,b,variant=0){
 let z=a+b,ink=lerp(z,xs,ys),over=lerp(Math.min(a,b),[0,.12,.35,.7,1.5,3,5],[0,0,.06,.20,.50,.85,1]);
 let paper=[240,236,223],dark=[23,35,43],red=[135,48,31];
 if(variant===1){dark=[23,40,65];red=[151,49,40];}
 return paper.map((p,i)=>(p*(1-ink)+dark[i]*ink)*(1-over)+red[i]*over);
}

(()=>{
'use strict';
const host=document.querySelector('[data-ray-player]');if(!host)return;
const canvas=host.querySelector('[data-gl]'),flat=host.querySelector('[data-flat]'),poster=host.querySelector('img'),bar=document.querySelector('[data-ray-controls]'),status=bar.querySelector('[data-status]'),pb=bar.querySelector('[data-pause]'),lb=bar.querySelector('[data-light]');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,params=new URLSearchParams(location.search);
let mode='live',paused=reduced||params.has('still'),light=true,backend='靜圖',gl=null,ctx=null,program=null,loc={},textures=[],old=null,fresh=null,oldImage=null,newImage=null,q=state(A),count=0,total=0,seed=20261222,seq=A,last=performance.now(),time=0,change=0,next=.2,period=.2;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function setupGL(){
 if(params.has('canvas'))return false;
 try{
  let g=canvas.getContext('webgl',{alpha:false,antialias:false});if(!g)return false;
  const sh=(type,s)=>{let p=g.createShader(type);g.shaderSource(p,host.querySelector(s).textContent.trim());g.compileShader(p);if(!g.getShaderParameter(p,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(p));return p;};
  let p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,'[data-vs]'));g.attachShader(p,sh(g.FRAGMENT_SHADER,'[data-fs]'));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
  let b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);let a=g.getAttribLocation(p,'point');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
  for(let k of ['uSize','uOld','uNew','uMix','uTime','uLight','uVariant'])loc[k]=g.getUniformLocation(p,k);
  textures=[g.createTexture(),g.createTexture()];textures.forEach((t,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(loc[i?'uNew':'uOld'],i);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);});
  gl=g;program=p;backend='WebGL';canvas.hidden=false;flat.hidden=true;poster.hidden=true;return true;
 }catch(e){console.warn('WebGL unavailable',e);return false;}
}
let fOld=document.createElement('canvas'),fNew=document.createElement('canvas');fOld.width=fNew.width=W;fOld.height=fNew.height=H;
const fo=fOld.getContext('2d'),fn=fNew.getContext('2d');
// Precalculate the same monotone tone lookup for both packed channels.
const lut=new Uint8ClampedArray(256*256*3);
for(let i=0;i<256;i++)for(let j=0;j<256;j++){let z=tone(i*8/255,j*8/255);lut.set(z,(i*256+j)*3);}
function raster(buf,context){let img=context.createImageData(W,H),d=img.data;for(let i=0;i<d.length;i+=4){const k=(buf[i]*256+buf[i+1])*3;d[i]=lut[k];d[i+1]=lut[k+1];d[i+2]=lut[k+2];d[i+3]=255;}context.putImageData(img,0,0);}
function setupFlat(){
 gl=null;try{ctx=flat.getContext('2d');if(!ctx||!fo||!fn)throw Error('Canvas unavailable');backend='Canvas 無光備援';canvas.hidden=true;flat.hidden=false;poster.hidden=true;}
 catch(e){ctx=null;backend='靜圖';canvas.hidden=true;flat.hidden=true;poster.hidden=false;}
}
function upload(){
 if(gl){for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,i?fresh:old);}}
 if(ctx){raster(old,fo);raster(fresh,fn);}
}
function updateStatus(){
 status.textContent=(mode==='live'?'持續模擬 · 5 Hz · 已收 '+count+' 筆':('固定 '+mode+' · '+count+'/8'))+' · '+(mode==='live'?'新收合成量 ':'合成量 ')+total.toFixed(1)+' · '+backend+(paused?' · 已暫停':'');
 pb.textContent=paused?'繼續':'暫停';pb.setAttribute('aria-pressed',String(paused));lb.setAttribute('aria-pressed',String(light));lb.disabled=backend!=='WebGL';bar.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
}
function draw(){
 const u=smooth((time-change)/Math.min(.18,period));
 if(gl)try{
   let w=Math.min(1080,Math.max(390,Math.round(host.clientWidth*Math.min(devicePixelRatio||1,1.5)))),h=Math.round(w*684/1080);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   gl.viewport(0,0,w,h);gl.useProgram(program);gl.uniform2f(loc.uSize,w,h);gl.uniform1f(loc.uMix,u);gl.uniform1f(loc.uTime,time);gl.uniform1f(loc.uLight,light?1:0);gl.uniform1f(loc.uVariant,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }catch(e){setupFlat();upload();updateStatus();}
 if(ctx){ctx.globalAlpha=1;ctx.drawImage(fOld,0,0,flat.width,flat.height);ctx.globalAlpha=u;ctx.drawImage(fNew,0,0,flat.width,flat.height);ctx.globalAlpha=1;}
}
function select(m,initial=false){
 mode=m;time=0;change=-1;count=0;total=0;period=m==='live'?.2:.65;next=period;seq=m==='B'?B:A;
 q=m==='live'?state(A):[0,0,0];
 if(!initial)paused=reduced;
 if(reduced&&m!=='live'){q=state(seq);count=8;total=50;}
 old=fresh=deposit(q,3);upload();updateStatus();draw();
}
function advance(){
 if(mode!=='live'&&count>=8)return;
 let v;
 if(mode==='live'){seed=(Math.imul(seed,1664525)+1013904223)>>>0;v=Math.round((3.5+7.5*seed/4294967296)*10)/10;}
 else v=seq[count];
 q=step(q,count,v);
 if(mode==='live')q=q.map(x=>1.65*Math.tanh(x/1.65)); // continuous bounded memory, no periodic reset
 count++;total=Math.round((total+v)*10)/10;
 old=fresh;fresh=deposit(q,3);change=time;upload();updateStatus();
}
function frame(now){
 let dt=Math.min(.15,Math.max(0,(now-last)/1000));last=now;
 if(!paused){time+=dt;if(time>=next&&(mode==='live'||count<8)){advance();next=time+period;}draw();}
 requestAnimationFrame(frame);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setupFlat();upload();updateStatus();draw();});
window.addEventListener('resize',draw);
bar.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.mode)select(b.dataset.mode);else if(b.hasAttribute('data-pause')){paused=!paused;updateStatus();draw();}else if(b.hasAttribute('data-light')){light=!light;updateStatus();draw();}});
if(!setupGL())setupFlat();select('live',true);requestAnimationFrame(frame);
})();

})();