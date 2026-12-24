'use strict';
const F="precision highp float;\nvarying vec2 v;\nuniform vec4 state;\nuniform float stage, clock;\nfloat hash(vec2 k){return fract(sin(dot(k,vec2(127.1,311.7)))*43758.5453123);}\nvoid main(){\n vec2 xy=vec2(v.x,1.-v.y);\n float t=stage;\n float turn=state.x, wave=state.y, recent=state.z, previous=state.w;\n vec2 shift=vec2(.435,.49);\n vec2 p=(xy-shift)*vec2(.94,.76);\n float m=atan(p.y,p.x);\n float radius=length(p);\n float wavecut=.055*turn;\n float lo=p.y+.08*sin(8.*p.x-.55);\n vec2 rel=xy-vec2(.69,.56);\n float shear=t<10. ? .04 : .15;\n vec2 q=xy+vec2(shear*lo,.08*sin(p.x*8.2)+p.x*p.y*.21);\n if(t>=11.) q.y+=.09*sin(5.4*p.x)*(p.y>0. ? -1.:1.);\n if(t>=13.) q.x+=.07*p.y*sin(11.*p.x+3.*p.y);\n vec2 grid=q*vec2(83.,60.);\n vec2 id=floor(grid);\n float h=hash(id), j=hash(id+vec2(2.,63.)), k=hash(id+vec2(7.,-3.));\n vec2 cell=fract(grid)-vec2(.49,.50)-(vec2(h,j)-.5)*.28;\n float rim=.243+.013*sin(m*2.8-.6)+.008*sin(m*5.+.39);\n float spread=t<10. ? .063 : (.081+.047*max(0.,sin(m-.36)));\n float field=exp(-pow((radius-rim)/spread,2.));\n float bias=.6+.4*sin(.9+2.2*m);\n field*=.69+.3*bias;\n if(t>=11.){\n   float qx=(xy.x-.62);\n   float qy=(xy.y-.34+qx*.38);\n   float plume=exp(-pow(qy/(.025+.057*max(xy.x-.53,0.)),2.))*exp(-pow((xy.x-.70)/.23,2.));\n   field=max(field,plume*(t<13. ?.66:.60));\n }\n if(t>=12.){\n   // Large shared dark aperture. A stronger earlier pulse opens the lower exit;\n   // old and new pulses do not collapse to a sum.\n   float bend=(p.x-.05);\n   float cut=mix(.037,.355,turn);\n   float gorge=.40-wavecut+.4*pow(xy.x-.64,2.);\n   float axis=xy.y-(.55-wavecut*1.65+.30*(xy.x-.50)+.24*bend*bend);\n   float tongue=(1.-smoothstep(cut*.28,cut*.52,abs(axis)))*smoothstep(gorge,gorge+.24,xy.x);\n   field*=1.-.97*tongue;\n }\n if(t>=14.){\n   field*=.62+.38*smoothstep(-.21,-.01,p.y+p.x*.45);\n   float ledge=exp(-pow((xy.y-(.72-.34*(xy.x-.32)))/.028,2.))*exp(-pow((xy.x-.49)/.23,2.));\n   field=max(field,ledge*.48);\n }\n if(t>=15.) field*=1.-.63*smoothstep(.45,1.,xy.x)*smoothstep(.66,.89,xy.y);\n if(t>=16.){\n   float crescentGate=.57+.43*sin(m*1.1+.9);\n   field*=mix(.36,1.,smoothstep(.17,.77,crescentGate));\n   field=max(field,.31*exp(-pow((xy.y-.67+xy.x*.19)/.046,2.))*exp(-pow((xy.x-.77)/.20,2.))*(1.-turn));\n }\n float occult=rim-.055+.014*sin(4.*m+.1);\n float mask=smoothstep(occult-.004,occult+.004,radius);\n field*=mask;\n float phase=m+(.66*h- .33)+wave*.58+(t>=16. ?.63*sin(1.7*m):0.);\n float r=.24+.20*k+.11*wave*field;\n float on=step(h,min(.96,field*1.20));\n float s=.49+.24*j+.15*previous;\n vec2 off=vec2(cos(phase),sin(phase))*r*s;\n float d=length(cell)-r,e=length(cell-off)-r*(.99+.13*j);\n float crescent=(1.-smoothstep(-.055,.055,d))*smoothstep(-.063,.061,e);\n float facing=clamp(.73+.23*sin(m-1.5),0.,1.);\n vec3 ground=mix(vec3(.071,.082,.091),vec3(.119,.133,.149),exp(-dot(p,p)*7.));\n float veil=.044*mask+.033*exp(-pow((radius-rim+.079)/.021,2.));\n ground-=veil*vec3(.73,.80,.91)*(1.-smoothstep(.22,.39,radius));\n ground+=(hash(floor(xy*vec2(1001.,619.)))-.5)*.014;\n vec3 light=mix(vec3(.48,.63,.70),vec3(.99,.84,.54),clamp(.56+.38*sin(1.6*m-.3),0.,1.));\n if(t>=15.) light=mix(light,vec3(.81,.84,.74),.20*smoothstep(-.03,.18,p.y));\n vec3 color=mix(ground,light,crescent*on*(.74+.24*facing)*(.68+.32*field));\n if(t>=17.){\n   float focus=.41+.41*turn;\n   float lumen=exp(-pow((xy.x-focus)/.18,2.))*(.45+.55*recent);\n   float rimlight=exp(-abs(e)*23.);\n   if(t==17.) color+=light*on*crescent*lumen*(.19+.15*sin(clock*3.+m*7.));\n   if(t==18.) color+=light*on*crescent*rimlight*lumen*(.28+.17*sin(clock*3.+m*7.));\n   if(t==19.) color+=light*on*crescent*rimlight*lumen*(.22+.28*max(0.,cos(clock*3.-4.*m+h*5.)));\n   if(t>=20.){\n      float opened=max(0.,cos(clock*3.2-5.*m+h*3.2));\n      float glow=on*crescent*rimlight*lumen*opened*opened;\n      color+=glow*vec3(.26,.21,.13);\n   }\n }\n gl_FragColor=vec4(color,1.);\n}\n";
const A=[4,6,5,10,4,9,5,7],B=[4,6,5,4,10,5,9,7];
const C=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function SS(a,b,x){let q=C((x-a)/(b-a));return q*q*(3-2*q);}
function sample(seq){
 let turn=.20, hold=0;
 for(let i=0;i<seq.length;i++){
  let k=seq[i];hold=hold*.68+k*.32;
  turn+=(k-5)*(i===3?.15:i===4?-.015:i>4?.011:.004);
 }
 return [C(turn),C(hold/9),C((seq.at(-1)||0)/12),C((seq.at(-2)||0)/12)];
}
const AREA=document.getElementById('artwork');
const canvas=document.getElementById('fallback'),ctx=canvas.getContext('2d');
const gpu=document.getElementById('gl'), label=document.getElementById('signal');
const group=document.getElementById('tests'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
const q=new URLSearchParams(location.search);let stage=C(+(q.get('r')||20),9,20)|0;
let gl, prog, us={}, capable=false, shade=!q.has('flat'), still=reduce.matches||q.has('still');
function prepare(){
 try{
   gl=gpu.getContext('webgl',{alpha:false,antialias:false});
   if(!gl) return false; const compile=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
   prog=gl.createProgram();
   gl.attachShader(prog,compile(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
   gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,F));
   gl.linkProgram(prog); if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return false;
   gl.useProgram(prog); const p=gl.getAttribLocation(prog,'p'), buffer=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
   us=Object.fromEntries(['state','stage','clock'].map(n=>[n,gl.getUniformLocation(prog,n)]));
   return true;
 }catch(_){return false;}
}
const H=(x,y)=>{let k=Math.sin(x*127.1+y*311.7)*43758.5453123;return k-Math.floor(k);};
const nodes=[]; const sin=Math.sin, cos=Math.cos, pow=Math.pow, exp=Math.exp;
function plane(){
 nodes.length=0;
 for(let j=0;j<60;j++)for(let i=0;i<83;i++){
   const a=H(i,j),b=H(i+2,j+63),c=H(i+7,j-3);
   const qx=(i+.49+(a-.5)*.28)/83,qy=(j+.50+(b-.5)*.28)/60;
   let x=qx,y=qy;
   for(let k=0;k<4;k++){
     let px=(x-.435)*.94,py=(y-.49)*.76;
     x=qx-(stage<10?.04:.15)*(py+.08*sin(8*px-.55))-(stage>=13?.07*py*sin(11*px+3*py):0);
     y=qy-.08*sin(px*8.2)-px*py*.21-(stage>=11?.09*sin(5.4*px)*(py>0?-1:1):0);
   }
   if(x<0||x>1||y<0||y>1)continue;
   let dx=(x-.435)*.94,dy=(y-.49)*.76,m=Math.atan2(dy,dx),rho=Math.hypot(dx,dy);
   let rim=.243+.013*sin(m*2.8-.6)+.008*sin(m*5+.39);
   let spread=stage<10?.063:.081+.047*Math.max(0,sin(m-.36));
   let e=exp(-pow((rho-rim)/spread,2))*(.69+.3*(.6+.4*sin(.9+2.2*m)));
   if(stage>=11){let d=x-.62;e=Math.max(e,exp(-pow((y-.34+d*.38)/(.025+.057*Math.max(x-.53,0)),2))*exp(-pow((x-.70)/.23,2))*(stage<13?.66:.60));}
   const mask=SS(rim-.059+.014*sin(4*m+.1),rim-.051+.014*sin(4*m+.1),rho);
   if(e*mask<.027&&stage<16)continue;
   nodes.push([x,y,a,b,c,e,mask,m,dx,dy]);
 }
}
function crescent(x,y,r,other,off,angle){
 const X=(r*r-other*other+off*off)/(2*off),u=Math.acos(C(X/r,-1,1)),z=Math.acos(C((X-off)/other,-1,1));
 ctx.save();ctx.translate(x,y);ctx.scale(canvas.width/83,canvas.height/60);ctx.rotate(angle);ctx.beginPath();
 ctx.arc(0,0,r,u,Math.PI*2-u);
 ctx.arc(off,0,other,-z,z,true);ctx.closePath();ctx.fill();ctx.restore();
}
function flat(s){
 const X=canvas.width,Y=canvas.height;
 ctx.globalAlpha=1;let g=ctx.createRadialGradient(X*.435,Y*.49,0,X*.435,Y*.49,X*.58);
 g.addColorStop(0,'#232932');g.addColorStop(.58,'#191e23');g.addColorStop(1,'#121518');ctx.fillStyle=g;ctx.fillRect(0,0,X,Y);
 ctx.save();ctx.translate(X*.435,Y*.49);ctx.scale(X*.187,Y*.238);ctx.beginPath();
 for(let i=0;i<=120;i++){let a=i/120*Math.PI*2,r=1+.075*sin(a*2.8-.6)+.038*sin(a*5+.39);let x=cos(a)*r,y=sin(a)*r;if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
 ctx.closePath();ctx.fillStyle='#171c20';ctx.fill();ctx.restore();
 const [turn,wave,_,previous]=s; let wc=.055*turn,cut=.037+.318*turn;
 for(let [x,y,a,b,c,e,mask,m,dx,dy] of nodes){
   if(stage>=12){const axis=y-(.55-wc*1.65+.3*(x-.5)+.24*(dx-.05)**2),gorge=.40-wc+.40*(x-.64)**2;e*=(1-.97*(1-SS(cut*.28,cut*.52,Math.abs(axis)))*SS(gorge,gorge+.24,x));}
   if(stage>=14){e*=.62+.38*SS(-.21,-.01,dy+dx*.45);e=Math.max(e,.48*exp(-pow((y-.72+.34*(x-.32))/.028,2)-pow((x-.49)/.23,2)));}
   if(stage>=15)e*=1-.63*SS(.45,1,x)*SS(.66,.89,y);
   if(stage>=16){e*=.36+.64*SS(.17,.77,.57+.43*sin(m*1.1+.9));e=Math.max(e,.31*exp(-pow((y-.67+x*.19)/.046,2)-pow((x-.77)/.20,2))*(1-turn));}
   e*=mask;
   let intensity=SS(a-.11,a+.07,e*1.2);if(intensity<.03)continue;
   const phase=m+.66*a-.33+wave*.58+(stage>=16?.63*sin(1.7*m):0),r=.24+.20*c+.11*wave*e;
   const f=C(.56+.38*sin(1.6*m-.3));
   ctx.fillStyle='rgb('+[122+130*f,161+53*f,179-41*f].map(Math.round).join(',')+')';
   ctx.globalAlpha=intensity*(.74+.24*C(.73+.23*sin(m-1.5)))*(.68+.32*e);
   crescent(x*X,y*Y,r,r*(.99+.13*b),r*(.49+.24*b+.15*previous),phase);
 }
 ctx.globalAlpha=1;
}
plane();capable=shade&&prepare();
gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();capable=false;invalid=true;});
gpu.addEventListener('webglcontextrestored',()=>{capable=prepare();invalid=true;});
let mode='live', seq=[], idx=0, since=performance.now(), last=since, paused=false, invalid=true, clock=0;
const seed=[5.2,4.8,5.4,6.7,4.2,6.3,5.3,5.7];let rng=591167;
function random(){rng=(1664525*rng+1013904223)>>>0;return rng/4294967296;}
let target=sample(seed), disp=target.slice();
function start(k){mode=k;idx=0;seq=(k==='live'?seed.slice():[]);since=performance.now()-200;target=sample(seq);disp=target.slice();paused=false;invalid=true;update();}
function update(){
 const vn=seq.at(-1);
 const prefix=mode==='live'?'模擬｜每秒 5 筆':'固定 '+mode+'｜'+idx+'/8';
 label.textContent=prefix+(vn===undefined?'':'　'+vn.toFixed(1))+(paused?'　已暫停':'')+(still?'　定格':'');
 AREA.dataset.mode=mode;AREA.dataset.count=String(idx);AREA.dataset.paused=String(paused);
 AREA.dataset.sum=seq.reduce((a,b)=>a+b,0).toFixed(1);
 AREA.dataset.renderer=capable&&shade?'webgl':'canvas';
 group.querySelector('[data-action="hold"]').setAttribute('aria-pressed',String(paused));
 group.querySelector('[data-action="still"]').setAttribute('aria-pressed',String(still));
 group.querySelector('[data-action="shade"]').setAttribute('aria-pressed',String(shade&&capable));
}
function frame(now){
 const dt=Math.min(80,now-last);last=now;
 if(!paused&&!still){
   clock+=dt*.001;
   let interval=mode==='live'?200:550;
   if(now-since>=interval){
     since=now;
     if(mode==='live'){
       const val=Math.round((2+random()*9)*10)/10;
       seq.push(val);if(seq.length>8)seq.shift();idx++;target=sample(seq);update();
     }else if(idx<8){seq.push((mode==='A'?A:B)[idx++]);target=sample(seq);update();}
   }
   for(let i=0;i<4;i++)disp[i]+=(target[i]-disp[i])*(1-Math.exp(-dt/168));
   invalid=true;
 }
 if(invalid&&(capable&&shade||!frame.last||now-frame.last>53)){
   invalid=false;frame.last=now;
   if(capable&&shade){gpu.hidden=false;canvas.hidden=true;gl.viewport(0,0,gpu.width,gpu.height);gl.uniform4fv(us.state,disp);gl.uniform1f(us.clock,clock);gl.uniform1f(us.stage,stage);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
   else{gpu.hidden=true;canvas.hidden=false;flat(disp);}
   AREA.dataset.ready='yes';
 }
 requestAnimationFrame(frame);
}
function act(k){
 if(k==='A'||k==='B'||k==='live'||k==='replay'){
   const m=k==='replay'?mode:k;
   start(m);
   if(still&&m!=='live'){seq=(m==='A'?A:B).slice();idx=8;target=sample(seq);disp=target.slice();update();}
 }
 if(k==='hold'){paused=!paused;since=performance.now();}
 if(k==='still'){still=!still;since=performance.now();}
 if(k==='shade'){if(!capable&&!shade)capable=prepare();shade=capable&&!shade;}
 invalid=true;update();
}
group.addEventListener('click',e=>{const a=e.target.closest('button[data-action]');if(a)act(a.dataset.action);});
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.target.closest('button,a,input,textarea')){e.preventDefault();act('hold');}});
reduce.addEventListener('change',e=>{still=e.matches;invalid=true;update();});
if(still){seq=A.slice();disp=sample(A);target=disp.slice();mode='A';idx=A.length;}
else{seq=seed.slice();}
update();requestAnimationFrame(frame);
