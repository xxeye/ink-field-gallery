const A=[4,6,5,8.2,4.8,6.9,9.1,6],B=[4,6,5,3.2,9.8,9.1,6.9,6];
const D={"width":96,"height":60,"modes":[{"m":2,"n":1,"lambda_":0.006846167754915644,"sign":1,"normalizer":0.9995373946492695,"corr":0.9999999991789248,"error":1.0755285551056204e-16},{"m":3,"n":1,"lambda_":0.012084977897111049,"sign":1,"normalizer":0.9995373946492695,"corr":0.9999999991789248,"error":7.979727989493313e-17},{"m":4,"n":1,"lambda_":0.019411617777488566,"sign":1,"normalizer":0.9995373946492695,"corr":0.9999999991789248,"error":4.3368086899420177e-16},{"m":4,"n":2,"lambda_":0.02736004631797151,"sign":-1,"normalizer":0.9995373946492696,"corr":0.9999999991789246,"error":8.673617379884035e-16},{"m":5,"n":2,"lambda_":0.0367668313030407,"sign":1,"normalizer":0.9995373946492696,"corr":0.9999999991789245,"error":1.942890293094024e-16},{"m":2,"n":4,"lambda_":0.046482977333861086,"sign":1,"normalizer":0.9995373946492696,"corr":0.9999999991789248,"error":1.3877787807814457e-17},{"m":7,"n":1,"lambda_":0.053830770936486694,"sign":1,"normalizer":0.9995373946492695,"corr":0.9999999991789248,"error":3.122502256758253e-16},{"m":5,"n":4,"lambda_":0.0684552123415032,"sign":1,"normalizer":0.9995373946492696,"corr":0.9999999991789248,"error":2.498001805406602e-16},{"m":6,"n":4,"lambda_":0.07993227601280628,"sign":1,"normalizer":0.9995373946492696,"corr":0.9999999991789246,"error":4.996003610813204e-16},{"m":9,"n":2,"lambda_":0.0949656003948478,"sign":-1,"normalizer":0.9995373946492696,"corr":0.9999999991789245,"error":6.522560269672795e-16},{"m":10,"n":2,"lambda_":0.11458188885828102,"sign":-1,"normalizer":0.9995373946492696,"corr":0.9999999991789245,"error":4.163336342344337e-17},{"m":2,"n":7,"lambda_":0.13276070944358942,"sign":-1,"normalizer":0.9995373946492695,"corr":0.9999999991789248,"error":1.942890293094024e-16}]},M=D.modes,W=D.width,H=D.height;
const CH=[18,23,25],P=[236,225,202],R=[201,48,34],C=[46,109,113],G=[217,159,76];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function ss(a,b,x){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function coeff(seq,alpha){
 let c=new Float64Array(M.length),q=new Float64Array(M.length),mem=0,t=seq.length-1+alpha;
 for(let i=0;i<seq.length;i++){
  let s=seq[i];if(s===null)continue;let age=t-i;if(age<0)continue;if(age>=9){mem=.61*mem+.39*s;continue;}
  let fx=.5+.38*Math.sin(.91*i+.135*s+.04*mem),fy=.5+.39*Math.cos(.73*i-.17*s+.025*mem);
  const x=(fx*(W-1)+1)/(W+1),y=(fy*(H-1)+1)/(H+1);
  for(let j=0;j<M.length;j++){
   const m=M[j],om=Math.sqrt(m.lambda_)*9,phi=m.sign*Math.sin(Math.PI*m.m*x)*Math.sin(Math.PI*m.n*y)/m.normalizer;
   const a=s/10*phi*Math.exp(-.1*age)*clamp(age)*clamp(9-age);c[j]+=a*Math.sin(om*age);q[j]+=a*Math.cos(om*age)*om*.35;
  }
  mem=.61*mem+.39*s;
 }
 return [c,q];
}
let cached={};
function basis(w,h){
 let key=w+','+h;if(cached[key])return cached[key];let bx=[],by=[];
 for(const m of M){let a=new Float64Array(w),b=new Float64Array(h);for(let i=0;i<w;i++){let x=(((i+.5)/w-.5)*.91+.5+.025)*W+.5;a[i]=Math.sin(Math.PI*m.m*x/(W+1))*m.sign/m.normalizer}for(let j=0;j<h;j++){let y=(((j+.5)/h-.5)*.94+.5+.015)*H+.5;b[j]=Math.sin(Math.PI*m.n*y/(H+1))}bx.push(a);by.push(b);}
 return cached[key]={bx,by};
}
function fields(seq,alpha,w,h){
 const [c,q]=coeff(seq,alpha),[cp,qp]=coeff(seq.slice(0,-1),alpha),{bx,by}=basis(w,h);const l=new Float64Array(w*h),f=l.slice(),v=l.slice(),lp=l.slice(),fp=l.slice(),vp=l.slice();
 for(let j=0;j<M.length;j++)for(let y=0;y<h;y++){const b=by[j][y],b1=b*c[j],b2=b*cp[j],b3=b*q[j],b4=b*qp[j],z=y*w;
  if(j===0||j===3)for(let x=0;x<w;x++){let a=bx[j][x];l[z+x]+=a*b1;lp[z+x]+=a*b2}
  else for(let x=0;x<w;x++){let a=bx[j][x];f[z+x]+=a*b1;fp[z+x]+=a*b2;v[z+x]+=a*b3;vp[z+x]+=a*b4;}
 }
 return {l,f,v,lp,fp,vp};
}
function cancellation(l,f){return ss(-.015,.015,-(l>=0?1:-1)*(l+f))*ss(.006,.025,Math.abs(l))*ss(.006,.025,Math.abs(f))}
function frame(seq,alpha,w,h=Math.round(w*760/1200)){
 const {l,f,v,lp,fp}=fields(seq,alpha,w,h),N=w*h,rgb=new Uint8Array(N*3),mask=new Uint8Array(N*4);
 for(let i=0;i<N;i++){
  let low=l[i],hi=f[i],quad=v[i],pos=ss(-.015,.015,low),cn=cancellation(low,hi),prior=cancellation(lp[i],fp[i]);
  let z=Math.abs(hi)*6,k=z%1,near=Math.min(k,1-k),line=(1-ss(.025,.098,near))*cn*.74;
  let gold=(1-ss(.024,.056,Math.abs(low+hi)))*ss(.16,.48,Math.abs(quad))*ss(.02,.12,Math.abs(low))*.38;
  for(let j=0;j<3;j++){let b=CH[j]*(1-pos)+P[j]*pos,ink=C[j]*(1-pos)+R[j]*pos,inv=P[j]*(1-pos)+CH[j]*pos;b=b*(1-cn)+ink*cn;b=b*(1-line)+inv*line;b=b*(1-gold)+G[j]*gold;rgb[i*3+j]=Math.floor(clamp(b,0,255)+.5);}
  let border=1-ss(.025,.17,Math.min(Math.abs(low+hi),Math.abs(lp[i]+fp[i]))),a=ss(.08,.7,Math.abs(cn-prior))*border;
  let x=i%w,y=(i-x)/w,i0=y*w+Math.max(0,x-1),i1=y*w+Math.min(w-1,x+1),j0=Math.max(0,y-1)*w+x,j1=Math.min(h-1,y+1)*w+x;
  let dx=l[i1]+f[i1]-l[i0]-f[i0],dy=l[j1]+f[j1]-l[j0]-f[j0],norm=Math.hypot(dx,dy)+1e-10;
  mask[i*4]=Math.floor(a*255+.5);mask[i*4+1]=Math.floor((.5+.5*dx/norm)*255+.5);mask[i*4+2]=Math.floor((.5+.5*dy/norm)*255+.5);mask[i*4+3]=cn>=prior?255:0;
 }
 return {w,h,rgb,mask};
}
export {A,B,frame,fields,coeff};
