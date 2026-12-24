(function(){function makeHopfEngine(){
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

(function(){const cn=document.getElementById('preview-web-hopf-sheets'),poster=document.getElementById('cover-web-hopf-sheets');if(!cn||!poster||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const eng=makeHopfEngine(),ctx=cn.getContext('2d'),W=cn.width,H=cn.height;let visible=false,working=false,seq=eng.A.slice(),seed=198041,frame=0;const code='const makeHopfEngine='+makeHopfEngine.toString()+';const eng=makeHopfEngine();onmessage=e=>{const a=e.data;const rgba=eng.render(a.seq,a.t,a.w,a.h,1,0);postMessage(rgba,[rgba.buffer])}';let wk;try{wk=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})))}catch(e){}function accept(px){working=false;if(!visible)return;const v=new Uint8ClampedArray(px);ctx.putImageData(new ImageData(v,W,H),0,0);let hash=2166136261;for(let x of v)hash=Math.imul(hash^x,16777619);cn.dataset.hash=String(hash>>>0);cn.dataset.frame=String(++frame);poster.hidden=true;cn.hidden=false}if(wk)wk.onmessage=e=>accept(e.data);function run(){if(!visible||working)return;working=true;if(frame){seed=(Math.imul(seed,1664525)+1013904223)>>>0;seq=seq.slice(-7);seq.push(Math.round((2.5+7*seed/4294967296)*10)/10)}if(wk)wk.postMessage({seq,t:performance.now()*.001,w:W,h:H});else setTimeout(()=>accept(eng.render(seq,performance.now()*.001,W,H,1,0)),0)}new IntersectionObserver(es=>{visible=es.some(e=>e.isIntersecting);if(visible)run()},{rootMargin:"40px"}).observe(cn.parentElement);setInterval(run,900)})();})();