(function(root){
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
})(typeof self!=='undefined'?self:globalThis);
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
})(typeof self!=='undefined'?self:globalThis);
const VERTEX="#version 300 es\nvoid main(){\n vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));\n gl_Position=vec4(p*2.0-1.0,0.0,1.0);\n}\n";
const FRAGMENT="#version 300 es\nprecision highp float;\nprecision highp int;\nuniform highp sampler2D uVertex;\nuniform highp sampler2D uCell;\nuniform vec2 uSize;\nuniform int uN;\nuniform float uLight;\nuniform float uTime;\nout vec4 color;\nfloat gate(float v,float t,float a){\n float w=max(a,.65*length(vec2(dFdx(v),dFdy(v))));\n return clamp(.5+(v-t)/(2.0*w),0.0,1.0);\n}\nvec4 vertexAt(vec2 z){\n float n=float(uN);vec2 uv=clamp(z+n,vec2(0),vec2(2.0*n));ivec2 a=ivec2(floor(uv));ivec2 b=min(a+1,ivec2(2*uN));vec2 q=fract(uv);\n return mix(mix(texelFetch(uVertex,a,0),texelFetch(uVertex,ivec2(b.x,a.y),0),q.x),mix(texelFetch(uVertex,ivec2(a.x,b.y),0),texelFetch(uVertex,b,0),q.x),q.y);\n}\nvoid main(){\n vec2 xy=vec2(gl_FragCoord.x/uSize.x,1.0-gl_FragCoord.y/uSize.y);\n float n=float(uN),u=(xy.x-.5)*.942+.008,v=(xy.y-.5)*.955-.01;\n vec2 p=n*vec2(u+v,-u+v);vec4 d=vertexAt(p);ivec2 cell=ivec2(floor(p+n));\n vec4 c=texelFetch(uCell,clamp(cell,ivec2(0),ivec2(2*uN-1)),0);\n bool mask=all(greaterThanEqual(cell,ivec2(0)))&&all(lessThan(cell,ivec2(2*uN)))&&c.a>.5;\n vec2 fr=fract(p);float L=c.x<2.0?(fr.x+c.y)*.5:(fr.y+c.y)*.5;float S=c.x<2.0?fr.y:fr.x;\n float edge=min(min(L*2.0,(1.0-L)*2.0),min(S,1.0-S));\n vec3 bg=vec3(15,26,32),red=vec3(185,55,35),cream=vec3(236,225,193),gold=vec3(212,161,79),teal=vec3(35,95,102);\n float valid=gate(d.w,.85,.025),pos=gate(d.z,1.65,.035)*valid,neg=gate(-d.z,1.65,.035)*valid;\n float a=gate(d.x/n,.09,.001),b=gate(-d.y/n,.12,.001);\n vec3 z=mix(bg,gold,a);z=mix(z,teal,b);z=mix(z,bg,a*b);z=mix(z,bg,pos);z=mix(z,cream,neg);\n float zz=d.z/2.0;float shadeWidth=max(.035,.65*length(vec2(dFdx(zz),dFdy(zz))));\n float ln=clamp((.065+shadeWidth-abs(fract(zz+.5)-.5))/(2.0*shadeWidth),0.0,1.0);\n z=mix(z,vec3(46,69,72),ln*pos*.76);\n float rim=(1.0-gate(abs(d.z),2.8,.035))*gate(abs(d.z),.9,.035)*valid;\n z=mix(z,red,rim*.94);\n vec3 col=c.x<.5?gold:c.x<1.5?cream:c.x<2.5?teal:bg;\n float inner=gate(edge,.18+.15*(1.0-c.z),.025);\n z=mix(z,col,rim*inner*.75);\n float grad=length(vec2(dFdx(d.z),dFdy(d.z)));\n float glint=clamp(grad*.32,0.0,1.0)*rim*(.5+.5*cos(2.1*uTime+2.9*L-1.7*S))*.17*uLight;\n z=mix(z,vec3(248,235,194),glint);\n color=vec4((mask?z:bg)/255.0,1.0);\n}\n";
const WORKER_BODY="(function(root){\n'use strict';\nconst stride=128,off=64,N=stride*stride;\nconst key=(x,y,d)=>(((y+off)*stride+x+off)<<1)|d;\nfunction xy(k){let a=k>>1;return [a%stride-off,(a/stride|0)-off,k&1]}\nconst cell=(x,y)=>(y+off)*stride+x+off;\nconst inside=(x,y,n)=>Math.abs(2*x+1)+Math.abs(2*y+1)<=2*n;\nfunction random(x,y,n){\n let t=(Math.imul(x+321,0x9E3779B1)^Math.imul(y+321,0x85EBCA77)^Math.imul(n,0xC2B2AE3D)^0x49c2ca23)>>>0;\n t^=t>>>16;t=Math.imul(t,0x7FEB352D);t^=t>>>15;t=Math.imul(t,0x846CA68B);t^=t>>>16;return (t>>>0)/4294967296;\n}\nfunction move(k,n){\n let [x,y,d]=xy(k),p=(x+y+n)&1;\n return d===0?k+2*stride*(p?-1:1):k+2*(p?-1:1);\n}\nfunction prob(x,y,n,q,prev,s){\n if(q==null)return .5;\n let xn=(x+1)/n,yn=(y+1)/n,ang=.34*q+.15*prev+.21*s,c=Math.cos(ang),d=Math.sin(ang);\n let u=c*xn+d*yn,v=-d*xn+c*yn;\n return Math.min(.97,Math.max(.03,.5+.34*Math.tanh((q-6)/2.5)+.32*Math.tanh((u-.065*(q-prev))/.17)+.11*Math.sin(4.3*v+q*.23)));\n}\nfunction step(T,n,q,prev,s){\n let set=new Set(T.keys()),o=new Map(),used=new Uint8Array(N),removed=0,born=0,moved=0;\n function put(k,p){\n   let [x,y,d]=xy(k),i=cell(x,y),j=i+(d?stride:1);\n   if(used[i]||used[j]||!inside(x,y,n+1)||!inside(x+(d?0:1),y+(d?1:0),n+1))throw Error('tiling occupancy');\n   used[i]=used[j]=1;o.set(k,p);\n }\n for(let [k,p] of T){\n   let u=move(k,n);if(set.has(u)&&move(u,n)===k&&u!==k){removed++;continue}\n   put(u,p);moved++;\n }\n for(let y=-(n+1);y<n+1;y++)for(let x=-(n+1);x<n+1;x++){\n   if(!inside(x,y,n+1)||used[cell(x,y)])continue;\n   let px=prob(x,y,n+1,q,prev,s);\n   if(random(x,y,n+1)<px){put(key(x,y,0),px);put(key(x,y+1,0),px)}\n   else{put(key(x,y,1),1-px);put(key(x+1,y,1),1-px)}born+=2;\n }\n if(o.size!==(n+1)*(n+2))throw Error('tile count');\n return {T:o,removed,born,moved};\n}\nlet initial=null;\nfunction start(){\n if(initial)return initial;let T=new Map();\n for(let n=0;n<22;n++)T=step(T,n,null,0,0).T;\n initial=T;return T;\n}\nfunction grid(n){\n let w=2*n+1,valid=new Uint8Array(w*w),eh=new Uint8Array(w*w),ev=new Uint8Array(w*w);\n for(let y=-n;y<n;y++)for(let x=-n;x<n;x++)if(inside(x,y,n)){\n    let a=(y+n)*w+x+n;\n    valid[a]=valid[a+1]=valid[a+w]=valid[a+w+1]=1;\n    eh[a]=eh[a+w]=1;ev[a]=ev[a+1]=1;\n }\n return {w,n,valid,eh,ev};\n}\nfunction heights(T,g){\n let {w,n,valid,eh,ev}=g,N=w*w,ch=new Uint8Array(N),cv=new Uint8Array(N),v=new Int16Array(N),seen=new Uint8Array(N),q=new Int32Array(N);\n for(let K of T.keys()){\n   let [x,y,d]=xy(K),a=(y+n)*w+x+n;\n   if(d)ch[a+w]=1;else cv[a+1]=1;\n }\n let a0=valid.findIndex(u=>u===1);seen[a0]=1;q[0]=a0;let l=0,r=1;\n function visit(a,b,inc){\n   let z=v[a]+inc;\n   if(seen[b]){if(v[b]!==z)throw Error('height curl');return}\n   v[b]=z;seen[b]=1;q[r++]=b;\n }\n while(l<r){\n   let a=q[l++],i=a%w,j=(a/w|0),x=i-n,y=j-n;\n   if(i<w-1&&eh[a])visit(a,a+1,((x+y-1)&1?-1:1)*(ch[a]?-3:1));\n   if(i>0&&eh[a-1])visit(a,a-1,-(((x-1+y-1)&1)?-1:1)*(ch[a-1]?-3:1));\n   if(j<w-1&&ev[a])visit(a,a+w,((x+y)&1?-1:1)*(cv[a]?-3:1));\n   if(j>0&&ev[a-w])visit(a,a-w,-(((x+y-1)&1)?-1:1)*(cv[a-w]?-3:1));\n }\n if(r!==valid.reduce((a,b)=>a+b,0))throw Error('height connectivity');\n return v;\n}\nfunction reference(n,d){\n let T=new Map();\n if(d===0){\n for(let y=-n;y<n;y++){let xs=[];for(let x=-n;x<n;x++)if(inside(x,y,n))xs.push(x);for(let k=0;k<xs.length;k+=2)T.set(key(xs[k],y,0),1);}\n }else{\n for(let x=-n;x<n;x++){let ys=[];for(let y=-n;y<n;y++)if(inside(x,y,n))ys.push(y);for(let k=0;k<ys.length;k+=2)T.set(key(x,ys[k],1),1);}\n }\n return T;\n}\nfunction state(vals){\n let T=start(),n=22,last=T,nn=n,prior=0,known=0,total=0,history=[];\n for(let q of vals){\n  if(q==null)continue;known++;total+=q;if(q===0){prior=0;continue}\n  last=T;nn=n;let hist=[];\n  for(let k=0;k<5;k++){let a=step(T,n,q,prior,k);T=a.T;n++;hist.push([a.removed,a.born,a.moved]);}\n  history.push(hist);prior=q;\n }\n const g=grid(n),oldg=grid(nn),H=heights(T,g),X=heights(reference(n,0),g),Y=heights(reference(n,1),g),O=heights(last,oldg);\n const w=g.w,cw=2*n,V=new Float32Array(w*w*4),C=new Float32Array(cw*cw*4);\n let gauge=H[n*w+n]-O[nn*oldg.w+nn],q=0;\n for(let j=0;j<w;j++)for(let i=0;i<w;i++){\n  let k=j*w+i;if(!g.valid[k])continue;\n  let x=i-n,y=j-n,e=k*4,e0=(y+nn)*oldg.w+x+nn;\n  V[e]=(H[k]-X[k])/4;V[e+1]=(H[k]-Y[k])/4;\n  if(x>=-nn&&x<=nn&&y>=-nn&&y<=nn&&oldg.valid[e0]){\n    V[e+2]=(H[k]-O[e0]-gauge)/4;V[e+3]=1;if(Math.abs(V[e+2])>=1)q++;\n  }\n }\n for(let [K,conf] of T){\n  let [x,y,d]=xy(K),p=(x+y+n)&1,dir=d===0?(p?0:1):(p?2:3);\n  for(let l=0;l<2;l++){let i=(y+n+(d?l:0))*cw+x+n+(d?0:l),e=i*4;C[e]=dir;C[e+1]=l;C[e+2]=conf;C[e+3]=1}\n }\n return {n,nn,q,known,total,tileCount:T.size,V,C,tiles:Array.from(T.keys()).sort((a,b)=>a-b),history};\n}\nconst api={state,step,start,grid,heights,reference,inside,xy,key};if(typeof module!=='undefined')module.exports=api;else root.Engine=api;\n})(typeof self!=='undefined'?self:globalThis);\n(function(root){\n'use strict';\nconst clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));\nfunction sample(V,n,x,y,k){\n let w=2*n+1;x=clamp(x+n,0,w-1);y=clamp(y+n,0,w-1);\n let i=x|0,j=y|0,a=Math.min(w-1,i+1),b=Math.min(w-1,j+1),u=x-i,v=y-j;\n return (V[(j*w+i)*4+k]*(1-u)+V[(j*w+a)*4+k]*u)*(1-v)+(V[(b*w+i)*4+k]*(1-u)+V[(b*w+a)*4+k]*u)*v;\n}\nfunction gradient(a,w,h,k,i,j){\n let x=i===0?a[k+1]-a[k]:i===w-1?a[k]-a[k-1]:(a[k+1]-a[k-1])*.5;\n let y=j===0?a[k+w]-a[k]:j===h-1?a[k]-a[k-w]:(a[k+w]-a[k-w])*.5;\n return Math.hypot(x,y);\n}\nfunction gate(z,t,grad,min=.035){let a=Math.max(min,.65*grad);return clamp(.5+(z-t)/(2*a));}\nfunction mix(a,b,t){return a*(1-t)+b*t;}\nfunction geometry(s,w,h){\n let N=w*h,A=new Float32Array(N),B=new Float32Array(N),O=new Float32Array(N),Q=new Float32Array(N),E=new Float32Array(N),F=new Float32Array(N),L=new Float32Array(N),S=new Float32Array(N),C=new Int8Array(N),M=new Uint8Array(N),n=s.n,cw=2*n;\n for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){\n  let u=((i+.5)/w-.5)*.942+.008,v=((j+.5)/h-.5)*.955-.01,x=n*(u+v),y=n*(-u+v);\n  A[k]=sample(s.V,n,x,y,0)/n;B[k]=-sample(s.V,n,x,y,1)/n;O[k]=sample(s.V,n,x,y,2);Q[k]=sample(s.V,n,x,y,3);\n  let ix=Math.floor(x+n),iy=Math.floor(y+n);\n  if(ix<0||ix>=cw||iy<0||iy>=cw)continue;\n  let e=(iy*cw+ix)*4,dir=s.C[e],half=s.C[e+1],conf=s.C[e+2],valid=s.C[e+3];\n  if(valid<.5)continue;\n  let xx=x-Math.floor(x),yy=y-Math.floor(y),l=dir<2?(xx+half)*.5:(yy+half)*.5,sh=dir<2?yy:xx;\n  E[k]=Math.min(l*2,(1-l)*2,sh,1-sh);F[k]=conf;L[k]=l;S[k]=sh;C[k]=dir;M[k]=1;\n }\n return {w,h,A,B,O,Q,E,F,L,S,C,M};\n}\nfunction shade(g,light=1,time=0){\n let {w,h,A,B,O,Q,E,F,L,S,C,M}=g,rgba=new Uint8ClampedArray(w*h*4);\n const ridge=[46,69,72],bg=[15,26,32],red=[185,55,35],cream=[236,225,193],gold=[212,161,79],teal=[35,95,102],pals=[gold,cream,teal,bg],hilite=[248,235,194];\n for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){\n  let e=k*4;if(!M[k]){rgba[e]=bg[0];rgba[e+1]=bg[1];rgba[e+2]=bg[2];rgba[e+3]=255;continue}\n  let a=gate(A[k],.09,gradient(A,w,h,k,i,j),.001),b=gate(B[k],.12,gradient(B,w,h,k,i,j),.001),\n      go=gradient(O,w,h,k,i,j),gq=gradient(Q,w,h,k,i,j),v=gate(Q[k],.85,gq,.025),\n      p=gate(O[k],1.65,go)*v,m=gate(-O[k],1.65,go)*v;\n  // gradient of actual abs(old) separately, as in the Python reference\n  let K=(i===0?Math.abs(O[k+1])-Math.abs(O[k]):i===w-1?Math.abs(O[k])-Math.abs(O[k-1]):(Math.abs(O[k+1])-Math.abs(O[k-1]))*.5);\n  let K2=(j===0?Math.abs(O[k+w])-Math.abs(O[k]):j===h-1?Math.abs(O[k])-Math.abs(O[k-w]):(Math.abs(O[k+w])-Math.abs(O[k-w]))*.5);\n  let gg=Math.hypot(K,K2),rim=(1-gate(Math.abs(O[k]),2.8,gg))*gate(Math.abs(O[k]),.9,gg)*v;\n  let inner=gate(E[k],.18+.15*(1-F[k]),gradient(E,w,h,k,i,j),.025),col=pals[C[k]];\n  let zz=O[k]/2,aa=Math.max(.035,.65*go/2),ln=clamp((.065+aa-Math.abs(((zz+.5)%1+1)%1-.5))/(2*aa));let glint=clamp(go*.32)*rim*(.5+.5*Math.cos(2.1*time+2.9*L[k]-1.7*S[k]))*.17*light;\n  for(let j=0;j<3;j++){\n   let z=mix(bg[j],gold[j],a);z=mix(z,teal[j],b);z=mix(z,bg[j],a*b);z=mix(z,bg[j],p);z=mix(z,cream[j],m);z=mix(z,ridge[j],ln*p*.76);z=mix(z,red[j],rim*.94);z=mix(z,col[j],rim*inner*.75);z=mix(z,hilite[j],glint);rgba[e+j]=Math.floor(clamp(z,0,255));\n  }rgba[e+3]=255;\n }\n return rgba;\n}\nfunction hash(a){let h=2166136261;for(let b of a)h=Math.imul(h^b,16777619)>>>0;return h;}\nfunction label(s,pixels,w,h){\n // Conservative integral sums over the whole prospective SVG glyph box.\n const row=w+1,N=row*(h+1),badD=new Int32Array(N),badL=new Int32Array(N);\n for(let y=0;y<h;y++)for(let x=0;x<w;x++){\n  let k=(y*w+x)*4,l=.213*pixels[k]+.715*pixels[k+1]+.072*pixels[k+2],i=(y+1)*row+x+1;\n  badD[i]=badD[i-1]+badD[i-row]-badD[i-row-1]+(l>=62?1:0);\n  badL[i]=badL[i-1]+badL[i-row]-badL[i-row-1]+(l<=183?1:0);\n }\n let str=s.q.toLocaleString('en-US'),numWidth=str.length*29+8,subw=127;\n function rect(a,x,y,W,H){return a[(y+H)*row+x+W]-a[y*row+x+W]-a[(y+H)*row+x]+a[y*row+x]}\n for(let scale of [1,.88,.76,.64]){\n   let W=Math.ceil(Math.max(numWidth,subw)*scale*w/600),H=Math.ceil(101*scale*h/380),best=null;\n   for(let inv of [false,true])for(let y=Math.max(4,Math.floor(h/30));y<h-H-2;y+=Math.max(3,Math.floor(h/90)))for(let x=Math.max(4,Math.floor(w/35));x<w-W-2;x+=Math.max(3,Math.floor(w/100))){\n     if(rect(inv?badD:badL,x,y,W,H)>0)continue;\n     let dist=(x-26*w/600)**2+(y-24*h/380)**2;\n     if(!best||dist<best.dist)best={dist,x:x*600/w,y:y*380/h,scale,inverse:inv,safe:true};\n   }\n   if(best)return best;\n }\n return {safe:false};\n}\nconst api={geometry,shade,label,hash};if(typeof module!=='undefined')module.exports=api;else root.Render=api;\n})(typeof self!=='undefined'?self:globalThis);\nself.onmessage=e=>{\n const m=e.data,t=performance.now();\n try{\n   const s=Engine.state(m.vals),w=m.cpu?360:300,h=m.cpu?228:190;\n   const g=Render.geometry(s,w,h),flat=Render.shade(g,0,0),label=Render.label(s,flat,w,h);\n   const out={id:m.id,epoch:m.epoch,mode:m.mode,n:s.n,q:s.q,total:s.total,known:s.known,tiles:s.tileCount,label,cpu:m.cpu};\n   if(m.cpu){let p=Render.shade(g,m.light,m.time);out.pixels=p;out.hash=Render.hash(p);out.ms=performance.now()-t;self.postMessage(out,[p.buffer]);}\n   else {out.V=s.V;out.C=s.C;out.ms=performance.now()-t;self.postMessage(out,[s.V.buffer,s.C.buffer]);}\n }catch(e){self.postMessage({id:m.id,epoch:m.epoch,error:String(e)});}\n};\n";
(function(){
'use strict';
const A=[5,7,4,12,3,6,8,5],B=[5,7,4,3,12,8,6,5],$=x=>document.getElementById(x);
const el=$('dimer-stage'),g=$('dimer-gl'),c=$('dimer-cpu'),ghost=$('dimer-ghost'),badge=$('dimer-badge'),oldBadge=$('dimer-oldbadge'),status=$('dimer-status');
if(!el)return;
let gl=null,prog=null,tex=[],loc={},forceCPU=new URLSearchParams(location.search).get('flat')==='1',useCPU=forceCPU;
let mode='live',paused=new URLSearchParams(location.search).get('still')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches,light=true,desired=A.slice(),frame=0,latest=null,uploaded=null,epoch=0,busy=false,pending=true,nextId=0,started=false,lastTick=0,lastDraw=0,replaySeq=A,replayIndex=0,seed=671402;
function initGL(){
 try{
  gl=g.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return false;
  function shader(k,src){let s=gl.createShader(k);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,VERTEX));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,FRAGMENT));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
  for(let i=0;i<2;i++){tex[i]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);for(let [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
  for(let x of ['uSize','uN','uVertex','uCell','uLight','uTime'])loc[x]=gl.getUniformLocation(prog,x);
  gl.uniform2f(loc.uSize,g.width,g.height);gl.uniform1i(loc.uVertex,0);gl.uniform1i(loc.uCell,1);gl.viewport(0,0,g.width,g.height);uploaded=null;return true;
 }catch(e){console.warn('WebGL fallback',String(e));gl=null;return false}
}
let glok=forceCPU?false:initGL();if(!glok)useCPU=true;
function surface(){g.hidden=useCPU;c.hidden=!useCPU;el.dataset.engine=useCPU?'canvas':'webgl2';$('dimer-flat').textContent=useCPU?'使用 WebGL':'Canvas 退路'}
surface();
g.addEventListener('webglcontextlost',ev=>{ev.preventDefault();glok=false;useCPU=true;surface();changeEpoch()});
g.addEventListener('webglcontextrestored',()=>{glok=initGL();if(glok&&!forceCPU){useCPU=false;surface();changeEpoch()}});
function glPaint(m,t){
 if(!glok||!gl)return;
 gl.useProgram(prog);
 if(uploaded!==m){
  for(let i=0;i<2;i++){let w=i===0?2*m.n+1:2*m.n;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,w,0,gl.RGBA,gl.FLOAT,i===0?m.V:m.C)}
  gl.uniform1i(loc.uN,m.n);uploaded=m;
 }
 gl.uniform1f(loc.uLight,light?1:0);gl.uniform1f(loc.uTime,t);gl.drawArrays(gl.TRIANGLES,0,3);
}
function setBadge(m){
 let p=m.label;badge.hidden=!p.safe;badge.style.display=p.safe?'':'none';
 if(!p.safe)return;
 let group=badge.querySelector('g');group.setAttribute('transform','translate('+p.x+' '+p.y+') scale('+p.scale+')');
 group.setAttribute('fill',p.inverse?'#efe1bc':'#0f181f');
 let a=group.querySelectorAll('text');a[0].textContent=m.q.toLocaleString('en-US');a[1].textContent='高度差格點';a[2].textContent=m.total.toFixed(1)+' / '+String(m.known).padStart(2,'0')+' · '+m.n;
}
function capture(){
 if(!latest||paused||matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
 let src=useCPU?c:g;ghost.width=src.width;ghost.height=src.height;ghost.getContext('2d').drawImage(src,0,0);
 oldBadge.innerHTML=badge.innerHTML;oldBadge.style.display=badge.style.display;
 for(let x of [ghost,oldBadge]){x.style.transition='none';x.style.opacity='1'}return true;
}
function fade(){requestAnimationFrame(()=>requestAnimationFrame(()=>{for(let x of [ghost,oldBadge]){x.style.transition='opacity 150ms linear';x.style.opacity='0'}}))}
function draw(m){
 if(m.cpu!==useCPU){pending=true;return}
 let animate=capture();
 if(useCPU)c.getContext('2d',{alpha:false}).putImageData(new ImageData(new Uint8ClampedArray(m.pixels),360,228),0,0);else glPaint(m,mode==='live'&&!paused?performance.now()/1000:0);
 setBadge(m);latest=m;frame++;if(animate)fade();
 Object.assign(el.dataset,{frame,mode,paused:paused?'yes':'no',light:light?'on':'off',hash:m.hash??'',n:m.n,q:m.q,count:m.known,total:m.total.toFixed(1),tiles:m.tiles,workerMs:m.ms.toFixed(1),labelSafe:String(m.label.safe)});
 status.textContent=(mode==='live'?'合成資料 · 近八筆 · 目標5Hz':'固定 '+mode+' · '+m.known+'/8筆')+'｜高度差 '+m.q.toLocaleString('en-US')+' 格點 · 合計 '+m.total.toFixed(1)+' / '+m.known+'筆 · '+m.n+'階｜'+(useCPU?'Canvas 退路':'WebGL 2');
 if(!started){started=true;lastTick=performance.now()}
}
let worker=null;
function sync(m){
 setTimeout(()=>{try{let t=performance.now(),s=Engine.state(m.vals),g=Render.geometry(s,m.cpu?360:300,m.cpu?228:190),flat=Render.shade(g,0,0),out={id:m.id,epoch:m.epoch,mode:m.mode,n:s.n,q:s.q,total:s.total,known:s.known,tiles:s.tileCount,label:Render.label(s,flat,g.w,g.h),cpu:m.cpu};
 if(m.cpu){out.pixels=Render.shade(g,m.light,m.time);out.hash=Render.hash(out.pixels)}else{out.V=s.V;out.C=s.C}out.ms=performance.now()-t;received(out)
 }catch(e){received({id:m.id,epoch:m.epoch,error:String(e)})}},0)
}
try{worker=new Worker(URL.createObjectURL(new Blob([WORKER_BODY],{type:'text/javascript'})));worker.onmessage=e=>received(e.data);worker.onerror=()=>{worker.terminate();worker=null;busy=false;pending=true;pump()}}catch(e){worker=null}
function pump(){if(busy||!pending)return;pending=false;busy=true;let m={id:++nextId,epoch,mode,vals:desired.slice(),cpu:useCPU,light:light?1:0,time:mode==='live'&&!paused?performance.now()/1000:0};if(worker)worker.postMessage(m);else sync(m)}
function received(m){busy=false;if(m.epoch!==epoch){pump();return}if(m.error){status.textContent='生成中斷：'+m.error;setPause(true);return}draw(m);pump()}
function changeEpoch(){epoch++;pending=true;pump()}
function request(){pending=true;pump()}
function setPause(v){paused=v;el.dataset.paused=v?'yes':'no';$('dimer-pause').textContent=v?'繼續':'暫停';lastTick=performance.now()}
setPause(paused);
function replay(seq,name){mode=name;replaySeq=seq;replayIndex=0;desired=[];setPause(false);changeEpoch()}
$('dimer-a').onclick=()=>replay(A,'A');$('dimer-b').onclick=()=>replay(B,'B');$('dimer-live').onclick=()=>{mode='live';desired=A.slice();setPause(false);changeEpoch()};
$('dimer-pause').onclick=()=>{if(paused&&mode!=='live'&&replayIndex>=replaySeq.length){replay(mode==='A'?A:B,mode);return}setPause(!paused)};
$('dimer-light').onclick=()=>{light=!light;$('dimer-light').textContent=light?'關閉材面光':'開啟材面光';changeEpoch()};
$('dimer-flat').onclick=()=>{if(!useCPU){forceCPU=true;useCPU=true;surface();changeEpoch()}else{forceCPU=false;if(!glok)glok=initGL();if(glok){useCPU=false;surface();changeEpoch()}else status.textContent='本瀏覽器無 WebGL 2，仍使用 Canvas 退路。'}};
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!/BUTTON|INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||'')){e.preventDefault();$('dimer-pause').click()}});
function rng(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
function tick(tm){
 if(started&&!paused){
  let step=mode==='live'?200:650;
  if(tm-lastTick>=step){lastTick+=step;if(tm-lastTick>step*2)lastTick=tm;
   if(mode==='live'){let q=Math.round((2+rng()*10)*10)/10;desired=desired.slice(-7);desired.push(q);request()}
   else if(replayIndex<replaySeq.length){desired.push(replaySeq[replayIndex++]);request();if(replayIndex>=replaySeq.length)setPause(true);}
  }
  if(!useCPU&&latest&&!latest.cpu&&light&&tm-lastDraw>30){glPaint(latest,mode==='live'?tm/1000:0);lastDraw=tm}
 }
 requestAnimationFrame(tick)
}
pump();requestAnimationFrame(tick);
})();
