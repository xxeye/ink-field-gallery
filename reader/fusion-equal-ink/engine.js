(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
async function unzip(encoded){
  const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  if(typeof require==='function'&&typeof window==='undefined')return new Uint8Array(require('node:zlib').gunzipSync(raw));
  if(!('DecompressionStream' in globalThis))throw new Error('這個瀏覽器不支援 gzip 結構資料解壓縮');
  return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
async function unpack(p,pool){
  const q=pool[p.key];if(!q)throw Error('找不到結構資料');
  const [raw,l]=await Promise.all([unzip(q.raw),unzip(p.label.raw)]);
  const [nx,ny]=p.grid,usize=nx*ny,ssize=(nx-1)*(ny+1);
  if(raw.length!==2*(usize*2+ssize)||l.length!==p.label.w*p.label.h)throw Error('結構資料長度不一致');
  let off=0;
  const unpackPlane=(w,h,scale)=>{
    const n=w*h,buf=new Uint16Array(n),arr=new Float64Array(n);
    for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
      let z=raw[off+k]+256*raw[off+n+k]+(x?buf[k-1]:0)+(y?buf[k-w]:0)-(x&&y?buf[k-w-1]:0);
      buf[k]=z&65535;arr[k]=buf[k]/scale;
    }
    off+=n*2;return arr;
  };
  const U=unpackPlane(nx,ny,q.scale[0]),S=unpackPlane(nx-1,ny+1,q.scale[1]),D=unpackPlane(nx,ny,q.scale[2]);
  return {nx,ny,U,S,D,mask:l,meta:p};
}
function sample(a,nx,ny,x,y){
  x=clamp(x,0,nx-1);y=clamp(y,0,ny-1);
  let i=Math.floor(x),j=Math.floor(y),k=Math.min(nx-1,i+1),l=Math.min(ny-1,j+1),dx=x-i,dy=y-j;
  let a0=a[j*nx+i]*(1-dx)+a[j*nx+k]*dx,a1=a[l*nx+i]*(1-dx)+a[l*nx+k]*dx;
  return a0*(1-dy)+a1*dy;
}
function grad(a,w,h,i,j,k){
  let dx=i===0?a[k+1]-a[k]:i===w-1?a[k]-a[k-1]:(a[k+1]-a[k-1])*.5;
  let dy=j===0?a[k+w]-a[k]:j===h-1?a[k]-a[k-w]:(a[k+w]-a[k-w])*.5;
  return Math.hypot(dx,dy);
}
function sign(z,delta){
  return clamp(.5+Math.sin(Math.PI*z)/(2*Math.max(1e-5,Math.PI*delta*.64)));
}
function ink(z,delta,width){
  let f=Math.abs(((z+.5)%1+1)%1-.5),aa=clamp(delta*.74,.004,.25);
  return clamp((width+aa-f)/(2*aa));
}
function gate(x,delta,t){return clamp(.5+(x-t)/(2*Math.max(.006,.66*delta)));}
function render(d,w,h,words=true){
  const {nx,ny}=d;let U=new Float64Array(w*h),S=new Float64Array(w*h),D=new Float64Array(w*h);
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
    let x=(i+.5)/w,y=(j+.5)/h;
    U[k]=sample(d.U,nx,ny,x*(nx-1),y*(ny-1));
    S[k]=sample(d.S,nx-1,ny+1,x*(nx-1)-.5,y*ny);
    D[k]=sample(d.D,nx,ny,i/(w-1)*(nx-1),j/(h-1)*(ny-1));
  }
  let out=new Uint8Array(w*h),rgba=new Uint8ClampedArray(w*h*4),L=d.meta.label;
  const ns=28,nu=18,th=1.06,lo=.135,hi=.885;
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
    let u=U[k],s=S[k],density=D[k],gu=grad(U,w,h,i,j,k),gs=grad(S,w,h,i,j,k),gd=grad(D,w,h,i,j,k);
    let a=sign(s*ns,gs*ns),b=sign(u*nu,gu*nu);
    let checker=20+226*(a*b+(1-a)*(1-b)),fine=20+226*ink(u*nu*3.65,gu*nu*3.65,.11);
    let mas=gate(density,gd,th),z=checker*(1-mas)+fine*mas;
    let ml=1-gate(u,gu,lo),mr=gate(u,gu,hi);
    let outerL=u>lo-.044?20+226*ink(u*nu*2,gu*nu*2,.115):20;
    let outerR=u<hi+.045?246-226*ink(u*nu*2,gu*nu*2,.12):246;
    z=Math.floor(clamp((z*(1-ml)+outerL*ml)*(1-mr)+outerR*mr+.5,0,255));
    if(words){
      let lx=Math.floor((i+.5)*1200/w-L.x),ly=Math.floor((j+.5)*760/h-L.y);
      if(lx>=0&&lx<L.w&&ly>=0&&ly<L.h){
        let alpha=d.mask[ly*L.w+lx];z=Math.floor((z*(255-alpha)+L.ink*alpha+127)/255);
      }
    }
    out[k]=z;rgba[k*4]=rgba[k*4+1]=rgba[k*4+2]=z;rgba[k*4+3]=255;
  }
  return {gray:out,rgba};
}
function hash(a){let h=2166136261;for(let v of a)h=Math.imul(h^v,16777619)>>>0;return h}
const api={unpack,render,hash};if(typeof module!=='undefined')module.exports=api;else root.Press=api;
})(typeof self!=='undefined'?self:globalThis);
