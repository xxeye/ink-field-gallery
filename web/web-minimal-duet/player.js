(function(){function makeMinimalEngine(){
 const A=[4.6,6.3,8.1,2.7,9.4,5.2,7.6,6.1],B=[4.6,6.3,8.1,9.4,2.7,7.6,5.2,6.1];
 const cadd=(a,b)=>[a[0]+b[0],a[1]+b[1]],cm=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],scale=(a,s)=>[a[0]*s,a[1]*s],ex=x=>[Math.cos(x),Math.sin(x)],mag=a=>Math.hypot(a[0],a[1]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 function poly(a,z){let r=0,i=0;for(let k=a.length-1;k>=0;k--){let x=r*z[0]-i*z[1]+a[k][0];i=r*z[1]+i*z[0]+a[k][1];r=x}return[r,i]}
 function conv(a,b){let c=Array.from({length:a.length+b.length-1},()=>[0,0]);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){let x=cm(a[i],b[j]);c[i+j][0]+=x[0];c[i+j][1]+=x[1]}return c}
 function pder(a){return a.slice(1).map((x,i)=>scale(x,i+1))}
 function pint(a){return [[0,0],...a.map((x,i)=>scale(x,1/(i+1)))]}
 function parameters(seq){
  let f=[[1,0],[0,0],[0,0],[0,0],[0,0]],g=[[.04,.05],[.92,0],[.17,-.08],[.03,.07]],mem=4.2,theta=.12;
  for(let i=0;i<seq.length;i++){
   let v=seq[i]??0;if(v===0){mem*=.63;continue}
   let phi=.9*i+.31*v+.19*mem;
   f[1+i%4]=cadd(f[1+i%4],scale(ex(phi),.011*(v-2.5)));
   g[0]=cadd(g[0],scale(ex(phi*.84+.5),.018*(v-5)));
   g[2]=cadd(g[2],scale(ex(phi*.73-.2),.023*v));
   g[3]=cadd(g[3],scale(ex(-(phi*.91+.3)),.008*v));
   g[1]=cadd(g[1],scale(ex(phi*.9),.012*(v-mem)));
   theta+=.09*(v-4)+.055*Math.sin(phi);mem=.63*mem+.37*v;
  }
  let g2=conv(g,g),one=Array.from({length:g2.length},(_,i)=>[i===0?1:0,0]);
  let p1=conv(f,g2.map((x,i)=>[one[i][0]-x[0],-x[1]])),p2=conv(f,g2.map((x,i)=>cadd(one[i],x))).map(x=>[-x[1],x[0]]),p3=conv(f,g).map(x=>scale(x,2));
  return {f,g,gp:pder(g),theta,F:[pint(p1),pint(p2),pint(p3)]};
 }
 function surface(M,z,to=0){
  const t=ex(M.theta+to),p=M.F.map(f=>cm(t,poly(f,z))[0]),g=poly(M.g,z),r2=dot(g,g),den=1+r2;
  let n=[2*g[0]/den,2*g[1]/den,(r2-1)/den],f=poly(M.f,z),gp=poly(M.gp,z),K=-4*dot(gp,gp)/(Math.max(dot(f,f),1e-15)*den**4);
  return {p,n,K};
 }
 function camera(ax,ay,az){let a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az);
  return [[e*c,e*d*b-f*a,e*d*a+f*b],[f*c,f*d*b+e*a,f*d*a-e*b],[-d,c*b,c*a]];
 }
 function mul(R,p){return R.map(row=>row[0]*p[0]+row[1]*p[1]+row[2]*p[2])}
 function point(M,z,s,to,R,w){let p=surface(M,z,to),v=mul(R,p.p),n=mul(R,p.n),k=w/1200;return {x:v[0]*(s.scale??370)*k+(s.cx??600)*k,y:-v[1]*(s.scale??370)*k+(s.cy??380)*k,z:v[2],u:z[0],v:z[1],n,K:p.K}}
 function lin(a,b,i,n){return i===n-1?b:a+(b-a)*i/(n-1)}
 function grid(M,s,to,w){
  const R=camera(...s.cam),r=s.radius??1,shape=s.shape??'disk';let nx,ny,arr=[];
  if(['disk','annulus','sector'].includes(shape)){
   nx=s.na??151;ny=s.nr??51;
   for(let i=0;i<ny;i++){let rr=lin(s.inner??0,r,i,ny);for(let j=0;j<nx;j++){let a=lin(s.start??-Math.PI,s.end??Math.PI,j,nx);arr.push(point(M,[rr*Math.cos(a),rr*Math.sin(a)],s,to,R,w))}}
  }else{
   nx=ny=s.n??76;
   for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){let u=lin(-r,r,j,nx),v=lin(-r,r,i,ny),z=[u,v];
    if(shape==='diamond')z=scale(cm(z,ex(Math.PI/4)),1/Math.sqrt(2));else if(shape==='window')z=[u*.92+v*.15,v*.85-u*.1];else if(shape==='strip')z=[u,v*.61];
    arr.push(point(M,z,s,to,R,w));
   }
  }
  return {arr,nx,ny,R};
 }
 function raster(M,s,w,h,to){
  let {arr,nx,ny,R}=grid(M,s,to,w),N=w*h;
  let Z=new Float32Array(N).fill(-1e10),U=new Float32Array(N),V=new Float32Array(N),NX=new Float32Array(N),NY=new Float32Array(N),NZ=new Float32Array(N),K=new Float32Array(N),mask=new Uint8Array(N);
  let count=0,total=0;
  function tri(a,b,c){
   let v0x=b.x-a.x,v0y=b.y-a.y,v1x=c.x-a.x,v1y=c.y-a.y,det=v0x*v1y-v0y*v1x;if(Math.abs(det)<1e-10)return;total++;
   let l=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),r=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x))),t=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),d=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y)));
   if(l>r||t>d)return;let hit=false;
   for(let y=t;y<=d;y++){
    let dy=y+.5-a.y;
    for(let x=l;x<=r;x++){
     let dx=x+.5-a.x,s1=(dx*v1y-dy*v1x)/det,s2=(v0x*dy-v0y*dx)/det,s0=1-s1-s2;
     if(s0< -1e-7||s1< -1e-7||s2< -1e-7)continue;
     let j=y*w+x,z=s0*a.z+s1*b.z+s2*c.z;
     if(z<=Z[j])continue;
     Z[j]=z;mask[j]=1;U[j]=s0*a.u+s1*b.u+s2*c.u;V[j]=s0*a.v+s1*b.v+s2*c.v;
     NX[j]=s0*a.n[0]+s1*b.n[0]+s2*c.n[0];NY[j]=s0*a.n[1]+s1*b.n[1]+s2*c.n[1];NZ[j]=s0*a.n[2]+s1*b.n[2]+s2*c.n[2];K[j]=s0*a.K+s1*b.K+s2*c.K;hit=true;
    }
   }
   if(hit)count++;
  }
  for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let i=y*nx+x;tri(arr[i],arr[i+1],arr[i+nx+1]);tri(arr[i],arr[i+nx+1],arr[i+nx])}
  for(let i=0;i<N;i++)if(mask[i]){let l=Math.max(1e-8,Math.fround(Math.sqrt(Math.fround(NX[i]*NX[i])+Math.fround(NY[i]*NY[i])+Math.fround(NZ[i]*NZ[i]))));NX[i]/=l;NY[i]/=l;NZ[i]/=l;}
  return {Z,U,V,NX,NY,NZ,K,mask,count,total,R};
 }
 function inside(z,s){
  let r=s.radius??1,shape=s.shape??'disk',u=z[0],v=z[1];
  if(['disk','annulus','sector'].includes(shape)){let d=Math.hypot(u,v),a=Math.atan2(v,u);return d<=r&&d>=(s.inner??0)&&(shape!=='sector'||(a>=(s.start??-Math.PI)&&a<=(s.end??Math.PI)))}
  if(shape==='diamond'){let q=scale(cm(z,ex(-Math.PI/4)),Math.sqrt(2));return Math.abs(q[0])<=r&&Math.abs(q[1])<=r}
  if(shape==='window'){let x=(.85*u-.15*v)/(.92*.85+.015),y=(.1*u+.92*v)/(.92*.85+.015);return Math.abs(x)<=r&&Math.abs(y)<=r}
  if(shape==='strip')return Math.abs(u)<=r&&Math.abs(v)<=.61*r;
  return Math.abs(u)<=r&&Math.abs(v)<=r
 }
 function direction(M,z,to,family,prev){
  let q=scale(cm(cm(ex(M.theta+to),poly(M.f,z)),poly(M.gp,z)),-1),theta=-.5*Math.atan2(q[1],q[0])+family*Math.PI/2,d=ex(theta);
  if(dot(d,prev)<0)d=scale(d,-1);return {d,mag:mag(q)}
 }
 function line(mask,w,h,ax,ay,bx,by,width){
  let x=Math.trunc(ax),y=Math.trunc(ay),x2=Math.trunc(bx),y2=Math.trunc(by);
  let dx=Math.abs(x2-x),dy=-Math.abs(y2-y),sx=x<x2?1:-1,sy=y<y2?1:-1,err=dx+dy;
  for(let z=0;z<10000;z++){
   if(x>=0&&x<w&&y>=0&&y<h)mask[y*w+x]=255;
   if(width>1&&x+1>=0&&x+1<w&&y>=0&&y<h)mask[y*w+x+1]=255;
   if(x===x2&&y===y2)break;let e=2*err;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}
  }
 }
 function engrave(M,s,F,w,h,to,family){
  let seeds=family?(s.seednB??31):(s.seedn??31),r=s.radius??1,step=s.step??.016,count=s.count??31,mask=new Uint8Array(w*h),segments=0,visible=0,width=Math.max(1,Math.round((s.lw??1)*w/1200));
  function vis(p){
   let x=Math.floor(p.x),y=Math.floor(p.y);return x>=0&&y>=0&&x<w&&y<h&&F.mask[y*w+x]&&p.z>=F.Z[y*w+x]-.035;
  }
  for(let i=0;i<seeds;i++)for(let j=0;j<seeds;j++){
   let z0=[lin(-r,r,j,seeds),lin(-r,r,i,seeds)];if(!inside(z0,s))continue;
   let init=direction(M,z0,to,family,[1,0]);if(init.mag<=1e-5)continue;
   for(let sign of [1,-1]){
    let z=z0.slice(),prev=scale(init.d,sign),p=point(M,z,s,to,F.R,w),ok=vis(p);
    for(let k=0;k<count;k++){
     let q=direction(M,z,to,family,prev),mid=cadd(z,scale(q.d,step*.5)),q2=direction(M,mid,to,family,q.d),zz=cadd(z,scale(q2.d,step));
     if(!inside(zz,s)||q.mag<=1e-5||q2.mag<=1e-5)break;
     let pp=point(M,zz,s,to,F.R,w),ok2=vis(pp);segments++;if(ok&&ok2){line(mask,w,h,p.x,p.y,pp.x,pp.y,width);visible++}
     z=zz;prev=q2.d;p=pp;ok=ok2;
    }
   }
  }
  return {mask,segments,visible};
 }

 const S={"cam":[0.95,-0.45,-0.55],"shape":"disk","nr":47,"na":141,"scale":610,"cx":520,"cy":390,"mode":"depth","bg":[17,25,39],"palette":[[239,230,214],[45,70,168],[205,141,125]],"grain":0.53,"engr":"negative","line":"z","freq":25,"zfreq":19,"section":true,"sectionwidth":0.014,"other":true,"b":{"cam":[0.56,0.7,0.57],"cx":705,"cy":410},"engrave":"mixed","seedn":35,"seednB":30,"count":36,"weight":0.55,"depthline":false,"palmode":"contrast","curvgate":true,"Kmin":0.62};
 function tex(seq,w,h){
  const M=parameters(seq),old=parameters(seq.length?seq.slice(0,-1):seq),bs={...S,...S.b},to=S.theta2??Math.PI/2;
  const F=raster(M,S,w,h,0),G=raster(M,bs,w,h,to),a=engrave(M,S,F,w,h,0,0),b=engrave(M,bs,G,w,h,to,1);
  let n=w*h,base=new Uint8Array(n*3),meta=new Uint8Array(n*4),bg=S.bg,pal=S.palette;
  let stats={a:0,b:0,both:0,tri:F.count+G.count,segments:a.segments+b.segments,visible:a.visible+b.visible,material:0,support:0,principal_light:0,max_move:0};
  let clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),round=x=>{let a=Math.floor(x),f=x-a;return f===.5?(a%2===0?a:a+1):Math.round(x)};
  for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=4){
   let P=!!F.mask[i],Q=!!G.mask[i],both=P&&Q,delta=both?Math.fround(F.Z[i]-G.Z[i]):0,front=delta>0,choose=P&&(!Q||front);
   if(P)stats.a++;if(Q)stats.b++;if(both)stats.both++;
   let color=bg;if(P)color=pal[0];if(Q)color=pal[1];if(both)color=bg;if(both&&delta<-.24)color=pal[2];if(both&&delta>.26)color=pal[0];
   let ink=(color[0]+color[1]+color[2])/3>130?bg:pal[0],H=choose?F:G,st=choose?a.mask[i]:b.mask[i],curv=-H.K[i];
   let gate=(P||Q)&&curv>S.Kmin&&curv<10,al=gate?st/255*S.weight:0;
   let R=color[0]*(1-al)+ink[0]*al,Gr=color[1]*(1-al)+ink[1]*al,Bl=color[2]*(1-al)+ink[2]*al;
   if(both&&Math.abs(delta)<S.sectionwidth){R=R*.35+ink[0]*.65;Gr=Gr*.35+ink[1]*.65;Bl=Bl*.35+ink[2]*.65}
   R=round(clamp(R,0,255));Gr=round(clamp(Gr,0,255));Bl=round(clamp(Bl,0,255));
   base[j]=R;base[j+1]=Gr;base[j+2]=Bl;
   let mat=(P||Q)&&(R!==bg[0]||Gr!==bg[1]||Bl!==bg[2])&&curv>S.Kmin&&curv<10;
   let displacement=0;
   if(mat){stats.material++;let z=[H.U[i],H.V[i]],t=choose?0:to,newp=surface(M,z,t).p,oldp=surface(old,z,t).p;
    displacement=Math.hypot(newp[0]-oldp[0],newp[1]-oldp[1],newp[2]-oldp[2]);displacement=Math.fround(displacement);
    stats.max_move=Math.max(stats.max_move,displacement);
   }
   let support=mat&&displacement>1e-6,principal=support&&st>0&&gate;
   if(support)stats.support++;if(principal)stats.principal_light++;
   meta[k]=support?(principal?255:58):0;
   meta[k+1]=round(clamp((Math.atan2(H.NY[i],H.NX[i])+Math.PI)/(2*Math.PI)*255,0,255));
   meta[k+2]=round((clamp(H.NZ[i],-1,1)+1)*127.5);
   meta[k+3]=round(clamp(displacement/.32,0,1)*255);
  }
  return {base,meta,segments:stats.visible,stats}
 }
 function finish(base,meta,t,strength){
  let rgba=new Uint8ClampedArray(meta.length),L=[Math.cos(.85*t+.67),Math.sin(.85*t+.67),.53],len=Math.hypot(...L);L=L.map(x=>x/len);
  for(let i=0,j=0;i<meta.length;i+=4,j+=3){
   let r=meta[i]/255,g=meta[i+1]/255,b=meta[i+2]/255,a=meta[i+3]/255,az=6.28318530718*g-3.14159265,nz=2*b-1,rx=Math.sqrt(Math.max(0,1-nz*nz)),d=Math.abs(rx*Math.cos(az)*L[0]+rx*Math.sin(az)*L[1]+nz*L[2]),spec=d**8,sh=d**3;
   let amount=r>0?Math.min(.78,a*(.025*r+.18*r*sh+.43*r*r*spec)*strength):0,hue=b<.5?[255,223,190]:[225,236,255];
   rgba[i]=base[j]*(1-amount)+hue[0]*amount;rgba[i+1]=base[j+1]*(1-amount)+hue[1]*amount;rgba[i+2]=base[j+2]*(1-amount)+hue[2]*amount;rgba[i+3]=255;
  }
  return rgba;
 }

 return {A,B,parameters,surface,camera,raster,engrave,tex,finish,S};
}

