export const A=[5.2,6.1,4.7,8,3.4,7.3,6.5,8.8],B=[5.2,6.1,4.7,3.4,8,7.3,8.8,6.5];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),fract=x=>x-Math.floor(x);
export function maps(seq){
 const cx=[-.46,.24,-.12,.42],cy=[-.08,.09,.20,-.21],r=[.72,.67,.68,.64],sg=[1,-1,-1,1],th=[-.32,1.1,2.62,.55];
 return [...seq].reverse().map((v,j)=>{let i=seq.length-1-j,k=i%4,t=i%2,ex=Math.cos(th[k]),ey=Math.sin(th[k]);return [t,cx[k]+(t===0?.035*Math.sin(v):0),cy[k],r[k],-sg[k]*(t===0?1.20+v*.11:.11+v*.044),ex,ey]});
}
export function mapped(x,y,ts){
 for(const [kind,cx,cy,R,a,ex,ey] of ts){
   let u=x-cx,v=y-cy;
   if(!kind){let f=Math.max(0,1-(u*u+v*v)/(R*R)),t=a*f*f,c=Math.cos(t),s=Math.sin(t); x=cx+c*u-s*v;y=cy+s*u+c*v;}
   else{let z=(-ey*u+ex*v)/R,f=Math.max(0,1-z*z),t=a*f*f;x+=ex*t;y+=ey*t;}
 }return [x,y]
}
export function material(x,y){
 let u=x+.27*y,v=y-.19*x,m=v<.11+.09*Math.tanh(4*u)?2:0;
 if(m>0&&u<-.22)m=1;
 if(m>0&&v<-.24&&u>-.18)m=3;
 if(m>0&&fract((v+.7)*24)<.12&&u<-.3)m=3;
 if(u>-.22&&u<.45&&v>.08&&v<.30)m=3;
 return m
}
export function render(w,h,seq,light=true,time=0){
 const ts=maps(seq),pixels=new Uint8ClampedArray(w*h*4),base=[[.045,.055,.070],[.11,.19,.29],[.82,.84,.72],[.72,.31,.10]],e=.002;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const px=(i+.5-w*.5)*2/w,py=(j+.5-h*.5)*2/w,q=mapped(px,py,ts),m=material(...q);let c;
  if(!m)c=base[0];
  else if(!light)c=Array(3).fill([0,71,224,137][m]/255);
  else{
   let a=mapped(px+e,py,ts),b=mapped(px,py+e,ts),dx=[(a[0]-q[0])/e,(a[1]-q[1])/e],dy=[(b[0]-q[0])/e,(b[1]-q[1])/e];
   let st=Math.log(1+dx[0]**2+dx[1]**2+dy[0]**2+dy[1]**2),sh=clamp(st/6,0,1);
   let ox=dx[1]+.000001,oy=dy[1]+.000001,l=Math.hypot(ox,oy)||1;ox/=l;oy/=l;
   let edge=Math.abs(ox*Math.cos(.50+time*.12)+oy*Math.sin(.50+time*.12))**8,ink=.5+.5*Math.sin((q[1]-.19*q[0])*480),rel=ink*(.055+.19*sh)*edge;
   c=base[m].map((x,k)=>clamp(x*(.80+.16*(1-sh)+.20*edge)+rel*[.82,.74,.62][k]+(m===1?sh*[.055,.12,.12][k]:0),0,1))
  }
  let k=(j*w+i)*4;pixels[k]=c[0]*255;pixels[k+1]=c[1]*255;pixels[k+2]=c[2]*255;pixels[k+3]=255;
 }return pixels
}
