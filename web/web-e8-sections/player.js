const E8 = (() => {
const Q=[[-0.4947313538000093, -0.44688457063991155, 0.4226616904407986, -0.35342625887986046, 0.31104477371480765, -0.21651026531333026, -0.15367552724945116, -0.29110192225810366], [-0.42936819716162533, -0.20912235054495515, -0.036492009760310494, 0.3034119225180223, -0.4423590000526619, 0.4889682843361732, 0.32006348195121614, -0.3759098718753093], [-0.29863762473778355, 0.16364473337081453, -0.45933653500005817, 0.4068466479727552, 0.017896718001630205, -0.39752401927416453, -0.48912571337425975, -0.3315601319209658], [-0.12244218110442377, 0.4492477143414459, -0.3069136411357965, -0.2890006486007748, 0.48355414251696527, 0.08099742432015217, 0.4765547975352106, -0.3714530641855511], [0.07239397466094885, 0.4752531717071109, 0.24538169314249914, -0.4040243319071512, -0.33216224362422175, 0.3014293596695154, -0.48638039090453056, -0.32815910698307127], [0.2562088040372064, 0.22075354869890232, 0.5164624285295422, 0.29894734920893823, -0.17202841587583012, -0.49394850799990986, 0.3338771236972151, -0.38009094127139137], [0.40101816553739156, -0.1705216826119846, 0.15954035637102842, 0.4027869360935076, 0.5268443351875551, 0.43589309888331734, -0.2405879092907827, -0.3113937317920585], [0.4847761465732318, -0.47358585779546525, -0.40303926909568133, -0.34517100209910734, -0.23650428554071587, -0.15684327273011409, 0.04089499757284497, -0.4206166423005137]];
const PLANES=[[0,4],[1,5],[0,5],[2,4],[1,6],[3,7],[2,6],[0,7]];
const A=[6.2,4.8,7.1,9.3,3.7,5.4,6.6,6.9],B=[6.2,4.8,7.1,3.7,6.9,9.3,5.4,6.6];
const roots=[];
for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)for(const s of [-2,2])for(const t of [-2,2]){
 let v=Array(8).fill(0);v[i]=s;v[j]=t;roots.push(v);
}
for(let k=0;k<256;k++){
 let v=Array.from({length:8},(_,i)=>(k>>(7-i)&1)?1:-1);
 if(v.filter(x=>x<0).length%2===0)roots.push(v);
}
const idx=new Int32Array(240*240).fill(-1),ei=[],ej=[];
for(let i=0;i<240;i++)for(let j=i+1;j<240;j++){
 let d=roots[i].reduce((s,v,k)=>s+v*roots[j][k],0);
 if(d===4){idx[i*240+j]=idx[j*240+i]=ei.length;ei.push(i);ej.push(j);}
}
const t0=[],t1=[],t2=[];
for(let e=0;e<ei.length;e++){let i=ei[e],j=ej[e];for(let k=j+1;k<240;k++){
 let a=idx[i*240+k],b=idx[j*240+k];if(a>=0&&b>=0){t0.push(e);t1.push(a);t2.push(b);}
}}
const V0=new Float64Array(240*8);
for(let k=0;k<240;k++)for(let j=0;j<8;j++){let s=0;for(let i=0;i<8;i++)s+=roots[k][i]*.5*Q[i][j];V0[k*8+j]=s;}
function state(seq){
 let V=V0.slice(),last=0;
 function rot(i,j,a){let c=Math.cos(a),s=Math.sin(a);for(let k=0;k<240;k++){let o=k*8,x=V[o+i],y=V[o+j];V[o+i]=c*x-s*y;V[o+j]=s*x+c*y;}}
 seq.forEach((v,k)=>{if(v===null)return;if(v!==0){let [i,j]=PLANES[k%8];rot(i,j,.14*v+.035*(v-last));rot(j,(i+1)%4,.055*v);}last=v;});
 return V;
}
function hull(pts){
 if(pts.length<3)return [];
 let a=pts[0],b=pts[0];
 for(let p of pts){if(p[0]<a[0]||(p[0]===a[0]&&p[1]<a[1]))a=p;if(p[0]>b[0]||(p[0]===b[0]&&p[1]>b[1]))b=p;}
 if(a[0]===b[0]&&a[1]===b[1])return [];
 function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
 const eps=1e-11;
 function chain(a,b,list){
  let d=eps,p=null;
  for(let q of list){let v=cross(a,b,q);if(v>d){d=v;p=q;}}
  if(!p)return [];
  let l=[],r=[];
  for(let q of list){if(cross(a,p,q)>eps)l.push(q);else if(cross(p,b,q)>eps)r.push(q);}
  return chain(a,p,l).concat([p],chain(p,b,r));
 }
 let l=[],r=[];for(let p of pts){let d=cross(a,b,p);if(d>eps)l.push(p);else if(d< -eps)r.push(p);}
 // counterclockwise order, starting at lexicographic minimum, matching sorted hull
 return [a,...chain(b,a,r).reverse(),b,...chain(a,b,l).reverse()];
}
function slice(V,z,lo,hi,ilo,ihi,traces,minlen){
 const n=ei.length,ex=new Float64Array(n),ey=new Float64Array(n),ew=new Float64Array(n),valid=new Uint8Array(n);
 let op=[],ip=[],lines=[];
 for(let e=0;e<n;e++){
  let i=ei[e]*8,j=ej[e]*8,a=V[i+2]-z,b=V[j+2]-z;
  if(a*b>=0)continue;
  let t=a/(a-b);valid[e]=1;
  let x=ex[e]=V[i]+t*(V[j]-V[i]),y=ey[e]=V[i+1]+t*(V[j+1]-V[i+1]),w=ew[e]=V[i+3]+t*(V[j+3]-V[i+3]);
  if(w>=lo&&w<=hi)op.push([x,y]);if(w>=ilo&&w<=ihi)ip.push([x,y]);
 }
 function clip(a,b,l,h,points,trace){
  let wa=ew[a],wb=ew[b],dx=ex[b]-ex[a],dy=ey[b]-ey[a],dw=wb-wa;
  if(Math.abs(dw)<1e-12){if(wa<l||wa>h)return; if(trace&&dx*dx+dy*dy>minlen*minlen)lines.push([ex[a],ey[a],ex[b],ey[b]]);return;}
  let t0=(l-wa)/dw,t1=(h-wa)/dw,tmin=Math.max(0,Math.min(t0,t1)),tmax=Math.min(1,Math.max(t0,t1));
  if(tmax<=tmin)return;
  let x0=ex[a]+tmin*dx,y0=ey[a]+tmin*dy,x1=ex[a]+tmax*dx,y1=ey[a]+tmax*dy;
  if(tmin>0)points.push([x0,y0]);if(tmax<1)points.push([x1,y1]);
  if(trace&&(x1-x0)**2+(y1-y0)**2>minlen*minlen)lines.push([x0,y0,x1,y1]);
 }
 for(let k=0;k<t0.length;k++){
  let a=t0[k],b=t1[k],c=t2[k],n=valid[a]+valid[b]+valid[c];if(n!==2)continue;
  if(!valid[a])a=c;else if(!valid[b])b=c;
  let wa=ew[a],wb=ew[b],min=Math.min(wa,wb),max=Math.max(wa,wb);
  if(max>=lo&&min<=hi)clip(a,b,lo,hi,op,traces);
  if(max>=ilo&&min<=ihi)clip(a,b,ilo,ihi,ip,false);
 }
 return {outer:hull(op),inner:hull(ip),lines};
}
function build(seq,c){
 let V=state(seq),result=[];
 let [z0,z1,n]=c.sweep;
 for(let k=0;k<n;k++){
  let z=z0+(z1-z0)*k/(n-1); // avoid plane equality in configuration; zero-area degeneracy dropped
  let center=(c.w0||0)+(c.w1??.3)*z,innercenter=center+(c.offset??.15)+(c.curve??.12)*z*z;
  let outer=c.outer??.4,inner=c.inner??.035,lo=center-outer,hi=center+outer,ilo=Math.max(lo,innercenter-inner),ihi=Math.min(hi,innercenter+inner);
  let s=slice(V,z,lo,hi,ilo,ihi,c.traces===true,c.minlen??.35);
  if(s.outer.length>=3&&s.inner.length>=3)result.push({z,...s});
 }
 if(c.reverse)result.reverse();return result;
}
return {roots,ei,ej,t0,t1,t2,state,build,A,B,hull};
})();
if(typeof module!=='undefined')module.exports=E8;

