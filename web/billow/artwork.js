const FRAG="precision highp float;\nuniform vec2 resolution;\nuniform vec4 events[8]; // xy center in drawing units, z amount, w presence\nuniform float clock;\nuniform int edition;\nfloat hash(vec2 p){\n  vec3 p3=fract(vec3(p.xyx)*.1031);\n  p3+=dot(p3,p3.yzx+33.33);\n  return fract((p3.x+p3.y)*p3.z);\n}\nfloat dust(vec2 p){\n vec2 a=floor(p), f=fract(p);f=f*f*(3.-2.*f);\n return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);\n}\nfloat plume(vec2 p) {\n return .56*dust(p)+.26*dust(p*2.04+15.)+.11*dust(p*4.18-27.)+.07*dust(p*9.1+37.);\n}\nvec2 relax(vec2 p){\n for(int j=0;j<8;j++){\n   vec4 e=events[7-j];vec2 d=p-e.xy;\n   float z=e.z;\n   float r=24.+z*4.3;\n   float ratio=dot(d,d)/(r*r);\n   float mask=1.-smoothstep(2.3,7.5,ratio);\n   float w=e.w*mask*exp(-ratio*.62);\n   float tv=1.+.095*sin(clock*.97+float(j)*1.43);\n   float a=-(z-1.)*.315*w*tv;\n   p=e.xy+mat2(cos(a),sin(a),-sin(a),cos(a))*d;\n }\n return p;\n}\nvoid main(){\n  vec2 px=vec2(gl_FragCoord.x/resolution.x*960.,(1.-gl_FragCoord.y/resolution.y)*620.);\n  vec2 orig=vec2(px.x,300.+(px.y-298.+.117*(px.x-480.))/1.52);\n  vec2 p=relax(orig);\n  vec2 f=p;\n  float signY=(2.*smoothstep(-45.,45.,f.y-300.)-1.);\n  f.x+=sin(f.y*.026+clock*.44)*4.7+clock*(signY-.22)*3.2;\n  float nose=plume(f*vec2(.010,.033));\n  float gravel=dust(f*vec2(.073,.32));\n  float sheetY=f.y-306. + (nose-.5)*(edition==11?6.:14.);\n  float h=f.y-305.;\n  float above=1.-smoothstep(-4.4,3.7,sheetY);\n  float rim=exp(-abs(sheetY)/5.2);\n  float cone=exp(-abs(sheetY)/71.);\n  vec3 cold=vec3(.12,.185,.229);\n  vec3 dark=vec3(.08,.10,.13);\n  vec3 warm=vec3(.40,.344,.25);\n  float grain=(hash(px+17.)-.5)*.05;\n  float flow=sin(f.y*.94+(plume(f*vec2(.013,.004))-.5)*6.);\n  float thread=smoothstep(.50,.97,flow)*(.5+.5*gravel);\n  vec3 c;\n  if(edition==11){\n    c=mix(warm,cold,above)+vec3(.30,.28,.24)*rim*.6+vec3(.155,.153,.135)*cone*thread;\n  } else if(edition==12) {\n    float cool=plume(f*vec2(.017,.056));\n    c=mix(mix(dark,warm,smoothstep(.25,.69,nose)*.84),mix(dark,cold, .33+.67*cool),above);\n    c+=vec3(.31,.34,.38)*rim*.48+vec3(.20,.17,.12)*cone*thread;\n  } else {\n    float fog=smoothstep(.26,.71,nose+(edition==14?.13:.06)*cone);\n    vec3 sepia=vec3(.48,.34,.22),blue=vec3(.21,.30,.34);\n    float cloudy=.17+.83*exp(-abs(h)/86.);\n    float warmPatch=(.44+.56*dust(vec2(f.x*.011,15.2)))*\n      smoothstep(12.,34.,abs(h))*(1.-smoothstep(66.,183.,abs(h)));\n    c=mix(dark,mix(sepia,blue,above),clamp(fog*cloudy*(.55+warmPatch),0.,1.));\n    c+=vec3(.36,.307,.25)*thread*cone*(edition==14?.44:.65);\n    if(edition==13) c+=vec3(.34,.30,.23)*rim*.37;\n    if(edition==14){\n      float peel=exp(-abs(sheetY+15.+(gravel-.5)*8.)/7.);\n      float broken=smoothstep(.39,.70,dust(f*vec2(.035,.05)));\n      c+=vec3(.46,.39,.27)*(.20*rim+.33*peel*broken);\n      c*=.93+.18*dust(px*.006+6.);\n    }\n  }\n  if(edition==15){\n    float cleft = smoothstep(.27,.72,plume(f*vec2(.008,.076)));\n    float slab = exp(-abs(h+18.)/105.);\n    c=mix(c,vec3(.43,.35,.25)*( .28+.72*cleft),.63*(1.-above)*slab);\n    c*=.77+.23*(1.-smoothstep(.12,1.,abs(px.x-420.)/580.));\n  }\n  if(edition==16){\n    float undertow=(.30+.7*plume(f*vec2(.009,.066)))*exp(-abs(h-20.)/128.);\n    float ash=.32+.68*plume(f*vec2(.003,.021)+11.);\n    c+=vec3(.25,.116,.042)*(1.-above)*undertow;\n    c=mix(c,vec3(.24,.33,.37)*ash*(.43+.57*thread),above*exp(-abs(h+43.)/94.)*.30);\n    c+=vec3(.125,.095,.066)*rim*(.23+.77*smoothstep(.24,.67,plume(f*.026)));\n  }\n  float off=length((px-vec2(482.,310.))*vec2(.00087,.00122));\n  c*=1.-smoothstep(.25,.80,off)*.24;\n  gl_FragColor=vec4(c+grain,1.);\n}\n";
const A=[4,7,3,11,8,2,9,6],B=[4,7,3,2,8,11,9,6];
const X=[113,216,318,429,541,653,753,850],Y=[335,324,304,295,277,274,258,248];
const W=768,H=496;
const field=(values,opacity=values.map(()=>1))=>Array.from({length:8},(_,i)=>[X[i],Y[i],values[i]??1,opacity[i]??0]);
function spiral(x,y,t,ev){
 for(let j=0;j<8;j++){
  const [u,c,z,on]=ev[j];if(on<.001)continue;
  const dx=x-u,dy=y-c,r=24+z*4.3,rr=(dx*dx+dy*dy)/(r*r);
  if(rr>7.5)continue;
  const a=(z-1)*.315*on*Math.exp(-rr*.62)*(1+.095*Math.sin(t*.97+(7-j)*1.43));
  const h=Math.cos(a),k=Math.sin(a);x=u+dx*h-dy*k;y=c+dx*k+dy*h;
 }
 return [x*(W/960),(298+(y-300)*1.52-.117*(x-480))*(H/620)];
}
if(typeof module!=='undefined')module.exports={A,B,field,spiral};else begin();
function begin(){
 const $=s=>document.querySelector(s),glCan=$('#gpu'),flat=$('#flat'),ctx=flat.getContext('2d'),poster=$('#poster'),status=$('#display'),led=$('#values'),pause=$('#pause'),shade=$('#shade');
 let reduced=matchMedia('(prefers-reduced-motion: reduce)'),paused=reduced.matches,kind='stream',clock=0,stamp=0,time=0,drawAt=-1,idx=0,n=0,last=A[7],seed=4911;
 let target=A.slice(),shown=A.slice(),goal=A.map(()=>1),active=goal.slice(),shadeOn=!(new URLSearchParams(location.search)).has('flat');
 let gl=null,p=null,ul={};
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function init(){
  try{
   gl=glCan.getContext('webgl',{alpha:false,antialias:false});if(!gl)return;
   const shader=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
   p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,'attribute vec2 point;void main(){gl_Position=vec4(point,0.,1.);}'));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   gl.useProgram(p);const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   const k=gl.getAttribLocation(p,'point');gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,2,gl.FLOAT,false,0,0);
   gl.viewport(0,0,W,H);for(const id of ['events[0]','resolution','clock','edition'])ul[id]=gl.getUniformLocation(p,id);
   gl.uniform2f(ul.resolution,W,H);gl.uniform1i(ul.edition,16);
  }catch(e){gl=null;p=null}
 }
 function fallback(t,ev){
   const rows=[];
   for(let y=64;y<=533;y+=7){const arr=[];for(let x=-24;x<=984;x+=8)arr.push(spiral(x,y,t,ev));rows.push(arr)}
   let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#172632');g.addColorStop(1,'#314350');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
   const fill=(row,end,grad)=>{
     ctx.beginPath();ctx.moveTo(row[0][0],row[0][1]);for(const [x,y] of row.slice(1))ctx.lineTo(x,y);ctx.lineTo(row.at(-1)[0],end);ctx.lineTo(row[0][0],end);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
   };
   g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#4d392c');g.addColorStop(.64,'#865936');g.addColorStop(1,'#1e2529');fill(rows[34],H+80,g);
   for(let i=0;i<rows.length;i++){
     const row=rows[i],a=Math.max(.035,.68-Math.abs(i-34)*.019);ctx.strokeStyle=i<34?'rgba(145,184,201,'+a+')':'rgba(224,161,102,'+a+')';ctx.lineWidth=i===34?1.5:.84;
     ctx.beginPath();ctx.moveTo(row[0][0],row[0][1]);for(const [x,y] of row.slice(1))ctx.lineTo(x,y);ctx.stroke();
   }
 }
 const gpu=()=>!!(gl&&p&&shadeOn);
 function ui(){
  glCan.hidden=!gpu();flat.hidden=gpu();poster.hidden=true;
  status.textContent=gpu()?'著色器':'平面模式';
  $('#art').dataset.engine=gpu()?'shader':'flat';
  shade.disabled=!p;shade.setAttribute('aria-pressed',String(gpu()));
  pause.textContent=paused?'播放':'暫停';pause.setAttribute('aria-pressed',String(paused));
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===kind)));
 }
 function change(mode){
  kind=mode;clock=0;time=0;idx=0;n=0;
  if(mode==='stream'){target=A.slice();shown=target.slice();goal=A.map(()=>1);active=goal.slice();last=target[7];}
  else {
    const seq=mode==='A'?A:B;reread(seq,paused);
  }
  drawAt=-1;ui();
 }
 function reread(seq,full){idx=full?8:0;n=idx;target=full?seq.slice():A.map(()=>1);shown=target.slice();goal=A.map(()=>full?1:0);active=goal.slice();last=full?seq[7]:0}
 $('#replay').onclick=()=>{if(kind!=='stream'&&paused&&!reduced.matches)paused=false;change(kind)};
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>change(b.dataset.mode);
 pause.onclick=()=>{paused=!paused;drawAt=-1;ui();};
 shade.onclick=()=>{shadeOn=!shadeOn;drawAt=-1;ui()};
 reduced.addEventListener?.('change',e=>{if(e.matches)paused=true;drawAt=-1;ui();});
 glCan.addEventListener('webglcontextlost',ev=>{ev.preventDefault();gl=null;p=null;drawAt=-1;ui();});
 if(shadeOn)init();ui();
 let label='';
 function paint(ts){
  const dt=stamp?Math.min(.09,(ts-stamp)/1000):0;stamp=ts;
  if(!paused){
   time+=dt;clock+=dt;const every=kind==='stream'?.2:.76;
   if(time>=every){time-=every;
     if(kind==='stream'){
       const k=idx%8;last=+(2.05+8.6*rng()).toFixed(2);target[k]=last;idx++;n++;
     }else if(idx<8){last=(kind==='A'?A:B)[idx];target[idx]=last;goal[idx]=1;idx++;n=idx}
   }
   for(let i=0;i<8;i++){let m=Math.min(1,dt*8);shown[i]+=(target[i]-shown[i])*m;if(Math.abs(target[i]-shown[i])<.008)shown[i]=target[i];active[i]+=(goal[i]-active[i])*m;if(Math.abs(goal[i]-active[i])<.008)active[i]=goal[i]}
  }
  if(drawAt<0||(!paused&&ts-drawAt>25)){
   const v=field(shown,active);
   if(gpu()){gl.uniform4fv(ul['events[0]'],new Float32Array(v.flat()));gl.uniform1f(ul.clock,clock);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
   else fallback(clock,v);
   drawAt=ts;
  }
  const total=target.reduce((z,x,i)=>z+x*goal[i],0);
  const l=(kind==='stream'?'連續模擬 · 更新 '+n:'樣本 '+kind+' · '+n+' / 8')+'　最近 '+last.toFixed(2)+'　'+(kind==='stream'?'八格合計 ':'合計 ')+total.toFixed(2);
  if(l!==label){led.textContent=l;label=l}
  requestAnimationFrame(paint);
 }
 requestAnimationFrame(paint);
}
