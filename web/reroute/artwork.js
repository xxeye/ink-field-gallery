const FRAG="precision highp float;\nuniform sampler2D bed;\nuniform float clock;\nuniform int edition;\nvoid main(){\n vec2 uv=vec2(gl_FragCoord.x/720.,1.-gl_FragCoord.y/518.);\n vec3 m=texture2D(bed,uv).rgb;\n vec2 px=vec2(1./720.,1./518.);\n float shadow=texture2D(bed,uv-vec2(2.9,3.7)*px).b;\n float stepPhase=fract(clock*.17-m.r*1.37);\n float pulse=(1.-smoothstep(.018,.104,stepPhase))*smoothstep(.0,.021,stepPhase);\n float wake=(1.-smoothstep(.075,.36,stepPhase))*smoothstep(.01,.065,stepPhase);\n vec3 ground=vec3(.105,.127,.119);\n vec3 mineral=vec3(.78,.76,.64);\n vec3 gold=vec3(.85,.77,.56);\n vec3 shade=vec3(.39,.45,.41);\n if(edition>=15)ground=mix(ground,vec3(.026,.039,.032),shadow*.9);\n float tone=.51+.23*m.g+pulse*.24;\n if(edition==14)tone=.50+.42*pulse+.11*m.g;\n if(edition==16)tone=.47+.26*m.g+.24*wake+.12*pulse;\n if(edition==17)tone=.58+.19*m.g+.13*pulse+.17*wake;\n vec3 ink=mix(shade,edition==15?mineral:gold,clamp(tone,0.,1.));\n if(edition==17)ink=mix(ink,mineral,.35+clamp(pulse,0.,1.)*.3);\n float matte=min(1.,m.b*(edition==17?1.17:1.06));\n gl_FragColor=vec4(mix(ground,ink,matte),1.);\n}\n";
const A=[6,4,3,11,7,2,9,8], B=[6,4,3,2,7,11,9,8];
const W=720,H=518,SX=W/960,SY=H/690;
const G=Array.from({length:54},(_,i)=>[100+88*(i%9)+(Math.floor(i/9)%2)*8,175+79*Math.floor(i/9)]);
const Q=[[134,352],[164,462],[219,520],[332,263],[478,230],[600,476],[731,322],[819,397]];
const near=([x,y])=>G.reduce((a,[u,v],i)=>Math.hypot(u-x,v-y)<Math.hypot(G[a][0]-x,G[a][1]-y)?i:a,0), O=near([126,390]);
const N=G.map((_,u)=>{const i=u%9,j=Math.floor(u/9);return [[i-1,j],[i+1,j],[i,j-1],[i,j+1],[i+1,j-1],[i-1,j+1]].filter(([a,b])=>a>=0&&a<9&&b>=0&&b<6).map(([a,b])=>b*9+a)});
const P=G.map(([x,y])=>[x+26*Math.sin((y-144)/285*Math.PI)*Math.sin((x+182)/289),y-46*Math.sin((x-55)/865*Math.PI)+.13*(x-474)]);
const key=(i,j)=>Math.min(i,j)*54+Math.max(i,j), edge=k=>[Math.floor(k/54),k%54], dist=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
function route(values){
 const E=new Map();
 values.forEach((z,i)=>{
  const end=near(Q[i]);const dd=G.map(()=>Infinity),pp=[],done=new Set();dd[O]=0;
  for(let r=0;r<G.length;r++){
    let u=-1;for(let h=0;h<G.length;h++)if(!done.has(h)&&(u<0||dd[h]<dd[u]))u=h;
    if(u===end||!Number.isFinite(dd[u]))break;done.add(u);
    for(const n of N[u]){
      const [x,y]=G[u].map((v,j)=>(v+G[n][j])/2);
      const penalty=1+(6+.3*z)*Math.exp(-2.5*(((x-476)/157)**2+((y-399)/97)**2));
      const w=dd[u]+penalty*dist(G[u],G[n])/(1+(E.get(key(u,n))||0)*(.12+.23*Math.min(z,11)/11));
      if(w<dd[n]){dd[n]=w;pp[n]=u}
    }
  }
  for(let n=end;n!==O;){const u=pp[n];if(u===undefined)break;const k=key(u,n);E.set(k,(E.get(k)||0)+z*.74);n=u}
 });
 return E;
}
function geometry(E){
 const links=G.map(()=>[]);
 for(const k of E.keys()){const [i,j]=edge(k);links[i].push(j);links[j].push(i)}
 const dis=G.map(()=>Infinity),seen=new Set();dis[O]=0;
 for(let l=0;l<G.length;l++){let u=-1;for(let h=0;h<G.length;h++)if(!seen.has(h)&&(u<0||dis[h]<dis[u]))u=h;if(!Number.isFinite(dis[u]))break;seen.add(u);for(const v of links[u])dis[v]=Math.min(dis[v],dis[u]+dist(P[u],P[v]))}
 const between=(i,j,t)=>P[i].map((x,k)=>x+(P[j][k]-x)*t);
 const arcs=[];
 for(const [k,w] of E){
  const [i,j]=edge(k),start=between(i,j,.5);
  for(const [a,b] of [[i,j],[j,i]]){
   const other=links[a].length===2?links[a].find(n=>n!==b):-1;
   const control=other<0?between(a,b,.20):P[a];
   const end=other<0?P[a]:between(a,other,.5);
   const radius=links[a].length===1?.55:Math.max(...links[a].map(n=>Math.sqrt(E.get(key(a,n)))*2.5));
   const segs=[];
   for(let f=0;f<=(w>6?6:2);f++){
    const strands=w>6?6:2,cross=-.96+1.92*f/strands,ps=[];
    for(let k=0;k<=16;k++){
     const t=k/16,u=1-t;
     const [x,y]=start.map((p,m)=>u*u*p+2*u*t*control[m]+t*t*end[m]);
     const [dx,dy]=start.map((p,m)=>u*(control[m]-p)+t*(end[m]-control[m]));
     const norm=Math.hypot(dx,dy)||1,ofs=((1-t)*Math.sqrt(w)*2.35+t*radius)*cross;
     const endD=other<0?dis[a]:(dis[a]+dis[other])/2;
     ps.push([(x-dy/norm*ofs)*SX,(y+dx/norm*ofs)*SY,Math.min(1,((dis[a]+dis[b])/2*u+endD*t)/980)]);
    }segs.push(ps);
   }
   arcs.push({segs,w});
  }
 }
 return arcs.sort((a,b)=>a.w-b.w);
}
if(typeof module!=="undefined")module.exports={route,geometry,A,B,O};
if(typeof document!=="undefined")start();
function start(){
 const $=s=>document.querySelector(s), flat=$('#flat'),gp=$('#gpu'),ctx=flat.getContext('2d'),tcan=document.createElement('canvas');tcan.width=720;tcan.height=518;
 const tx=tcan.getContext('2d'),rf=matchMedia('(prefers-reduced-motion: reduce)');
 const bg=$('#plate'),log=$('#reading'),modeLine=$('#modeLabel'),pause=$('#pause'),shade=$('#shade');
 let mode='A', paused=rf.matches, useShader=!(new URLSearchParams(location.search)).has('flat'), gl=null,frame=null,arc=[],oldArc=[],change=0,stamp=0,clock=0,tick=0,last=0,values=[],target=0,shown=0,seed=12341,loops=0;
 function mount(){
  if(!useShader)return;
  try{
   gl=gp.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return;
   const compile=(kind,src)=>{const h=gl.createShader(kind);gl.shaderSource(h,src);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));return h};
   const pr=gl.createProgram();gl.attachShader(pr,compile(gl.VERTEX_SHADER,'attribute vec2 point;void main(){gl_Position=vec4(point,0.,1.);}'));gl.attachShader(pr,compile(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
   const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   const ap=gl.getAttribLocation(pr,'point');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
   gl.uniform1i(gl.getUniformLocation(pr,'bed'),0);gl.uniform1i(gl.getUniformLocation(pr,'edition'),17);const c=gl.getUniformLocation(pr,'clock');gl.viewport(0,0,W,H);
   frame=t=>{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tcan);gl.uniform1f(c,t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  } catch(e){gl=null;frame=null;}
 }
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function add(z,time){
  values.push(z);target=values.reduce((s,a)=>s+a,0);
  oldArc=arc;arc=geometry(route(values));change=time;last=z;
 }
 function replay(m,force=false){
  mode=m;tick=0;clock=0;shown=0;target=0;last=0;seed=12341;loops=0;values=[];oldArc=[];arc=[];change=0;
  if(rf.matches&&!force)paused=true;
  if(paused){if(m!=='stream'){for(const z of (m==='A'?A:B))add(z,0);oldArc=[];shown=target;}else add(6.24,0);}
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m));
 }
 function stroke(canvas,seq,f,texture){
  const fade=Math.max(0,Math.min(1,f));if(fade<=0)return;
  canvas.globalAlpha=1;canvas.lineCap='round';
  for(const {segs,w} of seq) for(let k=0;k<segs.length;k++){
    const points=segs[k];canvas.lineWidth=k===Math.floor(segs.length/2)?2.05:1.08;
    if(texture){
     for(let j=1;j<points.length;j++){const a=points[j-1],b=points[j];const r=Math.round((a[2]+b[2])*127.5),g=Math.min(255,Math.round(w*9)),blue=Math.round((k%2?188:248)*fade);
      canvas.strokeStyle='rgb('+r+','+g+','+blue+')';canvas.beginPath();canvas.moveTo(a[0],a[1]);canvas.lineTo(b[0],b[1]);canvas.stroke();
     }
    }else{
     canvas.globalAlpha=fade*(k%2?.71:.92);canvas.strokeStyle=k%2?'#818c78':'#c8bda2';canvas.beginPath();canvas.moveTo(points[0][0],points[0][1]);for(const [x,y] of points.slice(1))canvas.lineTo(x,y);canvas.stroke();
    }
  }
  canvas.globalAlpha=1;
 }
 function status(){
  const active=!!(frame&&useShader);
  gp.hidden=!active;flat.hidden=active;bg.dataset.renderer=active?'shader':'flat';
  modeLine.textContent=active?'沿路著色':'平面退路';
  shade.setAttribute('aria-pressed',String(active));
  pause.textContent=paused?'播放':'暫停';pause.setAttribute('aria-pressed',String(paused));
 }
 function toggle(){if(!paused){paused=true}else{paused=false;if(mode!=='stream'&&values.length===8)replay(mode,true)}status();}
 mount();replay('A');status();$('#static').hidden=true;
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{replay(b.dataset.mode);status()};
 pause.onclick=toggle;$('#replay').onclick=()=>{replay(mode);status()};
 shade.onclick=()=>{useShader=!useShader;if(!frame&&useShader)mount();status()};
 gp.addEventListener('webglcontextlost',ev=>{ev.preventDefault();frame=null;useShader=false;status();});
 rf.addEventListener?.('change',e=>{if(e.matches)paused=true;status()});
 document.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle();}});
 let shownLabel='';
 function paint(ts){
  const dt=stamp?Math.min((ts-stamp)/1000,.12):0;stamp=ts;
  if(!paused){clock+=dt;tick+=dt;const every=mode==='stream'?.2:.74;
   if(tick>=every){tick-=every;
    if(mode==='stream'){if(values.length===8){values=[];loops++}
     const z=Number((2.12+rnd()*8.79).toFixed(2));add(z,clock);
    }else{const seq=mode==='A'?A:B;if(values.length<8)add(seq[values.length],clock);}
   }
   shown+=(target-shown)*Math.min(1,dt*11);if(Math.abs(shown-target)<.02)shown=target;
  }
  const f=paused?1:Math.min(1,(clock-change)*9);
  if(useShader&&frame){tx.fillStyle='#000';tx.fillRect(0,0,W,H);stroke(tx,oldArc,1-f,true);stroke(tx,arc,f,true);frame(clock);}
  else{ctx.fillStyle='#1b201e';ctx.fillRect(0,0,W,H);stroke(ctx,oldArc,1-f,false);stroke(ctx,arc,f,false)}
  const label=(mode==='stream'?'連續模擬':'樣本 '+mode)+' · '+values.length+' / 8　最近 '+last.toFixed(2)+'　加總 '+shown.toFixed(2);
  if(label!==shownLabel){log.textContent=label;shownLabel=label;}
  requestAnimationFrame(paint);
 }
 requestAnimationFrame(paint);
}
