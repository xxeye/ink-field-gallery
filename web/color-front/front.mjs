export const A=[4.7,6.3,5.2,9.4,2.8,8.0,6.1,7.5],B=[4.7,6.3,5.2,2.8,9.4,8.0,6.1,7.5],W=360,H=228;
const N=W*H,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const shape=[
 // Entry positions; events use one recurring pair schedule on these shapes.
 [[.04,.67],[.47,.33],[.73,.58],[.90,.86],[.85,.11]],
 [[.05,.71],[.43,.29],[.77,.53],[.91,.89],[.82,.05]],
 [[.12,.68],[.42,.34],[.77,.55],[.95,.86],[.91,.02]],
 [[.04,.74],[.36,.29],[.79,.63],[.88,.89],[.92,.06]],
 [[.07,.71],[.37,.35],[.72,.62],[.89,.81],[.86,.05]],
 [[.05,.69],[.40,.27],[.77,.55],[.91,.82],[.90,.07]],
 [[.07,.73],[.43,.24],[.80,.58],[.91,.82],[.90,.07]],
];
const palette=[
 [[172,136,82],[69,82,110],[165,101,82],[111,145,118],[198,189,148],[29,26,32]],
 [[177,144,88],[49,70,100],[160,91,84],[116,143,124],[210,197,153],[25,30,34]],
 [[196,170,117],[51,68,92],[170,93,80],[131,156,125],[211,204,167],[35,28,33]],
 [[133,112,77],[45,65,99],[163,91,77],[113,142,126],[200,189,152],[26,25,33]],
 [[210,151,79],[53,73,105],[139,83,80],[103,131,120],[199,184,142],[26,29,36]],
 [[171,132,82],[44,70,109],[155,82,76],[110,144,124],[208,192,142],[20,26,32]],
 [[178,141,91],[49,75,117],[143,74,68],[108,143,126],[217,202,157],[23,26,35]]
];
const rad=[.39,.42,.35,.38,.26],an=[[.87,1.12],[1.14,.87],[1.05,1.18],[1.21,.98],[.96,1.25]];
const schedule=[1,0,3,2,1,3,0,2];
const smooth=x=>{const q=clamp(x);return q*q*(3-2*q);};
const cache=new Map;
function prep(v){
 if(cache.has(v))return cache.get(v);
 const q=new Float32Array(5*N),xx=new Float32Array(N),yy=new Float32Array(N),margin=new Float32Array(N);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const p=j*W+i,X=(i+.5)/W,Y=(j+.5)/H;
  const x=X+.10*Math.sin(Y*3.7+X*2.3)+.052*Math.sin(9*Y)+(.13+v*.014)*(Y-.5);
  const y=Y+.08*Math.sin(4*X-1.2*Y)+(.105-.007*v)*Math.cos(7*X+2*Y)+(.148-v*.007)*Math.tanh((X-.52)*4.0);
  xx[p]=x;yy[p]=y;margin[p]=(.022+.004*v)+(.032+.005*v)*Math.sin(6*x-2.2*y)+ (v>=3?.017:0)*Math.cos(13*y+2*x);
  for(let k=0;k<5;k++){
   const [cx,cy]=shape[v][k],dx=x-cx,dy=y-cy;
   const [u,w]=an[k];const rr=rad[k]*(k===1?1+.018*v:1);
   q[k*N+p]=rr*rr-(u*.86*dx)**2-(w*dy)**2-(k===0||k===2?.22:-.15)*dx*dy;
  }
 }
 const z={q,xx,yy,margin};cache.set(v,z);return z;
}
function ownerAt(a,p,m){
 let ind=0,b=a[p];for(let i=1;i<5;i++)if(a[i*N+p]>b){ind=i;b=a[i*N+p];}return b>m ? ind+1:0;
}
export function render(seq,v=6){
 const root=prep(v),{xx,yy,margin}=root,s=new Float32Array(root.q),patch=new Float32Array(N),was=new Uint8Array(N);
 for(let i=0;i<seq.length;i++){
  const date=seq[i],j=schedule[i%8],h=(j+(i%2===1?3:1))%5,second=(h+2)%5;
  const [a,b]=shape[v][j], [c,d]=shape[v][h];
  const cx=(a+c)*.5,cy=(b+d)*.5;const wx=1/(.16+date*.011)**2,wy=1/(.14+date*.015)**2,sc=1/(.052+date*.004);
  for(let p=0;p<N;p++){
   let max=s[p];for(let k=1;k<5;k++)max=Math.max(max,s[k*N+p]);
   if(i===seq.length-1)was[p]=ownerAt(s,p,margin[p]);
   const x=xx[p],y=yy[p];
   const dj=s[j*N+p],dh=s[h*N+p];
   const d0=dj-dh;
   const contact=Math.exp(-Math.abs(d0)*sc);
   // Smooth retention replaces the hard test for the previous winner.
   const incumbent=smooth(1-(max-dj)/(.074+.003*v));
   const affinity=smooth((d0+.115)/.25);
   const gate=Math.exp(-((x-cx)**2*wx+(y-cy)**2*wy))*(.35+.65*contact)*smooth((max+.18)/.33);
   const direction= i===3||i===4 ? 1.19+.20*Math.sin(11*x-4*y) : 1.;
   const g=date*.018*gate*direction*(.67+.69*incumbent+.34*affinity);
   s[j*N+p]+=g;
   s[h*N+p]-=g*(.4+.20*incumbent);
   if(i>=3)s[second*N+p]+=g*.11;
   patch[p]=patch[p]*.82+gate*(date<6.1?.050:.105);
  }
 }
 const rgb=new Uint8Array(N*3),owner=new Uint8Array(N),edge=new Uint8Array(N),scratch=new Float32Array(N);
 const pal=palette[v];
 for(let p=0;p<N;p++){
  let top=-Infinity,two=-Infinity,first=0,second=0;
  for(let i=0;i<5;i++){const g=s[i*N+p];if(g>top){two=top;second=first;top=g;first=i;}else if(g>two){two=g;second=i;}}
  owner[p]=top>margin[p]?first+1:0;
  const x=xx[p],y=yy[p],gap=top-two;
  const cover=smooth((top-margin[p]+.0025)/.0050);
  const mix=.5*Math.exp(-gap/(v>=2?.0025:.0068));
  const zone=clamp(.085+patch[p]*.16,0,.22)*Math.exp(-gap/.019)*cover;
  const shadow=(v<3?.17:.106)*Math.exp(-Math.abs(top-margin[p]-.008)/.008)*cover;
  const grain=(Math.sin((p%W)*44.77+Math.floor(p/W)*12.989)*43758.5453);
  const ink=(grain-Math.floor(grain)-.5)*5.5+Math.sin(x*230+y*422)*1.15;
  const settle=(v>=5?.48:.15)*Math.sin(27*x+78*y)*patch[p]*32;
  for(let j=0;j<3;j++){
   const f=pal[first][j]*(1-mix)+pal[second][j]*mix;
   rgb[p*3+j]=clamp(pal[5][j]*(1-cover)+f*cover+(pal[second][j]-f)*zone+(pal[5][j]-f)*shadow+ink+settle*cover,0,255);
  }
  scratch[p]=owner[p]>0&&gap<.033&&cover>.65?clamp(1-gap/.033):0;
 }
 // A short edge response needs both a changed ownership and current physical contact.
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const p=y*W+x;
  if(!scratch[p])continue;
  let ch=0;for(const d of [0,1,-1,W,-W,2,-2,2*W,-2*W])if(was[p+d]!==owner[p+d]&&was[p+d]>0&&owner[p+d]>0)ch++;
  edge[p]=Math.round(255*scratch[p]*clamp(ch*.49));
 }
 return {rgb,owner,edge};
}
