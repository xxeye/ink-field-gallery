// True lossless normal/oblique TE characteristic matrix; spatially local parallel film.
// 3 sampled wavelengths are mapped artistically, not calibrated RGB.
const OPT_A=[6.2,4.8,7.1,9.3,3.7,5.4,6.6,6.9],OPT_B=[6.2,4.8,7.1,3.7,6.9,9.3,5.4,6.6];
function makeCPU(){ 
 const pi=Math.PI,wave=[650,535,455],weights=[.21,.59,.20];
 const clamp=x=>Math.max(0,Math.min(1,x)); const smooth=(a,b,x)=>{let z=clamp((x-a)/(b-a));return z*z*(3-2*z)};
 function params(seq,angle){
  let last=0,phase=.2,slots=[],sin=Math.sin(angle),eta0=Math.sqrt(1-sin*sin),ns=1.48,etas=ns*Math.sqrt(1-sin*sin/(ns*ns));
  for(let k=0;k<seq.length;k++){let q=seq[k];if(q===null||q<0){slots.push(null);continue}let d=q-last;last=q;if(q===0){slots.push(null);continue}
   phase+=.28+.14*(q-5)+.065*d;let a=phase+(k%2)*.9,co=Math.cos(a),si=Math.sin(a);
   let n1=1.44+.075*Math.tanh((q-5)*.3),n2=2.05+.12*Math.tanh(d*.27);
   let cos1=Math.sqrt(1-sin*sin/(n1*n1)),cos2=Math.sqrt(1-sin*sin/(n2*n2));
   let e1=n1*cos1,e2=n2*cos2;
   slots.push({co,si,b1:.28*si,b2:.20*co,b0:.075*d,sign:k%2?-1:1,e1,e2,h1:18+q*23,h2:19+q*19,k1:2*pi*n1*cos1,k2:2*pi*n2*cos2});
  }
  return {slots,eta0,etas,cut:Math.max(0,seq.length-4)};
 }
 function read(a,b,c,d,eta0,etas){
  let ar=eta0*a-etas*d,ai=eta0*etas*b-c,dr=eta0*a+etas*d,di=eta0*etas*b+c,den=Math.max(1e-12,dr*dr+di*di);
  return [(ar*ar+ai*ai)/den,4*eta0*etas/den,(ar*dr+ai*di)/den,(ai*dr-ar*di)/den];
 }
 function render(seq,angle,w,h,finish=1,debug=0){
  let N=w*h,par=params(seq,angle),ca=Math.cos(-.38),sa=Math.sin(-.38);
  let R=new Float32Array(3*N),P=new Float32Array(3*N),T=new Float32Array(3*N),rr=new Float32Array(N),ri=new Float32Array(N),pr=new Float32Array(N),pI=new Float32Array(N),S=new Float32Array(N),PS=new Float32Array(N);
  let ds1=new Float64Array(8),ds2=new Float64Array(8);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let id=y*w+x,xx=(x+.5-w*.5)/(w*.5),yy=(y+.5-h*.5)/(w*.5),X=ca*xx+sa*yy,Y=-sa*xx+ca*yy,tot=0,part=0;
   for(let k=0;k<par.slots.length;k++){
    let z=par.slots[k];
    if(z){let u=z.co*X+z.si*Y,v=-z.si*X+z.co*Y,bb=z.b1*u+z.b2*u*u+.1*u*u*u+z.b0;
      let zz=smooth(-.15,.20,z.sign*(v-bb));let pp=zz*(.26+.74*smooth(-.75,.65,v+.4*u));
      ds1[k]=z.h1*(.13*zz+.87*pp);ds2[k]=z.h2*(.20*zz+.80*pp);
    }else ds1[k]=ds2[k]=0;
    tot+=ds1[k]+ds2[k];if(k<par.cut)part+=ds1[k]+ds2[k];
   }
   S[id]=tot;PS[id]=part;
   for(let j=0;j<3;j++){
    let a=1,b=0,c=0,d=1,aa=1,bb=0,cc=0,dd=1;
    for(let k=0;k<par.slots.length;k++){
      let q=par.slots[k];if(q){
       let ph=q.k1*ds1[k]/wave[j],co=Math.cos(ph),sn=Math.sin(ph),e=q.e1;
       let na=a*co-b*e*sn,nb=a*sn/e+b*co,nc=c*co+d*e*sn,nd=d*co-c*sn/e;a=na;b=nb;c=nc;d=nd;
       ph=q.k2*ds2[k]/wave[j];co=Math.cos(ph);sn=Math.sin(ph);e=q.e2;
       na=a*co-b*e*sn;nb=a*sn/e+b*co;nc=c*co+d*e*sn;nd=d*co-c*sn/e;a=na;b=nb;c=nc;d=nd;
      }
      if(k+1===par.cut){aa=a;bb=b;cc=c;dd=d;}
    }
    let z=read(a,b,c,d,par.eta0,par.etas),p=read(aa,bb,cc,dd,par.eta0,par.etas);
    R[3*id+j]=z[0];T[3*id+j]=z[1];P[3*id+j]=p[0];
    if(j===1){rr[id]=z[2];ri[id]=z[3];pr[id]=p[2];pI[id]=p[3];}
   }
  }
  let out=new Uint8ClampedArray(N*4);
  if(debug){for(let i=0;i<N;i++){for(let j=0;j<3;j++)out[4*i+j]=255*(debug===1?R:T)[3*i+j];out[4*i+3]=255}return out}
  let D=new Float32Array(N),sd=new Float32Array(N),V=new Float32Array(N),F1=new Float32Array(N),F2=new Float32Array(N),L=new Float32Array(N),O=new Float32Array(N);
  for(let i=0;i<N;i++){let a=3*i;let lum=R[a]*weights[0]+R[a+1]*weights[1]+R[a+2]*weights[2],old=P[a]*weights[0]+P[a+1]*weights[1]+P[a+2]*weights[2];
   D[i]=lum-old;L[i]=lum;O[i]=old;sd[i]=(R[a]-P[a])-(R[a+2]-P[a+2]);V[i]=(S[i]-PS[i])/13;
   F1[i]=Math.sin(Math.atan2(ri[i],rr[i])*12);F2[i]=Math.sin(Math.atan2(rr[i]*pI[i]-ri[i]*pr[i],rr[i]*pr[i]+ri[i]*pI[i])*10);
  }
  function grad(arr,i,x,y){let gx=x===0?arr[i+1]-arr[i]:x===w-1?arr[i]-arr[i-1]:(arr[i+1]-arr[i-1])*.5;let gy=y===0?arr[i+w]-arr[i]:y===h-1?arr[i]-arr[i-w]:(arr[i+w]-arr[i-w])*.5;return Math.max(.0001,Math.hypot(gx,gy))}
  const ed=(v,f,g)=>clamp(.5+(f-v)/Math.max(.00001,.72*g));
  const mix=(a,b,x)=>a+(b-a)*x;
  const bg=[15,21,30],dark=[24,33,45],mid=[46,79,96],ivory=[227,218,194],red=[184,78,47],ch=[32,26,35],ch2=[25,21,30],ink1=[76,65,54],ink2=[87,111,124],pb=[140,147,157],pg=[93,89,86];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let i=y*w+x,a=3*i,g=grad(D,i,x,y),gd=grad(sd,i,x,y),gl=grad(L,i,x,y),A=ed(.14,D[i],g),B=ed(.085,-D[i],g);
    let cr=ed(.168,sd[i],gd)*(1-ed(.212,sd[i],gd))*ed(.1,L[i],gl)*Math.max(.15,A+B)*.85;
    let ge=grad(V,i,x,y),p=Math.abs((V[i]+.5-Math.floor(V[i]+.5))-.5);
    let trace=clamp((.055+.52*ge-p)/Math.max(ge,.025));
    let gf=Math.max(.008,grad(F1,i,x,y)),g2=Math.max(.008,grad(F2,i,x,y));
    let fine=clamp((.085+.45*gf-Math.abs(F1[i]))/gf),fine2=clamp((.07+.45*g2-Math.abs(F2[i]))/g2)*smooth(.015,.11,Math.sqrt(Math.max(L[i]*O[i],0)));
    let z=Math.exp(-Math.pow((D[i]-.14)/.16,2)),mask=smooth(20,35,S[i]);
    for(let j=0;j<3;j++){
     let c=mix(mix(dark[j],mid[j],B),ivory[j],A);let chrom=R[a+j]-L[i];
     c+=chrom*ch[j]*(A*.65+B*.4+.12);c=mix(c,red[j],cr);c=mix(c,ink1[j],trace*A*.17+fine2*z*A*.26);c=mix(c,ink2[j],fine*B*.40+fine2*B*.12);
     if(finish){let pearl=pb[j]+clamp((R[a+j]-.025)*1.55)*pg[j];c=mix(c,pearl,(finish===1?.26:.53)*smooth(.10,.35,L[i])*A);c+=chrom*ch2[j]*B}
     out[4*i+j]=mix(bg[j],c,mask);
    }out[4*i+3]=255;
  }
  return out;
 }
 return {render,params,read};
}
if(typeof module!=='undefined')module.exports={makeCPU,OPT_A,OPT_B};

