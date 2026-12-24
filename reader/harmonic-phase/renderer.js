// Original seven-day coefficients, lag and anchor from verify.py fixed cases.
// Native scalar field rendering; no raster image used as an input.
const TAU=2*Math.PI,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function wave(c,t,der=0,limit=3){
 let y=der?0:c[0][0];
 for(let k=1;k<=limit;k++){const a=c[k][0],b=c[k][1],ct=Math.cos(k*t),st=Math.sin(k*t);y+=der?2*k*(-a*st-b*ct):2*(a*ct-b*st);}
 return y;
}
function renderHarmonic(st,w=600,h=380){
 const sz=w*h,d=new Float64Array(sz),D=new Float64Array(sz),eps=new Float64Array(sz),mid=new Float64Array(sz),res=new Float64Array(sz),n1=new Float64Array(sz),n2=new Float64Array(sz),n3=new Float64Array(sz);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let x=(i+.5)/w-.5,y=(j+.5)/h-.5,idx=j*w+i;
  let a=st.origin+TAU*(.40*x-.19*y+.14),b=st.origin+st.lag+TAU*(.32*x+.43*y+.07);
  let p=Math.tanh((wave(st.cs,a)-7.2)*.5),q=Math.tanh((wave(st.ct,b)-52)*.115);
  let dp=.5*(1-p*p)*wave(st.cs,a,1),dq=.115*(1-q*q)*wave(st.ct,b,1);
  d[idx]=p-q;D[idx]=Math.hypot(p-q,.5*(dp-dq));
  let c=wave(st.R,b-a)-st.R[0][0];eps[idx]=.11+.13*cl(.5+.5*c);
  mid[idx]=Math.tanh((wave(st.cs,a,0,2)-7.2)*.5)-Math.tanh((wave(st.ct,b,0,2)-52)*.115);
  n1[idx]=(D[idx]-eps[idx])*18;n2[idx]=(d[idx]-mid[idx])*22;n3[idx]=D[idx];
 }
 function grad(a,i,j){let x0=Math.max(i-1,0),x1=Math.min(i+1,w-1),y0=Math.max(j-1,0),y1=Math.min(j+1,h-1);return Math.hypot((a[j*w+x1]-a[j*w+x0])/(x1-x0),(a[y1*w+i]-a[y0*w+i])/(y1-y0));}
 function gate(a,t,i,j){let p=Math.max(.009,.68*grad(a,i,j));return cl(.5+(a[j*w+i]-t)/(2*p));}
 function line(a,width,i,j){let p=Math.max(.005,.64*grad(a,i,j)),v=a[j*w+i],v2=Math.abs(((v+.5)%1+1)%1-.5);return cl((width+p-v2)/(2*p));}
 const out=new Uint8ClampedArray(sz);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){let idx=j*w+i,q=gate(d,0,i,j),b=gate(mid,0,i,j),r23=Math.abs(b-q);
  let z=248-226*q,thread=1-gate(D,eps[idx]*1.85,i,j);
  z=z*(1-thread)+248*thread;let p=line(n1,.08,i,j);z=z*(1-thread*p*.96)+22*thread*p*.96;
  let band=(1-gate(D,eps[idx]*3.2,i,j))*r23,ll=line(n2,.06,i,j);z=z*(1-band*ll*.77)+((1-q)*24+q*248)*band*ll*.77;
  out[idx]=Math.floor(cl(z+.5,0,255));
 }
 return out;
}
if(typeof module!=='undefined')module.exports={renderHarmonic};
