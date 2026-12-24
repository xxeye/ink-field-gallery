const A=[5.2,7.1,4.7,9.4,3.3,8.1,6.4,5.8],B=[5.2,7.1,4.7,3.3,9.4,8.1,5.8,6.4];
const NX=16,NY=14,N=NX*NY,SC=10000000,PAL=[[20,35,47],[193,149,69],[223,221,205]],ACC=[159,78,46];
const SQ=x=>x*x,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const INIT=new Float64Array(N*2);for(let i=0;i<N;i++){INIT[i*2]=3*((i%NX+.5)/NX-.5);INIT[i*2+1]=1.88*((Math.floor(i/NX)+.5)/NY-.5)}
function quantile(q,mem,j){
 // Python mesh.dens field=4: three real densities sampled on a fixed grid; marginal and conditional CDFs.
 const nx=129,ny=97,x=Array.from({length:nx},(_,i)=>-1.5+3*i/(nx-1)),y=Array.from({length:ny},(_,i)=>-.94+1.88*i/(ny-1)),r=(q-6.25)/6.25,Z=new Float64Array(nx*ny),m=new Float64Array(nx);
 for(let a=0;a<ny;a++)for(let b=0;b<nx;b++){
  let X=x[b],Y=y[a],z=.11+1.8*Math.exp(-SQ((X+.60-.15*mem)/.58)-SQ((Y-.40+.16*r)/.35));
  z+=1.5*Math.exp(-SQ((X-.85+.13*mem)/.49)-SQ((Y+.35+.10*r)/.44))+.85*Math.exp(-SQ((X+.60)/.43)-SQ((Y+.63)/.27));
  Z[a*nx+b]=z;m[b]+=z
 }
 const cdf=a=>{let s=0;const out=new Float64Array(a.length);for(let i=0;i<a.length;i++){s+=a[i];out[i]=s-.5*a[i]}for(let i=0;i<a.length;i++)out[i]/=s;return out};
 function interp(v,k,a){if(v<=k[0])return a[0];if(v>=k[k.length-1])return a[a.length-1];let lo=0,hi=k.length-1;while(hi-lo>1){let mid=(lo+hi)>>1;if(k[mid]<=v)lo=mid;else hi=mid}return a[lo]+(a[hi]-a[lo])*((v-k[lo])/(k[hi]-k[lo]))}
 let c=cdf(m),xs=Array.from({length:NX},(_,i)=>interp((i+.5)/NX,c,x)),target=new Float64Array(N*2);
 for(let i=0;i<NX;i++){let xx=xs[i],k=Math.max(0,Math.min(nx-2,Math.floor((xx+1.5)/(3/(nx-1))))),f=(xx-x[k])/(x[k+1]-x[k]),cy=new Float64Array(ny);
  for(let a=0;a<ny;a++)cy[a]=Z[a*nx+k]*(1-f)+Z[a*nx+k+1]*f;let rc=cdf(cy);
  for(let a=0;a<NY;a++){const idx=(a*NX+i)*2;target[idx]=xx;target[idx+1]=interp((a+.5)/NY,rc,y)}
 }return target
}
function hungarian(src,tgt){
 let C=new Float64Array(N*N);for(let i=0;i<N;i++)for(let j=0;j<N;j++)C[i*N+j]=Math.floor((SQ(src[i*2]-tgt[j*2])+SQ(src[i*2+1]-tgt[j*2+1]))*SC+.5);
 let u=new Float64Array(N+1),v=new Float64Array(N+1),p=new Int32Array(N+1),way=new Int32Array(N+1);
 for(let i=1;i<=N;i++){p[0]=i;let j0=0,used=new Uint8Array(N+1),minv=new Float64Array(N+1).fill(1e15);
  do{used[j0]=1;let i0=p[j0],delta=1e15,j1=0;
   for(let j=1;j<=N;j++)if(!used[j]){let cur=C[(i0-1)*N+j-1]-u[i0]-v[j];if(cur<minv[j]){minv[j]=cur;way[j]=j0}if(minv[j]<delta){delta=minv[j];j1=j}}
   for(let j=0;j<=N;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta}else minv[j]-=delta;j0=j1;
  }while(p[j0]!==0);
  do{let j1=way[j0];p[j0]=p[j1];j0=j1}while(j0)
 }const cc=new Int32Array(N);for(let j=1;j<=N;j++)cc[p[j]-1]=j-1;
 let target=new Float64Array(N*2),b=new Float64Array(N),cost=0,dual=0;
 for(let i=0;i<N;i++){let j=cc[i];target[2*i]=tgt[2*j];target[2*i+1]=tgt[2*j+1];b[i]=-.5*(SQ(target[2*i])+SQ(target[2*i+1]))+v[j+1]/(2*SC);cost+=C[i*N+j];dual+=u[i+1]+v[i+1]}
 if(cost!==dual)throw Error('duality gap');
 return {target,b,cost,cc,C,u,v}
}
function engine(){
 let seq=[],mem=0,src=INIT.slice(),b0=new Float64Array(N),travel=new Float64Array(N),last=null;
 for(let i=0;i<N;i++)b0[i]=-.5*(SQ(src[2*i])+SQ(src[2*i+1]));
 const initb=b0.slice();
 function reset(){seq=[];mem=0;src=INIT.slice();b0=initb.slice();travel=new Float64Array(N);last=null}
 function update(a){
  if(seq.length>a.length||seq.some((q,i)=>q!==a[i]))reset();
  for(let j=seq.length;j<a.length;j++){if(last){src=last.target;b0=last.b;for(let i=0;i<N;i++)travel[i]+=Math.hypot(last.target[2*i]-last.src[2*i],last.target[2*i+1]-last.src[2*i+1])}
   let q=a[j];mem=.64*mem+.36*(q-6.25);let h=hungarian(src,quantile(q,mem,j+1));last={...h,src,b0,travel:travel.slice()};seq.push(q)
  }if(!last)throw Error('empty');return last
 }
 function state(a,frac){
  let h=update(a),z=new Float64Array(N*2),b=new Float64Array(N),travel_=new Float64Array(N),mag=new Float64Array(N),group=new Uint8Array(N);
  for(let i=0;i<N;i++){
   let x=h.src[2*i],y=h.src[2*i+1],X=h.target[2*i],Y=h.target[2*i+1];z[2*i]=frac===0?x:frac===1?X:x*(1-frac)+X*frac;z[2*i+1]=frac===0?y:frac===1?Y:y*(1-frac)+Y*frac;
   b[i]=frac===0?h.b0[i]:frac===1?h.b[i]:h.b0[i]*(1-frac)+h.b[i]*frac;travel_[i]=h.travel[i]+frac*Math.hypot(X-x,Y-y);
   let dx=z[2*i]-INIT[2*i],dy=z[2*i+1]-INIT[2*i+1];mag[i]=Math.hypot(dx,dy);let d=dx+.6*dy;group[i]=d>.10?1:d<-.10?0:2;
  }return {z,b,travel:travel_,mag,group,cost:h.cost,cc:h.cc,C:h.C,u:h.u,v:h.v}
 }
 return {state}
}
const constants={angle:-.18,cx:.51,cy:.51,sx:1.10,sy:1.08,freq:37,blend:.18,macroperiod:9,bands:.045,ink:.85,paperstrength:.20,diffreq:52,detail:.25};
function fieldFromState(st,w=390,h=247){
 const {z,b,travel,mag,group,cost}=st,p=constants;let size=w*h,A1=new Uint8Array(size*4),A2=new Uint8Array(size*4),mat=new Uint8Array(size),cycle=new Uint8Array(size),win=new Uint16Array(size);
 let co=Math.cos(p.angle),si=Math.sin(p.angle),ixx=new Float64Array(w),iyy=new Float64Array(w),jyx=new Float64Array(h),jyy=new Float64Array(h);
 for(let i=0;i<w;i++){let x=((i+.5)/w-p.cx)*3.2/p.sx;ixx[i]=x*co;iyy[i]=-x*si}
 for(let j=0;j<h;j++){let y=((j+.5)/h-p.cy)*2.04/p.sy;jyx[j]=y*si;jyy[j]=y*co}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const X=ixx[x]+jyx[y],Y=iyy[x]+jyy[y],i=y*w+x,t=i*4;let best=-1e10,who=0;
  for(let k=0;k<N;k++){let s=X*z[2*k]+Y*z[2*k+1]+b[k];if(s>best){best=s;who=k}}
  // Initial uniform grid is exactly the unweighted Voronoi of its source sites (ties go to lower index).
  let xx=clamp(Math.ceil((X/3+.5)*NX-1),0,NX-1),yy=clamp(Math.ceil((Y/1.88+.5)*NY-1),0,NY-1),old=yy*NX+xx;
  let oldval=X*INIT[2*old]+Y*INIT[2*old+1]-.5*(SQ(INIT[2*old])+SQ(INIT[2*old+1]));let m=group[who],chg=who!==old&&m!==group[old],dif=best-oldval,phase=(best+p.blend*dif)*p.freq,phase2=dif*p.diffreq;
  let ma=(Math.floor(phase/p.macroperiod)%2+2)%2===0,g=clamp(travel[who],.18,.9)*(m===2?p.paperstrength:1),g2=chg?clamp(mag[who]*3,.1,.85)*p.detail:0;
  let q=clamp(Math.floor((phase+20)*256+.5),0,65535),r=clamp(Math.floor((phase2+50)*256+.5),0,65535);
  mat[i]=m;cycle[i]=chg?1:0;win[i]=who;A1[t]=m+3*Number(ma)+6*Number(chg);A1[t+1]=q>>8;A1[t+2]=q&255;A1[t+3]=Math.floor(g*255+.5000000001);A2[t]=r>>8;A2[t+1]=r&255;A2[t+2]=Math.floor(g2*255+.5000000001);A2[t+3]=Math.floor(clamp(mag[who]*10,0,1)*255+.5);
 }
 return {w,h,T1:A1,T2:A2,mat,cycle,win,cost,st}
}
function cpu(r,light=0,time=0,style=0){
 let {w,h,T1:a,T2:b}=r,n=w*h,out=new Uint8ClampedArray(n*4),P=i=>(a[i*4+1]*256+a[i*4+2])/256-20,Q=i=>(b[i*4]*256+b[i*4+1])/256-50,p=constants;
 for(let j=0;j<n;j++){let x=j%w,y=j/w|0,l=x?j-1:j,rr=x<w-1?j+1:j,t=y?j-w:j,bb=y<h-1?j+w:j,i=j*4,m=a[i]%3,macro=(a[i]/3|0)%2,cycle=a[i]/6|0,ph=P(j),ph2=Q(j),g=Math.hypot((P(rr)-P(l))*(x===0||x===w-1?1:.5),(P(bb)-P(t))*(y===0||y===h-1?1:.5)),aa=clamp(g*.60,.008,.25),line=clamp((.038+aa-Math.abs(ph-Math.round(ph)))/(2*aa),0,1)*(1-clamp((g-.17)/.46,0,1));
 let col=PAL[m].map(c=>c*(1-p.bands*macro)),ink=col.reduce((a,b)=>a+b,0)>330?[26,47,49]:[223,211,187],alpha=a[i+3]/255*line*p.ink,
 g2=Math.hypot((Q(rr)-Q(l))*(x===0||x===w-1?1:.5),(Q(bb)-Q(t))*(y===0||y===h-1?1:.5)),aa2=clamp(g2*.60,.01,.25),l2=clamp((.045+aa2-Math.abs(ph2-Math.round(ph2)))/(2*aa2),0,1)*(1-clamp((g2-.15)/.44,0,1)),alpha2=l2*b[i+2]/255,
 v=ph2*.38+.45,dd=Math.abs(v-Math.floor(v)-(.50+.38*Math.sin(time*1.3))),glow=Math.exp(-SQ(Math.min(dd,1-dd)/.115))*cycle*(b[i+3]/255)*light;
 for(let k=0;k<3;k++)out[i+k]=clamp((col[k]*(1-alpha)+ink[k]*alpha)*(1-alpha2)+ACC[k]*alpha2+glow*[44,29,10][k]*(1+.5*style),0,255);out[i+3]=255
 }return out
}
export {A,B,N,SC,PAL,INIT,quantile,hungarian,engine,fieldFromState,cpu,constants};
