(function(G){
'use strict';
const N=8191, TW=128,TH=64,A=[6.2,4.8,7.1,9.3,3.7,5.4,6.6,6.9],B=[6.2,4.8,7.1,3.7,6.9,9.3,5.4,6.6],INIT=[1733,913,1411,1579,1151,1404],TOP=[0,1,2,3,4,5],BOTTOM=[4,1,5,0,3,2];
const C={steps:14,steps2:11,angle:.34,zoom:.85,offx:.02,offy:-.06,h:.12,l:.12,well:.015,dcut:.4,period:65,period2:131};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),fract=v=>v-Math.floor(v),sum=a=>a.reduce((s,x)=>s+x,0);
function starts(order,len){let out=Array(6).fill(0),p=0;for(const a of order){out[a]=p;p+=len[a]}return out}
function lengths(vs){let l=INIT.slice(),prev=62;for(let i=0;i<vs.length;i++){let v=vs[i];if(v===null||v===undefined)continue;let n=Math.round(10*v),j=(i*3+Math.floor(prev/13))%6,k=(j+1+(Math.floor(prev/19)+i)%5)%6;let d=n>0?Math.max(0,Math.min(l[k]-180,n*7+Math.abs(n-prev)*3)):0;l[k]-=d;l[j]+=d;prev=n}return l}
function towers(vs,steps=C.steps){
 let origLen=lengths(vs),l=origLen.slice(),top=TOP.slice(),bot=BOTTOM.slice(),M=Array.from({length:6},(_,i)=>Array.from({length:6},(_,j)=>+(i===j)));
 let hist=[],s0=starts(top,l),s1=starts(bot,l),orig=new Int32Array(N),sym=new Int32Array(N);
 for(let a=0;a<6;a++)for(let i=0;i<l[a];i++){orig[s0[a]+i]=s1[a]+i;sym[s0[a]+i]=a}
 for(let i=0;i<steps;i++){
  let a=top[5],b=bot[5];if(a===b||l[a]===l[b])break;let w,los,o;if(l[a]>l[b]){w=a;los=b;o=bot}else{w=b;los=a;o=top};l[w]-=l[los];o.splice(o.indexOf(los),1);o.splice(o.indexOf(w)+1,0,los);for(let j=0;j<6;j++)M[j][los]+=M[j][w];hist.push([w,los])
 }
 let L=sum(l),s=starts(top,l),t=starts(bot,l),heights=top.map((_,j)=>M.reduce((n,r)=>n+r[j],0)),tex=new Int32Array(TW*TH*4),occ=new Uint8Array(N),entries=[];
 for(let a of top){let x=s[a],path=[],positions=[];for(let k=0;k<heights[a];k++){path.push(sym[x]);positions.push(x);for(let i=0;i<l[a];i++){let j=x+i;if(occ[j])throw Error('coverage');occ[j]=1;tex[4*j]=s[a]+i;tex[4*j+1]=heights[a];tex[4*j+2]=a;tex[4*j+3]=k;if(sym[j]!==sym[x]||orig[j]!==orig[x]+i)throw Error('non-translation');}x=orig[x];if(k+1<heights[a]&&x<L)throw Error('early return')}if(x!==t[a])throw Error('return');entries.push({a,width:l[a],height:heights[a],origin:s[a],dest:t[a],path,positions})}
 if(occ.some(v=>!v)||sum(l.map((v,i)=>v*heights[i]))!==N)throw Error('area');
 return {L,l,top,bot,M,origLen,tex,entries,hist}
}
function state(vs){return {vs:vs.slice(),now:towers(vs,C.steps),before:towers(vs.slice(0,Math.max(0,vs.length-3)),C.steps2),prev:towers(vs.slice(0,-1),C.steps)}}
const palette=[[233,222,195],[19,30,34],[194,83,46],[51,100,102],[158,157,138],[244,236,214]];
const cs=Math.cos(C.angle),sn=Math.sin(C.angle);
const Ux=C.zoom*(.44*cs-.28*sn)*2,Uy=C.zoom*(.44*sn+.28*cs)*2,Vx=C.zoom*(-.27*cs-.46*sn)*2,Vy=C.zoom*(-.27*sn+.46*cs)*2;
function coords(x,y,W,H){let X=(x+.5)/W*2-1,Y=(y+.5)/H*2-1,u=(cs*X+sn*Y)*C.zoom+C.offx,v=(-sn*X+cs*Y)*C.zoom+C.offy;return [Math.min(N-1,Math.floor(fract(.5+.44*u+.28*v)*N)),Math.min(N-1,Math.floor(fract(.5-.27*u+.46*v)*N))]}
const step=(v,k,w=.003)=>clamp(.5+(v-k)/w);
function sample(s,x,y,W,H,time=0,light=0,out=null,ix=0,debug=false){
 let [i,j]=coords(x,y,W,H),I=4*i,J=4*j,p=s.now.tex,q=s.before.tex,z=s.prev.tex;
 let r=p[I],u=q[J],hp=p[I+1],hq=q[J+1],a1=p[I+2],a2=q[J+2],l1=p[I+3],l2=q[J+3];
 let D=(i-r)-(j-u),RR=r/s.now.L-u/s.before.L,K=l1/Math.max(1,hp-1)-l2/Math.max(1,hq-1),Z=Math.log1p(hp)-Math.log1p(hq);
 let Q=D/N+.30*K,a=step(Q,C.h),b=step(-Q,C.l),accent=step(Math.abs(D)/N,C.dcut)*step(-Math.abs(RR),-.12);
 let c=palette[0].slice();let mix=(cl,t)=>{t=clamp(t);for(let k=0;k<3;k++)c[k]=c[k]*(1-t)+cl[k]*t};
 mix(palette[1],a);mix(palette[3],b);mix(palette[2],accent*.97);
 let domain=(1-a)*(1-b);mix(palette[4],step(Math.abs(Z),.55)*domain*.85);
 mix(palette[5],step(-Math.abs(RR),-C.well)*(1-accent)*(1-domain)*.85);
 function rib(phase,period,width,dx,dy){let g=Math.max(.0001,Math.hypot(dx/W,dy/H)*N/period);return clamp((width+.5*g-Math.abs(fract(phase/period+.5)-.5))/g)}
 let r1=rib(r-u,C.period,.025,Ux-Vx,Uy-Vy),r2=rib(r+u,C.period2,.033,Ux+Vx,Uy+Vy);
 mix(palette[5],r1*Math.exp(-(((Q-C.h)/.30)**2))*a*.32);mix(palette[1],r2*b*Math.exp(-(((Q+C.l)/.25)**2))*.24);
 // Genuine interval-boundary edges: compare actual adjacent original address membership.
 let [ir,jr]=coords(x-1,y,W,H),[id,jd]=coords(x,y-1,W,H);
 let edge=(p[4*ir+2]!==a1||q[4*jd+2]!==a2)?1:0;
 mix(palette[5],edge*a*.25);mix(palette[1],edge*b*.28);
 // Illumination only where a current floor or tower identity changed from immediate prior prefix,
 // and only on the actual cross-section seam or actual narrow root coincidence / engraved lines.
 let changed=(z[I+2]!==a1||z[I+3]!==l1||z[I]!==r)?1:0;
 let strip=Math.max(Math.exp(-(((Q-C.h)/.026)**2)),Math.exp(-(((Q+C.l)/.026)**2)));
 let pulse=.42+.58*(.5+.5*Math.sin(time*2.15+l1*.41-l2*.27));
 let lit=changed*light*pulse*Math.max(strip*.55,r1*.27*a,edge*.20);
 mix([255,244,203],lit);
 if(debug)return {D,RR,K,Z,Q,a,b,accent,changed,lit};
 if(out){out[ix]=Math.round(c[0]);out[ix+1]=Math.round(c[1]);out[ix+2]=Math.round(c[2]);out[ix+3]=255}
 return c
}
function render(s,W,H,time=0,light=0){const out=new Uint8ClampedArray(W*H*4);for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4)sample(s,x,y,W,H,time,light,out,k);return out}
function hash(a){let h=2166136261;for(let x of a){h^=x;h=Math.imul(h,16777619)}return h>>>0}
G.IETArt={N,TW,TH,A,B,C,coords,lengths,towers,state,render,hash,sample,dx:[Ux,Vx],dy:[Uy,Vy]};if(typeof module!=='undefined')module.exports=G.IETArt;
})(typeof globalThis!=='undefined'?globalThis:self);