const EC=(typeof E8!=='undefined'?E8:require('./engine'));
const CONFIG={"sweep":[-1.07,1.07,25],"scale":304,"step":[200,-64],"outer":0.62,"inner":0.035,"offset":0.39,"w1":-0.22,"accent":true,"traces":true,"minlen":0.8,"tracealpha":28,"persp":0.13,"opens":true,"open_x":-0.26,"split_z":-0.22,"cx":585,"cy":377,"angle":-0.26,"ys":0.86,"accent_z":0.42,"cold":[30,67,83],"warm":[236,222,189],"bg":[13,20,27]};
function paint(layers,canvas,depth,c=CONFIG,quality=1){
 let w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d',{willReadFrequently:true}),dc=depth.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle='rgb('+c.bg.join(',')+')';ctx.fillRect(0,0,w,h);dc.fillStyle='rgb(0,0,0)';dc.fillRect(0,0,w,h);
 let co=Math.cos(c.angle),si=Math.sin(c.angle),p=c.persp||0;
 function pr(x,y,z){let q=1/(1-p*z);return [(c.cx+(c.scale*(co*x-si*y)+c.step[0]*z)*q)*w/1200,(c.cy+(c.scale*(si*x+co*y)*c.ys+c.step[1]*z)*q)*h/760]}
 function path(g,poly,z){let a=pr(poly[0][0],poly[0][1],z);g.moveTo(...a);for(let i=1;i<poly.length;i++)g.lineTo(...pr(poly[i][0],poly[i][1],z));g.closePath();}
 let [z0,z1,n]=c.sweep;let ink=c.ink??[18,25,32],cold=c.cold,warm=c.warm;
 let right;
 for(let l of layers){
  let z=l.z,t=(z-z0)/(z1-z0),col=cold.map((v,i)=>Math.round(v*(1-t)+warm[i]*t));
  if(c.accent&&Math.abs(z-c.accent_z)<(z1-z0)/(n-1)*.51)col=c.accentcolor??[217,78,38];
  for(let g of [ctx,dc]){
   g.save();
   if(c.opens){let v=c.open_x,side=z>=c.split_z?1:-1;g.beginPath();path(g,[[v,-4],[side*4,-4],[side*4,4],[v,4]],z);g.clip();}
   g.beginPath();path(g,l.outer,z);path(g,l.inner,z);g.clip('evenodd');
   let d=Math.round(28+220*t);
   g.fillStyle=g===ctx?'rgb('+col.join(',')+')':'rgb('+[d,d,d].join(',')+')';g.fillRect(0,0,w,h);
   if(g===ctx){
    if(c.traces&&l.lines.length){g.strokeStyle='rgba('+ink.join(',')+','+(c.tracealpha??48)/255+')';g.lineWidth=Math.max(.65,w/1200);g.beginPath();for(let k of l.lines){g.moveTo(...pr(k[0],k[1],z));g.lineTo(...pr(k[2],k[3],z));}g.stroke();}
    g.lineWidth=(c.width??1.5)*w/1200;
    g.strokeStyle='rgba('+(c.line??[246,230,205]).join(',')+','+(c.edge??200)/255+')';g.beginPath();path(g,l.outer,z);g.stroke();
    g.strokeStyle='rgba('+(c.innerline??[8,17,20]).join(',')+','+(c.edge??200)/255+')';g.beginPath();path(g,l.inner,z);g.stroke();
   }
   g.restore();
  }
 }
 return {base:ctx.getImageData(0,0,w,h),depth:dc.getImageData(0,0,w,h)};
}
function shadeCPU(base,depth,dt=0,enabled=true,strength=1.6,wide=1){
 let w=base.width,h=base.height,src=base.data,d=depth.data,out=new Uint8ClampedArray(src);
 if(!enabled)return out;
 const lx=.70*Math.cos(dt*.52)-.25,ly=.70*Math.sin(dt*.52)-.44;
 const norm=Math.hypot(lx+.001,ly+.001),ux=(lx+.001)/norm,uy=(ly+.001)/norm;
 const ax=Math.round(ux*8),ay=Math.round(uy*8),bx=Math.round(ux*15),by=Math.round(uy*15);
 const sample=(xx,yy)=>d[4*(Math.max(0,Math.min(h-1,yy))*w+Math.max(0,Math.min(w-1,xx)))]/255;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  let k=4*(y*w+x),z=d[k]/255;
  if(z<.05)continue;
  let dx=(d[k+4]-d[k-4])/255,dy=(d[k+w*4]-d[k-w*4])/255;
  let wx=(d[4*(y*w+Math.min(w-1,x+3))]-d[4*(y*w+Math.max(0,x-3))])/255,wy=(d[4*(Math.min(h-1,y+3)*w+x)]-d[4*(Math.max(0,y-3)*w+x)])/255;
  dx=dx*(1-wide*.35)+wx*wide*.35;dy=dy*(1-wide*.35)+wy*wide*.35;
  let grad=Math.hypot(dx,dy),light=Math.max(-.16,Math.min(.20,(dx*lx+dy*ly)*.46));
  let edge=Math.min(.15,grad*.19);
  let g=(light-edge*.22)*strength;
  
  let oc=Math.max(0,Math.max(sample(x+ax,y+ay)-z,sample(x+bx,y+by)-z)*.85),ground=Math.max(0,z-sample(x-ax,y-ay));
  g=Math.max(-.42,Math.min(.32,g+(ground*.17-oc*.32)*wide*strength));
  for(let c=0;c<3;c++){let v=src[k+c];out[k+c]=Math.round(Math.max(0,Math.min(255,v+(g>=0?(255-v)*g:v*g))));}
 }
 return out;
}
// quiet region selection from actual depth pixels; try fixed primary location then verified alternate central / corner sites.
function labelPosition(depth){
 let w=depth.width,h=depth.height,d=depth.data;let candidates=[[500,333],[462,330],[430,340],[520,370],[470,386],[542,290],[65,632],[65,78],[930,634]];
 let best=null,min=Infinity;
 for(let [x,y] of candidates){
  let x0=Math.floor((x-8)*w/1200),x1=Math.ceil((x+206)*w/1200),y0=Math.floor((y-8)*h/760),y1=Math.ceil((y+105)*h/760);let n=0;
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)if(d[4*(j*w+i)]>3)n++;
  if(n<min){best={x,y,n};min=n;}if(!n)break;
 }
 return best;
}
function drawLabel(ctx,depth,seq,labelStyle=0){
 let w=depth.width,h=depth.height,s=w/1200,{x,y,n}=labelPosition(depth);if(n>0)return {x,y,n,hidden:true};
 let total=seq.reduce((a,b)=>a+(b??0),0),last=seq.at(-1);
 let text=total.toFixed(1),code=last===null?'MISSING':(last===0?'ZERO':seq.length?'E8':'BASE');
 ctx.save();ctx.scale(s,h/760);ctx.textBaseline='top';ctx.fillStyle='#e8e4d4';
 if(labelStyle===1){ctx.font='64px Georgia,serif';ctx.fillText(text,x,y);ctx.fillStyle='#a1b7b6';ctx.font='17px monospace';ctx.fillText(code+'   '+String(seq.length).padStart(2,'0'),x+3,y+70)}
 else if(labelStyle===2){ctx.font='62px monospace';ctx.fillText(text,x,y);ctx.font='14px monospace';ctx.fillStyle='#94a4a6';ctx.fillText('TOTAL / '+code,x+3,y+77);}
 else{ctx.font='58px monospace';ctx.fillText(text,x,y);ctx.font='16px monospace';ctx.fillStyle='#a0b7b7';ctx.fillText(code+'   '+String(seq.length).padStart(2,'0')+'/08',x+2,y+70);}
 ctx.restore();return{x,y,n,hidden:false};
}
if(typeof module!=='undefined')module.exports={CONFIG,paint,shadeCPU,drawLabel,labelPosition};

