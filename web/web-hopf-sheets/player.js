const HOPF_VERT="#version 300 es\nvoid main(){vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(pos*2.0-1.0,0,1);}\n";const HOPF_FRAG="#version 300 es\nprecision highp float;\nprecision highp sampler2D;\nuniform sampler2D uBase,uMeta;\nuniform vec2 uSize;\nuniform float uTime,uStrength;\nout vec4 frag;\nvoid main(){\n ivec2 p=ivec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);\n vec3 b=texelFetch(uBase,p,0).rgb;\n vec4 m=texelFetch(uMeta,p,0);\n float wave=.5+.5*sin(6.28318530718*m.b-1.8*uTime);\n float a=(m.r>.5 && m.g>0.)?min(.85,m.g*(.16+.33*wave)*(.63+.37*m.a)*uStrength):0.;\n vec3 c=vec3(255.,219.+21.*m.a,145.+75.*m.a)/255.;\n frag=vec4(mix(b,c,a),1.);\n}\n";
function makeHopfEngine(){
 const PI=Math.PI,TAU=2*PI,A=[2.8,5.1,4.7,9.6,8.3,3.9,6.4,9.2],B=[2.8,5.1,4.7,3.9,9.2,6.4,8.3,9.6],pal=[[237,229,208],[206,192,160],[84,115,107],[31,69,72],[16,35,41],[181,67,40]],clp=x=>Math.max(0,Math.min(1,x)),mod=(x,s)=>((x%s)+s)%s;
 const BASE=[[.38,.58,.72],[-.72,.42,.51],[.16,-.95,.16]].map(v=>{let n=Math.hypot(...v);return v.map(x=>x/n)});
 const V=[
  {view:[.37,-.12,3,-.42,.17,.41],cam:[-.36,.62,.3],depth:.55},
  {view:[.31,-.12,2.72,-.42,.17,.41],cam:[-.36,.62,.3],depth:.55},
  {view:[.36,-.11,3.46,-.48,.15,.41],cam:[-.36,.62,.3],depth:.65},
  {view:[.43,-.16,3,-.56,.08,.45],cam:[-.31,.66,.33],depth:.62}
 ];
 const pairs=[[0,2],[1,3],[0,1],[2,3],[0,3],[1,2]];
 const matI=n=>Array.from({length:n*n},(_,i)=>i%(n+1)===0?1:0);
 function matmul(a,b,n){let c=new Float64Array(n*n);for(let i=0;i<n;i++)for(let j=0;j<n;j++)for(let k=0;k<n;k++)c[i*n+j]+=a[i*n+k]*b[k*n+j];return c}
 const G=(i,j,t)=>{let r=matI(4),c=Math.cos(t),s=Math.sin(t);r[i*4+i]=r[j*4+j]=c;r[i*4+j]=-s;r[j*4+i]=s;return r};
 function frame(seq){let q=matmul(G(0,3,.31),G(1,2,-.44),4),mem=4.8;seq.forEach((v,k)=>{let x=v??0,[i,j]=pairs[k%6],[a,b]=pairs[(k+2)%6];q=matmul(matmul(G(i,j,.12+.057*x+.024*mem),G(a,b,-.045*x+.028*mem),4),q,4);mem=.61*mem+.39*x});return q}
 function R3(ax,ay,az){let c=Math.cos,s=Math.sin;return matmul(matmul([c(az),-s(az),0,s(az),c(az),0,0,0,1],[c(ay),0,s(ay),0,1,0,-s(ay),0,c(ay)],3),[1,0,0,0,c(ax),-s(ax),0,s(ax),c(ax)],3)}
 function arr(n){return new Float64Array(n)}
 function fields(seq,w,h,opt){
  const Q=frame(seq),old=frame(seq.slice(0,-1)),R=R3(...opt.cam),[cx,cy,span,ang,shear,z0]=opt.view,C=Math.cos(ang),S=Math.sin(ang),N=w*h;
  const b0=arr(N),b1=arr(N),b2=arr(N),o0=arr(N),o1=arr(N),p0=arr(N),p1=arr(N),m0=arr(N),m1=arr(N),zv=arr(N),mer=arr(N),ph=arr(N),slope=arr(N);
  let b=[0,0,0],q=[0,0,0,0],u=[0,0,0,0],P=[0,0,0],H=[0,0,0];
  function field(X,Y,z,Q0,full){
   let x=(X+shear*Y)*C-Y*S+cx,y=(X+shear*Y)*S+Y*C+cy;
   for(let i=0;i<3;i++)P[i]=R[i*3]*x+R[i*3+1]*y+R[i*3+2]*z;
   let den=1+P[0]*P[0]+P[1]*P[1]+P[2]*P[2];
   for(let i=0;i<3;i++)u[i]=2*P[i]/den;u[3]=(den-2)/den;
   for(let i=0;i<4;i++)q[i]=Q0[i*4]*u[0]+Q0[i*4+1]*u[1]+Q0[i*4+2]*u[2]+Q0[i*4+3]*u[3];
   let [a,bv,c,d]=q;H[0]=2*(a*c+bv*d);H[1]=2*(bv*c-a*d);H[2]=a*a+bv*bv-c*c-d*d;
   for(let i=0;i<3;i++)b[i]=H[0]*BASE[i][0]+H[1]*BASE[i][1]+H[2]*BASE[i][2];
   if(full){let jq=[-bv,a,-d,c],v=[0,0,0,0];for(let i=0;i<4;i++)v[i]=jq[0]*Q0[i]+jq[1]*Q0[4+i]+jq[2]*Q0[8+i]+jq[3]*Q0[12+i];
     let dn=Math.max(1-u[3],1e-12),tx=(v[0]*dn+u[0]*v[3])/(dn*dn),ty=(v[1]*dn+u[1]*v[3])/(dn*dn),tz=(v[2]*dn+u[2]*v[3])/(dn*dn);
     return (tx*R[2]+ty*R[5]+tz*R[8])/Math.max(1e-12,Math.hypot(tx,ty,tz))
   }
   return 0
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let k=y*w+x,X=((x+.5)/w-.5)*span,Y=(.5-(y+.5)/h)*span*h/w;
   slope[k]=field(X,Y,z0,Q,true);b0[k]=b[0];b1[k]=b[1];b2[k]=b[2];zv[k]=H[2];mer[k]=Math.sin(Math.atan2(H[1],H[0])*13);ph[k]=Math.sin(Math.atan2(q[1],q[0])*17);
   field(X,Y,z0,old,false);o0[k]=b[0];o1[k]=b[1];
   field(X,Y,z0+opt.depth,Q,false);p0[k]=b[0];p1[k]=b[1];
   field(X,Y,z0-opt.depth,Q,false);m0[k]=b[0];m1[k]=b[1];
  }
  return {Q,R,b0,b1,b2,o0,o1,p0,p1,m0,m1,zv,mer,ph,slope}
 }
 function grad(a,k,x,y,w,h){
  let gx=x===0?a[k+1]-a[k]:x===w-1?a[k]-a[k-1]:(a[k+1]-a[k-1])*.5;
  let gy=y===0?a[k+w]-a[k]:y===h-1?a[k]-a[k-w]:(a[k+w]-a[k-w])*.5;
  return Math.hypot(gx,gy)
 }
 function tex(seq,w,h,varid=0){
  let opt=V[varid],F=fields(seq,w,h,opt),N=w*h,base=new Float64Array(N*3),meta=new Uint8Array(N*4),cov=arr(N),phase=arr(N),dep=arr(N),{Q,R,b0,b1,b2,o0,o1,p0,p1,m0,m1,zv,mer,ph,slope}=F;
  function line(a,k,x,y,val,width){return clp(1-Math.abs(a[k]-val)/Math.max(grad(a,k,x,y,w,h)*width,1e-8))}
  function grid(a,k,x,y,step,width){return clp(1-Math.abs(mod(a[k]+step*.5,step)-step*.5)/Math.max(grad(a,k,x,y,w,h)*width,1e-8))}
  function paint(k,c,t){if(!t)return;let j=k*3;for(let i=0;i<3;i++)base[j+i]+= (pal[c][i]-base[j+i])*t}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let k=y*w+x,j=k*3,a=b0[k]>.22,b=b1[k]>.19,c=b2[k]>.20,oa=o0[k]>.22,ob=o1[k]>.19,ap=p0[k]>.22,bp=p1[k]>.19,am=m0[k]>.22,bm=m1[k]>.19,change=a!==oa||b!==ob,un=a||b;
   base[j]=pal[0][0];base[j+1]=pal[0][1];base[j+2]=pal[0][2];meta[k*4]=change?255:0;
   paint(k,1,(am||bm)*.87);paint(k,3,(ap&&!am)*.96);paint(k,2,(bp&&!bm)*.91);paint(k,4,(a&&ap&&am)*.97);paint(k,5,(a&&ap&&!am&&b)*.97);paint(k,0,(b&&bp&&bm)*.94);paint(k,4,(a&&!ap&&!am)*.92);
   let g=Math.max(grid(zv,k,x,y,.075,.67),line(mer,k,x,y,0,.72));
   paint(k,2,g*.53*(un||oa));paint(k,1,line(ph,k,x,y,0,.7)*.16*((a&&b)||change));
   paint(k,1,line(b0,k,x,y,.22,.9)*.25);paint(k,1,line(b1,k,x,y,.19,.9)*.25);paint(k,1,line(b2,k,x,y,.20,.9)*.25);
   paint(k,2,grid(slope,k,x,y,.085,.65)*un*.6)
  }
  let seg=[],[cx,cy,span,ang,shear,z0]=opt.view,ca=Math.cos(ang),sa=Math.sin(ang),lim=Math.max(w,h)*8;
  function project(base,t){
   let [hx,hy,hz]=base,r=Math.sqrt(Math.max(0,(1+hz)/2)),a0=r,b0=0,c0=r<1e-12?1:hx/(2*r),d0=r<1e-12?0:-hy/(2*r),ct=Math.cos(t),st=Math.sin(t),v=[a0*ct-b0*st,a0*st+b0*ct,c0*ct-d0*st,c0*st+d0*ct],q=[0,0,0,0];
   for(let i=0;i<4;i++)q[i]=v[0]*Q[i]+v[1]*Q[4+i]+v[2]*Q[8+i]+v[3]*Q[12+i];
   let dn=1-q[3],X=q[0]/dn,Y=q[1]/dn,Z=q[2]/dn;
   let px=X*R[0]+Y*R[3]+Z*R[6]-cx,py=X*R[1]+Y*R[4]+Z*R[7]-cy,pz=X*R[2]+Y*R[5]+Z*R[8]-z0;
   let v1=-px*sa+py*ca,u1=px*ca+py*sa-shear*v1;return[(u1/span+.5)*w,(.5-v1/(span*h/w))*h,pz]
  }
  for(let i=0;i<148;i++){let z=1-2*(i+.5)/148,a=i*PI*(3-Math.sqrt(5)),r=Math.sqrt(1-z*z),b=[r*Math.cos(a),r*Math.sin(a),z],scores=BASE.map(v=>v[0]*b[0]+v[1]*b[1]+v[2]*b[2]),best=Math.max(...scores),k=scores.indexOf(best);if(best<.22)continue;let u=project(b,0);
   for(let j=0;j<240;j++){let v=project(b,(j+1)*TAU/240),depth=(u[2]+v[2])*.5;
    if([...u,...v].every(Number.isFinite)&&Math.max(...u.map(Math.abs),...v.map(Math.abs))<=lim&&Math.hypot(u[0]-v[0],u[1]-v[1])<=w*.16&&depth<=.17&&depth>=-.25&&Math.max(u[0],v[0])>=0&&Math.min(u[0],v[0])<=w&&Math.max(u[1],v[1])>=0&&Math.min(u[1],v[1])<=h)seg.push([depth,u,v,[2,1,5][k],j/240]);u=v;
   }
  }
  seg.sort((a,b)=>a[0]-b[0]);let rad=Math.max(.33,w/600*.44*.67);
  for(let [z,u,v,col,t]of seg){
   let x0=Math.max(0,Math.floor(Math.min(u[0],v[0])-rad-1)),x1=Math.min(w,Math.ceil(Math.max(u[0],v[0])+rad+1)),y0=Math.max(0,Math.floor(Math.min(u[1],v[1])-rad-1)),y1=Math.min(h,Math.ceil(Math.max(u[1],v[1])+rad+1));
   let dx=v[0]-u[0],dy=v[1]-u[1],den=Math.max(1e-20,dx*dx+dy*dy);
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){let k=y*w+x,a=clp(((x+.5-u[0])*dx+(y+.5-u[1])*dy)/den),ds=Math.hypot(x+.5-u[0]-a*dx,y+.5-u[1]-a*dy),al=clp(rad+.5-ds)*.75;if(!al)continue;
    paint(k,col,al);cov[k]=Math.max(cov[k],al);phase[k]=mod(t+a/240,1);dep[k]=clp((z+.25)/.42)
   }
  }
  let tx=new Uint8Array(N*3);for(let k=0;k<N;k++){for(let i=0;i<3;i++)tx[3*k+i]=Math.round(Math.max(0,Math.min(255,base[3*k+i])));meta[k*4+1]=Math.round(255*cov[k]);meta[k*4+2]=Math.round(255*phase[k]);meta[k*4+3]=Math.round(255*dep[k]);}
  return {base:tx,meta,segments:seg.length}
 }
 function finish(base,meta,time=.85,strength=1){
  let N=base.length/3,o=new Uint8ClampedArray(N*4);for(let k=0;k<N;k++){let j=k*4,c=meta[j+1]/255,phase=meta[j+2]/255,dep=meta[j+3]/255,wave=.5+.5*Math.sin(TAU*phase-1.8*time),a=meta[j]>127&&c>0?Math.min(.85,c*(.16+.33*wave)*(.63+.37*dep)*strength):0;let color=[255,219+21*dep,145+75*dep];for(let i=0;i<3;i++)o[j+i]=Math.round(base[k*3+i]+(color[i]-base[k*3+i])*a);o[j+3]=255}return o
 }
 function render(seq,time,w,h,strength=1,varid=0){let a=tex(seq,w,h,varid);return finish(a.base,a.meta,time,strength)}
 return{A,B,frame,tex,finish,render};
}
if(typeof module!=='undefined')module.exports=makeHopfEngine;

