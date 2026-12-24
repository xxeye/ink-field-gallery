/* Actual hinged Hilbert squares and orthographic all-panel registered ray hits.
   No external assets. No personal data. */
const DAY=(()=> {
const N=112, NN=N*8, PI=Math.PI, H=[];
for(let d=0;d<64;d++){let x=0,y=0,t=d;for(let s=1;s<8;s*=2,t>>=2){let rx=1&(t>>1),ry=1&(t^rx);if(!ry){if(rx){x=s-1-x;y=s-1-y;}[x,y]=[y,x]}x+=s*rx;y+=s*ry}H.push([x,y])}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(R,d)=>[0,1,2].map(k=>R[0][k]*d[0]+R[1][k]*d[1]+R[2][k]*d[2]);
function rot(v,axis,k){let co=Math.cos(k),si=Math.sin(k);return add(add(mul(v,co),mul(cross(axis,v),si)),mul(axis,dot(axis,v)*(1-co)))}
function panels(s,c){
 const a=Math.max(0,Math.min(64,(s??0)*8/3)),b=Math.max(a,Math.min(64,a+(c??0)*8/3)),cl=(t)=>Math.min(1,Math.max(0,t));
 const X=H.map((_,i)=>cl(a-i)),Y=H.map((_,i)=>cl(b-i)-X[i]);
 let R=[[1,0,0],[0,1,0],[0,0,1]],p=[...H[0],0],V=[];
 const sq=[[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0]];
 V.push(sq.map(d=>add(p,mix(R,d))));
 for(let i=1;i<64;i++){
  const delta=[H[i][0]-H[i-1][0],H[i][1]-H[i-1][1],0],hinge=add(p,mul(mix(R,delta),.5)),axis=mix(R,cross([0,0,1],delta));const q=.5*(X[i]+X[i-1]),k=.5*(Y[i]+Y[i-1]);const theta=1.6*(.10+.8*q+.16*k)*((i%8)<3?1:-1);R=R.map(v=>rot(v,axis,theta));p=add(hinge,mul(mix(R,delta),.5));V.push(sq.map(d=>add(p,mix(R,d))))}
 const az=30*PI/180,el=43*PI/180,roll=-18*PI/180,D=[Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)],E=[-Math.sin(az),Math.cos(az),0],F=cross(D,E),M=[add(mul(E,Math.cos(roll)),mul(F,Math.sin(roll))),add(mul(E,-Math.sin(roll)),mul(F,Math.cos(roll))),D];
 return {V:V.map(q=>q.map(p=>M.map(d=>dot(d,p)))),a,b};
}
function exposure(s,c){
 const {V,a,b}=panels(s,c),A=new Uint8Array(NN*NN),B=new Uint8Array(NN*NN),T=new Float64Array(NN*NN),R=new Float64Array(NN*NN);
 const bases=V.map(q=>{let x=sub(q[1],q[0]),y=sub(q[3],q[0]),det=x[0]*y[1]-x[1]*y[0];return{q:q[0],x,y,inv:Math.abs(det)<1e-10?null:[y[1]/det,-y[0]/det,-x[1]/det,x[0]/det]}});
 for(let i=0;i<64;i++){
  let Q=bases[i],h=H[i],prev=i?H[i-1]:[2*h[0]-H[1][0],2*h[1]-H[1][1]],next=i<63?H[i+1]:[2*h[0]-H[62][0],2*h[1]-H[62][1]],pd=[prev[0]-h[0],prev[1]-h[1]],nd=[next[0]-h[0],next[1]-h[1]];
  const maps=[];
  for(let j=0;j<64;j++){let J=bases[j];if(j===i||!J.inv)continue;let d=sub(Q.q,J.q),m=J.inv;const map=(x)=>[m[0]*x[0]+m[1]*x[1],m[2]*x[0]+m[3]*x[1]],o=map(d),x=map(Q.x),y=map(Q.y);
   maps.push([o[0],x[0],y[0],o[1],x[1],y[1],J.q[2]+o[0]*J.x[2]+o[1]*J.y[2]-Q.q[2],x[0]*J.x[2]+x[1]*J.y[2]-Q.x[2],y[0]*J.x[2]+y[1]*J.y[2]-Q.y[2]])}
  for(let y=0;y<N;y++){let v=(y+.5)/N;
   for(let x=0;x<N;x++){let u=(x+.5)/N,ab=0,be=0,lo=0,hi=0;
    for(let j=0;j<maps.length;j++){let m=maps[j],aa=m[0]+u*m[1]+v*m[2],bb=m[3]+u*m[4]+v*m[5];if(aa<0||aa>1||bb<0||bb>1)continue;let d=m[6]+u*m[7]+v*m[8];if(d>1e-8)ab++;if(d< -1e-8)be++;if(d>hi)hi=d;if(d<lo)lo=d}
    let k=(h[1]*N+y)*NN+h[0]*N+x;A[k]=ab;B[k]=be;R[k]=hi-lo;let u0=u-.5,v0=v-.5,da=.5-u0*pd[0]-v0*pd[1],db=.5-u0*nd[0]-v0*nd[1];T[k]=i+Math.min(1,Math.max(0,da+db>1e-10?da/(da+db):.5))
   }
  }
 }
 return{A,B,T,R,a,b}
}
function paint(s,c,W,HH){
 const {A,B,T,R}=exposure(s,c),g=new Uint8ClampedArray(W*HH),theta=17*PI/180,co=Math.cos(theta),si=Math.sin(theta);
 for(let y=0;y<HH;y++)for(let x=0;x<W;x++){let dx=(x-.48*W)/W,dy=(y-.5*HH)/(W*.78),u=(dx*co-dy*si+.5)*NN,v=(dx*si+dy*co+.5)*NN;let val=16;
  if(u>=0&&u<NN-1&&v>=0&&v<NN-1){let k=Math.floor(v)*NN+Math.floor(u),a=A[k],b=B[k];if(a+b){val=a>b?244:15;const t=T[k]*4.4+.15*R[k];if(t-Math.floor(t)<.14)val=val<128?185:40}}
  g[y*W+x]=val;
 }
 return{g,A,B}
}
return{panels,exposure,paint};
})();
if(typeof module!=='undefined')module.exports=DAY;
