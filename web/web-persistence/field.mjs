const A=[5.2,7.1,4.7,9.4,3.3,8.1,6.4,5.8],B=[5.2,7.1,4.7,3.3,9.4,8.1,5.8,6.4];
const NX=131,NY=83,N=NX*NY,TAU=3400,PAL=[[21,42,47],[170,84,47],[55,110,117],[229,215,188],[223,213,190],[219,175,88]],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sq=v=>v*v;
const neighbors=Array.from({length:N},(_,i)=>{let x=i%NX,y=i/NX|0;return [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1]].filter(([a,b])=>x+a>=0&&x+a<NX&&y+b>=0&&y+b<NY).map(([a,b])=>i+a+b*NX)});
function events(seq){let mem=0;return seq.map((q,j)=>({q,j,mem:mem=.64*mem+.36*(q-6.25)}))}
function scalar(seq,frac=1){
 let F=new Int32Array(N),s=seq.slice(-9).map((e,i,a)=>{let {q,j,mem}=e,k=j%8,v=(q-6.25)/6.25,th=.65*Math.sin(k*1.7)+.12*mem;return {...e,k,cx:-1.26+.35*k+.14*mem,cy:.28*Math.sin(k*2.03)+.13*mem,a:.34+.08*(k%3),b:.21+.04*(k%2),cos:Math.cos(th),sin:Math.sin(th),amp:.27+.33*v,pit:.99+.62*v,wt:i===a.length-1?frac:(a.length>8&&i===0?1-frac:1)}});
 const co=Math.cos(.13),si=Math.sin(.13);
 for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){
  let X=-1.62+3.24*x/(NX-1),Y=-1.03+2.06*y/(NY-1),xx=X*co-Y*si+.12,yy=X*si+Y*co+.08;
  let z=.18+.45*(.8-yy*yy)+.26*Math.cos(xx*1.9+yy*2.2)-.3*Math.cos(yy*2.6-xx*.8);
  for(let e of s){let dx=xx-e.cx,dy=yy-e.cy,u=dx*e.cos+dy*e.sin,w=-dx*e.sin+dy*e.cos,rr=sq(u/e.a)+sq(w/e.b);
   z+=e.wt*(e.amp*Math.exp(-rr*.37)-e.pit*Math.exp(-rr*1.42));z+=e.wt*.018*Math.sin(u*16+e.k*1.2+e.q*.27)*Math.cos(w*14+e.k*.3)*Math.exp(-rr*.52)}
  F[y*NX+x]=Math.floor(z*10000+.5);
 }return F;
}
function persistence(F,high,outside){
 let a=Array.from({length:N},(_,i)=>i).sort((i,j)=>(high?F[j]-F[i]:F[i]-F[j])||i-j),p=new Int32Array(N+1).fill(-1),owner=new Int32Array(N),birth=new Int32Array(N+1),death=new Int32Array(N+1),link=new Int32Array(N+1).fill(-1),order=new Int32Array(N+1).fill(1e9),mv=new Int32Array(N+1).fill(-1),roots=[],min=Math.min(...F),max=Math.max(...F);
 function find(i){let j=i;while(p[j]!==j)j=p[j];while(p[i]!==i){let t=p[i];p[i]=j;i=t}return j}
 if(outside){p[N]=N;birth[N]=min-1;death[N]=max+1;order[N]=-1}
 for(let k=0;k<N;k++){let i=a[k];p[i]=i;let rs=new Set();for(let j of neighbors[i])if(p[j]>=0)rs.add(find(j));let x=i%NX,y=i/NX|0;if(outside&&(x===0||x===NX-1||y===0||y===NY-1))rs.add(N);
  if(!rs.size){birth[i]=F[i];death[i]=high?min-1:max+1;order[i]=k;roots.push(i);owner[i]=i}
  else{let root=-1;for(let r of rs)if(root<0||order[r]<order[root])root=r;p[i]=root;owner[i]=root;for(let r of rs)if(r!==root){p[r]=root;death[r]=F[i];link[r]=root;mv[r]=i}}
 }return {high,owner,birth,death,link,roots,mv,main:outside?N:roots.find(i=>link[i]<0),life:Array.from(birth,(v,i)=>high?v-death[i]:death[i]-v)};
}
function at(P,r,v){while(P.link[r]>=0&&(P.high?P.death[r]>=v:P.death[r]<=v))r=P.link[r];return r}
function generate(seq,w=390,h=247,frac=1){
 const F=scalar(seq,frac),hi=persistence(F,true,false),lo=persistence(F,false,true),roots=new Set(),highroots=new Set();
 for(let i=0;i<N;i++)if(F[i]>=TAU)highroots.add(at(hi,hi.owner[i],TAU));else{let r=at(lo,lo.owner[i],TAU-1);if(r!==N)roots.add(r)}
 let hs=[...roots].sort((a,b)=>lo.life[b]-lo.life[a]||a-b),rank=new Int32Array(N+1);[...hi.roots].sort((a,b)=>hi.life[b]-hi.life[a]||a-b).forEach((r,i)=>rank[r]=i);
 let records=hs.slice(0,3).map(r=>{let d=lo.death[r],a=d+740,m=lo.mv[r];return {root:r,birth:lo.birth[r],death:d,merge_vertex:m,pred:d-1,after:a,elder:at(lo,r,a),elder_is_exterior:at(lo,r,a)===N,area:0,pre:0,growth:0,gate:0}});
 let size=w*h,mat=new Uint8Array(size),phase=new Float32Array(size),strength=new Float32Array(size),op=new Float32Array(size),val=new Float32Array(size),T1=new Uint8Array(size*4),T2=new Uint8Array(size*4);
 for(let iy=0;iy<h;iy++)for(let ix=0;ix<w;ix++){
  let j=iy*w+ix,x=(ix+.5)/w*(NX-1),y=(iy+.5)/h*(NY-1),xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,a=yi*NX+xi,b=fx>=fy?a+1:a+NX,c=a+NX+1,V=F[a]*(1-Math.max(fx,fy))+F[b]*Math.abs(fx-fy)+F[c]*Math.min(fx,fy),L=Math.floor(V);
  const ha=F[a]>=F[b]&&F[a]>=F[c]?a:F[b]>=F[c]?b:c,la=F[a]<=F[b]&&F[a]<=F[c]?a:F[b]<=F[c]?b:c,owner=lo.owner[la],HV=at(hi,hi.owner[ha],L),LV=at(lo,owner,L),LR=at(lo,owner,TAU-1),hn=(V-hi.death[HV])/Math.max(1,hi.life[HV]),ln=(V-lo.birth[LV])/Math.max(1,lo.life[LV]),solid=V>=TAU,hole=!solid&&LR!==N;
  let M=solid?(rank[HV]>0&&hi.life[HV]>1500?1:0):(hole?3:4),P=hole?ln*26:hn*47,S=hole?.36:solid?.10+.72*Math.exp(-sq((hn-.60)/.23)):0,O=0,pre=false,gate=false;
  for(let r of records){let prior=V<=r.pred&&at(lo,owner,r.pred)===r.root;if(prior)r.pre++;if(hole&&LR===r.root)r.area++;
   if(solid&&prior&&!pre){pre=true;M=2;O=(V-TAU)/Math.max(1,r.pred-TAU);P=O*29;S=.80;r.growth++}
   let local=sq(x-r.merge_vertex%NX)+sq(y-(r.merge_vertex/NX|0))<121;
   if(solid&&V<=r.after&&V>r.pred&&local&&at(lo,owner,r.after)===r.elder&&!gate){gate=true;M=5;O=(V-r.pred)/Math.max(1,r.after-r.pred);S=.22;r.gate++}
  }
  mat[j]=M;phase[j]=P;strength[j]=clamp(S,0,1);op[j]=clamp(O,0,1);val[j]=V;
  let q=clamp(Math.round((P+10)*256),0,65535),vv=clamp(Math.round(V)+32768,0,65535),t=j*4;
  T1[t]=M;T1[t+1]=q>>8;T1[t+2]=q&255;T1[t+3]=Math.floor(clamp(S,0,1)*255+.5000000001);
  T2[t]=vv>>8;T2[t+1]=vv&255;T2[t+2]=Math.round(op[j]*255);T2[t+3]=255;
 }
 return {F,mat,phase,strength,op,val,T1,T2,records,holes:hs.length,components:highroots.size,w,h,total:seq.slice(-9).reduce((a,e,i,z)=>a+e.q*(i===z.length-1?frac:z.length>8&&i===0?1-frac:1),0),seq:seq.slice(-8).map(e=>e.q)};
}
function cpu(r,light=0,time=0,style=2){const {w,h,T1:a,T2:b}=r,n=w*h,out=new Uint8ClampedArray(n*4),P=j=>((a[j*4+1]*256+a[j*4+2])/256-10),V=j=>(b[j*4]*256+b[j*4+1]-32768);
 for(let j=0;j<n;j++){let x=j%w,y=j/w|0,l=x?j-1:j,rr=x<w-1?j+1:j,t=y?j-w:j,bb=y<h-1?j+w:j,m=a[j*4],p=P(j),g=Math.hypot((P(rr)-P(l))*(x===0||x===w-1?1:.5),(P(bb)-P(t))*(y===0||y===h-1?1:.5)),aa=clamp(g*.60,.01,.23),line=clamp((.043+aa-Math.abs(p-Math.round(p)))/(2*aa),0,1)*(1-clamp((g-.12)/.29,0,1)),a6=Math.max(.01,aa/6),major=clamp((.04+a6-Math.abs(p/6-Math.round(p/6)))/(2*a6),0,1),alpha=Math.max(line*.63,major*.25)*a[j*4+3]/255,col=PAL[m],ink=col.reduce((a,b)=>a+b,0)>330?[31,43,43]:[222,211,184];
 let o=b[j*4+2]/255,dx=(V(rr)-V(l))/1000,dy=(V(bb)-V(t))/1000,rel=(m===2||m===5)?Math.exp(-sq((o-(.5+.47*Math.sin(time*1.35)))/.13))*(.45+.55*clamp((dx-dy)*.7+.5,0,1))*light:0;
 for(let k=0;k<3;k++)out[j*4+k]=clamp(col[k]*(1-alpha)+ink[k]*alpha+(style===1?58:34)*rel*[1,.83,.47][k],0,255);out[j*4+3]=255;
 }return out;
}
export {A,B,N,NX,NY,TAU,PAL,events,scalar,persistence,at,generate,cpu};