const WORKER="const E8 = (() => {\nconst Q=[[-0.4947313538000093, -0.44688457063991155, 0.4226616904407986, -0.35342625887986046, 0.31104477371480765, -0.21651026531333026, -0.15367552724945116, -0.29110192225810366], [-0.42936819716162533, -0.20912235054495515, -0.036492009760310494, 0.3034119225180223, -0.4423590000526619, 0.4889682843361732, 0.32006348195121614, -0.3759098718753093], [-0.29863762473778355, 0.16364473337081453, -0.45933653500005817, 0.4068466479727552, 0.017896718001630205, -0.39752401927416453, -0.48912571337425975, -0.3315601319209658], [-0.12244218110442377, 0.4492477143414459, -0.3069136411357965, -0.2890006486007748, 0.48355414251696527, 0.08099742432015217, 0.4765547975352106, -0.3714530641855511], [0.07239397466094885, 0.4752531717071109, 0.24538169314249914, -0.4040243319071512, -0.33216224362422175, 0.3014293596695154, -0.48638039090453056, -0.32815910698307127], [0.2562088040372064, 0.22075354869890232, 0.5164624285295422, 0.29894734920893823, -0.17202841587583012, -0.49394850799990986, 0.3338771236972151, -0.38009094127139137], [0.40101816553739156, -0.1705216826119846, 0.15954035637102842, 0.4027869360935076, 0.5268443351875551, 0.43589309888331734, -0.2405879092907827, -0.3113937317920585], [0.4847761465732318, -0.47358585779546525, -0.40303926909568133, -0.34517100209910734, -0.23650428554071587, -0.15684327273011409, 0.04089499757284497, -0.4206166423005137]];\nconst PLANES=[[0,4],[1,5],[0,5],[2,4],[1,6],[3,7],[2,6],[0,7]];\nconst A=[6.2,4.8,7.1,9.3,3.7,5.4,6.6,6.9],B=[6.2,4.8,7.1,3.7,6.9,9.3,5.4,6.6];\nconst roots=[];\nfor(let i=0;i<8;i++)for(let j=i+1;j<8;j++)for(const s of [-2,2])for(const t of [-2,2]){\n let v=Array(8).fill(0);v[i]=s;v[j]=t;roots.push(v);\n}\nfor(let k=0;k<256;k++){\n let v=Array.from({length:8},(_,i)=>(k>>(7-i)&1)?1:-1);\n if(v.filter(x=>x<0).length%2===0)roots.push(v);\n}\nconst idx=new Int32Array(240*240).fill(-1),ei=[],ej=[];\nfor(let i=0;i<240;i++)for(let j=i+1;j<240;j++){\n let d=roots[i].reduce((s,v,k)=>s+v*roots[j][k],0);\n if(d===4){idx[i*240+j]=idx[j*240+i]=ei.length;ei.push(i);ej.push(j);}\n}\nconst t0=[],t1=[],t2=[];\nfor(let e=0;e<ei.length;e++){let i=ei[e],j=ej[e];for(let k=j+1;k<240;k++){\n let a=idx[i*240+k],b=idx[j*240+k];if(a>=0&&b>=0){t0.push(e);t1.push(a);t2.push(b);}\n}}\nconst V0=new Float64Array(240*8);\nfor(let k=0;k<240;k++)for(let j=0;j<8;j++){let s=0;for(let i=0;i<8;i++)s+=roots[k][i]*.5*Q[i][j];V0[k*8+j]=s;}\nfunction state(seq){\n let V=V0.slice(),last=0;\n function rot(i,j,a){let c=Math.cos(a),s=Math.sin(a);for(let k=0;k<240;k++){let o=k*8,x=V[o+i],y=V[o+j];V[o+i]=c*x-s*y;V[o+j]=s*x+c*y;}}\n seq.forEach((v,k)=>{if(v===null)return;if(v!==0){let [i,j]=PLANES[k%8];rot(i,j,.14*v+.035*(v-last));rot(j,(i+1)%4,.055*v);}last=v;});\n return V;\n}\nfunction hull(pts){\n if(pts.length<3)return [];\n let a=pts[0],b=pts[0];\n for(let p of pts){if(p[0]<a[0]||(p[0]===a[0]&&p[1]<a[1]))a=p;if(p[0]>b[0]||(p[0]===b[0]&&p[1]>b[1]))b=p;}\n if(a[0]===b[0]&&a[1]===b[1])return [];\n function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}\n const eps=1e-11;\n function chain(a,b,list){\n  let d=eps,p=null;\n  for(let q of list){let v=cross(a,b,q);if(v>d){d=v;p=q;}}\n  if(!p)return [];\n  let l=[],r=[];\n  for(let q of list){if(cross(a,p,q)>eps)l.push(q);else if(cross(p,b,q)>eps)r.push(q);}\n  return chain(a,p,l).concat([p],chain(p,b,r));\n }\n let l=[],r=[];for(let p of pts){let d=cross(a,b,p);if(d>eps)l.push(p);else if(d< -eps)r.push(p);}\n // counterclockwise order, starting at lexicographic minimum, matching sorted hull\n return [a,...chain(b,a,r).reverse(),b,...chain(a,b,l).reverse()];\n}\nfunction slice(V,z,lo,hi,ilo,ihi,traces,minlen){\n const n=ei.length,ex=new Float64Array(n),ey=new Float64Array(n),ew=new Float64Array(n),valid=new Uint8Array(n);\n let op=[],ip=[],lines=[];\n for(let e=0;e<n;e++){\n  let i=ei[e]*8,j=ej[e]*8,a=V[i+2]-z,b=V[j+2]-z;\n  if(a*b>=0)continue;\n  let t=a/(a-b);valid[e]=1;\n  let x=ex[e]=V[i]+t*(V[j]-V[i]),y=ey[e]=V[i+1]+t*(V[j+1]-V[i+1]),w=ew[e]=V[i+3]+t*(V[j+3]-V[i+3]);\n  if(w>=lo&&w<=hi)op.push([x,y]);if(w>=ilo&&w<=ihi)ip.push([x,y]);\n }\n function clip(a,b,l,h,points,trace){\n  let wa=ew[a],wb=ew[b],dx=ex[b]-ex[a],dy=ey[b]-ey[a],dw=wb-wa;\n  if(Math.abs(dw)<1e-12){if(wa<l||wa>h)return; if(trace&&dx*dx+dy*dy>minlen*minlen)lines.push([ex[a],ey[a],ex[b],ey[b]]);return;}\n  let t0=(l-wa)/dw,t1=(h-wa)/dw,tmin=Math.max(0,Math.min(t0,t1)),tmax=Math.min(1,Math.max(t0,t1));\n  if(tmax<=tmin)return;\n  let x0=ex[a]+tmin*dx,y0=ey[a]+tmin*dy,x1=ex[a]+tmax*dx,y1=ey[a]+tmax*dy;\n  if(tmin>0)points.push([x0,y0]);if(tmax<1)points.push([x1,y1]);\n  if(trace&&(x1-x0)**2+(y1-y0)**2>minlen*minlen)lines.push([x0,y0,x1,y1]);\n }\n for(let k=0;k<t0.length;k++){\n  let a=t0[k],b=t1[k],c=t2[k],n=valid[a]+valid[b]+valid[c];if(n!==2)continue;\n  if(!valid[a])a=c;else if(!valid[b])b=c;\n  let wa=ew[a],wb=ew[b],min=Math.min(wa,wb),max=Math.max(wa,wb);\n  if(max>=lo&&min<=hi)clip(a,b,lo,hi,op,traces);\n  if(max>=ilo&&min<=ihi)clip(a,b,ilo,ihi,ip,false);\n }\n return {outer:hull(op),inner:hull(ip),lines};\n}\nfunction build(seq,c){\n let V=state(seq),result=[];\n let [z0,z1,n]=c.sweep;\n for(let k=0;k<n;k++){\n  let z=z0+(z1-z0)*k/(n-1); // avoid plane equality in configuration; zero-area degeneracy dropped\n  let center=(c.w0||0)+(c.w1??.3)*z,innercenter=center+(c.offset??.15)+(c.curve??.12)*z*z;\n  let outer=c.outer??.4,inner=c.inner??.035,lo=center-outer,hi=center+outer,ilo=Math.max(lo,innercenter-inner),ihi=Math.min(hi,innercenter+inner);\n  let s=slice(V,z,lo,hi,ilo,ihi,c.traces===true,c.minlen??.35);\n  if(s.outer.length>=3&&s.inner.length>=3)result.push({z,...s});\n }\n if(c.reverse)result.reverse();return result;\n}\nreturn {roots,ei,ej,t0,t1,t2,state,build,A,B,hull};\n})();\nif(typeof module!=='undefined')module.exports=E8;\n\nconst EC=(typeof E8!=='undefined'?E8:require('./engine'));\nconst CONFIG={\"sweep\":[-1.07,1.07,25],\"scale\":304,\"step\":[200,-64],\"outer\":0.62,\"inner\":0.035,\"offset\":0.39,\"w1\":-0.22,\"accent\":true,\"traces\":true,\"minlen\":0.8,\"tracealpha\":28,\"persp\":0.13,\"opens\":true,\"open_x\":-0.26,\"split_z\":-0.22,\"cx\":585,\"cy\":377,\"angle\":-0.26,\"ys\":0.86,\"accent_z\":0.42,\"cold\":[30,67,83],\"warm\":[236,222,189],\"bg\":[13,20,27]};\nfunction paint(layers,canvas,depth,c=CONFIG,quality=1){\n let w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d',{willReadFrequently:true}),dc=depth.getContext('2d',{willReadFrequently:true});\n ctx.fillStyle='rgb('+c.bg.join(',')+')';ctx.fillRect(0,0,w,h);dc.fillStyle='rgb(0,0,0)';dc.fillRect(0,0,w,h);\n let co=Math.cos(c.angle),si=Math.sin(c.angle),p=c.persp||0;\n function pr(x,y,z){let q=1/(1-p*z);return [(c.cx+(c.scale*(co*x-si*y)+c.step[0]*z)*q)*w/1200,(c.cy+(c.scale*(si*x+co*y)*c.ys+c.step[1]*z)*q)*h/760]}\n function path(g,poly,z){let a=pr(poly[0][0],poly[0][1],z);g.moveTo(...a);for(let i=1;i<poly.length;i++)g.lineTo(...pr(poly[i][0],poly[i][1],z));g.closePath();}\n let [z0,z1,n]=c.sweep;let ink=c.ink??[18,25,32],cold=c.cold,warm=c.warm;\n let right;\n for(let l of layers){\n  let z=l.z,t=(z-z0)/(z1-z0),col=cold.map((v,i)=>Math.round(v*(1-t)+warm[i]*t));\n  if(c.accent&&Math.abs(z-c.accent_z)<(z1-z0)/(n-1)*.51)col=c.accentcolor??[217,78,38];\n  for(let g of [ctx,dc]){\n   g.save();\n   if(c.opens){let v=c.open_x,side=z>=c.split_z?1:-1;g.beginPath();path(g,[[v,-4],[side*4,-4],[side*4,4],[v,4]],z);g.clip();}\n   g.beginPath();path(g,l.outer,z);path(g,l.inner,z);g.clip('evenodd');\n   let d=Math.round(28+220*t);\n   g.fillStyle=g===ctx?'rgb('+col.join(',')+')':'rgb('+[d,d,d].join(',')+')';g.fillRect(0,0,w,h);\n   if(g===ctx){\n    if(c.traces&&l.lines.length){g.strokeStyle='rgba('+ink.join(',')+','+(c.tracealpha??48)/255+')';g.lineWidth=Math.max(.65,w/1200);g.beginPath();for(let k of l.lines){g.moveTo(...pr(k[0],k[1],z));g.lineTo(...pr(k[2],k[3],z));}g.stroke();}\n    g.lineWidth=(c.width??1.5)*w/1200;\n    g.strokeStyle='rgba('+(c.line??[246,230,205]).join(',')+','+(c.edge??200)/255+')';g.beginPath();path(g,l.outer,z);g.stroke();\n    g.strokeStyle='rgba('+(c.innerline??[8,17,20]).join(',')+','+(c.edge??200)/255+')';g.beginPath();path(g,l.inner,z);g.stroke();\n   }\n   g.restore();\n  }\n }\n return {base:ctx.getImageData(0,0,w,h),depth:dc.getImageData(0,0,w,h)};\n}\nfunction shadeCPU(base,depth,dt=0,enabled=true,strength=1.6,wide=1){\n let w=base.width,h=base.height,src=base.data,d=depth.data,out=new Uint8ClampedArray(src);\n if(!enabled)return out;\n const lx=.70*Math.cos(dt*.52)-.25,ly=.70*Math.sin(dt*.52)-.44;\n const norm=Math.hypot(lx+.001,ly+.001),ux=(lx+.001)/norm,uy=(ly+.001)/norm;\n const ax=Math.round(ux*8),ay=Math.round(uy*8),bx=Math.round(ux*15),by=Math.round(uy*15);\n const sample=(xx,yy)=>d[4*(Math.max(0,Math.min(h-1,yy))*w+Math.max(0,Math.min(w-1,xx)))]/255;\n for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){\n  let k=4*(y*w+x),z=d[k]/255;\n  if(z<.05)continue;\n  let dx=(d[k+4]-d[k-4])/255,dy=(d[k+w*4]-d[k-w*4])/255;\n  let wx=(d[4*(y*w+Math.min(w-1,x+3))]-d[4*(y*w+Math.max(0,x-3))])/255,wy=(d[4*(Math.min(h-1,y+3)*w+x)]-d[4*(Math.max(0,y-3)*w+x)])/255;\n  dx=dx*(1-wide*.35)+wx*wide*.35;dy=dy*(1-wide*.35)+wy*wide*.35;\n  let grad=Math.hypot(dx,dy),light=Math.max(-.16,Math.min(.20,(dx*lx+dy*ly)*.46));\n  let edge=Math.min(.15,grad*.19);\n  let g=(light-edge*.22)*strength;\n  \n  let oc=Math.max(0,Math.max(sample(x+ax,y+ay)-z,sample(x+bx,y+by)-z)*.85),ground=Math.max(0,z-sample(x-ax,y-ay));\n  g=Math.max(-.42,Math.min(.32,g+(ground*.17-oc*.32)*wide*strength));\n  for(let c=0;c<3;c++){let v=src[k+c];out[k+c]=Math.round(Math.max(0,Math.min(255,v+(g>=0?(255-v)*g:v*g))));}\n }\n return out;\n}\n// quiet region selection from actual depth pixels; try fixed primary location then verified alternate central / corner sites.\nfunction labelPosition(depth){\n let w=depth.width,h=depth.height,d=depth.data;let candidates=[[500,333],[462,330],[430,340],[520,370],[470,386],[542,290],[65,632],[65,78],[930,634]];\n let best=null,min=Infinity;\n for(let [x,y] of candidates){\n  let x0=Math.floor((x-8)*w/1200),x1=Math.ceil((x+206)*w/1200),y0=Math.floor((y-8)*h/760),y1=Math.ceil((y+105)*h/760);let n=0;\n  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)if(d[4*(j*w+i)]>3)n++;\n  if(n<min){best={x,y,n};min=n;}if(!n)break;\n }\n return best;\n}\nfunction drawLabel(ctx,depth,seq,labelStyle=0){\n let w=depth.width,h=depth.height,s=w/1200,{x,y,n}=labelPosition(depth);if(n>0)return {x,y,n,hidden:true};\n let total=seq.reduce((a,b)=>a+(b??0),0),last=seq.at(-1);\n let text=total.toFixed(1),code=last===null?'MISSING':(last===0?'ZERO':seq.length?'E8':'BASE');\n ctx.save();ctx.scale(s,h/760);ctx.textBaseline='top';ctx.fillStyle='#e8e4d4';\n if(labelStyle===1){ctx.font='64px Georgia,serif';ctx.fillText(text,x,y);ctx.fillStyle='#a1b7b6';ctx.font='17px monospace';ctx.fillText(code+'   '+String(seq.length).padStart(2,'0'),x+3,y+70)}\n else if(labelStyle===2){ctx.font='62px monospace';ctx.fillText(text,x,y);ctx.font='14px monospace';ctx.fillStyle='#94a4a6';ctx.fillText('TOTAL / '+code,x+3,y+77);}\n else{ctx.font='58px monospace';ctx.fillText(text,x,y);ctx.font='16px monospace';ctx.fillStyle='#a0b7b7';ctx.fillText(code+'   '+String(seq.length).padStart(2,'0')+'/08',x+2,y+70);}\n ctx.restore();return{x,y,n,hidden:false};\n}\nif(typeof module!=='undefined')module.exports={CONFIG,paint,shadeCPU,drawLabel,labelPosition};\n\nself.onmessage=e=>{\n let {id,seq,w,h}=e.data;\n try{\n  let cv=new OffscreenCanvas(w,h),dv=new OffscreenCanvas(w,h),t=performance.now(),layers=E8.build(seq,CONFIG);\n  let {base,depth}=paint(layers,cv,dv,CONFIG);\n  let pos=labelPosition(depth);\n  self.postMessage({id,seq,w,h,base:base.data.buffer,depth:depth.data.buffer,pos,layers:layers.length,ms:performance.now()-t},[base.data.buffer,depth.data.buffer]);\n }catch(ex){self.postMessage({id,error:String(ex)})}\n}\n";
const VERT="#version 300 es\nvoid main(){vec2 pos=vec2((gl_VertexID==1)?3.0:-1.0,(gl_VertexID==2)?3.0:-1.0);gl_Position=vec4(pos,0.,1.);}\n";
const FRAG="#version 300 es\nprecision highp float;\nuniform sampler2D uBase,uDepth;\nuniform vec2 uSize;\nuniform float uLight,uTime,uWide;\nout vec4 frag;\nfloat depth(ivec2 p){return texelFetch(uDepth,clamp(p,ivec2(0),ivec2(uSize)-ivec2(1)),0).r;}\nvoid main(){\n ivec2 p=ivec2(int(gl_FragCoord.x),int(uSize.y)-1-int(gl_FragCoord.y));\n vec3 c=texelFetch(uBase,p,0).rgb;\n float z=depth(p);\n if(z<.05||uLight<=0.||p.x<1||p.y<1||p.x>=int(uSize.x)-1||p.y>=int(uSize.y)-1){frag=vec4(c,1.);return;}\n vec2 d=vec2(depth(p+ivec2(1,0))-depth(p-ivec2(1,0)),depth(p+ivec2(0,1))-depth(p-ivec2(0,1)));\n vec2 wide=vec2(depth(p+ivec2(3,0))-depth(p-ivec2(3,0)),depth(p+ivec2(0,3))-depth(p-ivec2(0,3)));\n d=mix(d,d*.65+wide*.35,uWide);\n vec2 l=vec2(.70*cos(uTime*.52)-.25,.70*sin(uTime*.52)-.44);\n float g=(clamp(dot(d,l)*.46,-.16,.20)-min(.15,length(d)*.19)*.22)*uLight;\n // Actual visible layer-depth occlusion, a screen-space material model, not physical ray tracing.\n vec2 ld=normalize(l+vec2(.001,.001));\n ivec2 off=ivec2(round(ld*8.));\n ivec2 off2=ivec2(round(ld*15.));\n float occlusion=max(0.,max(depth(p+off)-z,depth(p+off2)-z)*.85);\n float ground=max(0.,z-depth(p-off));\n float relief=(ground*.17-occlusion*.32)*uWide*uLight;\n g=clamp(g+relief,-.42,.32);\n c=clamp(c+(g>=0.?(1.-c)*g:c*g),0.,1.);\n frag=vec4(c,1.);\n}\n";
(()=>{
 const art=document.querySelector('#root-art');if(!art)return;
 const status=document.querySelector('#root-status'),poster=document.querySelector('#root-poster'),gc=document.querySelector('#root-gl'),cc=document.querySelector('#root-cpu'),lc=document.querySelector('#root-label');
 const pixels=matchMedia('(min-width: 800px)').matches?1200:600;for(let canvas of [gc,cc,lc]){canvas.width=pixels;canvas.height=Math.round(pixels*760/1200);}
 let gl=null,prog=null,tex=[],uniforms={},cpu=cc.getContext('2d'),label=lc.getContext('2d');
 let params=new URLSearchParams(location.search),still=params.has('still')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 let noGL=params.has('cpu');let light=true,paused=still,mode=still?'still':'live',frame=null,clock=0,lastFrame=0,stamp=0;
 let seq=E8.A.slice(),latest=null,active=null,id=0,generation=0,fixedSeq=null,fixedIndex=0,timer=null,running=false;
 let worker=null;
 function hash(d){let z=2166136261;for(let x of d)z=Math.imul(z^x,16777619);return z>>>0;}
 function setupGL(){
  if(noGL)return;
  try{gl=gc.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true,antialias:false});if(!gl)return;
   let compile=(kind,src)=>{let sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
   prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,VERT));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
   gl.useProgram(prog);for(let name of ['uBase','uDepth','uSize','uLight','uTime','uWide'])uniforms[name]=gl.getUniformLocation(prog,name);
   for(let i=0;i<2;i++){let t=gl.createTexture();tex.push(t);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
   gl.uniform1i(uniforms.uBase,0);gl.uniform1i(uniforms.uDepth,1);gl.uniform2f(uniforms.uSize,gc.width,gc.height);gl.uniform1f(uniforms.uWide,1);gl.viewport(0,0,gc.width,gc.height);
  }catch(err){console.warn('WebGL fallback',String(err));gl=null;}
 }
 gc.addEventListener('webglcontextlost',ev=>{ev.preventDefault();gl=null;if(frame)display(true);});
 setupGL();
 function makeWorker(){try{if(!window.Worker||!window.OffscreenCanvas)return;let u=URL.createObjectURL(new Blob([WORKER],{type:'text/javascript'}));worker=new Worker(u);URL.revokeObjectURL(u);worker.onmessage=e=>done(e.data);worker.onerror=()=>{worker.terminate();worker=null;if(active){let request=active;active=null;latest=request;launch();}};}catch(e){worker=null;}}
 makeWorker();
 function report(){
  let f=frame,shown=f?f.seq:seq,total=shown.reduce((n,x)=>n+(x??0),0),last=shown.at(-1);
  let modeText={live:'即時合成窗口',a:'固定 A',b:'固定 B',still:'固定 A 靜止'}[mode]||'固定資料';
  let value=last===null?'未記錄':last===undefined?'—':last.toFixed(1);
  status.textContent=modeText+' · '+(paused?'暫停 · ':'')+shown.length+'/8 · 合成總量 '+total.toFixed(1)+' · 最新 '+value+(f?' · '+f.layers+' 實切片 · '+(gl?'WebGL':'Canvas'):' · 計算中');
  art.dataset.mode=mode;art.dataset.paused=String(paused);art.dataset.light=String(light);art.dataset.pending=String(!!active);
  if(f){art.dataset.hash=String(f.hash);art.dataset.depthHash=String(f.depthHash);art.dataset.length=String(shown.length);art.dataset.total=total.toFixed(1);art.dataset.renderer=gl?'webgl':'canvas';art.dataset.labelSafe=String(!f.pos.n);}
  let b=document.querySelector('[data-root="pause"]');if(b){b.textContent=paused?'繼續':'暫停';b.setAttribute('aria-pressed',String(paused));}
  b=document.querySelector('[data-root="light"]');if(b){b.textContent=light?'關閉光線':'開啟光線';b.setAttribute('aria-pressed',String(!light));}
 }
 function request(next){latest={id:++id,seq:next.slice(),w:cc.width,h:cc.height,gen:generation};launch();}
 function launch(){
  if(active||!latest)return;active=latest;latest=null;let a=active;report();
  if(worker){worker.postMessage(a);return;}
  setTimeout(()=>{try{let c=document.createElement('canvas'),d=document.createElement('canvas');c.width=d.width=a.w;c.height=d.height=a.h;let t=performance.now(),l=E8.build(a.seq,CONFIG),b=paint(l,c,d,CONFIG),pos=labelPosition(b.depth);done({id:a.id,seq:a.seq,w:a.w,h:a.h,base:b.base.data.buffer,depth:b.depth.data.buffer,pos,layers:l.length,ms:performance.now()-t});}catch(e){done({id:a.id,error:String(e)})}},0);
 }
 function done(v){
  let a=active;if(!a||a.id!==v.id)return;active=null;
  if(v.error){if(worker){worker.terminate();worker=null;latest=a;launch();return;}status.textContent='運算未完成，保留上次畫面：'+v.error;return;}
  if(a.gen===generation){
   let b=new Uint8ClampedArray(v.base),d=new Uint8ClampedArray(v.depth);frame={mode,seq:v.seq,base:new ImageData(b,v.w,v.h),depth:new ImageData(d,v.w,v.h),pos:v.pos,layers:v.layers,hash:hash(b),depthHash:hash(d),ms:v.ms};
   art.dataset.ms=String(Math.round(v.ms));upload();display(true);report();
   if((mode==='a'||mode==='b')&&fixedIndex<fixedSeq.length&&!paused){clearTimeout(timer);timer=setTimeout(fixedStep,320);}
  }
  launch();report();
 }
 function upload(){
  if(!gl||!frame)return;
  try{for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,cc.width,cc.height,0,gl.RGBA,gl.UNSIGNED_BYTE,(i?frame.depth:frame.base).data);}if(gl.getError())throw Error('texture upload');}catch(err){gl=null;}
 }
 function display(updateLabel=false){
  if(!frame)return;
  let t=light&& !still?clock:0;
  if(gl){try{gl.uniform1f(uniforms.uLight,light?1.6:0);gl.uniform1f(uniforms.uTime,t);gl.drawArrays(gl.TRIANGLES,0,3);if(gl.getError())throw Error('draw');}catch(e){gl=null;}}
  if(!gl){let q=light?shadeCPU(frame.base,frame.depth,t,true):frame.base.data;cpu.putImageData(new ImageData(new Uint8ClampedArray(q),cc.width,cc.height),0,0);}
  gc.hidden=!gl;cc.hidden=!!gl;poster.hidden=true;lc.hidden=false;
  if(updateLabel){label.clearRect(0,0,lc.width,lc.height);drawLabel(label,frame.depth,frame.seq,1);}
 }
 function loop(t){
  if(lastFrame){if(!paused&&!still){clock=Math.min(clock+(t-lastFrame)*.001,1e6);if(frame&&light&&(gl||t-stamp>=140)){display(false);stamp=t;}}}lastFrame=t;requestAnimationFrame(loop);
 }
 function fixedStep(){if(paused||fixedIndex>=fixedSeq.length)return;fixedIndex++;seq=fixedSeq.slice(0,fixedIndex);request(seq);}
 function beginFixed(name){
  clearTimeout(timer);clearInterval(liveTick);generation++;latest=null;paused=false;mode=name;fixedSeq=name==='a'?E8.A:E8.B;fixedIndex=0;clock=0;
  if(still){fixedIndex=8;seq=fixedSeq.slice();request(seq);}else fixedStep();report();
 }
 let liveTick=null;
 function nextLive(){if(paused)return;let n=Math.round((1+Math.random()*9.8)*10)/10;seq=seq.slice(-7).concat(n);request(seq);}
 function beginLive(){clearTimeout(timer);clearInterval(liveTick);generation++;latest=null;paused=false;mode='live';seq=frame?.seq?.slice()??E8.A.slice();if(!seq.length)seq=E8.A.slice();nextLive();liveTick=setInterval(nextLive,200);report();}
 function pause(){paused=!paused;if(paused){clearTimeout(timer);latest=null;generation++;if((mode==='a'||mode==='b')&&fixedSeq){fixedIndex=(frame?.mode===mode?frame.seq.length:0);seq=fixedSeq.slice(0,fixedIndex);}else if(mode==='live'&&frame)seq=frame.seq.slice();}else if((mode==='a'||mode==='b')&&fixedSeq&&fixedIndex<fixedSeq.length){fixedStep();}else if(mode==='still'){mode='live';beginLive();}report();}
 document.querySelectorAll('[data-root]').forEach(b=>b.addEventListener('click',()=>{
  let v=b.dataset.root;if(v==='a'||v==='b')beginFixed(v);else if(v==='live')beginLive();else if(v==='pause')pause();else if(v==='light'){light=!light;display(false);report();}
 }));
 art.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();pause();}});
 report();request(seq);requestAnimationFrame(loop);
 if(!still)liveTick=setInterval(()=>{if(frame)nextLive();},200);
})();
