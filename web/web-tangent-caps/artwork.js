const ENGINE="/* Genuine oriented Descartes reflection + disk automorphisms. Deterministic from prefix. */\nconst A=[5.1,6.2,4.7,11,4,8,6,5],B=[5.1,6.2,4.7,4,11,5,8,6],TAU=2*Math.PI;\nconst ROOT=[[-1,0,0],[2,-1,0],[2,1,0],[3,0,2]], COL=[[18,24,27],[225,216,192],[196,62,35],[77,112,114],[139,153,137],[39,49,52]];\nconst clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));\nconst smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};\nfunction flip(q,j){let s=[0,0,0];for(let i=0;i<4;i++)if(i!==j)for(let k=0;k<3;k++)s[k]+=2*q[i][k];return s.map((x,k)=>x-q[j][k]);}\nfunction spawn(q,j,path){let c=flip(q,j),l=q.slice();l[j]=c;return {q:l,j,path,c,r:1/Math.abs(c[0]),th:Math.atan2(c[2]/c[0],c[1]/c[0])}}\nfunction roundEven(v){let f=Math.floor(v),d=v-f;return Math.abs(d-.5)<1e-10?(f%2?f+1:f):Math.round(v)}\nfunction transform(x,y,r,maps){\n for(const [ax,ay,rot] of maps){\n  // P = 1 - z*conj(a), B = a-z. Center = -conj(P*conj(B) - r\u00b2conj(a))/k\n  let px=1-x*ax-y*ay,py=x*ay-y*ax,bx=ax-x,by=ay-y;\n  let k=px*px+py*py-(ax*ax+ay*ay)*r*r;\n  let cr=-(px*bx+py*by-r*r*ax)/k,ci=(py*bx-px*by+r*r*ay)/k,ct=Math.cos(rot),st=Math.sin(rot);\n  x=cr*ct-ci*st;y=cr*st+ci*ct;r=r*(1-ax*ax-ay*ay)/k;\n }\n return [x,y,r]\n}\nfunction build(seq){\n let circles=ROOT.slice(1).map(c=>({c,step:0,path:[],root:-1})),todo=ROOT.map((_,j)=>spawn(ROOT,j,[j]));\n let maps=[[.16,-.28,.36]],previous=0,log=[];\n function fill(n,angle,bias,step){for(let t=0;t<n;t++){let ix=0,max=-1;for(let i=0;i<todo.length;i++){let g=todo[i],p=Math.pow(g.r,.83)*Math.exp(bias*Math.cos(g.th-angle));if(p>max){max=p;ix=i}}\n let g=todo.splice(ix,1)[0];circles.push({c:g.c,step,path:g.path,root:g.path[0]});for(let j=0;j<4;j++)if(j!==g.j){let n=spawn(g.q,j,g.path.concat(j));if(n.c[0]<=4200)todo.push(n)}}}\n fill(90,1.1,.2,0);\n seq.forEach((v,t)=>{if(v===null){log.push(0);return;}let delta=v-previous;if(v>0){let theta=1.9*t+.47*v+.32*delta,n=18+roundEven(v*6);fill(n,theta,1.25+Math.min(2.2,Math.abs(delta)*.22),t+1);log.push(n);let a=.087*Math.tanh(v/6);maps.push([a*Math.cos(theta),a*Math.sin(theta),.042*delta+.013*v])}else log.push(0);previous=v});\n circles=circles.map(g=>{let [b,x,y]=g.c,[cx,cy,r]=transform(x/b,y/b,1/Math.abs(b),maps);return {...g,x:cx,y:cy,r}})\n return {circles,maps,log,total:seq.reduce((s,x)=>s+(x||0),0),known:seq.filter(x=>x!==null).length}\n}\nfunction geometry(seq,w=360,h=228){\n let state=build(seq),C=state.circles,n=C.length,links=Array.from({length:n},()=>[]);\n for(let i=0;i<n;i++){let a=C[i];for(let j=i+1;j<n;j++){let b=C[j],dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(Math.hypot(dx,dy)-a.r-b.r)<1e-9){\n  links[i].push([j,Math.atan2(dy,dx),b.r]);links[j].push([i,Math.atan2(-dy,-dx),a.r]);}}\n if(Math.abs(Math.hypot(a.x,a.y)+a.r-1)<1e-9)links[i].push([-1,Math.atan2(a.y,a.x),1]);}\n let scale=h*.64*1.45,cx=.05,cy=-.12,theta=-.35,cs=Math.cos(theta),sn=Math.sin(theta);\n let field=new Float32Array(w*h*4),meta=new Float32Array(n*16);\n for(let i=0;i<n;i++){let c=C[i],x=c.x-cx,y=c.y-cy,scx=(x*cs+y*sn)*scale+w/2,scy=(-x*sn+y*cs)*scale+h/2,R=c.r*scale;\n let nr=links[i].sort((a,b)=>b[2]-a[2]).slice(0,3).sort((a,b)=>a[1]-b[1]);if(nr.length>=3){let pol=nr.map(a=>[Math.cos(a[1]),Math.sin(a[1])]),solid=i===0?5:i===1?1:i===2?2:c.step>=6?2:c.root===0?3:c.root===2?4:c.c[0]<42?1:5;\n let ink=nr.map(a=>{let st=a[0]>=0?C[a[0]].step:0;return st>=5?2:st>=2?3:4});meta.set([...pol[0],...pol[1],...pol[2],R,solid,...ink,c.step,c.c[0],1,0,0],i*16)}\n for(let j=Math.max(0,Math.floor(scy-R-2));j<Math.min(h,Math.floor(scy+R+3));j++)for(let k=Math.max(0,Math.floor(scx-R-2));k<Math.min(w,Math.floor(scx+R+3));k++){\n  let rx=(k+.5-w/2)/scale,ry=(j+.5-h/2)/scale,ux=(rx*cs-ry*sn+cx-c.x)/c.r,uy=(rx*sn+ry*cs+cy-c.y)/c.r;\n  if(Math.hypot(ux,uy)<1){let p=4*(j*w+k);field[p]=ux;field[p+1]=uy;field[p+2]=i+1;}\n }}\n return {...state,field,meta,n,w,h,edges:links.reduce((s,l)=>s+l.filter(a=>a[0]>=0).length,0)/2}\n}\nfunction chord(x,y,ax,ay,bx,by){let vx=bx-ax,vy=by-ay;return ((y-ay)*vx-(x-ax)*vy)/Math.max(1e-9,Math.hypot(vx,vy))}\nfunction details(p,id,x,y){\n let a=id*16,m=p.meta,ax=m[a],ay=m[a+1],bx=m[a+2],by=m[a+3],cx=m[a+4],cy=m[a+5],R=m[a+6],solid=m[a+7];\n let poly=Math.min(chord(x,y,ax,ay,bx,by),chord(x,y,bx,by,cx,cy),chord(x,y,cx,cy,ax,ay));\n let ga=Math.hypot(x-ax,y-ay),gb=Math.hypot(x-bx,y-by),gc=Math.hypot(x-cx,y-cy);\n let near=ga<=gb&&ga<=gc?0:gb<=gc?1:2,g=[ga,gb,gc][near],ct=[[ax,ay],[bx,by],[cx,cy]][near];\n return {poly,R,solid,g,ct,ink:m[a+8+near]}\n}\nfunction cpu(p,light=.65,time=0){\n let {field,meta,w,h}=p,out=new Uint8ClampedArray(w*h*4),ldx=Math.cos(time*.4+.6),ldy=Math.sin(time*.4+.6);\n for(let j=0;j<w*h;j++){let k=j*4,id=field[k+2]-1,x=field[k],y=field[k+1],color=COL[0];\n if(id>=0&&meta[id*16+13]>.5){let {poly,R,solid,g,ct,ink}=details(p,id,x,y),tint=COL[ink],amp=clamp(-poly*7),freq=5+Math.min(30,Math.sqrt(R)*1.2),s=Math.sin(Math.PI*g*freq),ridge=Math.exp(-Math.pow(s*4.7,2)),mask=poly<0&&R>10?amp:0,coverage=smooth(-.85,.85,poly*R),base=COL[0].map((a,i)=>a*(1-coverage)+COL[solid][i]*coverage),t=ridge*mask*.73;\n color=base.map((a,i)=>a*(1-t)+tint[i]*t);\n if(R>4){let v=1-smooth(.10,1.40,Math.abs(poly)*R);color=color.map((c,i)=>c*(1-v)+COL[solid][i]*v)}\n let border=(1-Math.hypot(x,y))*R,b=R>8?Math.exp(-Math.pow(border*1.2,2))*.2:0;\n let relief=Math.cos(Math.PI*g*freq)*(((x-ct[0])*ldx+(y-ct[1])*ldy)/Math.max(g,1e-5)),ill=mask*ridge*(.12+.16*relief)*light;\n let cov=smooth(0,1.15,(1-Math.hypot(x,y))*R);color=color.map((a,i)=>clamp(COL[0][i]*(1-cov)+(a*(1-b)+COL[4][i]*b+tint[i]*ill)*cov,0,255));}\n out.set([color[0],color[1],color[2],255],k)}\n return out\n}\nfunction labelBox(p,ideal=[.69,.32]){\n // Integral image: only actual cream polygon, 2 pixels inside. No opaque sticker.\n let {w,h,field,meta}=p,ii=new Int32Array((w+1)*(h+1)),stride=w+1;\n for(let y=0;y<h;y++){let sum=0;for(let x=0;x<w;x++){let k=(y*w+x)*4,id=field[k+2]-1,v=0;if(id>=0&&meta[id*16+7]===1&&meta[id*16+13]>.5){let d=details(p,id,field[k],field[k+1]);if(d.poly*d.R>2.2)v=1;}sum+=v;ii[(y+1)*stride+x+1]=ii[y*stride+x+1]+sum}}\n // typography is set in 1200 coordinate space, scale the actual plate rectangle.\n for(let s=100;s>=52;s-=6){let bw=Math.ceil((p.known?2.48:1.76)*s*w/1200),bh=Math.ceil((s*.78+48)*h/760),pad=3,ww=bw+2*pad,hh=bh+2*pad;let best=null,dist=1e9;\n  for(let y=6;y<h-hh-6;y+=2)for(let x=6;x<w-ww-6;x+=2){let v=ii[(y+hh)*stride+x+ww]-ii[y*stride+x+ww]-ii[(y+hh)*stride+x]+ii[y*stride+x];if(v!==ww*hh)continue;let d=(x+ww/2-ideal[0]*w)**2+(y+hh/2-ideal[1]*h)**2;if(d<dist){dist=d;best=[x+pad,y+pad];}}\n  if(best)return {x:best[0]/w*1200,y:best[1]/h*760,s,w:bw/w*1200,h:bh/h*760};\n }return null\n}\nfunction hash(a){let h=2166136261;for(let x of a){h^=x;h=Math.imul(h,16777619)}return h>>>0}\nif(typeof module!=='undefined')module.exports={A,B,build,geometry,cpu,labelBox,hash};\n";const VERTEX="#version 300 es\nprecision highp float;\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}\n";const FRAGMENT="#version 300 es\nprecision highp float;\nprecision highp int;\nuniform sampler2D uVertex;\nuniform sampler2D uCell;\nuniform vec2 uSize;\nuniform float uLight;\nuniform float uTime;\nuniform int uN;\nout vec4 frag;\nvec3 pal(int i){\n if(i==1)return vec3(225,216,192)/255.;\n if(i==2)return vec3(196,62,35)/255.;\n if(i==3)return vec3(77,112,114)/255.;\n if(i==4)return vec3(139,153,137)/255.;\n if(i==5)return vec3(39,49,52)/255.;\n return vec3(18,24,27)/255.;\n}\nfloat chord(vec2 u,vec2 a,vec2 b){vec2 v=b-a,d=u-a;return (d.y*v.x-d.x*v.y)/max(length(v),1e-9);}\nvoid main(){\n ivec2 at=ivec2(int(gl_FragCoord.x),int(uSize.y-gl_FragCoord.y));\n vec4 f=texelFetch(uVertex,at,0);int id=int(f.z)-1;\n vec3 base=pal(0);\n if(id<0||id>=uN){frag=vec4(base,1.);return;}\n vec4 p=texelFetch(uCell,ivec2(0,id),0),q=texelFetch(uCell,ivec2(1,id),0),t=texelFetch(uCell,ivec2(2,id),0),valid=texelFetch(uCell,ivec2(3,id),0);\n if(valid.y<.5){frag=vec4(base,1.);return;}\n vec2 u=f.xy,a=p.xy,b=p.zw,c=q.xy;\n float poly=min(chord(u,a,b),min(chord(u,b,c),chord(u,c,a)));\n vec3 solid=pal(int(q.w));\n float ga=length(u-a),gb=length(u-b),gc=length(u-c);\n float g=min(ga,min(gb,gc));vec2 ct=ga<=gb&&ga<=gc?a:gb<=gc?b:c;\n int ci=ga<=gb&&ga<=gc?int(t.x):gb<=gc?int(t.y):int(t.z);\n vec3 tint=pal(ci);\n float R=q.z,amp=clamp(-poly*7.,0.,1.),freq=5.+min(30.,sqrt(R)*1.2);\n float s=sin(3.14159265*g*freq),ridge=exp(-pow(s*4.7,2.));\n float mask=(poly<0.&&R>10.)?amp:0.;\n float coverage=smoothstep(-.85,.85,poly*R); vec3 color=mix(base,solid,coverage);\n color=mix(color,tint,ridge*mask*.73);\n if(R>4.)color=mix(color,solid,1.-smoothstep(.10,1.40,abs(poly)*R));\n float bb=(1.-length(u))*R;\n color=mix(color,pal(4),exp(-pow(bb*1.2,2.))*(R>8.? .2:0.));\n // Actual nearest contact distance governs the etched grooves. A moving\n // light direction catches that relief; no shape is invented by lighting.\n // Derivative of sin(pi*g*freq), limited to actual outer cap.\n vec2 gradient=(u-ct)/max(g,1e-5);\n vec2 ld=normalize(vec2(cos(uTime*.4+.6),sin(uTime*.4+.6)));\n float relief=cos(3.14159265*g*freq)*dot(gradient,ld);\n float illum=mask*ridge*(.12+.16*relief)*uLight;\n color+=tint*illum; color=mix(base,color,smoothstep(0.,1.15,(1.-length(u))*R));\n frag=vec4(clamp(color,0.,1.),1.);\n}\n";
/* Genuine oriented Descartes reflection + disk automorphisms. Deterministic from prefix. */
const A=[5.1,6.2,4.7,11,4,8,6,5],B=[5.1,6.2,4.7,4,11,5,8,6],TAU=2*Math.PI;
const ROOT=[[-1,0,0],[2,-1,0],[2,1,0],[3,0,2]], COL=[[18,24,27],[225,216,192],[196,62,35],[77,112,114],[139,153,137],[39,49,52]];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
function flip(q,j){let s=[0,0,0];for(let i=0;i<4;i++)if(i!==j)for(let k=0;k<3;k++)s[k]+=2*q[i][k];return s.map((x,k)=>x-q[j][k]);}
function spawn(q,j,path){let c=flip(q,j),l=q.slice();l[j]=c;return {q:l,j,path,c,r:1/Math.abs(c[0]),th:Math.atan2(c[2]/c[0],c[1]/c[0])}}
function roundEven(v){let f=Math.floor(v),d=v-f;return Math.abs(d-.5)<1e-10?(f%2?f+1:f):Math.round(v)}
function transform(x,y,r,maps){
 for(const [ax,ay,rot] of maps){
  // P = 1 - z*conj(a), B = a-z. Center = -conj(P*conj(B) - r²conj(a))/k
  let px=1-x*ax-y*ay,py=x*ay-y*ax,bx=ax-x,by=ay-y;
  let k=px*px+py*py-(ax*ax+ay*ay)*r*r;
  let cr=-(px*bx+py*by-r*r*ax)/k,ci=(py*bx-px*by+r*r*ay)/k,ct=Math.cos(rot),st=Math.sin(rot);
  x=cr*ct-ci*st;y=cr*st+ci*ct;r=r*(1-ax*ax-ay*ay)/k;
 }
 return [x,y,r]
}
function build(seq){
 let circles=ROOT.slice(1).map(c=>({c,step:0,path:[],root:-1})),todo=ROOT.map((_,j)=>spawn(ROOT,j,[j]));
 let maps=[[.16,-.28,.36]],previous=0,log=[];
 function fill(n,angle,bias,step){for(let t=0;t<n;t++){let ix=0,max=-1;for(let i=0;i<todo.length;i++){let g=todo[i],p=Math.pow(g.r,.83)*Math.exp(bias*Math.cos(g.th-angle));if(p>max){max=p;ix=i}}
 let g=todo.splice(ix,1)[0];circles.push({c:g.c,step,path:g.path,root:g.path[0]});for(let j=0;j<4;j++)if(j!==g.j){let n=spawn(g.q,j,g.path.concat(j));if(n.c[0]<=4200)todo.push(n)}}}
 fill(90,1.1,.2,0);
 seq.forEach((v,t)=>{if(v===null){log.push(0);return;}let delta=v-previous;if(v>0){let theta=1.9*t+.47*v+.32*delta,n=18+roundEven(v*6);fill(n,theta,1.25+Math.min(2.2,Math.abs(delta)*.22),t+1);log.push(n);let a=.087*Math.tanh(v/6);maps.push([a*Math.cos(theta),a*Math.sin(theta),.042*delta+.013*v])}else log.push(0);previous=v});
 circles=circles.map(g=>{let [b,x,y]=g.c,[cx,cy,r]=transform(x/b,y/b,1/Math.abs(b),maps);return {...g,x:cx,y:cy,r}})
 return {circles,maps,log,total:seq.reduce((s,x)=>s+(x||0),0),known:seq.filter(x=>x!==null).length}
}
function geometry(seq,w=360,h=228){
 let state=build(seq),C=state.circles,n=C.length,links=Array.from({length:n},()=>[]);
 for(let i=0;i<n;i++){let a=C[i];for(let j=i+1;j<n;j++){let b=C[j],dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(Math.hypot(dx,dy)-a.r-b.r)<1e-9){
  links[i].push([j,Math.atan2(dy,dx),b.r]);links[j].push([i,Math.atan2(-dy,-dx),a.r]);}}
 if(Math.abs(Math.hypot(a.x,a.y)+a.r-1)<1e-9)links[i].push([-1,Math.atan2(a.y,a.x),1]);}
 let scale=h*.64*1.45,cx=.05,cy=-.12,theta=-.35,cs=Math.cos(theta),sn=Math.sin(theta);
 let field=new Float32Array(w*h*4),meta=new Float32Array(n*16);
 for(let i=0;i<n;i++){let c=C[i],x=c.x-cx,y=c.y-cy,scx=(x*cs+y*sn)*scale+w/2,scy=(-x*sn+y*cs)*scale+h/2,R=c.r*scale;
 let nr=links[i].sort((a,b)=>b[2]-a[2]).slice(0,3).sort((a,b)=>a[1]-b[1]);if(nr.length>=3){let pol=nr.map(a=>[Math.cos(a[1]),Math.sin(a[1])]),solid=i===0?5:i===1?1:i===2?2:c.step>=6?2:c.root===0?3:c.root===2?4:c.c[0]<42?1:5;
 let ink=nr.map(a=>{let st=a[0]>=0?C[a[0]].step:0;return st>=5?2:st>=2?3:4});meta.set([...pol[0],...pol[1],...pol[2],R,solid,...ink,c.step,c.c[0],1,0,0],i*16)}
 for(let j=Math.max(0,Math.floor(scy-R-2));j<Math.min(h,Math.floor(scy+R+3));j++)for(let k=Math.max(0,Math.floor(scx-R-2));k<Math.min(w,Math.floor(scx+R+3));k++){
  let rx=(k+.5-w/2)/scale,ry=(j+.5-h/2)/scale,ux=(rx*cs-ry*sn+cx-c.x)/c.r,uy=(rx*sn+ry*cs+cy-c.y)/c.r;
  if(Math.hypot(ux,uy)<1){let p=4*(j*w+k);field[p]=ux;field[p+1]=uy;field[p+2]=i+1;}
 }}
 return {...state,field,meta,n,w,h,edges:links.reduce((s,l)=>s+l.filter(a=>a[0]>=0).length,0)/2}
}
function chord(x,y,ax,ay,bx,by){let vx=bx-ax,vy=by-ay;return ((y-ay)*vx-(x-ax)*vy)/Math.max(1e-9,Math.hypot(vx,vy))}
function details(p,id,x,y){
 let a=id*16,m=p.meta,ax=m[a],ay=m[a+1],bx=m[a+2],by=m[a+3],cx=m[a+4],cy=m[a+5],R=m[a+6],solid=m[a+7];
 let poly=Math.min(chord(x,y,ax,ay,bx,by),chord(x,y,bx,by,cx,cy),chord(x,y,cx,cy,ax,ay));
 let ga=Math.hypot(x-ax,y-ay),gb=Math.hypot(x-bx,y-by),gc=Math.hypot(x-cx,y-cy);
 let near=ga<=gb&&ga<=gc?0:gb<=gc?1:2,g=[ga,gb,gc][near],ct=[[ax,ay],[bx,by],[cx,cy]][near];
 return {poly,R,solid,g,ct,ink:m[a+8+near]}
}
function cpu(p,light=.65,time=0){
 let {field,meta,w,h}=p,out=new Uint8ClampedArray(w*h*4),ldx=Math.cos(time*.4+.6),ldy=Math.sin(time*.4+.6);
 for(let j=0;j<w*h;j++){let k=j*4,id=field[k+2]-1,x=field[k],y=field[k+1],color=COL[0];
 if(id>=0&&meta[id*16+13]>.5){let {poly,R,solid,g,ct,ink}=details(p,id,x,y),tint=COL[ink],amp=clamp(-poly*7),freq=5+Math.min(30,Math.sqrt(R)*1.2),s=Math.sin(Math.PI*g*freq),ridge=Math.exp(-Math.pow(s*4.7,2)),mask=poly<0&&R>10?amp:0,coverage=smooth(-.85,.85,poly*R),base=COL[0].map((a,i)=>a*(1-coverage)+COL[solid][i]*coverage),t=ridge*mask*.73;
 color=base.map((a,i)=>a*(1-t)+tint[i]*t);
 if(R>4){let v=1-smooth(.10,1.40,Math.abs(poly)*R);color=color.map((c,i)=>c*(1-v)+COL[solid][i]*v)}
 let border=(1-Math.hypot(x,y))*R,b=R>8?Math.exp(-Math.pow(border*1.2,2))*.2:0;
 let relief=Math.cos(Math.PI*g*freq)*(((x-ct[0])*ldx+(y-ct[1])*ldy)/Math.max(g,1e-5)),ill=mask*ridge*(.12+.16*relief)*light;
 let cov=smooth(0,1.15,(1-Math.hypot(x,y))*R);color=color.map((a,i)=>clamp(COL[0][i]*(1-cov)+(a*(1-b)+COL[4][i]*b+tint[i]*ill)*cov,0,255));}
 out.set([color[0],color[1],color[2],255],k)}
 return out
}
function labelBox(p,ideal=[.69,.32]){
 // Integral image: only actual cream polygon, 2 pixels inside. No opaque sticker.
 let {w,h,field,meta}=p,ii=new Int32Array((w+1)*(h+1)),stride=w+1;
 for(let y=0;y<h;y++){let sum=0;for(let x=0;x<w;x++){let k=(y*w+x)*4,id=field[k+2]-1,v=0;if(id>=0&&meta[id*16+7]===1&&meta[id*16+13]>.5){let d=details(p,id,field[k],field[k+1]);if(d.poly*d.R>2.2)v=1;}sum+=v;ii[(y+1)*stride+x+1]=ii[y*stride+x+1]+sum}}
 // typography is set in 1200 coordinate space, scale the actual plate rectangle.
 for(let s=100;s>=52;s-=6){let bw=Math.ceil((p.known?2.48:1.76)*s*w/1200),bh=Math.ceil((s*.78+48)*h/760),pad=3,ww=bw+2*pad,hh=bh+2*pad;let best=null,dist=1e9;
  for(let y=6;y<h-hh-6;y+=2)for(let x=6;x<w-ww-6;x+=2){let v=ii[(y+hh)*stride+x+ww]-ii[y*stride+x+ww]-ii[(y+hh)*stride+x]+ii[y*stride+x];if(v!==ww*hh)continue;let d=(x+ww/2-ideal[0]*w)**2+(y+hh/2-ideal[1]*h)**2;if(d<dist){dist=d;best=[x+pad,y+pad];}}
  if(best)return {x:best[0]/w*1200,y:best[1]/h*760,s,w:bw/w*1200,h:bh/h*760};
 }return null
}
function hash(a){let h=2166136261;for(let x of a){h^=x;h=Math.imul(h,16777619)}return h>>>0}
if(typeof module!=='undefined')module.exports={A,B,build,geometry,cpu,labelBox,hash};

