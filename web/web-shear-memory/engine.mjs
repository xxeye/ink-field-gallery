export const A=[4.1,5.7,6.2,8.2,3.6,7.5,9.1,5.6],B=[4.1,5.7,6.2,3.6,8.2,7.5,9.1,5.6];
const T=2*Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), fold=x=>x-Math.floor(x+.5),sm=(x,a,b)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export function coeffs(seq,alpha=1,amp=3.15){
 let out=[],m=5;
 for(let i=0;i<seq.length;i++){
  let q=seq[i],f=i===seq.length-1?alpha:1;
  let a=amp*f*(.017+.0045*q)*(i%3!==1?1:-1)*.86;
  let b=amp*f*(.012+.0038*q)*(i%4<2?1:-1)*.83;
  let p=.25*i+.073*m+.7*Math.sin(i*.8),r=-.38*i+.14*m+.6*Math.cos(i*.65);
  out.push([a,b,p,r]);m=.63*m+.37*q;
 }
 let c=out.slice(-9); if(c.length===9){c[0][0]*=1-alpha;c[0][1]*=1-alpha;}
 return c.filter(z=>z[0]!==0||z[1]!==0);
}
export function inv(x,y,c,withJac=true){
 let xx=1,xy=0,yx=0,yy=1;
 for(let i=c.length-1;i>=0;i--){
  let [a,b,p,r]=c[i];
  if(withJac){let da=a*T*Math.cos(T*y+p);xx-=da*yx;xy-=da*yy}
  x=fold(x-a*Math.sin(T*y+p));
  if(withJac){let db=b*T*Math.cos(T*x+r);yx-=db*xx;yy-=db*xy;}
  y=fold(y-b*Math.sin(T*x+r));
 }
 return [x,y,xx,xy,yx,yy];
}
export function fw(x,y,c){for(let [a,b,p,r] of c){y=fold(y+b*Math.sin(T*x+r));x=fold(x+a*Math.sin(T*y+p))}return[x,y]}
function full(x,y){return [Math.cos(T*(x+y-.03))+.42*Math.sin(T*y)+.30*Math.sin(T*(2*x-y)),y+.16*Math.cos(T*(x-y))]}
const quant=x=>Math.floor(clamp(x,0,255)+.5);
export function render(w,h,seq=A,alpha=1){
 const c=coeffs(seq,alpha),pr=coeffs(seq.slice(0,-1),alpha),base=new Uint8Array(w*h*4),mat=new Uint8Array(w*h*4);
 const sc=1.26,cx=.06,cy=-.015,rot=-.045,co=Math.cos(rot),si=Math.sin(rot);
 let area=[0,0,0,0],maxdet=0;
 for(let iy=0;iy<h;iy++){
   let y0=((iy+.5)/h-.5)*(h/w)/sc;
   for(let ix=0;ix<w;ix++){
    let x0=((ix+.5)/w-.5)/sc;
    const X=fold(x0*co-y0*si+cx),Y=fold(x0*si+y0*co+cy);
    const [x,y,xx,xy,yx,yy]=inv(X,Y,c,true),[px,py]=inv(X,Y,pr,false);
    const [f,phi]=full(x,y),[pf]=full(px,py);
    let m=sm(f,-.032,.032),old=sm(pf,-.032,.032),same=m*old,ne=m*(1-old),gone=(1-m)*old,paper=(1-m)*(1-old);
    maxdet=Math.max(maxdet,Math.abs(xx*yy-xy*yx-1));
    const g=T*(-Math.sin(T*(x+y-.03))+.60*Math.cos(T*(2*x-y)));
    const hh=T*(-Math.sin(T*(x+y-.03))+.42*Math.cos(T*y)-.30*Math.cos(T*(2*x-y)));
    const gx=g*xx+hh*yx,gy=g*xy+hh*yy,gm=Math.sqrt(gx*gx+gy*gy);
    const tr=xx*xx+xy*xy+yx*yx+yy*yy,stretch=Math.sqrt(.5*(tr+Math.sqrt(Math.max(0,tr*tr-4))));
    const st=sm(Math.log(stretch),.15,1.8),band=sm(Math.cos(T*phi*56),-.27,.4),contour=sm(Math.cos(T*f*8),.3,.75);
    const trace=sm(Math.cos(T*(phi*74+.12*Math.sin(T*f))),.4,.85);
    const ink=.10+.31*contour+.20*st+.27*trace*(.40+.6*st),z=.13+.36*band+.40*contour;
    const j=(iy*w+ix)*4;
    base[j]=quant(paper*(25+18*band)+same*(185+41*ink)+ne*(152+80*z)+gone*(57+65*z));
    base[j+1]=quant(paper*(35+21*band)+same*(201+30*ink)+ne*(65+79*z)+gone*(107+72*z));
    base[j+2]=quant(paper*(37+25*band)+same*(183+41*ink)+ne*(38+55*z)+gone*(106+65*z));base[j+3]=255;
    const l=Math.max(gm,1e-10);
    mat[j]=quant((.5+.5*gx/l)*255);mat[j+1]=quant((.5+.5*gy/l)*255);
    mat[j+2]=quant(Math.abs(m-old)*sm(gm,2,12)*255);mat[j+3]=quant(st*255);
    area[0]+=paper;area[1]+=same;area[2]+=ne;area[3]+=gone;
   }
 }
 return{base,mat,area,maxdet,w,h};
}