const MINIMAL_VERT="#version 300 es\nvoid main(){vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(pos*2.0-1.0,0,1);}\n";
const MINIMAL_FRAG="#version 300 es\nprecision highp float;\nprecision highp sampler2D;\nuniform sampler2D uBase,uMeta;\nuniform vec2 uSize;\nuniform float uTime,uStrength;\nout vec4 frag;\nvoid main(){\n ivec2 p=ivec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);\n vec3 base=texelFetch(uBase,p,0).rgb;\n vec4 m=texelFetch(uMeta,p,0);\n // r: real visible material or principal trajectory coverage; g/b: quantized projected Gauss normal\n // a: actual displacement at the same complex address after receiving the last value\n float az=6.28318530718*m.g-3.14159265;\n float nz=2.*m.b-1.;\n vec3 nn=vec3(sqrt(max(0.,1.-nz*nz))*cos(az),sqrt(max(0.,1.-nz*nz))*sin(az),nz);\n vec3 L=normalize(vec3(cos(.85*uTime+.67),sin(.85*uTime+.67),.53));\n float spec=pow(abs(dot(nn,L)),8.);\n float sheen=pow(abs(dot(nn,L)),3.);\n float amt=m.r>0.?min(.78,m.a*(.025*m.r+.18*m.r*sheen+.43*m.r*m.r*spec)*uStrength):0.;\n vec3 hue=m.b<.5?vec3(255.,223.,190.)/255.:vec3(225.,236.,255.)/255.;\n frag=vec4(mix(base,hue,amt),1.);\n}\n";
(function(){
 const root=document.querySelector('[data-minimal-player]');if(!root)return;
 const stage=root.querySelector('.minimal-stage'),cn=stage.querySelector('canvas'),poster=stage.querySelector('img'),status=root.querySelector('[data-status]'),data=root.querySelector('[data-data]'),labels=[...stage.querySelectorAll('.minimal-label')],ctx=cn.getContext('2d',{alpha:false});
 const eng=makeMinimalEngine(),A=eng.A,B=eng.B,params=new URLSearchParams(location.search),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let paused=reduce||params.has('still'),mode=paused?'A':'live',flat=false,seq=A.slice(),shownSeq=seq.slice(),target=A.slice(),replay=false,index=8;
 let latestStats=null,lastDrawBlend=-1,renderer='WebGL2',gl=null,program=null,worker=null,busy=false,queued=null,epoch=0,requestId=0,shownId=0,lastJob=null,waitingReplay=false,due=performance.now()+240,seed=0x541a37,animation=0,blendStart=0,blendDuration=135,hasImage=false;
 const small=innerWidth<620, motionW=600, stillW=small?780:1200;let W=motionW,H=Math.round(W*760/1200);cn.width=W;cn.height=H;
 const off=document.createElement('canvas'),p=document.createElement('canvas'),n=document.createElement('canvas');for(let c of [off,p,n]){c.width=W;c.height=H}
 function h32(bytes){let x=2166136261;for(let v of bytes)x=Math.imul(x^v,16777619);return x>>>0}
 function setupGL(){
  if(params.has('cpu'))return false;
  try{
   gl=off.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return false;
   const compile=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
   program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,MINIMAL_VERT));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,MINIMAL_FRAG));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.viewport(0,0,W,H);return true;
  }catch(e){console.warn('Minimal shader fallback',String(e));return false}
 }
 let glTextures=null;
 function setupWorker(){
  try{
   const src='const makeMinimalEngine='+makeMinimalEngine.toString()+';const eng=makeMinimalEngine();onmessage=e=>{const j=e.data;try{const t=eng.tex(j.seq,j.w,j.h,0),rgba=eng.finish(t.base,t.meta,j.time,j.finish);postMessage({j,base:t.base,meta:t.meta,rgba,segments:t.segments,stats:t.stats},[t.base.buffer,t.meta.buffer,rgba.buffer])}catch(err){postMessage({j,error:String(err)})}}';
   worker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
   worker.onmessage=e=>{busy=false;const {j,base,meta,rgba,segments,stats,error}=e.data;if(!error&&j.epoch===epoch)complete(j,base,meta,rgba,segments,stats);else if(error&&j.epoch===epoch)status.textContent='實算未完成，保留上一幅';if(queued){const q=queued;queued=null;launch(q)}};
   worker.onerror=e=>{worker=null;busy=false;if(queued){const q=queued;queued=null;launch(q)}};
  }catch(e){worker=null}
 }
 function complete(j,base,meta,rgba,segments,stats){
  latestStats=stats;root.dataset.stats=JSON.stringify(stats);
  root.dataset.segments=String(segments);
  if(renderer==='WebGL2'&&gl){
   try{
    if(!glTextures)glTextures=[gl.createTexture(),gl.createTexture()];
    if(off.width!==j.w||off.height!==j.h){off.width=j.w;off.height=j.h}
    gl.useProgram(program);gl.viewport(0,0,j.w,j.h);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    for(let i=0;i<2;i++){
     gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,glTextures[i]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,i?gl.RGBA8:gl.RGB8,j.w,j.h,0,i?gl.RGBA:gl.RGB,gl.UNSIGNED_BYTE,i?meta:base);
    }
    const loc=x=>gl.getUniformLocation(program,x);gl.uniform1i(loc('uBase'),0);gl.uniform1i(loc('uMeta'),1);gl.uniform2f(loc('uSize'),j.w,j.h);gl.uniform1f(loc('uTime'),j.time);gl.uniform1f(loc('uStrength'),j.finish);gl.drawArrays(gl.TRIANGLES,0,3);if(gl.getError())throw new Error('draw');accept(j,off,null);return;
   }catch(e){console.warn('GL texture fallback',String(e));renderer='Canvas／CPU 真極小曲面'}
  }
  accept(j,null,new ImageData(new Uint8ClampedArray(rgba),j.w,j.h));
 }
 if(!setupGL())renderer='Canvas／CPU 真極小曲面';
 setupWorker();
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.round((2.5+7.0*(seed/4294967296))*10)/10}
 const sum=s=>s.reduce((k,v)=>k+(v||0),0);
 function update(){
   root.dataset.mode=mode;root.dataset.paused=String(paused);root.dataset.inputIndex=String(index);root.dataset.seq=JSON.stringify(seq);root.dataset.renderer=renderer;root.dataset.flat=String(flat);
   status.textContent=renderer+' · '+(mode==='live'?'8筆連續滑窗，240 ms輸入目標':mode+' 固定'+(replay?'逐筆重播':(!small&&W===stillW?' · 1200px 定格':'')))+' · '+(paused?'已暫停':'運行中')+(flat?' · 無光':' · 新曲面位移／主曲率線光')+(renderer.startsWith('Canvas')?' · 畫面按實算完成更新':'');
   data.textContent='畫面：'+(shownSeq.length?shownSeq.map(x=>x==null?'—':x.toFixed(1)).join(' · '):'初始曲面')+' ｜總量 '+sum(shownSeq).toFixed(1)+' ｜投影交域 '+(latestStats?(100*latestStats.both/(W*H)).toFixed(1)+'%':'—')+(mode==='live'&&JSON.stringify(seq)!==JSON.stringify(shownSeq)?' ｜最新輸入 '+(seq.at(-1)??0).toFixed(1):'');
   const bp=root.querySelector('[data-action="pause"]');bp.textContent=paused?'繼續':'暫停';bp.setAttribute('aria-pressed',String(paused));
   const fb=root.querySelector('[data-action="flat"]');fb.textContent=flat?'開啟局部光':'平光';fb.setAttribute('aria-pressed',String(flat));
 }
 function launch(j){
  busy=true;
  if(worker)worker.postMessage(j);
  else setTimeout(()=>{try{const t=eng.tex(j.seq,j.w,j.h,0),px=eng.finish(t.base,t.meta,j.time,j.finish);busy=false;if(j.epoch===epoch)complete(j,t.base,t.meta,px,t.segments,t.stats)}catch(e){busy=false;status.textContent='實算未完成，保留上一幅'}if(queued){const q=queued;queued=null;launch(q)}},0);
 }
 function request(s,instant=false,time=.85){
  const rw=paused&&mode!=='live'&&!replay?stillW:motionW;const j={id:++requestId,epoch,seq:s.slice(),w:rw,h:Math.round(rw*760/1200),finish:flat?0:.8,time,instant};if(busy)queued=j;else launch(j);
 }
 function luma(r,g,b){function c(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}return .2126*c(r)+.7152*c(g)+.0722*c(b)}
 const choices=[[.08,.55],[.09,.68],[.15,.53],[.20,.60],[.04,.12],[.12,.08],[.68,.13],[.69,.41],[.71,.68],[.51,.08],[.49,.51],[.73,.08],[.42,.69],[.08,.30],[.32,.08],[.52,.76]];
 function setType(px,s){
  const overlap=latestStats?100*latestStats.both/(W*H):0,nums=[sum(s).toFixed(1),overlap.toFixed(1)+'%'],caps=['SUM / SIM','PROJ / OVERLAP'];
  let used=[],results=[],cand=[[20,26,39],[242,234,213]],cl=cand.map(x=>luma(...x)),boxContext=n.getContext('2d');
  for(let i=0;i<2;i++){
   let el=labels[i];el.querySelector('strong').textContent=nums[i];el.querySelector('small').textContent=caps[i];
   let font=(i?49:91)*W/1200,lab=Math.max(19*W/1200,9*W/stage.clientWidth);
   boxContext.font='bold '+font+'px Arial, sans-serif';let numW=boxContext.measureText(nums[i]).width;boxContext.font=lab+'px Arial, sans-serif';
   let bw=Math.ceil(Math.max(numW,boxContext.measureText(caps[i]).width)+14*W/1200),bh=Math.ceil(font*1.13+lab*1.35+6*W/1200);
   let order=i?[7,6,8,9,11,12,15,10,4,5,13,14,1,2,3,0]:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],best=null;
   function tryAt(x,y){
    let r=x+bw,b=y+bh;if(x<0||y<0||r>=W||b>=H||used.some(z=>!(r+.01*W<z.x||x>z.r+.01*W||b+.01*H<z.y||y>z.b+.01*H)))return;
    let hits=[0,0],cnt=0;for(let yy=y;yy<b;yy+=2)for(let xx=x;xx<r;xx+=2){let j=(yy*W+xx)*4,L=luma(px[j],px[j+1],px[j+2]);cnt++;for(let c=0;c<2;c++)if((Math.max(L,cl[c])+.05)/(Math.min(L,cl[c])+.05)>=4.5)hits[c]++}
    let color=hits[0]>=hits[1]?0:1,score=hits[color]/cnt;if(!best||score>best.score)best={x,y,r,b,color,score,backup:false};
   }
   for(let k of order){let [X,Y]=choices[k];tryAt(Math.round(X*W),Math.round(Y*H));if(best&&best.score>=.975)break;}
   if(!best||best.score<.94){outer:for(let y=Math.round(.05*H);y<H-bh-2;y+=Math.max(3,Math.round(.035*H)))for(let x=Math.round(.05*W);x<W-bw-2;x+=Math.max(3,Math.round(.035*W))){tryAt(x,y);if(best&&best.score>=.98)break outer}}
   if(!best||best.score<.94){el.hidden=true;results.push({score:best?.score??0,hidden:true});continue}
   used.push(best);results.push(best);el.style.left=(best.x/W*100)+'%';el.style.top=(best.y/H*100)+'%';el.style.color='rgb('+cand[best.color].join(',')+')';el.hidden=false;
  }
  root.dataset.labels=JSON.stringify(results.map(x=>({score:x.score,hidden:!!x.hidden,x:x.x,y:x.y})));
 }
 function accept(j,src,idata){
   if(j.epoch!==epoch||j.id<=shownId)return;const now=performance.now();let old=null,changed=j.w!==W||j.h!==H;
   if(changed){if(hasImage){old=document.createElement('canvas');old.width=W;old.height=H;old.getContext('2d').drawImage(cn,0,0)}W=j.w;H=j.h;for(let c of [cn,p,n]){c.width=W;c.height=H}}
   const nc=n.getContext('2d'),pc=p.getContext('2d');
   if(old)pc.drawImage(old,0,0,W,H);else if(hasImage&&!changed)pc.drawImage(cn,0,0);else if(src)pc.drawImage(src,0,0);else pc.putImageData(idata,0,0);
   if(src)nc.drawImage(src,0,0);else nc.putImageData(idata,0,0);
   let px=nc.getImageData(0,0,W,H).data;shownId=j.id;lastJob=j;shownSeq=j.seq.slice();hasImage=true;poster.hidden=true;cn.hidden=false;
   blendStart=j.instant||reduce?now-blendDuration:now;lastDrawBlend=-1;
   if(j.instant||reduce)ctx.drawImage(n,0,0);
   root.dataset.frameSeq=JSON.stringify(shownSeq);root.dataset.frameHash=String(h32(px));root.dataset.frameId=String(shownId);root.dataset.frameTime=String(j.time);root.dataset.frameW=String(W);root.dataset.frameH=String(H);
   setType(px,shownSeq);
   if(replay&&mode!=='live'){waitingReplay=false;due=now+220;if(shownSeq.length===8){paused=true;replay=false;if(W!==stillW)request(shownSeq,true,.85)}}
   update();
 }
 function tick(t){
  animation=requestAnimationFrame(tick);
  if(!paused){
   if(mode==='live'){
    let changed=false,steps=0;
    while(t>=due&&steps<30){seq=seq.slice(-7);seq.push(rand());index++;due+=240;changed=true;steps++}
    if(changed){update();request(seq,false,t*.001)}
   }else if(replay&&!waitingReplay&&t>=due&&seq.length<8){seq=target.slice(0,seq.length+1);index=seq.length;waitingReplay=true;update();request(seq,true,.85)}
  }
  if(hasImage){
   const s=reduce?1:Math.max(0,Math.min(1,(t-blendStart)/blendDuration));if(s!==lastDrawBlend){ctx.globalAlpha=1;ctx.drawImage(p,0,0);ctx.globalAlpha=s;ctx.drawImage(n,0,0);ctx.globalAlpha=1;lastDrawBlend=s;}
  }
 }
 function reset(){epoch++;queued=null;waitingReplay=false}
 function choose(m,play){reset();mode=m;target=(m==='B'?B:A).slice();seq=play?[]:target.slice();index=seq.length;replay=play;paused=!play;waitingReplay=play;due=performance.now()+220;update();request(seq,true,.85)}
 function act(id){
  if(id==='A'||id==='B')choose(id,false);
  else if(id==='playA'||id==='playB')choose(id.at(-1),true);
  else if(id==='live'){reset();mode='live';seq=A.slice();index=8;replay=false;paused=false;due=performance.now()+240;update();request(seq,true,.85)}
  else if(id==='pause'){
   if(paused){paused=false;if(mode!=='live'&&!replay){mode='live';seq=shownSeq.slice();index=seq.length}due=performance.now()+220}
   else{reset();paused=true;seq=shownSeq.slice();index=mode==='live'?index:seq.length;waitingReplay=false}
   update();
  }else if(id==='flat'){reset();flat=!flat;seq=shownSeq.slice();waitingReplay=replay;update();request(seq,true,flat?.85:lastJob?.time??.85)}
 }
 root.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action)));
 stage.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();act('pause')}});
 off.addEventListener('webglcontextlost',e=>{e.preventDefault();if(renderer==='WebGL2'){renderer='Canvas／CPU 真極小曲面';request(seq,true,.85)}})
 update();request(seq,true,.85);animation=requestAnimationFrame(tick);
})();
})();