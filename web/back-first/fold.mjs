export const A=[4,5,3,11,4,6,8,9], B=[4,5,3,4,11,6,8,9];
const {sin,cos,exp,abs,max,min,hypot,floor,ceil,PI}=Math;
const C=(v,l=0,h=1)=>max(l,min(h,v)), q=x=>x*x, ga=x=>exp(-q(x));
export function state(seq){
 const f=[.21,.37,.15,.28,.24,.18,.21];let s=0;
 for(let i=0;i<seq.length;i++){const p=seq[i],j=[0,5,2,4,1,6,3][i%7];if(i>=3&&!s&&p>=8)s=i%2?1:-1;
 f[j]+=p*.088*(s?1.14:.65);f[(j+1)%7]+=p*.019;f[(j+2)%7]*=.985;
 }return {f,s};
}
function sheet(u,v,f,s){
 let e=(.8+.165*cos((u-.03)*2.63)+.045*cos(8*u)+.084*sin((u+.2)*7+.35)-.11*ga((u-.32)/.25)+.165*ga((u+.66)/.21)-.10*ga((u-.58)/.22))*(.75+.41*ga((u+.42)/.60)-.27*ga((u-.82)/.35)+.25*ga((u-.22)/.22));
 let x=u*436*1.13+45*v,y=v*235*e*1.22+62*u*u-25*u+47*sin(u*2.1+.5)+74*ga((u+.64)/.3)-38*ga((u-.48)/.35),z=18+26*q(sin((u+.5)*2.8));
 const a=[-.87,-.61,-.34,-.01,.26,.52,.77];
 for(let j=0;j<7;j++){
 const d=u-a[j]-.026*s*(j%3-1)*f[j]-(.047+(j%2?.019:-.031))*v-.037*sin(v*3.2+j*.82);
 const l=.56+.24*cos(2.6*v+j*.92)+.15*v+.45*sin(v*2.7+j*.7)+.22*s*sin(j*2.1+v);
 z+=max(0,l)*f[j]*exp(-abs(d)/.11)*149;
 }
 const span=ga((u-.34)/.42);
 z+=45*q(sin(.45+u*2.65+1.27*v))+83*(.5+s*.37)*ga((u+.26)/.46)*ga((v+.34)/.49)+95*(.5+s*.42)*span*(.5+.5*cos((v+.04)*3.3))+75*f[1]*exp(-q((u+.51)/.25)-q(v-.48)/.20);
 x+=29*sin(1.6*v+.8)*ga((u+.17)/.5)+31*sin(2.35*u+2*v)-97*sin(1.4*v+.19)*ga((u+.26)/.75)-93*span*v*v;
 y+=29*sin(2.6*v+u*4)*v+56*max(0,1-abs(u+.48)*2.5)*(v+.33)+115*q(max(0,1-abs(u+.34)*1.55))-43*u+36*span*sin(v*2.4);
 return [x,y,z];
}
const cuts=[[-.43,-.10,.28,.080],[-.61,.45,.18,.048],[.23,.27,.23,.067],[.55,-.48,.20,.050]];
function isPaper(u,v,f,s){
 for(let j=0;j<4;j++){const [cx,cy,r,w]=cuts[j],d=u-cx-.047*s*(j%2?-1:1);
 if(q(d/r)+q((v-cy-d*(j%2?.93:-.89)-.077*sin(d*17))/(w*(.82+f[(j+2)%7]*.63)))<1)return false;}
 let t=C((u+.19)/.67),mid=-.26+.42*(u+.04)+.07*s+.14*sin(t*5.4);
 if(abs(v-mid)<(.17+f[4]*.12)*sin(t*PI)**.73)return false;
 return v>-.78||abs(u+.56+.05*s)>.56*(-v-.78);
}