(function(){
 const root=document.querySelector('[data-hopf-player]');if(!root)return;
 const stage=root.querySelector('.hopf-stage'),cn=stage.querySelector('canvas'),poster=stage.querySelector('img'),status=root.querySelector('[data-status]'),data=root.querySelector('[data-data]'),labels=[...stage.querySelectorAll('.hopf-label')],ctx=cn.getContext('2d',{alpha:false});
 const eng=makeHopfEngine(),A=eng.A,B=eng.B,params=new URLSearchParams(location.search),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let paused=reduce||params.has('still'),mode=paused?'A':'live',flat=false,seq=A.slice(),shownSeq=seq.slice(),target=A.slice(),replay=false,index=8;
 let lastDrawBlend=-1,renderer='WebGL2',gl=null,program=null,worker=null,busy=false,queued=null,epoch=0,requestId=0,shownId=0,lastJob=null,waitingReplay=false,due=performance.now()+200,seed=0x541a37,animation=0,blendStart=0,blendDuration=135,hasImage=false;
 const small=innerWidth<620, motionW=small?390:600, stillW=small?390:1200;let W=motionW,H=Math.round(W*760/1200);cn.width=W;cn.height=H;
 const off=document.createElement('canvas'),p=document.createElement('canvas'),n=document.createElement('canvas');for(let c of [off,p,n]){c.width=W;c.height=H}
 function h32(bytes){let x=2166136261;for(let v of bytes)x=Math.imul(x^v,16777619);return x>>>0}
 function setupGL(){
  if(params.has('cpu'))return false;
  try{
   gl=off.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return false;
   const compile=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
   program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,HOPF_VERT));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,HOPF_FRAG));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.viewport(0,0,W,H);return true;
  }catch(e){console.warn('Hopf shader fallback',String(e));return false}
 }
 let glTextures=null;
 function setupWorker(){
  try{
   const src='const makeHopfEngine='+makeHopfEngine.toString()+';const eng=makeHopfEngine();onmessage=e=>{const j=e.data;try{const t=eng.tex(j.seq,j.w,j.h,0),rgba=eng.finish(t.base,t.meta,j.time,j.finish);postMessage({j,base:t.base,meta:t.meta,rgba,segments:t.segments},[t.base.buffer,t.meta.buffer,rgba.buffer])}catch(err){postMessage({j,error:String(err)})}}';
   worker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
   worker.onmessage=e=>{busy=false;const {j,base,meta,rgba,segments,error}=e.data;if(!error&&j.epoch===epoch)complete(j,base,meta,rgba,segments);else if(error&&j.epoch===epoch)status.textContent='實算未完成，保留上一幅';if(queued){const q=queued;queued=null;launch(q)}};
   worker.onerror=e=>{worker=null;busy=false;if(queued){const q=queued;queued=null;launch(q)}};
  }catch(e){worker=null}
 }
 function complete(j,base,meta,rgba,segments){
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
   }catch(e){console.warn('GL texture fallback',String(e));renderer='Canvas／CPU 真纖維'}
  }
  accept(j,null,new ImageData(new Uint8ClampedArray(rgba),j.w,j.h));
 }
 if(!setupGL())renderer='Canvas／CPU 真纖維';
 setupWorker();
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.round((2.5+7.0*(seed/4294967296))*10)/10}
 const sum=s=>s.reduce((k,v)=>k+(v||0),0);
 function update(){
   root.dataset.mode=mode;root.dataset.paused=String(paused);root.dataset.inputIndex=String(index);root.dataset.seq=JSON.stringify(seq);root.dataset.renderer=renderer;root.dataset.flat=String(flat);
   status.textContent=renderer+' · '+(mode==='live'?'8筆連續滑窗，200 ms輸入目標':mode+' 固定'+(replay?'逐筆重播':(!small&&W===stillW?' · 1200px 定格':'')))+' · '+(paused?'已暫停':'運行中')+(flat?' · 無光':' · 新改變纖維局部光')+(renderer.startsWith('Canvas')?' · 畫面按實算完成更新':'');
   data.textContent='畫面：'+(shownSeq.length?shownSeq.map(x=>x==null?'—':x.toFixed(1)).join(' · '):'初始旋轉')+' ｜總量 '+sum(shownSeq).toFixed(1)+(mode==='live'&&JSON.stringify(seq)!==JSON.stringify(shownSeq)?' ｜最新輸入 '+(seq.at(-1)??0).toFixed(1):'');
   const bp=root.querySelector('[data-action="pause"]');bp.textContent=paused?'繼續':'暫停';bp.setAttribute('aria-pressed',String(paused));
   const fb=root.querySelector('[data-action="flat"]');fb.textContent=flat?'開啟局部光':'平光';fb.setAttribute('aria-pressed',String(flat));
 }
 function launch(j){
  busy=true;
  if(worker)worker.postMessage(j);
  else setTimeout(()=>{try{const t=eng.tex(j.seq,j.w,j.h,0),px=eng.finish(t.base,t.meta,j.time,j.finish);busy=false;if(j.epoch===epoch)complete(j,t.base,t.meta,px,t.segments)}catch(e){busy=false;status.textContent='實算未完成，保留上一幅'}if(queued){const q=queued;queued=null;launch(q)}},0);
 }
 function request(s,instant=false,time=.85){
  const rw=paused&&mode!=='live'&&!replay?stillW:motionW;const j={id:++requestId,epoch,seq:s.slice(),w:rw,h:Math.round(rw*760/1200),finish:flat?0:1,time,instant};if(busy)queued=j;else launch(j);
 }
 function luma(r,g,b){function c(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}return .2126*c(r)+.7152*c(g)+.0722*c(b)}
 const choices=[[.925,.085,'r'],[.925,.77,'r'],[.075,.085,'l'],[.075,.77,'l'],[.66,.09,'r'],[.33,.09,'l'],[.66,.75,'r'],[.33,.75,'l'],[.90,.40,'r'],[.10,.42,'l'],[.20,.70,'l'],[.27,.68,'l'],[.37,.70,'l'],[.45,.72,'l']];
 function setType(px,s){
   const nums=[sum(s).toFixed(1),s.length&&s.at(-1)!=null?s.at(-1).toFixed(1):'—'],caps=['合成總量',s.length&&s.at(-1)!=null?'末筆':'末筆未記錄'];let used=[],results=[];
   const cand=[[22,32,34],[244,238,217]],cl=cand.map(x=>luma(...x));let boxContext=n.getContext('2d');
   for(let i=0;i<2;i++){
     let el=labels[i];el.querySelector('strong').textContent=nums[i];el.querySelector('small').textContent=caps[i];
     let font=(i?22:30)*W/600,lab=Math.max(10,11*W/600);
     boxContext.font='bold '+font+'px system-ui,sans-serif';let bw=Math.ceil(Math.max(boxContext.measureText(nums[i]).width,caps[i].length*lab)+8*W/600),bh=Math.ceil(font*1.32+lab*1.4+6*W/600);
     let order=i?[10,11,12,13,3,1,7,6,9,8,2,0,5,4]:[0,2,4,5,1,3,6,7,8,9],best=null;
     for(let k of order){let [X,Y,side]=choices[k],x=Math.round(X*W)-(side==='r'?bw:0),y=Math.round(Y*H),r=x+bw,b=y+bh;
      if(x<0||y<0||r>=W||b>=H||used.some(z=>!(r+.025*W<z.x||x>z.r+.025*W||b+.025*H<z.y||y>z.b+.025*H)))continue;
      let hits=[0,0],cnt=0;for(let yy=y;yy<b;yy+=2)for(let xx=x;xx<r;xx+=2){let j=(yy*W+xx)*4,L=luma(px[j],px[j+1],px[j+2]);cnt++;for(let c=0;c<2;c++)if((Math.max(L,cl[c])+.05)/(Math.min(L,cl[c])+.05)>=4.5)hits[c]++}
      let color=hits[0]>=hits[1]?0:1,score=hits[color]/cnt;
      if(score>=.94){best={x,y,r,b,side,color,score,backup:false};break}
     }
     if(!best){const [X,Y,side]=choices[i?3:0],x=Math.round(X*W)-(side==='r'?bw:0),y=Math.round(Y*H);best={x,y,r:x+bw,b:y+bh,side,color:0,score:0,backup:true}}
     used.push(best);results.push(best);el.style.left=(best.x/W*100)+'%';el.style.top=(best.y/H*100)+'%';el.style.color='rgb('+cand[best.color].join(',')+')';el.style.textAlign=best.side==='r'?'right':'left';el.dataset.backup=String(best.backup);el.hidden=false;
   }
   root.dataset.labels=JSON.stringify(results.map(x=>({score:x.score,backup:x.backup,x:x.x,y:x.y})));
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
    while(t>=due&&steps<30){seq=seq.slice(-7);seq.push(rand());index++;due+=200;changed=true;steps++}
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
  else if(id==='live'){reset();mode='live';seq=A.slice();index=8;replay=false;paused=false;due=performance.now()+200;update();request(seq,true,.85)}
  else if(id==='pause'){
   if(paused){paused=false;if(mode!=='live'&&!replay){mode='live';seq=shownSeq.slice();index=seq.length}due=performance.now()+220}
   else{reset();paused=true;seq=shownSeq.slice();index=mode==='live'?index:seq.length;waitingReplay=false}
   update();
  }else if(id==='flat'){reset();flat=!flat;seq=shownSeq.slice();waitingReplay=replay;update();request(seq,true,flat?.85:lastJob?.time??.85)}
 }
 root.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action)));
 stage.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();act('pause')}});
 off.addEventListener('webglcontextlost',e=>{e.preventDefault();if(renderer==='WebGL2'){renderer='Canvas／CPU 真纖維';request(seq,true,.85)}})
 update();request(seq,true,.85);animation=requestAnimationFrame(tick);
})();
