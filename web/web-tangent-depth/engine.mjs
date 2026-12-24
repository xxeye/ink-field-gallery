export const A=[4.1,7.9,5,8.2,2.8,6.4,9.1,6.5],B=[4.1,7.9,5,2.8,9.1,6.5,8.2,6.4];
const root=[[-1,0,0],[2,-1,0],[2,1,0],[3,0,2]];
const key=a=>a.join(',');
const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
let cached;
export function pack(){
 if(cached)return cached;
 const c=new Map(root.filter(x=>x[0]>0).map(x=>[key(x),{k:x,d:0}]));
 const edges=new Set();
 function connect(a,b){if(a[0]>0&&b[0]>0){const p=cmp(a,b)<0?[a,b]:[b,a];edges.add(key(p[0])+';'+key(p[1]));}}
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)connect(root[i],root[j]);
 let stack=[[root,-1,0]];
 while(stack.length){let[Q,prev,depth]=stack.pop();if(depth>=9)continue;
  for(let i=0;i<4;i++){if(i===prev)continue;const n=[0,0,0];for(let k=0;k<3;k++)n[k]=2*Q.reduce((s,p,j)=>s+(j===i?0:p[k]),0)-Q[i][k];
   if(n[0]<=0||n[0]>12000)continue;
   const Q2=Q.slice();Q2[i]=n;
   if(!c.has(key(n)))c.set(key(n),{k:n,d:depth+1});
   for(let j=0;j<4;j++)if(j!==i)connect(n,Q[j]);
   stack.push([Q2,i,depth+1]);
  }
 }
 const arr=[...c.values()].sort((a,b)=>a.d-b.d||cmp(a.k,b.k));const idx=new Map(arr.map((p,i)=>[key(p.k),i]));
 const pairs=[...edges].map(e=>e.split(';').map(k=>idx.get(k))).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const n=arr.map(()=>[]);
 for(const [i,j] of pairs){n[i].push(j);n[j].push(i);}
 const cx=arr.map(p=>p.k[1]/p.k[0]),cy=arr.map(p=>p.k[2]/p.k[0]),rr=arr.map(p=>1/p.k[0]);
 const ux=[],uy=[];
 for(let i=0;i<arr.length;i++){
  let j=n[i].reduce((j,q)=>rr[q]>rr[j]?q:j,i);
  // Python max over neighbors excluding own circle; ties use encounter ordering.
  if(n[i].length){j=n[i][0];for(const q of n[i])if(rr[q]>rr[j])j=q;}
  let u=cx[j]-cx[i],v=cy[j]-cy[i],z=Math.hypot(u,v);
  ux[i]=z?u/z:1;uy[i]=z?v/z:0;
 }
 return cached={arr,pairs,cx,cy,rr,ux,uy};
}
const cadd=(a,b)=>[a[0]+b[0],a[1]+b[1]], cmul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],conj=a=>[a[0],-a[1]],cabs=a=>Math.hypot(...a),cs=(a,s)=>[a[0]*s,a[1]*s],phase=a=>Math.atan2(a[1],a[0]),polar=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
export function start(){return {a:[1,0],b:[0,0],m:0,k:0};}
export function advance(st,val,f=1){
 if(f===0)return st;
 let {a,b,m,k}=st;const q=(val-5)/5,theta=.83*k+.47*m,v=.18*q+.042,t=f*(.13*q+.04*m);
 const c=polar(Math.cosh(v*f),t),d=polar(Math.sinh(v*f),theta+t);
 const aa=cadd(cmul(c,a),cmul(d,conj(b))),bb=cadd(cmul(c,b),cmul(d,conj(a)));
 const rho=Math.asinh(cabs(bb))*Math.exp(-.17*f);
 return {a:polar(Math.cosh(rho),phase(aa)),b:polar(Math.sinh(rho),phase(bb)),m:m*(1-f)+f*(.61*m+.39*q),k:k+1};
}
export function state(seq,alpha=1){let st=start();for(let i=0;i<seq.length;i++)st=advance(st,seq[i],i===seq.length-1?alpha:1);return st;}
function disk(c,r,a,b){
 const U=cadd(conj(a),cmul(c,conj(b))),V=cadd(b,cmul(c,a));
 const K=U[0]*U[0]+U[1]*U[1]-r*r*(b[0]*b[0]+b[1]*b[1]);
 const q=cadd(cmul(conj(U),V),cs(cmul(a,b),-r*r));
 return [q[0]/K,q[1]/K,r/K];
}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const even=x=>{let a=Math.floor(x),b=x-a;return b>.5?a+1:b<.5?a:a%2?a+1:a};
const PALE=[230,222,193],BLUE=[73,133,135],COPPER=[190,103,67],BRASS=[183,153,97],INK=[20,28,34],DARKBLUE=[30,53,60],BG=[14,20,24];
const mod=(n,d)=>((n%d)+d)%d;
export function rasterState(st,w=600){
 let h=Math.round(w*760/1200),s=w/1200,cx=785*s,cy=390*s,z=635*s,theta=-.20;
 const cos=Math.cos(theta),sin=Math.sin(theta),a=st.a,b=st.b,m=st.m;
 const {arr,pairs,cx:x0,cy:y0,rr,ux,uy}=pack();
 const base=new Uint8Array(w*h*4),tex=new Uint8Array(w*h*4);
 for(let p=0;p<w*h;p++){const i=p*4;base[i]=BG[0];base[i+1]=BG[1];base[i+2]=BG[2];base[i+3]=255;tex[i+1]=128;tex[i+2]=128;}
 function box(x,y,r){return [cx+(x*cos-y*sin)*z,cy+(x*sin+y*cos)*z,r*z];}
 function paint(x,y,r,color,tag=0,u=1,v=0){
  const [px,py,R]=box(x,y,r);if(R<.17)return;
  const xlo=Math.max(0,Math.floor(px-R-1)),xhi=Math.min(w,Math.ceil(px+R+1)),ylo=Math.max(0,Math.floor(py-R-1)),yhi=Math.min(h,Math.ceil(py+R+1));
  if(xlo>=xhi||ylo>=yhi)return;
  const uu=u*cos-v*sin,vv=u*sin+v*cos;
  for(let j=ylo;j<yhi;j++){let Y=(j+.5-py)/R;for(let i=xlo;i<xhi;i++){
    let X=(i+.5-px)/R,cov=clamp((1-Math.hypot(X,Y))*R+.5,0,1);if(!cov)continue;
    const p=(j*w+i)*4;
    for(let k=0;k<3;k++)base[p+k]=even(base[p+k]*(1-cov)+color[k]*cov);
    if(tag){let T=X*uu+Y*vv,J=-X*vv+Y*uu;tex[p]=even(255*cov);tex[p+1]=even(127.5+127.5*clamp(T,-1,1));tex[p+2]=even(127.5+127.5*clamp(J,-1,1));tex[p+3]=tag;}
    else{tex[p]=even(tex[p]*(1-cov));if(cov>=.999)tex[p+3]=0;}
  }}
 }
 function paintRing(x,y,r){
  const [px,py,R]=box(x,y,r);
  const xlo=Math.max(0,Math.floor(px-R-1)),xhi=Math.min(w,Math.ceil(px+R+1)),ylo=Math.max(0,Math.floor(py-R-1)),yhi=Math.min(h,Math.ceil(py+R+1));
  for(let j=ylo;j<yhi;j++){let Y=j+.5-py;for(let i=xlo;i<xhi;i++){
   let cv=clamp(.9*s-Math.abs(Math.hypot(i+.5-px,Y)-R),0,1)*.34;if(!cv)continue;
   let p=(j*w+i)*4;for(let k=0;k<3;k++)base[p+k]=even(base[p+k]*(1-cv)+PALE[k]*cv);
  }}
 }
 paint(0,0,1,DARKBLUE);
 const centers=rr.map((r,i)=>disk([x0[i],y0[i]],r,a,b));
 const visible=centers.map((_,i)=>i).filter(i=>{let [x,y,r]=centers[i];let [px,py,R]=box(x,y,r);return R>.17&&px+R>0&&px-R<w&&py+R>0&&py-R<h}).sort((i,j)=>centers[j][2]-centers[i][2]||i-j);
 let ra=clamp(.70+.028*m,.56,.80),oa=Math.min(clamp(.23-.022*m,.10,.31),.97-ra);
 let rb=clamp(.42+.022*m,.33,.46),ob=Math.min(.53+.014*m,.98-rb);
 let rc=clamp(.23+.012*m,.20,.26),oc=Math.min(.74+.010*m,.98-rc);
 for(const i of visible){
  const [k,x,y]=arr[i].k,label=mod(k+2*x-y,4),[xx,yy,r]=centers[i],R=r*z;
  if(R<4*s){paint(xx,yy,r,label%2===0?PALE:BLUE);continue;}
  paint(xx,yy,r,[PALE,BLUE,PALE,DARKBLUE][label]);
  const p1=disk([x0[i]+rr[i]*oa*ux[i],y0[i]+rr[i]*oa*uy[i]],rr[i]*ra,a,b);
  paint(...p1,INK);
  if(R>11*s){
   const p2=disk([x0[i]+rr[i]*ob*ux[i],y0[i]+rr[i]*ob*uy[i]],rr[i]*rb,a,b);
   paint(...p2,label%2===0?COPPER:BLUE,label%2===0?1:2,ux[i],uy[i]);
   const p3=disk([x0[i]+rr[i]*oc*ux[i],y0[i]+rr[i]*oc*uy[i]],rr[i]*rc,a,b);
   paint(...p3,INK);
   if(R>50*s){for(const f of [.10,.18,.27,.37,.47]){
     const p4=disk([x0[i]+rr[i]*(.982-f)*ux[i],y0[i]+rr[i]*(.982-f)*uy[i]],rr[i]*f,a,b);
     paintRing(...p4);
   }}
  }
 }
 return {w,h,base,tex,visible:visible.length,population:arr.length,tangencies:pairs.length,det:a[0]**2+a[1]**2-b[0]**2-b[1]**2};
}
export const raster=(seq,w=600,alpha=1)=>rasterState(state(seq,alpha),w);
