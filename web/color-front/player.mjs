import {render,W,H,A,B} from './front.mjs';
const root=document.querySelector('.front-demo');
if(root) start(root);
function start(root){
 const el=root.querySelector('canvas'), notice=root.querySelector('[role=status]');
 const glCanvas=document.createElement('canvas');glCanvas.width=W;glCanvas.height=H;
 const ctx=el.getContext('2d'),im=ctx.createImageData(W,H);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, forceCanvas=new URL(location.href).searchParams.has('canvas');
 let paused=reduced,shade=true,mode='live',lastMode='A', step=3, values=A.slice(0,3),prev=performance.now();
 let from=render(values),to=from,gl=null,driver=null;
 function attr(){root.querySelector('button[data-do=pause]').setAttribute('aria-pressed',String(paused));root.querySelector('button[data-do=shade]').setAttribute('aria-pressed',String(shade));}
 function label(){const sum=values.reduce((a,b)=>a+b,0);const x=values.at(-1);notice.textContent=(mode==='live'?'即時模擬':mode+' 組固定')+' · '+step+' 筆 · 最新 '+x.toFixed(2)+' · 合計 '+sum.toFixed(2)+(paused?' · 已暫停':'')+(driver?' · WebGL':' · Canvas');notice.dataset.step=step;}
 function inputs(m){return m==='A'?A:B;}
 function set(m){mode=m; if(m!=='live')lastMode=m;step=3;values=(m==='live'?A:inputs(m)).slice(0,3);prev=performance.now();from=to=render(values);paused=reduced;attr();label();}
 for(const b of root.querySelectorAll('button[data-do]')) b.addEventListener('click',()=>{
  const c=b.dataset.do;if(c==='pause'){paused=!paused;prev=performance.now();}else if(c==='shade'){shade=!shade;} else set(c==='replay'?lastMode:c);
  attr(); label();draw(1,.02);
 });
 el.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();paused=!paused;prev=performance.now();attr();label();}});
 function upload(target,data,channels){
  const rgba=new Uint8Array(W*H*4);
  for(let j=0;j<W*H;j++){const a=j*4,b=j*channels;rgba[a]=data[b];rgba[a+1]=data[b+(channels===3?1:0)];rgba[a+2]=data[b+(channels===3?2:0)];rgba[a+3]=255;}
  gl.activeTexture(gl.TEXTURE0+target);gl.bindTexture(gl.TEXTURE_2D,driver.textures[target]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
 }
 function draw(m,t){
  if(driver&&shade){
   if(driver.target!==to||driver.last!==from){upload(0,to.rgb,3);upload(1,from.rgb,3);upload(2,to.edge,1);driver.target=to;driver.last=from;}
   gl.uniform1f(driver.ease,m);gl.uniform1f(driver.tick,t);gl.uniform1f(driver.shade,1);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);ctx.drawImage(glCanvas,0,0);return;
  }
  for(let i=0,j=0;i<im.data.length;i+=4,j+=3){im.data[i]=from.rgb[j]*(1-m)+to.rgb[j]*m;im.data[i+1]=from.rgb[j+1]*(1-m)+to.rgb[j+1]*m;im.data[i+2]=from.rgb[j+2]*(1-m)+to.rgb[j+2]*m;im.data[i+3]=255;}
  ctx.putImageData(im,0,0);
 }
 glCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();driver=null;label();});
 attr();label();draw(1,0);
 if(!forceCanvas)fetch('./front.frag').then(r=>{if(!r.ok)throw Error('shader unavailable');return r.text();}).then(src=>{
  gl=glCanvas.getContext('webgl',{antialias:false,preserveDrawingBuffer:true});if(!gl)return;
  const make=(t,s)=>{const a=gl.createShader(t);gl.shaderSource(a,s);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a;};
  const p=gl.createProgram();gl.attachShader(p,make(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));gl.attachShader(p,make(gl.FRAGMENT_SHADER,src));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);gl.viewport(0,0,W,H);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const p0=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(p0);gl.vertexAttribPointer(p0,2,gl.FLOAT,false,0,0);
  const textures=['plate','before','gates'].map((n,i)=>{const a=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,a);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(gl.getUniformLocation(p,n),i);return a;});
  driver={textures,ease:gl.getUniformLocation(p,'ease'),tick:gl.getUniformLocation(p,'tick'),shade:gl.getUniformLocation(p,'shade')};label();
 }).catch(()=>{driver=null;label();});
 function tick(now){
  if(!paused){
   let dt=now-prev;
   if(dt>=200 && (mode==='live'||step<8)){
    if(mode==='live'&&values.length===8){values=values.slice(-3);step=3;}
    if(mode==='live')values.push(Math.round((2+8*Math.random())*100)/100);
    else values.push(inputs(mode)[step]);
    step++;from=to;to=render(values);prev=now;dt=0;label();
   }
   const q=Math.max(0,Math.min(1,dt/188)),f=q*q*(3-2*q);draw(f,Math.min(.2,dt/1000));
  }
  requestAnimationFrame(tick);
 }requestAnimationFrame(tick);
}

