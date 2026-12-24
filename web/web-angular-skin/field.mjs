// Original angular-domain surface. All input values are synthetic.
// The independent implementation uses real rotations, linear triangle clipping, and a depth buffer.
export const A=[4.1,7.9,5,8.2,2.8,6.4,9.1,6.5],B=[4.1,7.9,5,2.8,9.1,6.5,8.2,6.4];
const PI=Math.PI,cos=Math.cos,sin=Math.sin;
const RX=a=>[[1,0,0],[0,cos(a),-sin(a)],[0,sin(a),cos(a)]],RY=a=>[[cos(a),0,sin(a)],[0,1,0],[-sin(a),0,cos(a)]],RZ=a=>[[cos(a),-sin(a),0],[sin(a),cos(a),0],[0,0,1]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mul=(a,b)=>a.map(row=>[dot(row,[b[0][0],b[1][0],b[2][0]]),dot(row,[b[0][1],b[1][1],b[2][1]]),dot(row,[b[0][2],b[1][2],b[2][2]])]);
const mv=(m,v)=>m.map(row=>dot(row,v)), transpose=m=>m[0].map((_,j)=>m.map(r=>r[j]));
const init=()=>({M:mul(mul(RZ(.5),RY(-.3)),RX(.26)),m:6.25,j:0,sum:0,count:0});
export function advance(s,q,alpha=1){
 if(!Number.isFinite(q)||q<0||q>9.9||!Number.isFinite(alpha)||alpha<0||alpha>1)throw Error('合成值範圍或比例無效');
 const j=s.j,x=q-6.25,aa=.17*x+.06*sin(j*1.7),bb=.16*x*cos(j*1.55)+.055*(q-s.m),cc=.13*x*sin(j*1.55);
 const M=mul(mul(mul(s.M,RZ(alpha*aa)),RY(alpha*bb)),RX(alpha*cc));
 return {M,m:s.m+alpha*.28*(q-s.m),j:s.j+(alpha===1?1:0),sum:s.sum+q*alpha,count:s.count+(alpha===1?1:0)};
}
export function state(seq,alpha=1){let s=init();for(let j=0;j<seq.length;j++)s=advance(s,seq[j],j===seq.length-1?alpha:1);return s;}
export {init};
function axesFor(s){
 const ax=mul(s.M,[[.88,-.32,.19],[.2,.90,.22],[.43,.28,.957]]);
 const cols=transpose(ax).map(c=>{const l=Math.hypot(...c);return c.map(z=>z/l)});
 return {cols,weights:[.62+.028*(s.m-6.25),.5+.06*s.M[0][1],.48+.08*s.M[2][0]]};
}
export function P(l,x){let p0=1,p1=x;for(let k=2;k<=l;k++){const p=((2*k-1)*x*p1-(k-1)*p0)/k;p0=p1;p1=p}return p1;}
const camera=mul(mul(RZ(.39),RY(-.52)),RX(.33)),scale=[1.68,.83,1.];
const cache=new Map();
function unit(N){
 if(cache.has(N))return cache.get(N);let rows=[],tris=[];const M=2*N;
 for(let i=0;i<=N;i++){const th=i*(PI/N);for(let j=0;j<=M;j++){const ph=j*(2*PI/M);const n=[sin(th)*cos(ph),sin(th)*sin(ph),cos(th)];rows.push([n,mv(camera,n.map((x,k)=>x*scale[k])),dot(camera[2],n)]);}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1,c=b+1,d=a+1;tris.push(a,b,c,a,c,d);}
 const out={rows,tris};cache.set(N,out);return out;
}
const samples=Array.from({length:2048},(_,i)=>{const z=1-2*(i+.5)/2048,az=i*(PI*(3-Math.sqrt(5))),r=Math.sqrt(1-z*z);return [r*cos(az),r*sin(az),z]});
const cut=(x,y,z)=>.67*x+.22*P(3,y)+.18*P(2,z);
const quant=(v,f)=>{const t=(v.length-1)*f,i=Math.floor(t),u=t-i;return v[i]+u*(v[Math.min(v.length-1,i+1)]-v[i])};
function clipMesh(v,tr,lo,sign){
 // Retain full triangles first, then mixed triangles; interpolate all vertex attributes.
 const s=v.map(row=>sign*(row[8]-lo)),full=[],mix=[];
 for(let i=0;i<tr.length;i+=3){let a=tr[i],b=tr[i+1],c=tr[i+2],n=(s[a]>=0)+(s[b]>=0)+(s[c]>=0);if(n===3)full.push(a,b,c);else if(n)mix.push(a,b,c);}
 const rows=v.slice(),ix=full;
 for(let i=0;i<mix.length;i+=3){const ids=[mix[i],mix[i+1],mix[i+2]],pts=[];
   for(let j=0;j<3;j++){const a=ids[j],b=ids[(j+1)%3];if(s[a]>=0)pts.push(v[a]);if((s[a]>=0)!==(s[b]>=0)){const f=s[a]/(s[a]-s[b]);pts.push(v[a].map((x,k)=>x+f*(v[b][k]-x)));}}
   const off=rows.length;for(let j=1;j<pts.length-1;j++)ix.push(off,off+j,off+j+1);rows.push(...pts);
 }
 return [rows,ix];
}
export function geometry(s,w,h,N=84){
 const {cols,weights}=axesFor(s),{rows,tris}=unit(N);
 const vals=rows.map(([n,p,nz])=>{const [x,y,z]=cols.map(ax=>dot(ax,n));const h2=P(2,x),h3=P(3,y),h4=P(4,z),h5=P(5,x),h7=P(7,z);
  const f=weights[0]*h3+weights[1]*h4,g=weights[2]*h2+.55*h5+.28*h7,r=.45*h2+.38*h3+.40*h4,rad=.86+1.33*r*.63;
  if(!(rad>.02))throw Error('nonpositive radius');return [p[0]*rad,p[1]*rad,p[2]*rad,f,g,r,nz,cut(x,y,z),rad]});
 const cdf=samples.map(n=>{const d=cols.map(ax=>dot(ax,n));return cut(...d)}).sort((a,b)=>a-b);
 const thresholds=[-2,...[.11,.29,.46,.80].map(f=>quant(cdf,f)),2],all=[],indices=[],bounds=[Infinity,Infinity,-Infinity,-Infinity],bands=[],fac=[.78,.85,.91,.99,.82];
 for(let i=0;i<5;i++){
  const off=[(i-2)*.16,(i-2)*.13,-.055*i],gap=(i===1||i===2)?.021:.008,lo=thresholds[i]+gap,hi=thresholds[i+1]-gap;
  const v=vals.map(row=>[row[0]*fac[i]+off[0],row[1]*fac[i]+off[1],row[2]*fac[i]+off[2],row[3],row[4],row[5],row[6],i,row[7]]);
  const [v1,t1]=clipMesh(v,tris,lo,1);const [v2,t2]=clipMesh(v1,t1,hi,-1);
  let mn=Infinity,mx=-Infinity;for(const j of t2){mn=Math.min(mn,v2[j][8]);mx=Math.max(mx,v2[j][8]);}
  if(t2.length&&(mn<lo-1e-10||mx>hi+1e-10))throw Error('angular clip failed');
  bands.push({lo,hi,min:mn,max:mx,triangles:t2.length/3});
  const offidx=all.length/8;
  for(const row of v2){const xx=Math.fround(w*.48+row[0]*h*.36),yy=Math.fround(h*.455-row[1]*h*.36);
    all.push(xx,yy,Math.fround(row[2]),Math.fround(row[3]),Math.fround(row[4]),Math.fround(row[5]),Math.fround(row[6]),i);}
  for(const j of t2){const k=j+offidx;indices.push(k);const xx=all[k*8],yy=all[k*8+1];bounds[0]=Math.min(bounds[0],xx);bounds[1]=Math.min(bounds[1],yy);bounds[2]=Math.max(bounds[2],xx);bounds[3]=Math.max(bounds[3],yy);}
 }
 const cx=w*.48,cy=h*.455,fit=Math.min(1,(cx-w*.045)/Math.max(cx-bounds[0],1e-6),(cy-h*.045)/Math.max(cy-bounds[1],1e-6),(w*.955-cx)/Math.max(bounds[2]-cx,1e-6),(h*.745-cy)/Math.max(bounds[3]-cy,1e-6));
 const vertices=new Float32Array(all);
 for(let i=0;i<vertices.length;i+=8){vertices[i]=cx+(vertices[i]-cx)*fit;vertices[i+1]=cy+(vertices[i+1]-cy)*fit;vertices[i+2]*=fit;}
 return {vertices,indices:new Int32Array(indices),fit,thresholds,bands};
}
export function raster(v,t,w,h){
 const o=new Float32Array(w*h*6),own=new Int32Array(w*h);own.fill(-1);
 for(let i=0;i<own.length;i++)o[i*6]=-1e9;
 for(let k=0;k<t.length;k+=3){
  const a=t[k]*8,b=t[k+1]*8,c=t[k+2]*8;
  // C subtracts float32 operands before promotion; reproduce it.
  const bax=Math.fround(v[b]-v[a]),bay=Math.fround(v[b+1]-v[a+1]),cax=Math.fround(v[c]-v[a]),cay=Math.fround(v[c+1]-v[a+1]);
  const area=Math.fround(Math.fround(bax*cay)-Math.fround(bay*cax));
  if(Math.abs(area)<1e-10)continue;
  const l=Math.max(0,Math.floor(Math.min(v[a],v[b],v[c]))),r=Math.min(w-1,Math.ceil(Math.max(v[a],v[b],v[c])));
  const u=Math.max(0,Math.floor(Math.min(v[a+1],v[b+1],v[c+1]))),d=Math.min(h-1,Math.ceil(Math.max(v[a+1],v[b+1],v[c+1])));
  for(let y=u;y<=d;y++)for(let x=l;x<=r;x++){
    const px=x+.5,py=y+.5;
    const B=((px-v[a])*cay-(py-v[a+1])*cax)/area,C=(bax*(py-v[a+1])-bay*(px-v[a]))/area,A=1-B-C;
    if(Math.min(A,B,C)<-1e-9)continue;
    const z=A*v[a+2]+B*v[b+2]+C*v[c+2],i=y*w+x,p=i*6;
    if(z<=o[p])continue;o[p]=z;own[i]=k/3;
    for(let j=3;j<8;j++)o[p+j-2]=A*v[a+j]+B*v[b+j]+C*v[c+j];
  }
 }
 return {o,own};
}
const cols=[[207,196,170],[111,133,133],[188,121,66],[36,53,57],[226,208,172]];
const roundEven=x=>{const v=Math.floor(x),f=x-v;return f<.5?v:f>.5?v+1:(v%2===0?v:v+1)};
export function render(s,w,h,N=84){
 const geo=geometry(s,w,h,N),{o,own}=raster(geo.vertices,geo.indices,w,h),a=new Uint8Array(w*h*4),b=new Uint8Array(w*h*4);
 let count=0,inner=0;for(let i=0;i<own.length;i++){
   const j=i*4,p=i*6;
   if(own[i]<0){a[j]=15;a[j+1]=20;a[j+2]=22;continue;}count++;
   const f=o[p+1],g=o[p+2],r=o[p+3],mat=o[p+5],m=Math.round(mat);
   let k=m===3?(f>-.16?0:3):m===4?(f>-.13?0:3):m===2?2:g>-.08?1:3;
   if(m<2&&g>.13)k=2;if(m<2&&g>.19)k=2;else if(m<2&&f>-.08)k=1;
   let c=cols[k].slice();
   // numpy sin in source uses float32 (uFuncs); match the float32 arguments at each product.
   const s1=(v,n)=>Math.abs(Math.fround(Math.sin(Math.fround(Math.fround(Math.fround(PI)*v)*n))));
   if(s1(g,20)<.13)c=c.map(x=>x*.77);
   if(s1(f,8)<.075)c=c.map((x,k)=>x*.3+[205,197,171][k]*.7);
   if(s1(r,42)<.12&&Math.abs(f)<.14)c=c.map(x=>x*.66);
   if(mat>=2.5){c=cols[k].slice();if(s1(f,12)<.063)c=c.map(x=>x*.87);if(Math.abs(g)<.012)c=[216,182,115];}
   if(mat>=.5&&mat<2.5&&s1(g,31)<.10)c=c.map((x,k)=>x*.58+[210,197,159][k]*.42);
   if(Math.abs(f)<.004)c=[238,211,160];
   a[j]=Math.max(0,Math.min(255,Math.floor(c[0]+.5)));a[j+1]=Math.max(0,Math.min(255,Math.floor(c[1]+.5)));a[j+2]=Math.max(0,Math.min(255,Math.floor(c[2]+.5)));a[j+3]=255;
   const z=Math.min(65535,Math.max(0,roundEven(Math.fround(Math.fround(Math.fround(o[p]+4)/8)*65535))));
   b[j]=z>>8;b[j+1]=z&255;b[j+2]=m;b[j+3]=255;if(m<=2)inner++;
 }
 return {a,b,stats:{fit:geo.fit,thresholds:geo.thresholds,bands:geo.bands,covered:count,inner,vertices:geo.vertices.length/8,triangles:geo.indices.length/3}};
}
