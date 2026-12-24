export const A=[4.2,5.8,6.1,8.2,3.7,7.9,9.1,5.0],B=[4.2,5.8,6.1,9.1,3.7,7.9,8.2,5.0];
const N=256,NN=N*N,PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ss=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a*(1-t)+b*t, mod=(x,n)=>((x%n)+n)%n;
function oneDim(x,inverse=false){
 const n=x.length,h=n/2,out=new Float64Array(n),e=new Float64Array(h),d=new Float64Array(h);
 if(!inverse){
   for(let j=0;j<h;j++)e[j]=x[2*j];
   for(let j=0;j<h;j++)d[j]=x[2*j+1]-.5*(e[j]+e[(j+1)%h]);
   for(let j=0;j<h;j++){out[j]=e[j]+.25*(d[j]+d[(j+h-1)%h]);out[h+j]=d[j]}
 }else{
   for(let j=0;j<h;j++)d[j]=x[h+j];
   for(let j=0;j<h;j++)e[j]=x[j]-.25*(d[j]+d[(j+h-1)%h]);
   for(let j=0;j<h;j++){out[2*j]=e[j];out[2*j+1]=d[j]+.5*(e[j]+e[(j+1)%h])}
 }
 return out
}
function apply(a,k,axis,inverse){
 const temp=new Float64Array(k);
 for(let r=0;r<k;r++){
  for(let j=0;j<k;j++)temp[j]=axis===1?a[r*N+j]:a[j*N+r];
  const t=oneDim(temp,inverse);
  for(let j=0;j<k;j++)a[axis===1?r*N+j:j*N+r]=t[j]
 }
}
export function transform(s){const a=new Float64Array(s);for(let i=0;i<5;i++){let k=N>>i;apply(a,k,1,false);apply(a,k,0,false)}return a}
export function invert(w){const a=new Float64Array(w);for(let i=4;i>=0;i--){let k=N>>i;apply(a,k,0,true);apply(a,k,1,true)}return a}
function coarse(w,k){let a=new Float64Array(NN);for(let y=0;y<k;y++)a.set(w.subarray(y*N,y*N+k),y*N);return invert(a)}
const scaffold=new Float64Array(NN)
for(let y=0;y<N;y++)for(let x=0;x<N;x++){let X=x/N-.5,Y=y/N-.5;scaffold[y*N+x]=.37*Math.sin(2*PI*(X*.94-Y*.42))+.23*Math.cos(2*PI*(Y*1.6+X*.37))}
const cache=new Map();
function packet(j,v,mem){
 const key=[j,v,mem].join('|');if(cache.has(key))return cache.get(key);
 const a=new Float64Array(NN),cx=.32+.30*Math.sin(j*.83+mem*.88),cy=.5+.29*Math.cos(j*.63-mem*.92),th=j*.81+1.8*mem,co=Math.cos(th),si=Math.sin(th),w=.033+.023*v/10,l=.23+.07*v/10;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const dx=x/N-cx,dy=y/N-cy,u=dx*co+dy*si,z=-dx*si+dy*co;
  let p=(u/l)**4;
  const pulse=(Math.exp(-(((z-.035)/w)**2))-.72*Math.exp(-(((z+.055)/(w*1.3))**2)))*Math.exp(-p);
  const pkt=Math.exp(-(((z+.02)/(.077+.012*v/10))**2)-((u/.20)**2))*Math.sin((z*.43+u*.13)*PI*(48+j%3*12));
  a[y*N+x]=(.43+.07*v)*pulse+.22*pkt;
 }
 cache.set(key,a);while(cache.size>24)cache.delete(cache.keys().next().value);return a
}
export function liveSignal(values,alpha=1){
 const s=new Float64Array(scaffold),n=values.length;let mem=0,total=0,active=0;
 for(let j=0;j<n;j++){
  const v=values[j],f=j===n-1?alpha:1;if(!f)continue;
  mem=mem+f*(.42*(v-5)/5-.42*mem);
  const weight=f*(n>8&&j===n-9?1-alpha:1);
  if(j<n-9||!weight)continue;
  const p=packet(j,v,mem);for(let k=0;k<NN;k++)s[k]+=weight*p[k];
  total+=v*weight;active++;
 }
 return {s,total,active}
}
function sample(a,x,y){let ix=x*N,iy=y*N,x0=Math.floor(ix),y0=Math.floor(iy),dx=ix-x0,dy=iy-y0;let X0=mod(x0,N),X1=(X0+1)%N,Y0=mod(y0,N),Y1=(Y0+1)%N;return lerp(lerp(a[Y0*N+X0],a[Y0*N+X1],dx),lerp(a[Y1*N+X0],a[Y1*N+X1],dx),dy)}
const navy=[15,22,27],iv=[224,219,201],rust=[163,78,43],blue=[52,105,111],gray=[132,135,126];
function blend(rgb,c,a){rgb[0]=lerp(rgb[0],c[0],a);rgb[1]=lerp(rgb[1],c[1],a);rgb[2]=lerp(rgb[2],c[2],a)}
export function raster(values=A,alpha=1,size=600){
 const {s,total,active}=liveSignal(values,alpha),w=transform(s),c8=coarse(w,8),c16=coarse(w,16),c32=coarse(w,32),c64=coarse(w,64),full=invert(w),h=Math.round(size*760/1200),e=1.5/size;
 const V=[],H=[];
 for(let iy=0;iy<h;iy++){
   const y=(iy+.5)/h,z=.5+(y-.5)*.79,xx=.37+.04*Math.sin(y*2.4),xx2=.69-.07*y;
   const aa=sample(c8,xx,z),cc=sample(c32,xx,z),a2=sample(c8,xx2,z),c2=sample(c32,xx2,z);
   let p=.69-.48*y+.21*aa,q=.80-.04*y+.19*a2,bp=p+.16*(cc-aa),bq=q+.14*(c2-a2);
   const top=1-ss(.24,.38,y),bottom=ss(.72,.86,y),c=a=>a+top*Math.max(0,.34-a)-bottom*Math.max(0,a-.77);
   [p,q,bp,bq]=[p,q,bp,bq].map(c);V[iy]=[p,q,bp,bq,1-ss(.30,.39,y),ss(.73,.85,y)];
 }
 for(let ix=0;ix<size;ix++){
   const x=(ix+.5)/size,z2=.5+(x-.5)*.82,yy=.46+.075*Math.sin(x*3),yy2=.73-.06*x;
   const A0=sample(c8,z2,yy),C0=sample(c32,z2,yy),A1=sample(c8,z2,yy2),C1=sample(c32,z2,yy2);
   let r=.47-.21*x+.17*A0,t=.70-.21*x+.14*A1,br=r+.16*(C0-A0),bt=t+.12*(C1-A1);
   const left=1-ss(.20,.32,x),right=ss(.76,.88,x),c=a=>a+left*Math.max(0,.37-a)-right*Math.max(0,a-.73);
   [r,t,br,bt]=[r,t,br,bt].map(c);H[ix]=[r,t,br,bt,1-ss(.25,.32,x),ss(.75,.84,x)]
 }
 const base=new Uint8Array(size*h*4),mask=new Uint8Array(size*h*4);let Pn=0,Qn=0,Mn=0,maskn=0;
 const sup=(u,a,b)=>ss(-e,e,u-Math.min(a,b))*(1-ss(-e,e,u-Math.max(a,b)));
 let rgb=[0,0,0];
 for(let iy=0;iy<h;iy++)for(let ix=0;ix<size;ix++){
   const x=(ix+.5)/size,y=(iy+.5)/h,[p,q,bp,bq,vt,vb]=V[iy],[r,t,br,bt,hl,hr]=H[ix],P=sup(x,p,q),Q=sup(y,r,t),B0=sup(x,bp,bq),D=sup(y,br,bt),m=P*Q,pl=Math.abs(P-B0),ql=Math.abs(Q-D);
   const g=sample(c64,x,y),j=sample(c32,x,y),f=sample(full,x,y),mid=g-j,fine=f-g;
   rgb[0]=iv[0];rgb[1]=iv[1];rgb[2]=iv[2];
   blend(rgb,navy,P);blend(rgb,rust,Q*(1-P));blend(rgb,iv,m);blend(rgb,blue,Q*(1-P)*ss(-.03,.03,mid+.05));
   blend(rgb,rust,pl*(1-Q));blend(rgb,blue,ql*(1-P));blend(rgb,navy,pl*Q*.7);blend(rgb,gray,ql*P*.65);
   const dl=Math.min(Math.abs(x-p),Math.abs(x-q)),du=Math.min(Math.abs(y-r),Math.abs(y-t));
   const r1=(1-ss(.012,.12,dl))*(1-P)*ss(.015,.095,Math.abs(mid)+.6*Math.abs(fine));
   const r2=(1-ss(.015,.09,du))*Q*(1-P)*ss(.02,.085,Math.abs(mid));
   const keep=(1-hl*vt)*(1-hr*vb),lx=mod(112*(y+.014*mid+.009*fine),1),ly=mod(112*(x+.013*mid+.011*fine),1);
   const stroke=(1-ss(.065,.19,Math.abs(lx-.5)))*r1,stroke2=(1-ss(.050,.17,Math.abs(ly-.5)))*r2;
   blend(rgb,navy,stroke*.78*keep);blend(rgb,iv,stroke2*.58*keep);
   const center=ss(.06,.32,pl*Q+ql*P),lp=mod(145*(x+.032*mid+.011*fine)+.19*ss(-.025,.025,mid),1);
   const engrave=(1-ss(.045,.15,Math.abs(lp-.5)))*center*ss(.012,.075,Math.abs(mid)+Math.abs(fine));
   blend(rgb,iv,engrave*.33*keep);
   const strength=clamp(pl*(1-Q)+ql*(1-P)+.65*(pl*Q+ql*P),0,1)*keep,K=4*(iy*size+ix);
   for(let c=0;c<3;c++)base[K+c]=Math.floor(clamp(rgb[c]+.5,0,255));base[K+3]=255;
   mask[K]=Math.floor(strength*255+.5);mask[K+1]=Math.floor(ss(-.14,.14,mid)*255+.5);mask[K+2]=Math.floor(ss(-.1,.1,fine)*255+.5);mask[K+3]=255;
   if(P>.5)Pn++;if(Q>.5)Qn++;if(m>.5)Mn++;if(mask[K])maskn++;
 }
 let err=0;for(let i=0;i<NN;i++)err=Math.max(err,Math.abs(s[i]-full[i]));
 return {base,mask,width:size,height:h,total,active,P:Pn,Q:Qn,intersection:Mn,material:maskn,events:values.length,roundtrip_error:err}
}
if(typeof self!=='undefined'&&typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){self.onmessage=e=>{const {values,alpha,size,tag}=e.data;const t=raster(values,alpha,size);self.postMessage({...t,tag},[t.base.buffer,t.mask.buffer])}}
