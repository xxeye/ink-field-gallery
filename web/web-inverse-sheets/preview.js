(function(){function makeInverseEngine(){
 const A=[2.8,5.1,4.7,9.6,8.3,3.9,6.4,9.2],B=[2.8,5.1,4.7,3.9,9.2,6.4,8.3,9.6];
 const hyp=(x,y)=>Math.sqrt(x*x+y*y); const pal=[[236,230,211],[202,197,169],[90,113,103],[35,70,74],[17,31,37],[163,55,35]],clamp=x=>Math.max(0,Math.min(1,x));
 function maps(seq){let prev=5,arr=[];[4.1,5.3,7.2,...seq].forEach((val,j)=>{let v=val==null?0:Math.max(0,val);arr.push([.17*Math.sin(.71*v+.41*j),.12*Math.cos(.45*v-.67*j),-.56+.25*Math.sin(.41*v+.57*prev),.51*Math.sin(.84*v+.19*j)+.09*Math.cos(.24*prev)]);prev=.68*prev+.32*v});return arr}
 function calc(x,y,m,take,out){
  const n=m.length,start=Math.max(0,n-take);let qr=x,qi=y,dr=1,di=0,pr=x,pi=y,pdr=1,pdi=0,r0=hyp(x,y),on=1;
  for(let j=start;j<n;j++){const [a,b,c,d]=m[j];if(on){let u=qr-a,v=qi-b;let rr=2*(dr*u-di*v),ri=2*(dr*v+di*u);qr=u*u-v*v+c;qi=2*u*v+d;dr=rr;di=ri;if(qr*qr+qi*qi>16)on=0;}
   if(j===Math.max(start,n-3))r0=hyp(qr,qi);
   if(j===Math.max(start,n-2)){pr=qr;pi=qi;pdr=dr;pdi=di}
  }
  out[0]=qr;out[1]=qi;out[2]=dr;out[3]=di;out[4]=pr;out[5]=pi;out[6]=pdr;out[7]=pdi;out[8]=r0;out[9]=on;return out;
 }
 function render(seq,t,w,h,finish=1,variant=0,debug=0){
  let cx=-.51,cy=.06,span=.55,angle=.86,shear=.10,slot=.46,slot2=.34,skew=.68,ctxalpha=.26,oldalpha=.54,spacing=.115,gridalpha=.55,contouralpha=.52,context=5;
  if(variant===1){cx=-.47;cy=.09;span=.45;angle=1.05;shear=.10;slot=.39;slot2=.49;skew=.72;ctxalpha=.37;oldalpha=.70}
  if(variant===2){cx=-.54;cy=.10;span=.61;angle=-.42;shear=.03;slot=.41;slot2=.42;context=4;ctxalpha=.20;oldalpha=.70;gridalpha=.65;contouralpha=.30}
  if(variant===3){cx=-.52;cy=.10;span=.58;angle=.51;shear=.035;slot=.42;slot2=.39;context=5;ctxalpha=.21;gridalpha=.65;contouralpha=.37}
  const cr=Math.cos(angle),si=Math.sin(angle),k=span/w,dxr=k*cr,dxi=k*si,dyr=k*(shear*cr-si),dyi=k*(shear*si+cr);
  const map=maps(seq),prior=maps(seq.slice(0,-1)),f=new Float64Array(10),p=new Float64Array(10),o=new Float64Array(10),rgba=new Uint8ClampedArray(w*h*4);
  function line(v,g,step,width){return clamp(1-Math.abs(v-step*Math.floor(v/step+.5))/Math.max(g*width,1e-7))}
  function grid(qr,qi,dr,di,step){
    let ar=dr*dxr-di*dxi,ai=dr*dxi+di*dxr,br=dr*dyr-di*dyi,bi=dr*dyi+di*dyr;
    let a=line(qr,hyp(ar,br),step,.72),b=line(qi,hyp(ai,bi),step,.72);return 1-(1-a)*(1-b);
  }
  function rad(qr,qi,dr,di){
   let r=hyp(qr,qi),ur=qr/Math.max(r,1e-9),ui=qi/Math.max(r,1e-9);
   let ar=dr*dxr-di*dxi,ai=dr*dxi+di*dxr,br=dr*dyr-di*dyi,bi=dr*dyi+di*dyr;
   let g=hyp(ur*ar+ui*ai,ur*br+ui*bi),e=Math.min(Math.abs(r-.52),Math.abs(r-.82),Math.abs(r-1.05),Math.abs(r-1.31),Math.abs(r-1.62),Math.abs(r-2.1),Math.abs(r-2.7));return clamp(1-e/Math.max(g*.68,1e-7));
  }
  let r,g,b;function mix(c,t){r+=(c[0]-r)*t;g+=(c[1]-g)*t;b+=(c[2]-b)*t}
  for(let yy=0,i=0;yy<h;yy++){let Y=(h*.5-yy-.5)*k;
   for(let xx=0;xx<w;xx++,i+=4){let X=(xx+.5-w*.5)*k,zx=cx+(X+shear*Y)*cr-Y*si,zy=cy+(X+shear*Y)*si+Y*cr;
    calc(zx,zy,map,6,f);calc(zx,zy,prior,6,p);calc(zx,zy,map,context,o);
    let cur=!!(f[9]&&hyp(f[0],f[1])<1.34),pre=!!(p[9]&&hyp(p[0],p[1])<1.34),older=!!(o[9]&&hyp(o[0],o[1])<1.45),gone=pre&&!cur,born=cur&&!pre,outer=f[8]<1.62;
    let support=(gone||born)&&f[9];if(debug===1){rgba[i]=rgba[i+1]=rgba[i+2]=support?255:0;rgba[i+3]=255;continue}
    if(debug===2){rgba[i]=cur?255:0;rgba[i+1]=pre?255:0;rgba[i+2]=older?255:0;rgba[i+3]=255;continue}
    let a=f[0]+skew*f[1],bb=f[1]-skew*f[0],m1=cur&&Math.abs(a+.2)<slot,m2=cur&&Math.abs(bb+.25)<slot2;
    r=pal[0][0];g=pal[0][1];b=pal[0][2];
    if(outer)mix(pal[1],.97);if(older&&!outer)mix(pal[2],oldalpha);if(pre&&!cur)mix(pal[2],.92);
    if(cur)mix(pal[4],.98);if(m1)mix(pal[3],.98);if(m1&&m2)mix(pal[0],.99);if(m2&&!m1)mix(pal[5],.97);
    if(gone&&older&&!m2)mix(pal[5],.86);
    let og=older&&!cur?grid(o[0],o[1],o[2],o[3],.16):0;mix(pal[3],og*ctxalpha);
    let gr=f[9]&&hyp(f[0],f[1])<1.7?grid(f[0],f[1],f[2],f[3],spacing):0;mix(pal[0],gr*gridalpha);
    mix(pal[1],rad(f[0],f[1],f[2],f[3])*contouralpha);mix(pal[1],rad(f[4],f[5],f[6],f[7])*contouralpha);
    if(support&&finish){let pulse=.5+.5*Math.cos(4*Math.atan2(f[1],f[0])-t*2.1),eff=(.2+.8*gr)*(.25+.75*pulse);mix(finish===1?[251,234,189]:[255,238,163],eff*(finish===1?.42:.82))}
    rgba[i]=r;rgba[i+1]=g;rgba[i+2]=b;rgba[i+3]=255;
   }
  }
  return rgba;
 }
 return {A,B,maps,calc,render};
}
if(typeof module!=='undefined')module.exports={makeInverseEngine};

(function(){const cn=document.getElementById('preview-web-inverse-sheets'),poster=document.getElementById('cover-web-inverse-sheets');if(!cn||!poster||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const eng=makeInverseEngine(),ctx=cn.getContext('2d'),W=cn.width,H=cn.height;let visible=false,working=false,seq=eng.A.slice(),seed=198041,frame=0;const code='const makeInverseEngine='+makeInverseEngine.toString()+';const eng=makeInverseEngine();onmessage=e=>{const a=e.data;const rgba=eng.render(a.seq,a.t,a.w,a.h,1,0,0);postMessage(rgba,[rgba.buffer])}';let wk;try{wk=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})))}catch(e){}function accept(px){working=false;if(!visible)return;const v=new Uint8ClampedArray(px);ctx.putImageData(new ImageData(v,W,H),0,0);let hash=2166136261;for(let x of v)hash=Math.imul(hash^x,16777619);cn.dataset.hash=String(hash>>>0);cn.dataset.frame=String(++frame);poster.hidden=true;cn.hidden=false}if(wk)wk.onmessage=e=>accept(e.data);function run(){if(!visible||working)return;working=true;if(frame){seed=(Math.imul(seed,1664525)+1013904223)>>>0;seq=seq.slice(-7);seq.push(Math.round((2.5+7*seed/4294967296)*10)/10)}if(wk)wk.postMessage({seq,t:performance.now()*.001,w:W,h:H});else setTimeout(()=>accept(eng.render(seq,performance.now()*.001,W,H,1,0,0)),0)}new IntersectionObserver(es=>{visible=es.some(e=>e.isIntersecting);if(visible)run()},{rootMargin:"40px"}).observe(cn.parentElement);setInterval(run,900)})();})();