export function scene(seq,w=480,h=304,prev=null){
 const {f,s}=state(seq), NX=64,NY=46, dx=2/NX,dy=2/NY;
 const pitch=.64, yaw=-.61, sc=.88, k=1-.16*pitch,c=cos(yaw),a=sin(yaw), sx=w/1200;
 const grid=[],ps=[],sp=[],colors=[];
 function proj(x,y,z){let xx=x*c-y*a,yy=x*a+y*c;return [(603+sc*xx)*sx,(396+sc*(pitch*yy-k*z))*h/760,k*yy+pitch*z];}
 for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){
  const u=-1+i*dx,v=-1+j*dy,p=sheet(u,v,f,s);
  grid.push([u,v,...p]);ps.push(proj(...p));sp.push(proj(p[0]+1.01*.99*p[2],p[1]+1.01*.20*p[2],0));
 }
 const index=(i,j)=>j*(NX+1)+i;
 const dif=(a,b)=>a.slice(2).map((x,i)=>x-b[i+2]);
 for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){
  const du=dif(grid[index(min(NX,i+1),j)],grid[index(max(0,i-1),j)]),dv=dif(grid[index(i,min(NY,j+1))],grid[index(i,max(0,j-1))]);
  let n=[du[1]*dv[2]-du[2]*dv[1],du[2]*dv[0]-du[0]*dv[2],du[0]*dv[1]-du[1]*dv[0]];const len=hypot(...n)||1;n=n.map(x=>x/len);
  const slope=n[0]-.25*n[1],f=C((slope+.29)/.28),l=C(-.35*n[0]-.48*n[1]+.8*n[2]),mix=C((slope+.04)*1.03+(-1+j*dy+.1)*.18);
  colors.push([20,37,55].map((x,i)=>(x*(1-f)+f*([61,111,104][i]*(1-mix)+[186,171,123][i]*mix))*(.70+.37*l)));
 }
 const rgb=new Uint8ClampedArray(w*h*4),gate=new Uint8ClampedArray(w*h*4),Z=new Float32Array(w*h).fill(-Infinity),U=new Float32Array(w*h),V=new Float32Array(w*h), shadow=new Uint8Array(w*h);
 function draw(a,b,c,sh){
  const proj=sh?sp:ps,[x,y,z]=proj[a],[x1,y1,z1]=proj[b],[x2,y2,z2]=proj[c],
   ax=x1-x,ay=y1-y,bx=x2-x,by=y2-y,d=ax*by-ay*bx;
  if(abs(d)<1e-5)return;
  const loX=max(0,floor(min(x,x1,x2))),hiX=min(w-1,ceil(max(x,x1,x2))),loY=max(0,floor(min(y,y1,y2))),hiY=min(h-1,ceil(max(y,y1,y2)));
  const [u,v]=grid[a],[u1,v1]=grid[b],[u2,v2]=grid[c],ca=colors[a],cb=colors[b],cc=colors[c];
  for(let j=loY;j<=hiY;j++)for(let i=loX;i<=hiX;i++){
   const I=j*w+i;if(sh&&shadow[I])continue; const X=i+.5-x,Y=j+.5-y,t=(X*by-Y*bx)/d,r=(ax*Y-ay*X)/d;
   if(min(t,r,1-t-r)<-1e-6)continue;
   const depth=z+(z1-z)*t+(z2-z)*r;
   if(!sh&&Z[I]>=depth)continue;
   const m=u+(u1-u)*t+(u2-u)*r,n=v+(v1-v)*t+(v2-v)*r;
   if(!isPaper(m,n,f,s))continue;
   if(sh){shadow[I]=1;continue;}Z[I]=depth;U[I]=m;V[I]=n;
   const gain=1+.018*sin(n*650+m*55)*cos(n*81)+.012*cos(m*923);
   for(let k=0;k<3;k++)rgb[I*4+k]=(ca[k]+(cb[k]-ca[k])*t+(cc[k]-ca[k])*r)*gain;
  }
 }
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
  const a=index(i,j),b=a+1,c=index(i,j+1),d=c+1;
  for(const sh of [false,true]){draw(a,b,d,sh);draw(a,d,c,sh);}
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const I=j*w+i,K=I*4;
  if(!Number.isFinite(Z[I])){
   let d=0,sum=0;
   for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const e=(3-abs(x))*(3-abs(y));sum+=e;d+=e*(shadow[(j+y)*w+i+x]||0);}
   d*=.69/sum;
   for(let x=0;x<3;x++)rgb[K+x]=[224,214,195][x]*(1-d)+[56,55,60][x]*d+.8*sin(i*19.23+j*11.39);
  }else if(prev){
   // Difference only on the actual visible surface; the shadow never receives light.
   const move=Number.isFinite(prev.Z[I])?hypot(U[I]-prev.U[I],V[I]-prev.V[I]):.18;
   const fresh=C((move-.014)*4.3)*C((rgb[K+1]-55)/55);
   gate[K]=255*fresh;gate[K+1]=255*C((U[I]+1)*.5);gate[K+2]=255*C((V[I]+1)*.5);
  }
  rgb[K+3]=gate[K+3]=255;
 }
 return {rgb,gate,Z,U,V};
}
export function paint(ctx,s,w,h,gates=false){ctx.putImageData(new ImageData(gates?s.gate:s.rgb,w,h),0,0);}