(function(){
const $=s=>document.querySelector(s),canvasGL=$('#gl-art'),canvasCPU=$('#cpu-art'),label=$('#type-art'),fallback=$('#art-fallback'),status=$('#art-status'),stage=$('#art-stage'),reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches||new URLSearchParams(location.search).has('still');
let gl=null,program=null,tex=[],uniforms={},canGL=false;
try{
 gl=canvasGL.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
 if(gl){const mk=(kind,source)=>{let s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
  program=gl.createProgram();gl.attachShader(program,mk(gl.VERTEX_SHADER,VERTEX));gl.attachShader(program,mk(gl.FRAGMENT_SHADER,FRAGMENT));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  for(let i=0;i<2;i++){let t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);tex.push(t)}
  for(const n of ['uVertex','uCell','uN','uSize','uLight','uTime'])uniforms[n]=gl.getUniformLocation(program,n);
  gl.uniform1i(uniforms.uVertex,0);gl.uniform1i(uniforms.uCell,1);canGL=true;
 }
}catch(e){canGL=false;} 
const workerSource=ENGINE+'\n'+`
 self.onmessage=({data:r})=>{try{let p=geometry(r.seq,r.w,r.h),box=labelBox(p),common={id:r.id,epoch:r.epoch,n:p.n,total:p.total,known:p.known,box,w:p.w,h:p.h,seq:r.seq,mode:r.mode,light:r.light,time:r.time};if(r.gl){postMessage({...common,field:p.field,meta:p.meta},[p.field.buffer,p.meta.buffer])}else{let arr=cpu(p,r.light,r.time);postMessage({...common,pixels:arr,hash:hash(arr)},[arr.buffer])}}catch(e){postMessage({id:r.id,epoch:r.epoch,error:String(e)})}}`;
let worker=null;try{worker=new Worker(URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'})))}catch(e){}
let last=null,seq=[...A],currentMode='live',running=!reduce,light=.65,epoch=0,id=0,busy=false,pending=null,ticks=0,replayIndex=0,replayTarget=A,lastTick=performance.now(),time=0,nextDue=performance.now(),drawn=false;
function updateControls(){const pause=$('#pause'),lit=$('#light');if(pause){pause.textContent=running?'暫停':'播放';pause.setAttribute('aria-pressed',String(!running));}if(lit){lit.textContent=light?'關閉著色':'開啟著色';lit.setAttribute('aria-pressed',String(!light))}
 for(const b of document.querySelectorAll('[data-replay]'))b.setAttribute('aria-pressed',String(currentMode===b.dataset.replay));if($('#live'))$('#live').setAttribute('aria-pressed',String(currentMode==='live'))}
function renderGL(t){if(!canGL||!last||!last.field)return;gl.useProgram(program);gl.uniform1f(uniforms.uLight,light);gl.uniform1f(uniforms.uTime,t);gl.drawArrays(gl.TRIANGLES,0,3);}
function writeType(m){let ctx=label.getContext('2d');ctx.clearRect(0,0,1200,760);if(!m.box)return;let b=m.box;ctx.fillStyle='#12181b';ctx.textBaseline='top';ctx.font=b.s+'px Georgia, serif';let v=m.known?m.total.toFixed(1):'—';ctx.fillText(v,b.x+7,b.y+2,b.w-14);ctx.font=Math.min(24,b.s*.29)+'px monospace';ctx.fillText('Σ / '+String(m.n).padStart(3,'0')+' DISKS',b.x+9,b.y+b.h-31,b.w-18)}
function onResult(m){
 busy=false;if(m.epoch===epoch&&!m.error){
  last=m;
  if(canGL&&m.field){canvasGL.width=m.w;canvasGL.height=m.h;gl.viewport(0,0,m.w,m.h);
   for(let i=0;i<2;i++){let x=i===0?m.field:m.meta;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,i===0?m.w:4,i===0?m.h:m.n,0,gl.RGBA,gl.FLOAT,x)}
   gl.uniform2f(uniforms.uSize,m.w,m.h);gl.uniform1i(uniforms.uN,m.n);renderGL(m.time);canvasGL.hidden=false;canvasCPU.hidden=true;
  }else if(m.pixels){canvasCPU.width=m.w;canvasCPU.height=m.h;canvasCPU.getContext('2d').putImageData(new ImageData(m.pixels,m.w,m.h),0,0);canvasCPU.hidden=false;canvasGL.hidden=true}
  label.hidden=false;writeType(m);fallback.hidden=true;stage.dataset.mode=m.mode;stage.dataset.renderer=canGL?'webgl2':'canvas';stage.dataset.count=String(m.n);stage.dataset.total=m.total.toFixed(1);stage.dataset.prefix=String(m.seq.length);stage.dataset.hash=String(m.hash??'GL');stage.dataset.ready='true';stage.dataset.box=String(!!m.box);
  if(!drawn){stage.dataset.firstMs=String(performance.now()-started);drawn=true}
  status.textContent=(m.mode==='live'?'合成即時':m.mode+' 固定重播')+' ／ '+m.seq.length+' 筆 ／ '+(m.known?m.total.toFixed(1):'未記錄')+' ／ '+m.n+' 個相切圓'+(running?'':' ／ 暫停')+(canGL?' ／ WebGL2':' ／ Canvas')+'。';
 }else if(m.error){status.textContent='生成暫未完成：保留前一幅。'}
 if(pending){let x=pending;pending=null;run(x)}
}
if(worker){worker.onmessage=e=>onResult(e.data);worker.onerror=()=>{worker=null;busy=false;if(pending){let x=pending;pending=null;run(x)}}}
function run(r){busy=true;if(worker){worker.postMessage(r);return}
 try{let p=geometry(r.seq,r.w,r.h),box=labelBox(p),x={id:r.id,epoch:r.epoch,n:p.n,total:p.total,known:p.known,box,w:p.w,h:p.h,seq:r.seq,mode:r.mode,light:r.light,time:r.time};if(r.gl)onResult({...x,field:p.field,meta:p.meta});else{let a=cpu(p,r.light,r.time);onResult({...x,pixels:a,hash:hash(a)})}}catch(e){onResult({id:r.id,epoch:r.epoch,error:String(e)})}}
function queue(){let w=canGL||!running?600:480,h=canGL||!running?380:304;
 let r={id:++id,epoch,seq:[...seq],mode:currentMode,w,h,gl:canGL,light,time};
 if(busy)pending=r;else run(r)}
function setMode(m){epoch++;pending=null;currentMode=m;running=true;time=0;ticks=0;nextDue=performance.now()+(m==='live'?200:600);if(m==='live'){seq=[...A];}else{replayTarget=m==='A'?A:B;replayIndex=1;seq=replayTarget.slice(0,1)}updateControls();queue()}
function pause(){running=!running;if(!running){time=0;epoch++;pending=null;queue();}else{nextDue=performance.now();lastTick=performance.now();queue()}updateControls()}
function toggleLight(){light=light?0:.65;epoch++;pending=null;queue();updateControls()}
function still(){running=false;time=0;epoch++;pending=null;queue();updateControls()}
for(const b of document.querySelectorAll('[data-replay]'))b.addEventListener('click',()=>setMode(b.dataset.replay));
$('#live')?.addEventListener('click',()=>setMode('live'));$('#pause')?.addEventListener('click',pause);$('#light')?.addEventListener('click',toggleLight);$('#still')?.addEventListener('click',still);
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!['BUTTON','INPUT','A'].includes(document.activeElement?.tagName)){e.preventDefault();pause()}})
const started=performance.now();nextDue=started+200;updateControls();queue();
function frame(now){let delta=Math.min(.1,(now-lastTick)/1000);lastTick=now;if(running){time+=delta;if(now>=nextDue){if(currentMode==='live'){
 // 5 Hz simulated decimals. 8-slot window: latest aggregate changes at most
 // .1 or .2 per sample, with older data only shifted every 6 seconds.
 ticks++;let target=5.5+1.8*Math.sin(ticks*.081)+.5*Math.cos(ticks*.19),prior=seq[seq.length-1]||0,q=Math.round((prior+clamp(target-prior,-.2,.2))*10)/10;
 if(ticks%30===0){seq=seq.slice(1).concat(q)}else{seq=seq.slice(0,-1).concat(q)}
 nextDue=now+200;queue();
 }else if(replayIndex<8){replayIndex++;seq=replayTarget.slice(0,replayIndex);nextDue=now+600;queue();}else{running=false;time=0;epoch++;pending=null;queue();updateControls()}}}
 if(canGL&&last)renderGL(running?time:0);requestAnimationFrame(frame)}
 requestAnimationFrame(frame);
 // Real WebGL context loss falls back to independently generated CPU.
 canvasGL.addEventListener('webglcontextlost',e=>{e.preventDefault();canGL=false;epoch++;pending=null;queue()});
})();
