// Compute actual continuous graph-arrival lower envelope from verified source
// states. The original differential/cadastral/MST stages are Python precomputed
// for each fixed synthetic case, not cached raster pixels. Every visible contour,
// owner, old/new comparison is re-evaluated here at the chosen resolution.
function unpack(s){const a=atob(s);let size=0;for(let i=0;i<a.length;i+=2)size+=a.charCodeAt(i);let v=new Uint8Array(size),n=0;for(let i=0;i<a.length;i+=2){let k=a.charCodeAt(i);v.fill(a.charCodeAt(i+1),n,n+k);n+=k}return v;}
function frame(st,w=600,h=Math.round(w*760/1200),letters=true){
 const D=st.T.length,idx=Array.from({length:D},(_,i)=>i).sort((i,j)=>st.T[i]-st.T[j]||i-j),X=new Float64Array(w),Y=new Float64Array(h);
 for(let x=0;x<w;x++)X[x]=(x+.5)/w;
 for(let y=0;y<h;y++)Y[y]=(y+.5)/h;
 const T=new Float32Array(w*h),old=new Float32Array(w*h),O=new Int16Array(w*h),J=new Int16Array(w*h);
 const slope=st.slope,fl=Math.floor;
 // Ordered nonnegative lower bound: if next candidate's start already exceeds
 // current minimum, no later candidate can win. Strict tie recovers original order.
 function lower(x,y,points){let best=Infinity,id=-1;for(let k=0;k<D;k++){
  const i=idx[k],t=st.T[i];if(Math.fround(t)>best)break;
  const p=points[i],dx=x-p[0],dy=y-p[1];
  const val=Math.fround(t+slope*Math.sqrt(dx*dx+dy*dy));if(val<best||(val===best&&i<id)){best=val;id=i}
 }return [best,id]}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let k=y*w+x,xx=(X[x]-.5)*.92+.5+.11*(Y[y]-.5),yy=(Y[y]-.5)*.93+.50-.09*(X[x]-.5);
  [T[k],O[k]]=lower(xx,yy,st.Q);[old[k],J[k]]=lower(xx,yy,st.P);
 }
 const out=new Uint8Array(w*h),band=new Int32Array(w*h);
 for(let i=0;i<T.length;i++)band[i]=fl(Math.fround(T[i]/Math.fround(.013)));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,o=O[i],j=J[i],hot=T[i]<.15+st.size[o]*.005&&st.depth[o]<20,previous=old[i]<.15+st.size[j]*.005&&st.depth[j]<20,changed=st.group[o]!==st.group[j];
  const iso=(x>0&&band[i]!==band[i-1])||(y>0&&band[i]!==band[i-w]);
  let z=hot?27:245;
  if(hot&&!previous)z=174;
  if(hot&&changed)z=237;
  if(hot&&!changed&&iso)z=116;
  if(!hot&&iso)z=231;
  out[i]=z;
 }
 if(letters){const l=st.label,m=unpack(l.mask),col=l.inverse?247:20;
  for(let y=0;y<h;y++){const iy=fl((y+.5)*760/h-l.xy[1]);if(iy<0||iy>=l.h)continue;
   for(let x=0;x<w;x++){const ix=fl((x+.5)*1200/w-l.xy[0]);if(ix<0||ix>=l.w)continue;
    const a=m[iy*l.w+ix],i=y*w+x;out[i]=fl((out[i]*(255-a)+col*a+127)/255);}
  }}
 return {w,h,gray:out,owner:O,old:J}
}
export {frame};
