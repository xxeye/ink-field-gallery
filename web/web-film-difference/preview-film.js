(function(){
// True lossless normal/oblique TE characteristic matrix; spatially local parallel film.
// 3 sampled wavelengths are mapped artistically, not calibrated RGB.
const OPT_A=[6.2,4.8,7.1,9.3,3.7,5.4,6.6,6.9],OPT_B=[6.2,4.8,7.1,3.7,6.9,9.3,5.4,6.6];
function makeCPU(){ 
 const pi=Math.PI,wave=[650,535,455],weights=[.21,.59,.20];
 const clamp=x=>Math.max(0,Math.min(1,x)); const smooth=(a,b,x)=>{let z=clamp((x-a)/(b-a));return z*z*(3-2*z)};
 function params(seq,angle){
  let last=0,phase=.2,slots=[],sin=Math.sin(angle),eta0=Math.sqrt(1-sin*sin),ns=1.48,etas=ns*Math.sqrt(1-sin*sin/(ns*ns));
  for(let k=0;k<seq.length;k++){let q=seq[k];if(q===null||q<0){slots.push(null);continue}let d=q-last;last=q;if(q===0){slots.push(null);continue}
   phase+=.28+.14*(q-5)+.065*d;let a=phase+(k%2)*.9,co=Math.cos(a),si=Math.sin(a);
   let n1=1.44+.075*Math.tanh((q-5)*.3),n2=2.05+.12*Math.tanh(d*.27);
   let cos1=Math.sqrt(1-sin*sin/(n1*n1)),cos2=Math.sqrt(1-sin*sin/(n2*n2));
   let e1=n1*cos1,e2=n2*cos2;
   slots.push({co,si,b1:.28*si,b2:.20*co,b0:.075*d,sign:k%2?-1:1,e1,e2,h1:18+q*23,h2:19+q*19,k1:2*pi*n1*cos1,k2:2*pi*n2*cos2});
  }
  return {slots,eta0,etas,cut:Math.max(0,seq.length-4)};
 }
 function read(a,b,c,d,eta0,etas){
  let ar=eta0*a-etas*d,ai=eta0*etas*b-c,dr=eta0*a+etas*d,di=eta0*etas*b+c,den=Math.max(1e-12,dr*dr+di*di);
  return [(ar*ar+ai*ai)/den,4*eta0*etas/den,(ar*dr+ai*di)/den,(ai*dr-ar*di)/den];
 }
 function render(seq,angle,w,h,finish=1,debug=0){
  let N=w*h,par=params(seq,angle),ca=Math.cos(-.38),sa=Math.sin(-.38);
  let R=new Float32Array(3*N),P=new Float32Array(3*N),T=new Float32Array(3*N),rr=new Float32Array(N),ri=new Float32Array(N),pr=new Float32Array(N),pI=new Float32Array(N),S=new Float32Array(N),PS=new Float32Array(N);
  let ds1=new Float64Array(8),ds2=new Float64Array(8);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let id=y*w+x,xx=(x+.5-w*.5)/(w*.5),yy=(y+.5-h*.5)/(w*.5),X=ca*xx+sa*yy,Y=-sa*xx+ca*yy,tot=0,part=0;
   for(let k=0;k<par.slots.length;k++){
    let z=par.slots[k];
    if(z){let u=z.co*X+z.si*Y,v=-z.si*X+z.co*Y,bb=z.b1*u+z.b2*u*u+.1*u*u*u+z.b0;
      let zz=smooth(-.15,.20,z.sign*(v-bb));let pp=zz*(.26+.74*smooth(-.75,.65,v+.4*u));
      ds1[k]=z.h1*(.13*zz+.87*pp);ds2[k]=z.h2*(.20*zz+.80*pp);
    }else ds1[k]=ds2[k]=0;
    tot+=ds1[k]+ds2[k];if(k<par.cut)part+=ds1[k]+ds2[k];
   }
   S[id]=tot;PS[id]=part;
   for(let j=0;j<3;j++){
    let a=1,b=0,c=0,d=1,aa=1,bb=0,cc=0,dd=1;
    for(let k=0;k<par.slots.length;k++){
      let q=par.slots[k];if(q){
       let ph=q.k1*ds1[k]/wave[j],co=Math.cos(ph),sn=Math.sin(ph),e=q.e1;
       let na=a*co-b*e*sn,nb=a*sn/e+b*co,nc=c*co+d*e*sn,nd=d*co-c*sn/e;a=na;b=nb;c=nc;d=nd;
       ph=q.k2*ds2[k]/wave[j];co=Math.cos(ph);sn=Math.sin(ph);e=q.e2;
       na=a*co-b*e*sn;nb=a*sn/e+b*co;nc=c*co+d*e*sn;nd=d*co-c*sn/e;a=na;b=nb;c=nc;d=nd;
      }
      if(k+1===par.cut){aa=a;bb=b;cc=c;dd=d;}
    }
    let z=read(a,b,c,d,par.eta0,par.etas),p=read(aa,bb,cc,dd,par.eta0,par.etas);
    R[3*id+j]=z[0];T[3*id+j]=z[1];P[3*id+j]=p[0];
    if(j===1){rr[id]=z[2];ri[id]=z[3];pr[id]=p[2];pI[id]=p[3];}
   }
  }
  let out=new Uint8ClampedArray(N*4);
  if(debug){for(let i=0;i<N;i++){for(let j=0;j<3;j++)out[4*i+j]=255*(debug===1?R:T)[3*i+j];out[4*i+3]=255}return out}
  let D=new Float32Array(N),sd=new Float32Array(N),V=new Float32Array(N),F1=new Float32Array(N),F2=new Float32Array(N),L=new Float32Array(N),O=new Float32Array(N);
  for(let i=0;i<N;i++){let a=3*i;let lum=R[a]*weights[0]+R[a+1]*weights[1]+R[a+2]*weights[2],old=P[a]*weights[0]+P[a+1]*weights[1]+P[a+2]*weights[2];
   D[i]=lum-old;L[i]=lum;O[i]=old;sd[i]=(R[a]-P[a])-(R[a+2]-P[a+2]);V[i]=(S[i]-PS[i])/13;
   F1[i]=Math.sin(Math.atan2(ri[i],rr[i])*12);F2[i]=Math.sin(Math.atan2(rr[i]*pI[i]-ri[i]*pr[i],rr[i]*pr[i]+ri[i]*pI[i])*10);
  }
  function grad(arr,i,x,y){let gx=x===0?arr[i+1]-arr[i]:x===w-1?arr[i]-arr[i-1]:(arr[i+1]-arr[i-1])*.5;let gy=y===0?arr[i+w]-arr[i]:y===h-1?arr[i]-arr[i-w]:(arr[i+w]-arr[i-w])*.5;return Math.max(.0001,Math.hypot(gx,gy))}
  const ed=(v,f,g)=>clamp(.5+(f-v)/Math.max(.00001,.72*g));
  const mix=(a,b,x)=>a+(b-a)*x;
  const bg=[15,21,30],dark=[24,33,45],mid=[46,79,96],ivory=[227,218,194],red=[184,78,47],ch=[32,26,35],ch2=[25,21,30],ink1=[76,65,54],ink2=[87,111,124],pb=[140,147,157],pg=[93,89,86];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let i=y*w+x,a=3*i,g=grad(D,i,x,y),gd=grad(sd,i,x,y),gl=grad(L,i,x,y),A=ed(.14,D[i],g),B=ed(.085,-D[i],g);
    let cr=ed(.168,sd[i],gd)*(1-ed(.212,sd[i],gd))*ed(.1,L[i],gl)*Math.max(.15,A+B)*.85;
    let ge=grad(V,i,x,y),p=Math.abs((V[i]+.5-Math.floor(V[i]+.5))-.5);
    let trace=clamp((.055+.52*ge-p)/Math.max(ge,.025));
    let gf=Math.max(.008,grad(F1,i,x,y)),g2=Math.max(.008,grad(F2,i,x,y));
    let fine=clamp((.085+.45*gf-Math.abs(F1[i]))/gf),fine2=clamp((.07+.45*g2-Math.abs(F2[i]))/g2)*smooth(.015,.11,Math.sqrt(Math.max(L[i]*O[i],0)));
    let z=Math.exp(-Math.pow((D[i]-.14)/.16,2)),mask=smooth(20,35,S[i]);
    for(let j=0;j<3;j++){
     let c=mix(mix(dark[j],mid[j],B),ivory[j],A);let chrom=R[a+j]-L[i];
     c+=chrom*ch[j]*(A*.65+B*.4+.12);c=mix(c,red[j],cr);c=mix(c,ink1[j],trace*A*.17+fine2*z*A*.26);c=mix(c,ink2[j],fine*B*.40+fine2*B*.12);
     if(finish){let pearl=pb[j]+clamp((R[a+j]-.025)*1.55)*pg[j];c=mix(c,pearl,(finish===1?.26:.53)*smooth(.10,.35,L[i])*A);c+=chrom*ch2[j]*B}
     out[4*i+j]=mix(bg[j],c,mask);
    }out[4*i+3]=255;
  }
  return out;
 }
 return {render,params,read};
}
if(typeof module!=='undefined')module.exports={makeCPU,OPT_A,OPT_B};

