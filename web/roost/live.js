(function(){
 const R=Roost,W=R.W,H=R.H,q=id=>document.getElementById(id);
 const props={query:new URLSearchParams(location.search),reduce:matchMedia('(prefers-reduced-motion: reduce)')};
 const canvas=q('surface'), glCanvas=q('optical'), art=q('roost');
 let front=make(), back=make(), arrivals=make();
 const cx=canvas.getContext('2d'), ac=arrivals.getContext('2d');
 let gl=null, enable=!props.query.has('flat'), staticMode=props.query.has('still')||props.reduce.matches;
 let mode=staticMode?'A':'stream', paused=staticMode, n=0, elapsed=0,last=0,at=0, changed=0;
 let seq=R.A.slice(), mix=1,value=seq.at(-1),total=R.state(seq).total, renderAt=0;
 let random=238993; const started=performance.now();
 function make(){const x=document.createElement('canvas');x.width=W;x.height=H;return x;}
 function next(){random=(Math.imul(1664525,random)+1013904223)>>>0;return (24+random%101)/10;}
 function background(ctx){
   const g=ctx.createRadialGradient(W*.57,H*.50,12,W*.56,H*.5,W*.73);
   g.addColorStop(0,'#17202a');g.addColorStop(1,'#11151a');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 }
 function scene(target,data){
   const ctx=target.getContext('2d');background(ctx);ctx.lineCap='round';
   const delta=R.traces(19,data);let lastKey='',drawn=false;
   function flush(){if(drawn)ctx.stroke();ctx.beginPath();drawn=false;}
   ctx.beginPath();
   for(const [color,alpha,w,xy] of delta){
     const id=color+'-'+alpha+'-'+w;
     if(id!==lastKey){flush();ctx.strokeStyle='rgba('+R.colors[color].join(',')+','+alpha+')';ctx.lineWidth=w;lastKey=id;}
     ctx.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);drawn=true;
   }
   flush();
 }
 function optics(){
   try{
     const g=glCanvas.getContext('webgl',{alpha:false,antialias:false});
     if(!g)return null;
     function shader(k,code){
       const s=g.createShader(k);g.shaderSource(s,code);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(s));return s;
     }
     const v=shader(g.VERTEX_SHADER,'attribute vec2 pos;varying vec2 uv;void main(){uv=vec2((pos.x+1.)*.5,(1.-pos.y)*.5);gl_Position=vec4(pos,0.,1.);}');
     const f=shader(g.FRAGMENT_SHADER,q('roost-optics').textContent);
     const p=g.createProgram();g.attachShader(p,v);g.attachShader(p,f);g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))return null;g.useProgram(p);
     const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
     const l=g.getAttribLocation(p,'pos');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
     const uniform=n=>g.getUniformLocation(p,n);
     const clock=uniform('clock');g.uniform2f(uniform('px'),1/W,1/H);g.uniform1f(uniform('rev'),20);
     const tex=[g.createTexture(),g.createTexture()];
     for(let i=0;i<2;i++){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,tex[i]);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);}
     g.uniform1i(uniform('ink'),0);g.uniform1i(uniform('arrivals'),1);g.viewport(0,0,W,H);
     return {paint(t){ if(g.isContextLost())return;
       [canvas,arrivals].forEach((x,i)=>{g.activeTexture(g.TEXTURE0+i);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,x);});
       g.uniform1f(clock,t);g.drawArrays(g.TRIANGLE_STRIP,0,4);
     }};
   }catch(err){return null;}
 }
 function status(){
   art.dataset.sequence=mode;art.dataset.count=String(n);art.dataset.total=total.toFixed(1);
   art.dataset.paused=String(paused);art.dataset.renderer=enable&&gl?'glsl':'canvas';
   q('source-mode').textContent=mode==='stream'?'連續模擬':('重播 '+mode+' · '+n+'/8');
   q('value').textContent=value==null?'—':value.toFixed(1);q('sum').textContent=total.toFixed(1);
   q('pause').textContent=paused?'播放':'暫停';
   q('shade').textContent=gl?(enable?'關著色器':'開著色器'):'平面模式';
   q('shade').disabled=!gl;
   q('motion').setAttribute('aria-pressed',String(staticMode));
   q('mode-a').setAttribute('aria-pressed',String(mode==='A'));
   q('mode-b').setAttribute('aria-pressed',String(mode==='B'));
   q('mode-live').setAttribute('aria-pressed',String(mode==='stream'));
 }
 function frame(t){
   const shine=enable&&gl;
   cx.globalAlpha=1;cx.drawImage(back,0,0);if(mix<1){cx.globalAlpha=1-mix;cx.drawImage(front,0,0);cx.globalAlpha=1;}
   const motes=R.motes(seq,t,19);
   if(shine){ac.fillStyle='#000';ac.fillRect(0,0,W,H);} 
   const ctx=shine?ac:cx;ctx.lineWidth=shine?2:1.8;ctx.lineCap='round';
   for(const [x,y,u,v,a] of motes){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=shine?'rgb('+Math.round(a*255)+',0,0)':'rgba(226,176,115,'+(a*.47)+')';ctx.stroke();}
   if(shine)gl.paint(t);glCanvas.hidden=!shine;canvas.style.visibility=shine?'hidden':'visible';
 }
 function snap(next,instant=false){
   seq=next.slice();
   [front,back]=[back,front];scene(back,seq);
   mix=instant?1:0;changed=elapsed;
 }
 function select(which){
   mode=which;last=elapsed;at=elapsed;
   if(mode==='stream'){n=0;total=0;value=null; snap(R.A,true);}
   else {n=3;const part=(mode==='A'?R.A:R.B).slice(0,3);value=part[2];total=R.state(part).total;snap(part,true);}
   if(staticMode&&which!=='stream'){const final=mode==='A'?R.A:R.B;n=8;value=final.at(-1);total=R.state(final).total;snap(final,true);}
   paused=staticMode; frame(elapsed/1000);status();
 }
 function pause(){if(staticMode){staticMode=false;paused=false;}else paused=!paused;at=elapsed;status();frame(elapsed/1000);}
 gl=enable?optics():null;
 glCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;enable=false;frame(elapsed/1000);status();});
 q('mode-a').addEventListener('click',()=>select('A'));q('mode-b').addEventListener('click',()=>select('B'));q('mode-live').addEventListener('click',()=>select('stream'));q('replay').addEventListener('click',()=>select(mode));
 q('pause').addEventListener('click',pause);
 q('shade').addEventListener('click',()=>{if(!gl)return;enable=!enable;frame(elapsed/1000);status();});
 q('motion').addEventListener('click',()=>{staticMode=!staticMode;paused=staticMode;at=elapsed;mix=1;frame(elapsed/1000);status();});
 document.addEventListener('keydown',e=>{if((e.key===' '||e.code==='Space')&&!e.repeat&&!['BUTTON','INPUT','A','TEXTAREA','SELECT'].includes(e.target.tagName)){e.preventDefault();pause();}});
 scene(back,seq);scene(front,seq);
 if(mode==='A')n=8;else{value=null;total=0;}
 frame(0);status();q('roost-fallback').hidden=true;
 function tick(now){
   const dt=last?Math.min(now-last,60):0;last=now;
   if(!paused){
     elapsed+=dt;
     const step=mode==='stream'?200:900;
     if(elapsed-at>=step&&(mode==='stream'||n<8)){
       at=elapsed;n++;if(mode==='stream'&&n===1)art.dataset.firstMs=String(Math.round(performance.now()-started));
       if(mode==='stream'){value=next();total+=value;snap([...seq,value].slice(-8));}
       else {const sample=(mode==='A'?R.A:R.B).slice(0,n);value=sample.at(-1);total=R.state(sample).total;snap(sample);}
       status();
     }
     if(now-renderAt>=30){renderAt=now;const v=Math.min(1,(elapsed-changed)/175);mix=v*v*(3-2*v);frame(elapsed/1000);}
     if(mode!=='stream'&&n===8&&mix===1){paused=true;status();}
   }
   requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
})();