const ENGINE_SOURCE="(function(G){\n'use strict';\nconst N=8191, TW=128,TH=64,A=[6.2,4.8,7.1,9.3,3.7,5.4,6.6,6.9],B=[6.2,4.8,7.1,3.7,6.9,9.3,5.4,6.6],INIT=[1733,913,1411,1579,1151,1404],TOP=[0,1,2,3,4,5],BOTTOM=[4,1,5,0,3,2];\nconst C={steps:14,steps2:11,angle:.34,zoom:.85,offx:.02,offy:-.06,h:.12,l:.12,well:.015,dcut:.4,period:65,period2:131};\nconst clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),fract=v=>v-Math.floor(v),sum=a=>a.reduce((s,x)=>s+x,0);\nfunction starts(order,len){let out=Array(6).fill(0),p=0;for(const a of order){out[a]=p;p+=len[a]}return out}\nfunction lengths(vs){let l=INIT.slice(),prev=62;for(let i=0;i<vs.length;i++){let v=vs[i];if(v===null||v===undefined)continue;let n=Math.round(10*v),j=(i*3+Math.floor(prev/13))%6,k=(j+1+(Math.floor(prev/19)+i)%5)%6;let d=n>0?Math.max(0,Math.min(l[k]-180,n*7+Math.abs(n-prev)*3)):0;l[k]-=d;l[j]+=d;prev=n}return l}\nfunction towers(vs,steps=C.steps){\n let origLen=lengths(vs),l=origLen.slice(),top=TOP.slice(),bot=BOTTOM.slice(),M=Array.from({length:6},(_,i)=>Array.from({length:6},(_,j)=>+(i===j)));\n let hist=[],s0=starts(top,l),s1=starts(bot,l),orig=new Int32Array(N),sym=new Int32Array(N);\n for(let a=0;a<6;a++)for(let i=0;i<l[a];i++){orig[s0[a]+i]=s1[a]+i;sym[s0[a]+i]=a}\n for(let i=0;i<steps;i++){\n  let a=top[5],b=bot[5];if(a===b||l[a]===l[b])break;let w,los,o;if(l[a]>l[b]){w=a;los=b;o=bot}else{w=b;los=a;o=top};l[w]-=l[los];o.splice(o.indexOf(los),1);o.splice(o.indexOf(w)+1,0,los);for(let j=0;j<6;j++)M[j][los]+=M[j][w];hist.push([w,los])\n }\n let L=sum(l),s=starts(top,l),t=starts(bot,l),heights=top.map((_,j)=>M.reduce((n,r)=>n+r[j],0)),tex=new Int32Array(TW*TH*4),occ=new Uint8Array(N),entries=[];\n for(let a of top){let x=s[a],path=[],positions=[];for(let k=0;k<heights[a];k++){path.push(sym[x]);positions.push(x);for(let i=0;i<l[a];i++){let j=x+i;if(occ[j])throw Error('coverage');occ[j]=1;tex[4*j]=s[a]+i;tex[4*j+1]=heights[a];tex[4*j+2]=a;tex[4*j+3]=k;if(sym[j]!==sym[x]||orig[j]!==orig[x]+i)throw Error('non-translation');}x=orig[x];if(k+1<heights[a]&&x<L)throw Error('early return')}if(x!==t[a])throw Error('return');entries.push({a,width:l[a],height:heights[a],origin:s[a],dest:t[a],path,positions})}\n if(occ.some(v=>!v)||sum(l.map((v,i)=>v*heights[i]))!==N)throw Error('area');\n return {L,l,top,bot,M,origLen,tex,entries,hist}\n}\nfunction state(vs){return {vs:vs.slice(),now:towers(vs,C.steps),before:towers(vs.slice(0,Math.max(0,vs.length-3)),C.steps2),prev:towers(vs.slice(0,-1),C.steps)}}\nconst palette=[[233,222,195],[19,30,34],[194,83,46],[51,100,102],[158,157,138],[244,236,214]];\nconst cs=Math.cos(C.angle),sn=Math.sin(C.angle);\nconst Ux=C.zoom*(.44*cs-.28*sn)*2,Uy=C.zoom*(.44*sn+.28*cs)*2,Vx=C.zoom*(-.27*cs-.46*sn)*2,Vy=C.zoom*(-.27*sn+.46*cs)*2;\nfunction coords(x,y,W,H){let X=(x+.5)/W*2-1,Y=(y+.5)/H*2-1,u=(cs*X+sn*Y)*C.zoom+C.offx,v=(-sn*X+cs*Y)*C.zoom+C.offy;return [Math.min(N-1,Math.floor(fract(.5+.44*u+.28*v)*N)),Math.min(N-1,Math.floor(fract(.5-.27*u+.46*v)*N))]}\nconst step=(v,k,w=.003)=>clamp(.5+(v-k)/w);\nfunction sample(s,x,y,W,H,time=0,light=0,out=null,ix=0,debug=false){\n let [i,j]=coords(x,y,W,H),I=4*i,J=4*j,p=s.now.tex,q=s.before.tex,z=s.prev.tex;\n let r=p[I],u=q[J],hp=p[I+1],hq=q[J+1],a1=p[I+2],a2=q[J+2],l1=p[I+3],l2=q[J+3];\n let D=(i-r)-(j-u),RR=r/s.now.L-u/s.before.L,K=l1/Math.max(1,hp-1)-l2/Math.max(1,hq-1),Z=Math.log1p(hp)-Math.log1p(hq);\n let Q=D/N+.30*K,a=step(Q,C.h),b=step(-Q,C.l),accent=step(Math.abs(D)/N,C.dcut)*step(-Math.abs(RR),-.12);\n let c=palette[0].slice();let mix=(cl,t)=>{t=clamp(t);for(let k=0;k<3;k++)c[k]=c[k]*(1-t)+cl[k]*t};\n mix(palette[1],a);mix(palette[3],b);mix(palette[2],accent*.97);\n let domain=(1-a)*(1-b);mix(palette[4],step(Math.abs(Z),.55)*domain*.85);\n mix(palette[5],step(-Math.abs(RR),-C.well)*(1-accent)*(1-domain)*.85);\n function rib(phase,period,width,dx,dy){let g=Math.max(.0001,Math.hypot(dx/W,dy/H)*N/period);return clamp((width+.5*g-Math.abs(fract(phase/period+.5)-.5))/g)}\n let r1=rib(r-u,C.period,.025,Ux-Vx,Uy-Vy),r2=rib(r+u,C.period2,.033,Ux+Vx,Uy+Vy);\n mix(palette[5],r1*Math.exp(-(((Q-C.h)/.30)**2))*a*.32);mix(palette[1],r2*b*Math.exp(-(((Q+C.l)/.25)**2))*.24);\n // Genuine interval-boundary edges: compare actual adjacent original address membership.\n let [ir,jr]=coords(x-1,y,W,H),[id,jd]=coords(x,y-1,W,H);\n let edge=(p[4*ir+2]!==a1||q[4*jd+2]!==a2)?1:0;\n mix(palette[5],edge*a*.25);mix(palette[1],edge*b*.28);\n // Illumination only where a current floor or tower identity changed from immediate prior prefix,\n // and only on the actual cross-section seam or actual narrow root coincidence / engraved lines.\n let changed=(z[I+2]!==a1||z[I+3]!==l1||z[I]!==r)?1:0;\n let strip=Math.max(Math.exp(-(((Q-C.h)/.026)**2)),Math.exp(-(((Q+C.l)/.026)**2)));\n let pulse=.42+.58*(.5+.5*Math.sin(time*2.15+l1*.41-l2*.27));\n let lit=changed*light*pulse*Math.max(strip*.55,r1*.27*a,edge*.20);\n mix([255,244,203],lit);\n if(debug)return {D,RR,K,Z,Q,a,b,accent,changed,lit};\n if(out){out[ix]=Math.round(c[0]);out[ix+1]=Math.round(c[1]);out[ix+2]=Math.round(c[2]);out[ix+3]=255}\n return c\n}\nfunction render(s,W,H,time=0,light=0){const out=new Uint8ClampedArray(W*H*4);for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4)sample(s,x,y,W,H,time,light,out,k);return out}\nfunction hash(a){let h=2166136261;for(let x of a){h^=x;h=Math.imul(h,16777619)}return h>>>0}\nG.IETArt={N,TW,TH,A,B,C,coords,lengths,towers,state,render,hash,sample,dx:[Ux,Vx],dy:[Uy,Vy]};if(typeof module!=='undefined')module.exports=G.IETArt;\n})(typeof globalThis!=='undefined'?globalThis:self);\n";
const VERTEX="#version 300 es\nprecision highp float;\nvoid main(){\n vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));\n gl_Position=vec4(p*2.0-1.0,0.0,1.0);\n}\n";
const FRAGMENT="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp isampler2D;\nuniform isampler2D uNow,uBefore,uPrev;\nuniform vec2 uSize;\nuniform float uL,uBeforeL,uTime,uLight;\nuniform int uDebug;\nout vec4 outColor;\nconst int N=8191;\nconst float PI=3.141592653589793;\nconst vec3 paper=vec3(233.,222.,195.)/255.,black=vec3(19.,30.,34.)/255.,terra=vec3(194.,83.,46.)/255.,teal=vec3(51.,100.,102.)/255.,gray=vec3(158.,157.,138.)/255.,white=vec3(244.,236.,214.)/255.;\nivec2 coords(vec2 xy){\n vec2 p=(xy+.5)/uSize*2.-1.;\n float cs=cos(.34),sn=sin(.34);\n vec2 uv=vec2(cs*p.x+sn*p.y,-sn*p.x+cs*p.y)*.85+vec2(.02,-.06);\n return min(ivec2(N-1),ivec2(floor(fract(vec2(.5+.44*uv.x+.28*uv.y,.5-.27*uv.x+.46*uv.y))*float(N))));\n}\nivec4 readT(isampler2D t,int i){return texelFetch(t,ivec2(i%128,i/128),0);}\nfloat st(float v,float k){return clamp(.5+(v-k)/.003,0.,1.);}\nfloat gauss(float x){return exp(-x*x);}\nfloat rib(float phase,float period,float width,vec2 deriv){\n float g=max(.0001,length(deriv/uSize)*float(N)/period);\n return clamp((width+.5*g-abs(fract(phase/period+.5)-.5))/g,0.,1.);\n}\nvoid main(){\n vec2 xy=vec2(gl_FragCoord.x-.5,uSize.y-gl_FragCoord.y-.5);\n ivec2 ij=coords(xy);int i=ij.x,j=ij.y;\n ivec4 n=readT(uNow,i),q=readT(uBefore,j),z=readT(uPrev,i);\n float r=float(n.x),s=float(q.x),hp=float(n.y),hq=float(q.y),l1=float(n.w),l2=float(q.w);\n float D=(float(i)-r)-(float(j)-s),RR=r/uL-s/uBeforeL,K=l1/max(1.,hp-1.)-l2/max(1.,hq-1.),Z=log(1.+hp)-log(1.+hq);\n float Q=D/float(N)+.30*K,a=st(Q,.12),b=st(-Q,.12),accent=st(abs(D)/float(N),.4)*st(-abs(RR),-.12);\n vec3 col=mix(paper,black,a);col=mix(col,teal,b);col=mix(col,terra,accent*.97);\n float domain=(1.-a)*(1.-b);\n col=mix(col,gray,st(abs(Z),.55)*domain*.85);\n col=mix(col,white,st(-abs(RR),-.015)*(1.-accent)*(1.-domain)*.85);\n float cs=cos(.34),sn=sin(.34);\n vec2 du=.85*2.*vec2(.44*cs-.28*sn,.44*sn+.28*cs),dv=.85*2.*vec2(-.27*cs-.46*sn,-.27*sn+.46*cs);\n float r1=rib(r-s,65.,.025,du-dv),r2=rib(r+s,131.,.033,du+dv);\n col=mix(col,white,r1*gauss((Q-.12)/.30)*a*.32);\n col=mix(col,black,r2*b*gauss((Q+.12)/.25)*.24);\n ivec2 ir=coords(xy-vec2(1.,0.)),id=coords(xy-vec2(0.,1.));\n float edge=readT(uNow,ir.x).z!=n.z||readT(uBefore,id.y).z!=q.z?1.:0.;\n col=mix(col,white,edge*a*.25);col=mix(col,black,edge*b*.28);\n float changed=(z.z!=n.z||z.w!=n.w||z.x!=n.x)?1.:0.;\n float strip=max(gauss((Q-.12)/.026),gauss((Q+.12)/.026));\n float pulse=.42+.58*(.5+.5*sin(uTime*2.15+l1*.41-l2*.27));\n float lit=changed*uLight*pulse*max(max(strip*.55,r1*.27*a),edge*.20);\n col=mix(col,vec3(255.,244.,203.)/255.,lit);\n if(uDebug==1)col=vec3(changed,lit,edge);\n if(uDebug==2)col=vec3(float(n.z)/5.,float(q.z)/5.,float(n.w)/max(1.,hp-1.));\n outColor=vec4(col,1.);\n}\n";
(function(){
'use strict';
let root=document.querySelector('[data-iet-player]');if(!root)return;
let canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false}),poster=root.querySelector('.iet-stage img'),status=root.querySelector('[data-status]'),info=root.querySelector('[data-data]'),api=globalThis.IETArt;
const A=api.A,B=api.B,stage=root.querySelector('.iet-stage');let mode='live',paused=false,flat=false,seq=A.slice(),seed=154353,serial=0,pending=false,queued=false,trans=null,frame=null,oldFrame=null,due=0,played=0,renderCounter=0,kind='CPU Canvas',lastSize=[600,380],resizeTimer=0;
let still=matchMedia('(prefers-reduced-motion: reduce)').matches||new URLSearchParams(location.search).has('still');if(still){mode='A';paused=true;}
const scratch=document.createElement('canvas'),sc=scratch.getContext('2d',{alpha:false,willReadFrequently:true});let glayer=document.createElement('canvas'),gl=null,program=null,tex=[],loc={};
try{
 gl=glayer.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
 if(!gl)throw Error('No WebGL2');
 const make=(s,type)=>{let sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
 program=gl.createProgram();gl.attachShader(program,make(VERTEX,gl.VERTEX_SHADER));gl.attachShader(program,make(FRAGMENT,gl.FRAGMENT_SHADER));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);for(const k of ['uNow','uBefore','uPrev','uSize','uL','uBeforeL','uTime','uLight','uDebug'])loc[k]=gl.getUniformLocation(program,k);
 for(let i=0;i<3;i++){let t=gl.createTexture();tex.push(t);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.uniform1i(loc[['uNow','uBefore','uPrev'][i]],i)}
 kind='WebGL2';
}catch(e){gl=null;kind='CPU Canvas'}
let worker=null,workerDisabled=false,drawPending=true;
function initWorker(){
 if(worker)return;if(workerDisabled)throw Error("Worker disabled");
 const src=ENGINE_SOURCE+'\nself.onmessage=function(e){const a=e.data,m=self.IETArt,s=m.state(a.seq),pixels=m.render(s,a.w,a.h,a.time,a.light);self.postMessage({id:a.id,w:a.w,h:a.h,pixels,domain:s.now.L,hash:m.hash(pixels),seq:a.seq,mode:a.mode},[pixels.buffer]);};';
 worker=new Worker(URL.createObjectURL(new Blob([src],{type:'application/javascript'})));
 worker.onmessage=e=>settle(e.data);worker.onerror=()=>{worker?.terminate();worker=null;workerDisabled=true;pending=false;queued=false;status.textContent='工作執行緒不可用，改用本機 Canvas 實算';request(true)};
}
function getSize(){
 let mobile=stage.clientWidth<540;let w=mobile?390:(!paused&&(mode==='live'||mode.startsWith('play'))?600:1200);
 if(gl&&!mobile)w=1200;
 return [w,Math.round(w*760/1200)]
}
function renderGL(a){
 let st=api.state(a.seq);glayer.width=a.w;glayer.height=a.h;gl.viewport(0,0,a.w,a.h);gl.useProgram(program);
 for(let i=0;i<3;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);let t=[st.now,st.before,st.prev][i];gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32I,api.TW,api.TH,0,gl.RGBA_INTEGER,gl.INT,t.tex)}
 gl.uniform2f(loc.uSize,a.w,a.h);gl.uniform1f(loc.uL,st.now.L);gl.uniform1f(loc.uBeforeL,st.before.L);gl.uniform1f(loc.uTime,a.time);gl.uniform1f(loc.uLight,a.light);gl.uniform1i(loc.uDebug,0);gl.drawArrays(gl.TRIANGLES,0,3);
 if(gl.getError()!==gl.NO_ERROR)throw Error('GL error');
 sc.canvas.width=a.w;sc.canvas.height=a.h;sc.drawImage(glayer,0,0);let pixels=sc.getImageData(0,0,a.w,a.h).data;return {id:a.id,w:a.w,h:a.h,pixels,domain:st.now.L,hash:api.hash(pixels),seq:a.seq,mode:a.mode}
}
const toLin=Array.from({length:256},(_,i)=>{let v=i/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
const lum=(r,g,b)=>.2126*toLin[r]+.7152*toLin[g]+.0722*toLin[b];
const INK=[18,28,31],CREAM=[244,236,214];const Ldark=lum(...INK),Lwhite=lum(...CREAM);
function typeFrame(res){
 const {w:W,h:H,pixels}=res;let c=document.createElement('canvas');c.width=W;c.height=H;let d=c.getContext('2d',{alpha:false});d.putImageData(new ImageData(new Uint8ClampedArray(pixels),W,H),0,0);
 let L=new Float32Array(W*H);for(let p=0,j=0;p<L.length;p++,j+=4)L[p]=lum(pixels[j],pixels[j+1],pixels[j+2]);
 let stride=W+1,integrals=[new Uint32Array((W+1)*(H+1)),new Uint32Array((W+1)*(H+1))];
 for(let t=0;t<2;t++){let light=t===1,fore=light?Lwhite:Ldark,tab=integrals[t];for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){let v=L[y*W+x],cr=(Math.max(v,fore)+.05)/(Math.min(v,fore)+.05),ok=cr>=4.5&&(light?v<fore:v>fore);row+=ok?0:1;tab[(y+1)*stride+x+1]=tab[y*stride+x+1]+row}}}
 const total=res.seq.reduce((a,x)=>a+(x??0),0),missing=res.seq.some(x=>x===null);
 let specs=[{txt:total.toFixed(1),cap:'合成總量',sz:.09,target:[.17,.32],light:true},{txt:(100*res.domain/api.N).toFixed(1)+'%',cap:'首返域',sz:.036,target:[.75,.75],light:false}],boxes=[];
 for(let s of specs){let chosen=null;
  for(let factor of [1,.9,.78,.66,.54]){
   if(chosen)break;let size=Math.max(12,Math.round(W*s.sz*factor)),sub=Math.max(10,Math.round(Math.max(.015,s.sz*factor*.26)*W)),f='700 '+size+'px system-ui, sans-serif',f2='400 '+sub+'px system-ui, sans-serif';
   d.font=f;let mt=d.measureText(s.txt);d.font=f2;let mc=d.measureText(s.cap),bw=Math.ceil(Math.max(mt.width,mc.width))+2,bh=size+sub+Math.max(3,Math.round(W*.007))+3,pad=Math.max(3,Math.round(.008*W)),rw=bw+2*pad,rh=bh+2*pad;
   for(let pol of [s.light,!s.light]){
    let tab=integrals[+pol],best=1e20,cx=-1,cy=-1,step=Math.max(1,Math.round(W/400)),dx=s.target[0]*W,dy=s.target[1]*H;
    for(let y=Math.ceil(H*.02);y+rh<=H-Math.ceil(H*.02);y+=step)for(let x=Math.ceil(W*.02);x+rw<=W-Math.ceil(W*.02);x+=step){
     if(tab[(y+rh)*stride+x+rw]-tab[y*stride+x+rw]-tab[(y+rh)*stride+x]+tab[y*stride+x])continue;
     if(boxes.some(b=>x< b.x+b.w+pad&&x+rw>b.x-pad&&y<b.y+b.h+pad&&y+rh>b.y-pad))continue;
     let z=(x+rw/2-dx)**2+(y+rh/2-dy)**2;if(z<best){best=z;cx=x;cy=y}
    }
    if(cx>=0){chosen={x:cx+pad,y:cy+pad,w:bw,h:bh,pol,f,f2,size,sub};break}
   }
  }
  if(!chosen){boxes.push({missing:true,txt:s.txt});continue}
  let b=chosen;d.fillStyle=b.pol?'rgb(244,236,214)':'rgb(18,28,31)';d.textBaseline='top';d.font=b.f;d.fillText(s.txt,b.x,b.y);d.font=b.f2;d.fillText(s.cap,b.x,b.y+b.size+Math.max(3,Math.round(W*.007)));boxes.push({...b,txt:s.txt})
 }
 return {canvas:c,boxes,total,missing}
}
function settle(res){
 pending=false;if(res.id!==serial){if(queued){queued=false;request()}return}
 const typed=typeFrame(res);oldFrame=frame;frame=typed.canvas;let start=performance.now();canvas.hidden=false;poster.hidden=true;
 if(canvas.width!==res.w||canvas.height!==res.h){canvas.width=res.w;canvas.height=res.h;oldFrame=null}
 trans={start,duration:still||paused?0:110};drawPending=true;renderCounter++;
 root.dataset.frames=String(renderCounter);root.dataset.hash=String(res.hash);root.dataset.domain=String(res.domain);root.dataset.mode=mode;root.dataset.engine=kind;root.dataset.labels=String(typed.boxes.filter(x=>!x.missing).length);
 status.textContent=(paused?'暫停 · ':'')+kind+(flat?' · 平光':' · 首返刻光')+' · '+(mode==='live'?'八筆即時合成窗':mode.startsWith('play')?'逐筆重播 '+res.seq.length+'/8':'固定 '+mode);
 info.textContent='合成總量 '+typed.total.toFixed(1)+' · 首返域 '+(100*res.domain/api.N).toFixed(1)+'% · '+res.seq.map(x=>x===null?'—':x.toFixed(1)).join(' / ');
 if(typed.missing)info.textContent+='（— 為未記錄）';
 if(queued){queued=false;request()}
}
function request(force=false){
 if(pending){queued=true;if(force)serial++;return}
 let [w,h]=getSize();let a={id:++serial,w,h,seq:seq.slice(),time:performance.now()/1000,light:flat?0:.65,mode};pending=true;
 if(gl){try{settle(renderGL(a));return}catch(e){gl=null;kind='CPU Canvas';}}
 try{initWorker();worker.postMessage(a)}catch(e){kind='CPU Canvas';const s=api.state(a.seq),pixels=api.render(s,w,h,a.time,a.light);settle({...a,pixels,domain:s.now.L,hash:api.hash(pixels)})}
}
function nextVal(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.round((2.4+8.9*seed/4294967296)*10)/10}
function updateButtons(){let b=root.querySelector('[data-action="pause"]');b.setAttribute('aria-pressed',String(paused));b.textContent=paused?'繼續':'暫停';root.querySelector('[data-action="flat"]').setAttribute('aria-pressed',String(flat))}
function action(act){
 if(act==='pause'){paused=!paused;due=performance.now()+200;updateButtons();request(true);return}
 if(act==='flat'){flat=!flat;updateButtons();request(true);return}
 if(act==='live'){mode='live';paused=false;if(!seq.length)seq=A.slice();played=0}
 else if(act==='A'||act==='B'){mode=act;seq=(act==='A'?A:B).slice();paused=true}
 else if(act==='playA'||act==='playB'){mode=act;seq=[];played=0;paused=false}
 due=performance.now()+200;updateButtons();request(true)
}
root.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>action(b.dataset.action)));
stage.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action('pause')}});
function tick(t){
 if(frame&&(drawPending||oldFrame)){let v=trans?Math.min(1,trans.duration?(t-trans.start)/trans.duration:1):1;if(oldFrame&&v<1){ctx.globalAlpha=1;ctx.drawImage(oldFrame,0,0,canvas.width,canvas.height);ctx.globalAlpha=v;ctx.drawImage(frame,0,0,canvas.width,canvas.height);ctx.globalAlpha=1}else{ctx.globalAlpha=1;ctx.drawImage(frame,0,0,canvas.width,canvas.height);oldFrame=null;drawPending=false}}
 if(!paused&&t>=due){due=t+200;if(mode==='live'){seq.push(nextVal());if(seq.length>8)seq.shift();request()}else if(mode.startsWith('play')){let input=mode==='playA'?A:B;if(!pending){if(played<8){seq=input.slice(0,++played);request()}else{paused=true;updateButtons();request(true)}}}}
 requestAnimationFrame(tick)
}
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>request(true),180)});
glayer.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;kind='CPU Canvas';request(true)});
updateButtons();request();due=performance.now()+400;requestAnimationFrame(tick);
})();