(function(){
 let cv=document.querySelector('#preview-web-film-difference'),im=document.querySelector('#cover-web-film-difference');if(!cv||!im||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let active=false,busy=false,timer=0,seed=0x7939a31,seq=OPT_A.slice(),index=0,worker;
 const ctx=cv.getContext('2d');cv.width=240;cv.height=152;
 try{const src='const makeCPU='+makeCPU.toString()+';const c=makeCPU();onmessage=e=>{const {seq,angle,id}=e.data;let a=c.render(seq,angle,240,152,1);postMessage({a,id},[a.buffer])};';worker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))}catch{return}
 function pulse(){if(!active||busy)return;busy=true;index++;if(index>1){seed=(Math.imul(1664525,seed)+1013904223)>>>0;seq=seq.slice(-7);seq.push(Math.round((2.8+7*seed/4294967296)*10)/10)}
 worker.postMessage({seq,angle:.31+.16*Math.sin(index*.41),id:index})}
 worker.onmessage=e=>{busy=false;if(!active)return;ctx.putImageData(new ImageData(new Uint8ClampedArray(e.data.a),240,152),0,0);cv.dataset.frame=String(e.data.id);cv.hidden=false;im.hidden=true};
 new IntersectionObserver(entries=>{active=entries.some(e=>e.isIntersecting);if(active){pulse();if(!timer)timer=setInterval(pulse,900)}else{clearInterval(timer);timer=0}},{rootMargin:'50px'}).observe(cv.closest('article'));
})();

})();