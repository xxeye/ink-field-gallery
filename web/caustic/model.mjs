export const W=480,H=304,A=[4.2,7.6,5.2,8.9,2.7,8.3,6.9,6.2],B=[4.2,7.6,5.2,2.7,8.9,6.9,8.3,6.2];
export const empty=()=>({zones:[0,0,0,0,0,0,0,0,0,0],memory:0,count:0,sum:0});
export function step(s,value){
 const z=s.zones.map(x=>x*.88),h=Math.tanh((value-5.7)*.46),a=h>=0?0:5,b=5-a;
 const d=Array.from({length:5},(_,i)=>Math.exp(-(((i-(s.count%5+.38*s.memory))/.82)**2)));
 for(let i=0;i<5;i++){z[a+i]+=(.34+.63*Math.abs(h))*d[i]*(1+.11*s.memory);z[b+i]-=.18*h*d[(i+4)%5]}
 return {zones:z,memory:.65*s.memory+h*.8,count:s.count+1,sum:s.sum+value};
}
export const state=seq=>seq.reduce(step,empty());
const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const cfg=[
 [.36,.365,.049,.049,.25,-.27,.62,.50],
 [.39,.385,.050,.054,.26,-.35,.53,.66],
 [.43,.395,.051,.061,.25,-.39,.63,.60],
 [.43,.395,.051,.061,.25,-.39,.63,.60],
 [.43,.42,.052,.063,.25,-.39,.63,.64],
 [.45,.40,.049,.069,.30,-.42,.58,.68],
 [.45,.40,.049,.069,.30,-.42,.58,.68],
 [.43,.41,.050,.069,.32,-.42,.64,.67],
 [.43,.41,.049,.064,.31,-.39,.64,.67],
 [.43,.41,.049,.064,.31,-.39,.64,.67]];
function rays(s,side,k){
 const raw=new Float32Array(W*H),dist=new Float32Array(W*H);
 const row=cfg[k-11],v=side===0?1:-1;
 const curve=u=>{
  let p=0;
  for(let j=0;j<5;j++)p+=s.zones[side*5+j]*Math.exp(-(((u-(-.82+.41*j))/.255)**2));
  const x=(side?.594:.447)+row[side]*u+.041*Math.sin(2.65*u)*v+.027*p*v;
  let y=(side?.865:.112)+v*(.192*(u+(side?-.22:.22))**2+row[2+side]*p)+.046*v*u+.024*Math.sin(u*4.25+side);
  if(k>=13)y+=(k>=18?.032:.021)*Math.sin(6.5*u+side)*Math.exp(-(((u-(side?-.24:.43))/.48)**2));
  return [x,y];
 };
 for(let i=0;i<510;i++){
  const u=i/509*2-1, [x,y]=curve(u),[x1,y1]=curve(u+.002),[x0,y0]=curve(u-.002);
  const tx=x1-x0,ty=(y1-y0)*H/W,n=Math.hypot(tx,ty), nx=-ty/n, ny=tx/n;
  const rx=2*v*nx*ny+row[4+side],ry=(-v+2*v*ny*ny)*W/H;
  const rim=1-Math.abs(u)**4,long=row[6+side]+.098*Math.cos(3*u+side)+(k>=16?.10:.043)*Math.sin(5*u+side);
  for(let j=1;j<260;j++){
   const d=j*.0038, xq=(x+rx*d)*W,yq=(y+ry*d)*H, ix=Math.floor(xq),iy=Math.floor(yq);
   if(ix<1||ix>=W-2||iy<1||iy>=H-2)continue;
   const l=Math.abs(d-long), w=rim*Math.min(1,d*24)*.72/(1+Math.exp((d-long)*48))*(.82+.18*Math.cos(5*d+u));
   if(w<.002||l>1)continue;
   const i0=iy*W+ix, fx=xq-ix,fy=yq-iy;
   const a=w*(1-fx)*(1-fy),b=w*fx*(1-fy),c=w*(1-fx)*fy,e=w*fx*fy;
   raw[i0]+=a;raw[i0+1]+=b;raw[i0+W]+=c;raw[i0+W+1]+=e;
   dist[i0]+=a*d;dist[i0+1]+=b*d;dist[i0+W]+=c*d;dist[i0+W+1]+=e*d;
  }
 }
 return [raw,dist];
}
function blur(a){
 const t=new Float32Array(a.length), o=new Float32Array(a.length);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=y*W+x;t[i]=(.5*a[i]+.25*(a[i-(x>0?1:0)]+a[i+(x<W-1?1:0)]));}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=y*W+x;o[i]=(.5*t[i]+.25*(t[i-(y>0?W:0)]+t[i+(y<H-1?W:0)]));}
 return o;
}
export function field(state,k=20){
 const [L,l]=rays(state,0,k),[R,r]=rays(state,1,k),a=blur(L),b=blur(R),out=new Uint8Array(W*H*4);
 for(let i=0;i<L.length;i++){
  const m=4*i, v0=Math.log1p(a[i])/2.7,v1=Math.log1p(b[i])/2.7;
  out[m]=Math.round(255*clip(v0));out[m+1]=Math.round(255*clip(v1));
  out[m+2]=a[i]+b[i]>.06?Math.round(255*clip((l[i]+r[i])/(.002+L[i]+R[i]))):0;
  out[m+3]=255;
 }
 return out;
}
export function flat(tex,k=20){
 const out=new Uint8ClampedArray(tex.length),cl=clip;
 for(let i=0;i<tex.length;i+=4){
  let a=tex[i]/255,b=tex[i+1]/255;
  a=Math.pow(a,.87)*1.12;b=Math.pow(b,.79)*1.20;
  const p=cl((Math.min(a,b)-.15)*2.7),cut=k>=12?1-.66*p:1;
  out[i]=255*cl(.035+(a*.65+b*.36)*cut);
  out[i+1]=255*cl(.035+(a*.36+b*.53)*cut);
  out[i+2]=255*cl(.041+(a*.23+b*.66)*cut);
  out[i+3]=255;
 }
 return out;
}