const VERT_SOURCE="#version 300 es\nprecision highp float;\nconst vec2 V[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.));\nvoid main(){gl_Position=vec4(V[gl_VertexID],0.,1.);}\n";
const FRAG_SOURCE="#version 300 es\nprecision highp float;\nprecision highp int;\nuniform vec2 uSize;\nuniform float uData[8];\nuniform int uCount;\nuniform float uView;\nuniform int uDebug;\nuniform int uFinish;\nout vec4 frag;\nconst vec3 wave=vec3(650.,535.,455.);\nconst vec3 weights=vec3(.21,.59,.20);\nconst float PI=3.141592653589793;\nstruct Stack {vec3 a;vec3 b;vec3 c;vec3 d;float s;};\nstruct Result {vec3 R;vec3 T;vec3 rr;vec3 ri;float s;};\nStack ident(){return Stack(vec3(1.),vec3(0.),vec3(0.),vec3(1.),0.);}\nvoid mul(inout Stack m,float n,float t,float sin0){\n float cosj=sqrt(max(.000001,1.-(sin0/n)*(sin0/n)));\n float eta=n*cosj;vec3 ph=2.*PI*n*cosj*t/wave;\n vec3 co=cos(ph),si=sin(ph);vec3 a=m.a,b=m.b,c=m.c,d=m.d;\n m.a=a*co-b*eta*si;m.b=a*si/eta+b*co;m.c=c*co+d*eta*si;m.d=d*co-c*si/eta;m.s+=t;\n}\nResult readout(Stack m,float sin0){\n float eta0=sqrt(1.-sin0*sin0),ns=1.48,etas=ns*sqrt(1.-sin0*sin0/(ns*ns));\n vec3 ar=eta0*m.a-etas*m.d,ai=eta0*etas*m.b-m.c,dr=eta0*m.a+etas*m.d,di=eta0*etas*m.b+m.c;\n vec3 den=max(dr*dr+di*di,vec3(1.e-12));\n return Result((ar*ar+ai*ai)/den,4.*eta0*etas/den,(ar*dr+ai*di)/den,(ai*dr-ar*di)/den,m.s);\n}\nvoid calc(vec2 xy,float angle,out Result now,out Result prior){\n float ca=cos(-.38),sa=sin(-.38);vec2 X=vec2(ca*xy.x+sa*xy.y,-sa*xy.x+ca*xy.y);\n float prev=0.,phase=.2,sin0=sin(angle);\n Stack m=ident(),p=ident();int lag=max(0,uCount-4);\n for(int k=0;k<8;k++){\n  if(k>=uCount)break;\n  float q=uData[k];\n  if(q>=0.){\n   float delta=q-prev;prev=q;\n   if(q>0.){\n    phase+=.28+.14*(q-5.)+.065*delta;float a=phase+float(k%2)*.9;\n    float co=cos(a),si=sin(a),u=co*X.x+si*X.y,v=-si*X.x+co*X.y;\n    float bb=.28*sin(a)*u+.20*cos(a)*u*u+.10*u*u*u+.075*delta;\n    float z=smoothstep(-.15,.20,(k%2==0?1.:-1.)*(v-bb));\n    float pp=z*(.26+.74*smoothstep(-.75,.65,v+.4*u));\n    float n1=1.44+.075*tanh((q-5.)*.3),n2=2.05+.12*tanh(delta*.27);\n    float d1=(18.+q*23.)*(.13*z+.87*pp),d2=(19.+q*19.)*(.20*z+.80*pp);\n    mul(m,n1,d1,sin0);mul(m,n2,d2,sin0);\n   }\n  }\n  if(k+1==lag)p=m;\n }\n now=readout(m,sin0);prior=readout(p,sin0);\n}\nfloat grad(float F){return max(length(vec2(dFdx(F),dFdy(F))),.0001);}\nfloat edge(float v,float x){return clamp(.5+(x-v)/max(.72*grad(x),.00001),0.,1.);}\nfloat contour(float f,float w){float g=grad(f);float p=abs(fract(f+.5)-.5);return clamp((w+.52*g-p)/max(g,.025),0.,1.);}\nfloat sincont(float f,float w){float g=max(grad(f),.008);return clamp((w+.45*g-abs(f))/g,0.,1.);}\nvoid main(){\n vec2 xy=vec2((gl_FragCoord.x-uSize.x*.5)/(uSize.x*.5),(uSize.y*.5-gl_FragCoord.y)/(uSize.x*.5));\n Result m,p;calc(xy,uView,m,p);\n if(uDebug==1){frag=vec4(m.R,1.);return;}\n if(uDebug==2){frag=vec4(m.T,1.);return;}\n float lum=dot(m.R,weights),old=dot(p.R,weights),D=lum-old,sd=(m.R.r-p.R.r)-(m.R.b-p.R.b);\n float cp=m.rr.g*p.ri.g-m.ri.g*p.rr.g,dp=m.rr.g*p.rr.g+m.ri.g*p.ri.g;\n float phase=atan(cp,dp);float support=sqrt(max(lum*old,0.));\n float A=edge(.14,D),B=edge(.085,-D);\n vec3 bg=vec3(15.,21.,30.),dark=vec3(24.,33.,45.),mid=vec3(46.,79.,96.),ivory=vec3(227.,218.,194.),red=vec3(184.,78.,47.);\n vec3 rgb=mix(mix(dark,mid,B),ivory,A);\n vec3 chrom=m.R-vec3(lum);rgb+=chrom*vec3(32.,26.,35.)*(A*.65+B*.4+.12);\n float cr=edge(.19-.022,sd)*(1.-edge(.19+.022,sd))*edge(.10,lum)*max(.15,A+B);\n rgb=mix(rgb,red,cr*.85);\n float v=(m.s-p.s)/13.;float trace=contour(v,.055);\n float pp=atan(m.ri.g,m.rr.g);float fine=sincont(sin(pp*12.),.085);\n float fine2=sincont(sin(phase*10.),.07)*smoothstep(.015,.11,support);\n float z=exp(-pow((D-.14)/.16,2.));\n rgb=mix(rgb,vec3(76.,65.,54.),trace*A*.17+fine2*z*A*.26);\n rgb=mix(rgb,vec3(87.,111.,124.),fine*B*.40+fine2*B*.12);\n // The optional material view adds actual sampled reflectance. It neither draws\n // a light sweep nor adds a fake color channel. This is a visual RGB mapping, not CIE colorimetry.\n if(uFinish>0){\n  vec3 spectral=clamp((m.R-vec3(.025))*1.55,0.,1.);\n  vec3 pearl=vec3(140.,147.,157.)+spectral*vec3(93.,89.,86.);\n  float z2=smoothstep(.10,.35,lum)*A;\n  if(uFinish==1)rgb=mix(rgb,pearl,.26*z2);\n  else rgb=mix(rgb,pearl,.53*z2);\n  rgb+=chrom*vec3(25.,21.,30.)*B;\n }\n rgb=mix(bg,rgb,smoothstep(20.,35.,m.s));\n frag=vec4(clamp(rgb/255.,0.,1.),1.);\n}\n";
(function(){
 const a=document.querySelector('[data-film-player]');if(!a)return;
 const canvas=a.querySelector('canvas'),status=a.querySelector('[data-status]'),dataLine=a.querySelector('[data-data]'),image=a.querySelector('img');
 const ctx=canvas.getContext('2d',{alpha:false});const search=new URLSearchParams(location.search);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let offline=location.protocol==='file:',forceCPU=search.has('cpu'),still=search.has('still'),paused=reduced||still,flat=false,mode=(reduced||still?'A':'live'),seq=OPT_A.slice(),target=OPT_A.slice(),replayN=8,serial=0,index=8,lastFrame=-1,seed=0x1a70cf1a;
 let epoch=0,lastRequest=0,lastShown=0,raf=0,nextDue=performance.now()+200,angle=.45,phase=0,blendStart=0,blendMs=160;
 let W=600,H=380,renderer='GL',off=document.createElement('canvas'),gl=null,program=null,worker=null,busy=false,queued=null;
 const prev=document.createElement('canvas'),next=document.createElement('canvas');
 function h32(bytes){let x=2166136261;for(let v of bytes)x=Math.imul(x^v,16777619);return x>>>0}
 function setsize(w,h){W=w;H=h;for(let cn of [canvas,off,prev,next]){cn.width=w;cn.height=h;}canvas.dataset.width=String(w)}
 function setupGL(){
  if(forceCPU)return false;
  try{
   setsize(600,380);
   gl=off.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return false;
   const shader=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
   program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VERT_SOURCE));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FRAG_SOURCE));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);gl.viewport(0,0,W,H);return true;
  }catch(e){console.warn('Optical WebGL fallback',String(e));return false}
 }
 function setupCPU(){
   renderer='Canvas／CPU實算';let mobile=innerWidth<620;setsize(mobile?390:600,mobile?247:380);
   try{
    const wk='const makeCPU='+makeCPU.toString()+'; const cpu=makeCPU(); onmessage=e=>{const {seq,angle,w,h,finish,id}=e.data;try{let rgba=cpu.render(seq,angle,w,h,finish);postMessage({id,w,h,rgba},[rgba.buffer]);}catch(err){postMessage({id,error:String(err)})}}';
    worker=new Worker(URL.createObjectURL(new Blob([wk],{type:'text/javascript'})));
    worker.onmessage=e=>{busy=false;if(e.data.error){status.textContent='CPU計算失敗；保留上一幅';return}let job=jobs.get(e.data.id);if(job&&job.epoch===epoch&&e.data.id>lastShown){const idata=new ImageData(new Uint8ClampedArray(e.data.rgba),e.data.w,e.data.h);accept(job,null,idata)}if(queued){let j=queued;queued=null;launchCPU(j)}};
    worker.onerror=e=>{console.warn(e.message);worker=null;busy=false;if(queued){let j=queued;queued=null;launchCPU(j)}}
   }catch(e){worker=null}
 }
 if(!setupGL())setupCPU();
 const jobs=new Map();
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.round((2.8+7.0*(seed/4294967296))*10)/10}
 function note(){
  let last=seq.at(-1);dataLine.textContent=(seq.length?seq.map(x=>x==null?'—':x.toFixed(1)).join('  ·  '):'—')+' ｜合計 '+seq.reduce((s,v)=>s+(v||0),0).toFixed(1);
  status.textContent=renderer+' · '+(mode==='live'?'8筆滑動窗／目標5Hz':mode==='A'||mode==='B'?'固定 '+mode+' '+seq.length+'/8':'固定')+' · '+(paused?'已暫停':'執行中')+' · '+(flat?'正視平光':'入射角 '+(angle*180/Math.PI).toFixed(1)+'°')+(renderer!=='GL'?' · CPU依實算速度更新':'');
  a.dataset.mode=mode;a.dataset.paused=String(paused);a.dataset.seq=JSON.stringify(seq);a.dataset.inputIndex=String(index);a.dataset.angle=angle.toFixed(3);a.dataset.renderer=renderer;
  const pb=a.querySelector('[data-action="pause"]');if(pb){pb.textContent=paused?'繼續':'暫停';pb.setAttribute('aria-pressed',String(paused))}
  const fb=a.querySelector('[data-action="flat"]');if(fb){fb.textContent=flat?'開啟結構色':'正視平光';fb.setAttribute('aria-pressed',String(flat))}
 }
 // CPU work is independent from source input cadence. The display only presents actual completed optical states.
 function launchCPU(job){
   busy=true;
   if(worker)worker.postMessage({seq:job.seq,angle:job.angle,w:W,h:H,finish:job.finish,id:job.id});
   else {setTimeout(()=>{try{const bytes=makeCPU().render(job.seq,job.angle,W,H,job.finish);busy=false;if(job.epoch===epoch&&job.id>lastShown)accept(job,null,new ImageData(bytes,W,H));if(queued){let j=queued;queued=null;launchCPU(j)}}catch(e){busy=false;status.textContent='CPU計算失敗；保留上一幅'}},0)}
 }
 function request(s,ang,instant=false){
   const id=++lastRequest,job={id,epoch,seq:s.slice(),angle:ang,finish:flat?0:1,instant};jobs.set(id,job);
   if(jobs.size>24)for(let k of jobs.keys()){if(k<id-20)jobs.delete(k)}
   if(renderer==='GL'){
    try{
     gl.useProgram(program);const loc=n=>gl.getUniformLocation(program,n);
     let v=new Float32Array(8).fill(-1);s.forEach((q,i)=>v[i]=q==null?-1:q);
     gl.uniform2f(loc('uSize'),W,H);gl.uniform1fv(loc('uData[0]'),v);gl.uniform1i(loc('uCount'),s.length);gl.uniform1f(loc('uView'),ang);gl.uniform1i(loc('uDebug'),0);gl.uniform1i(loc('uFinish'),job.finish);
     gl.drawArrays(gl.TRIANGLES,0,3);if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL draw');accept(job,off,null);
    }catch(e){console.warn('GL failed',e);setupCPU();launchCPU(job)}
   }else{
    if(busy){queued=job}else launchCPU(job);
   }
 }
 function accept(job,source,idata){
   if(job.epoch!==epoch||job.id<=lastShown)return;
   const t=performance.now();
   if(lastShown){prev.getContext('2d').drawImage(canvas,0,0)}else if(source)prev.getContext('2d').drawImage(source,0,0);else prev.getContext('2d').putImageData(idata,0,0);
   const nc=next.getContext('2d');if(source)nc.drawImage(source,0,0);else nc.putImageData(idata,0,0);
   lastShown=job.id;blendStart=job.instant||reduced?t-blendMs:t;image.hidden=true;canvas.hidden=false;
   a.dataset.frameSeq=JSON.stringify(job.seq);a.dataset.frameAngle=job.angle.toFixed(3);a.dataset.frameHash=String(h32(nc.getImageData(0,0,W,H).data));a.dataset.frameId=String(job.id);
   // A/B fixed states and the initial state actually appear at once, not as a black empty placeholder.
   if(job.instant||reduced||!raf){ctx.drawImage(next,0,0)}
 }
 function pulse(t){
   if(paused)return;
   if(mode==='live'){
    let n=0;while(t>=nextDue&&n<40){seq=seq.slice(-7);seq.push(rand());index++;phase+=.20;nextDue+=200;n++}
    if(n){angle=flat?0:.30+.20*Math.sin(phase*.72);note();request(seq,angle)}
   }else if(mode==='A'||mode==='B'){
    if(t>=nextDue && replayN<8){replayN++;seq=target.slice(0,replayN);index=replayN;nextDue=t+550;angle=flat?0:.45;note();request(seq,angle,true)}
    if(replayN===8){paused=true;note()}
   }
 }
 function loop(t){
   raf=requestAnimationFrame(loop);pulse(t);
   if(lastShown){
    let b=clamp01((t-blendStart)/blendMs);ctx.globalAlpha=1;ctx.drawImage(prev,0,0);ctx.globalAlpha=b;ctx.drawImage(next,0,0);ctx.globalAlpha=1;
   }
 }
 function clamp01(x){return Math.max(0,Math.min(1,x))}
 function choose(m,replay){
  epoch++;queued=null;mode=m;target=(m==='B'?OPT_B:OPT_A).slice();seq=replay?target.slice(0,1):target.slice();replayN=seq.length;index=seq.length;paused=!replay;angle=flat?0:.45;nextDue=performance.now()+550;note();request(seq,angle,true);
 }
 function act(name){
  if(name==='pause'){
    paused=!paused;nextDue=performance.now()+(mode==='live'?200:550);if(!paused&&mode!=='live'&&replayN>=8){mode='live';seq=OPT_A.slice();index=8;nextDue=performance.now()+200}note();
  }else if(name==='A'||name==='B')choose(name,false);
  else if(name==='playA'||name==='playB')choose(name.at(-1),true);
  else if(name==='flat'){epoch++;queued=null;flat=!flat;angle=flat?0:.45;note();request(seq,angle,true)}
  else if(name==='live'){epoch++;queued=null;mode='live';seq=OPT_A.slice();index=8;paused=false;nextDue=performance.now()+200;angle=flat?0:.45;note();request(seq,angle,true)}
 }
 a.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action)));
 document.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!['BUTTON','A','INPUT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();act('pause')}});
 off.addEventListener('webglcontextlost',e=>{e.preventDefault();if(renderer==='GL'){setupCPU();note();request(seq,angle,true)}});
 note();request(seq,flat?0:.45,true);raf=requestAnimationFrame(loop);
})();
