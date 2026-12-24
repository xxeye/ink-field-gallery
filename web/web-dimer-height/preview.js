(function(){const scope={};(function(root){
'use strict';
const stride=128,off=64,N=stride*stride;
const key=(x,y,d)=>(((y+off)*stride+x+off)<<1)|d;
function xy(k){let a=k>>1;return [a%stride-off,(a/stride|0)-off,k&1]}
const cell=(x,y)=>(y+off)*stride+x+off;
const inside=(x,y,n)=>Math.abs(2*x+1)+Math.abs(2*y+1)<=2*n;
function random(x,y,n){
 let t=(Math.imul(x+321,0x9E3779B1)^Math.imul(y+321,0x85EBCA77)^Math.imul(n,0xC2B2AE3D)^0x49c2ca23)>>>0;
 t^=t>>>16;t=Math.imul(t,0x7FEB352D);t^=t>>>15;t=Math.imul(t,0x846CA68B);t^=t>>>16;return (t>>>0)/4294967296;
}
function move(k,n){
 let [x,y,d]=xy(k),p=(x+y+n)&1;
 return d===0?k+2*stride*(p?-1:1):k+2*(p?-1:1);
}
function prob(x,y,n,q,prev,s){
 if(q==null)return .5;
 let xn=(x+1)/n,yn=(y+1)/n,ang=.34*q+.15*prev+.21*s,c=Math.cos(ang),d=Math.sin(ang);
 let u=c*xn+d*yn,v=-d*xn+c*yn;
 return Math.min(.97,Math.max(.03,.5+.34*Math.tanh((q-6)/2.5)+.32*Math.tanh((u-.065*(q-prev))/.17)+.11*Math.sin(4.3*v+q*.23)));
}
function step(T,n,q,prev,s){
 let set=new Set(T.keys()),o=new Map(),used=new Uint8Array(N),removed=0,born=0,moved=0;
 function put(k,p){
   let [x,y,d]=xy(k),i=cell(x,y),j=i+(d?stride:1);
   if(used[i]||used[j]||!inside(x,y,n+1)||!inside(x+(d?0:1),y+(d?1:0),n+1))throw Error('tiling occupancy');
   used[i]=used[j]=1;o.set(k,p);
 }
 for(let [k,p] of T){
   let u=move(k,n);if(set.has(u)&&move(u,n)===k&&u!==k){removed++;continue}
   put(u,p);moved++;
 }
 for(let y=-(n+1);y<n+1;y++)for(let x=-(n+1);x<n+1;x++){
   if(!inside(x,y,n+1)||used[cell(x,y)])continue;
   let px=prob(x,y,n+1,q,prev,s);
   if(random(x,y,n+1)<px){put(key(x,y,0),px);put(key(x,y+1,0),px)}
   else{put(key(x,y,1),1-px);put(key(x+1,y,1),1-px)}born+=2;
 }
 if(o.size!==(n+1)*(n+2))throw Error('tile count');
 return {T:o,removed,born,moved};
}
let initial=null;
function start(){
 if(initial)return initial;let T=new Map();
 for(let n=0;n<22;n++)T=step(T,n,null,0,0).T;
 initial=T;return T;
}
function grid(n){
 let w=2*n+1,valid=new Uint8Array(w*w),eh=new Uint8Array(w*w),ev=new Uint8Array(w*w);
 for(let y=-n;y<n;y++)for(let x=-n;x<n;x++)if(inside(x,y,n)){
    let a=(y+n)*w+x+n;
    valid[a]=valid[a+1]=valid[a+w]=valid[a+w+1]=1;
    eh[a]=eh[a+w]=1;ev[a]=ev[a+1]=1;
 }
 return {w,n,valid,eh,ev};
}
function heights(T,g){
 let {w,n,valid,eh,ev}=g,N=w*w,ch=new Uint8Array(N),cv=new Uint8Array(N),v=new Int16Array(N),seen=new Uint8Array(N),q=new Int32Array(N);
 for(let K of T.keys()){
   let [x,y,d]=xy(K),a=(y+n)*w+x+n;
   if(d)ch[a+w]=1;else cv[a+1]=1;
 }
 let a0=valid.findIndex(u=>u===1);seen[a0]=1;q[0]=a0;let l=0,r=1;
 function visit(a,b,inc){
   let z=v[a]+inc;
   if(seen[b]){if(v[b]!==z)throw Error('height curl');return}
   v[b]=z;seen[b]=1;q[r++]=b;
 }
 while(l<r){
   let a=q[l++],i=a%w,j=(a/w|0),x=i-n,y=j-n;
   if(i<w-1&&eh[a])visit(a,a+1,((x+y-1)&1?-1:1)*(ch[a]?-3:1));
   if(i>0&&eh[a-1])visit(a,a-1,-(((x-1+y-1)&1)?-1:1)*(ch[a-1]?-3:1));
   if(j<w-1&&ev[a])visit(a,a+w,((x+y)&1?-1:1)*(cv[a]?-3:1));
   if(j>0&&ev[a-w])visit(a,a-w,-(((x+y-1)&1)?-1:1)*(cv[a-w]?-3:1));
 }
 if(r!==valid.reduce((a,b)=>a+b,0))throw Error('height connectivity');
 return v;
}
function reference(n,d){
 let T=new Map();
 if(d===0){
 for(let y=-n;y<n;y++){let xs=[];for(let x=-n;x<n;x++)if(inside(x,y,n))xs.push(x);for(let k=0;k<xs.length;k+=2)T.set(key(xs[k],y,0),1);}
 }else{
 for(let x=-n;x<n;x++){let ys=[];for(let y=-n;y<n;y++)if(inside(x,y,n))ys.push(y);for(let k=0;k<ys.length;k+=2)T.set(key(x,ys[k],1),1);}
 }
 return T;
}
function state(vals){
 let T=start(),n=22,last=T,nn=n,prior=0,known=0,total=0,history=[];
 for(let q of vals){
  if(q==null)continue;known++;total+=q;if(q===0){prior=0;continue}
  last=T;nn=n;let hist=[];
  for(let k=0;k<5;k++){let a=step(T,n,q,prior,k);T=a.T;n++;hist.push([a.removed,a.born,a.moved]);}
  history.push(hist);prior=q;
 }
 const g=grid(n),oldg=grid(nn),H=heights(T,g),X=heights(reference(n,0),g),Y=heights(reference(n,1),g),O=heights(last,oldg);
 const w=g.w,cw=2*n,V=new Float32Array(w*w*4),C=new Float32Array(cw*cw*4);
 let gauge=H[n*w+n]-O[nn*oldg.w+nn],q=0;
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  let k=j*w+i;if(!g.valid[k])continue;
  let x=i-n,y=j-n,e=k*4,e0=(y+nn)*oldg.w+x+nn;
  V[e]=(H[k]-X[k])/4;V[e+1]=(H[k]-Y[k])/4;
  if(x>=-nn&&x<=nn&&y>=-nn&&y<=nn&&oldg.valid[e0]){
    V[e+2]=(H[k]-O[e0]-gauge)/4;V[e+3]=1;if(Math.abs(V[e+2])>=1)q++;
  }
 }
 for(let [K,conf] of T){
  let [x,y,d]=xy(K),p=(x+y+n)&1,dir=d===0?(p?0:1):(p?2:3);
  for(let l=0;l<2;l++){let i=(y+n+(d?l:0))*cw+x+n+(d?0:l),e=i*4;C[e]=dir;C[e+1]=l;C[e+2]=conf;C[e+3]=1}
 }
 return {n,nn,q,known,total,tileCount:T.size,V,C,tiles:Array.from(T.keys()).sort((a,b)=>a-b),history};
}
const api={state,step,start,grid,heights,reference,inside,xy,key};if(typeof module!=='undefined')module.exports=api;else root.Engine=api;
})(scope);
(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function sample(V,n,x,y,k){
 let w=2*n+1;x=clamp(x+n,0,w-1);y=clamp(y+n,0,w-1);
 let i=x|0,j=y|0,a=Math.min(w-1,i+1),b=Math.min(w-1,j+1),u=x-i,v=y-j;
 return (V[(j*w+i)*4+k]*(1-u)+V[(j*w+a)*4+k]*u)*(1-v)+(V[(b*w+i)*4+k]*(1-u)+V[(b*w+a)*4+k]*u)*v;
}
function gradient(a,w,h,k,i,j){
 let x=i===0?a[k+1]-a[k]:i===w-1?a[k]-a[k-1]:(a[k+1]-a[k-1])*.5;
 let y=j===0?a[k+w]-a[k]:j===h-1?a[k]-a[k-w]:(a[k+w]-a[k-w])*.5;
 return Math.hypot(x,y);
}
function gate(z,t,grad,min=.035){let a=Math.max(min,.65*grad);return clamp(.5+(z-t)/(2*a));}
function mix(a,b,t){return a*(1-t)+b*t;}
function geometry(s,w,h){
 let N=w*h,A=new Float32Array(N),B=new Float32Array(N),O=new Float32Array(N),Q=new Float32Array(N),E=new Float32Array(N),F=new Float32Array(N),L=new Float32Array(N),S=new Float32Array(N),C=new Int8Array(N),M=new Uint8Array(N),n=s.n,cw=2*n;
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
  let u=((i+.5)/w-.5)*.942+.008,v=((j+.5)/h-.5)*.955-.01,x=n*(u+v),y=n*(-u+v);
  A[k]=sample(s.V,n,x,y,0)/n;B[k]=-sample(s.V,n,x,y,1)/n;O[k]=sample(s.V,n,x,y,2);Q[k]=sample(s.V,n,x,y,3);
  let ix=Math.floor(x+n),iy=Math.floor(y+n);
  if(ix<0||ix>=cw||iy<0||iy>=cw)continue;
  let e=(iy*cw+ix)*4,dir=s.C[e],half=s.C[e+1],conf=s.C[e+2],valid=s.C[e+3];
  if(valid<.5)continue;
  let xx=x-Math.floor(x),yy=y-Math.floor(y),l=dir<2?(xx+half)*.5:(yy+half)*.5,sh=dir<2?yy:xx;
  E[k]=Math.min(l*2,(1-l)*2,sh,1-sh);F[k]=conf;L[k]=l;S[k]=sh;C[k]=dir;M[k]=1;
 }
 return {w,h,A,B,O,Q,E,F,L,S,C,M};
}
function shade(g,light=1,time=0){
 let {w,h,A,B,O,Q,E,F,L,S,C,M}=g,rgba=new Uint8ClampedArray(w*h*4);
 const ridge=[46,69,72],bg=[15,26,32],red=[185,55,35],cream=[236,225,193],gold=[212,161,79],teal=[35,95,102],pals=[gold,cream,teal,bg],hilite=[248,235,194];
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
  let e=k*4;if(!M[k]){rgba[e]=bg[0];rgba[e+1]=bg[1];rgba[e+2]=bg[2];rgba[e+3]=255;continue}
  let a=gate(A[k],.09,gradient(A,w,h,k,i,j),.001),b=gate(B[k],.12,gradient(B,w,h,k,i,j),.001),
      go=gradient(O,w,h,k,i,j),gq=gradient(Q,w,h,k,i,j),v=gate(Q[k],.85,gq,.025),
      p=gate(O[k],1.65,go)*v,m=gate(-O[k],1.65,go)*v;
  // gradient of actual abs(old) separately, as in the Python reference
  let K=(i===0?Math.abs(O[k+1])-Math.abs(O[k]):i===w-1?Math.abs(O[k])-Math.abs(O[k-1]):(Math.abs(O[k+1])-Math.abs(O[k-1]))*.5);
  let K2=(j===0?Math.abs(O[k+w])-Math.abs(O[k]):j===h-1?Math.abs(O[k])-Math.abs(O[k-w]):(Math.abs(O[k+w])-Math.abs(O[k-w]))*.5);
  let gg=Math.hypot(K,K2),rim=(1-gate(Math.abs(O[k]),2.8,gg))*gate(Math.abs(O[k]),.9,gg)*v;
  let inner=gate(E[k],.18+.15*(1-F[k]),gradient(E,w,h,k,i,j),.025),col=pals[C[k]];
  let zz=O[k]/2,aa=Math.max(.035,.65*go/2),ln=clamp((.065+aa-Math.abs(((zz+.5)%1+1)%1-.5))/(2*aa));let glint=clamp(go*.32)*rim*(.5+.5*Math.cos(2.1*time+2.9*L[k]-1.7*S[k]))*.17*light;
  for(let j=0;j<3;j++){
   let z=mix(bg[j],gold[j],a);z=mix(z,teal[j],b);z=mix(z,bg[j],a*b);z=mix(z,bg[j],p);z=mix(z,cream[j],m);z=mix(z,ridge[j],ln*p*.76);z=mix(z,red[j],rim*.94);z=mix(z,col[j],rim*inner*.75);z=mix(z,hilite[j],glint);rgba[e+j]=Math.floor(clamp(z,0,255));
  }rgba[e+3]=255;
 }
 return rgba;
}
function hash(a){let h=2166136261;for(let b of a)h=Math.imul(h^b,16777619)>>>0;return h;}
function label(s,pixels,w,h){
 // Conservative integral sums over the whole prospective SVG glyph box.
 const row=w+1,N=row*(h+1),badD=new Int32Array(N),badL=new Int32Array(N);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let k=(y*w+x)*4,l=.213*pixels[k]+.715*pixels[k+1]+.072*pixels[k+2],i=(y+1)*row+x+1;
  badD[i]=badD[i-1]+badD[i-row]-badD[i-row-1]+(l>=62?1:0);
  badL[i]=badL[i-1]+badL[i-row]-badL[i-row-1]+(l<=183?1:0);
 }
 let str=s.q.toLocaleString('en-US'),numWidth=str.length*29+8,subw=127;
 function rect(a,x,y,W,H){return a[(y+H)*row+x+W]-a[y*row+x+W]-a[(y+H)*row+x]+a[y*row+x]}
 for(let scale of [1,.88,.76,.64]){
   let W=Math.ceil(Math.max(numWidth,subw)*scale*w/600),H=Math.ceil(101*scale*h/380),best=null;
   for(let inv of [false,true])for(let y=Math.max(4,Math.floor(h/30));y<h-H-2;y+=Math.max(3,Math.floor(h/90)))for(let x=Math.max(4,Math.floor(w/35));x<w-W-2;x+=Math.max(3,Math.floor(w/100))){
     if(rect(inv?badD:badL,x,y,W,H)>0)continue;
     let dist=(x-26*w/600)**2+(y-24*h/380)**2;
     if(!best||dist<best.dist)best={dist,x:x*600/w,y:y*380/h,scale,inverse:inv,safe:true};
   }
   if(best)return best;
 }
 return {safe:false};
}
const api={geometry,shade,label,hash};if(typeof module!=='undefined')module.exports=api;else root.Render=api;
})(scope);

const el=document.getElementById('preview-web-dimer-height');if(!el)return;
try{let s=scope.Engine.state([5,7,4,12,3,6,8,5]),g=scope.Render.geometry(s,360,228),rgba=scope.Render.shade(g,1,0),label=scope.Render.label(s,rgba,360,228);let c=el.getContext('2d',{alpha:false});el.width=360;el.height=228;c.putImageData(new ImageData(rgba,360,228),0,0);if(label.safe){c.save();c.translate(label.x*.6,label.y*.6);c.scale(label.scale*.6,label.scale*.6);c.fillStyle=label.inverse?'#efe1bc':'#0f181f';c.font='47px Arial Narrow, sans-serif';c.fillText(s.q.toLocaleString('en-US'),0,45);c.font='16px system-ui';c.fillText('高度差格點',3,69);c.font='15px system-ui';c.fillText(s.total.toFixed(1)+' / 08 · '+s.n,3,90);c.restore()}el.dataset.ready='yes';el.dataset.hash=scope.Render.hash(rgba)}
catch(e){el.dataset.error=String(e)}
})();