(function(){function makeBilliardEngine(){
 const A=[5.2,7.1,4.8,9.3,6.4,5.7,8.6,2.9],B=[5.2,7.1,4.8,2.9,8.6,5.7,6.4,9.3];
 const S={
 "mode": "crossprint",
 "nr": 45,
 "nb": 26,
 "spread": 0.28,
 "sx": 910,
 "sy": 780,
 "cx": 435,
 "cy": 445,
 "rot": 0.43,
 "lw": 1,
 "offset": true,
 "tilt": -0.145,
 "dx": 40,
 "dy": -16,
 "rim": false,
 "palette": [
  [
   239,
   228,
   203
  ],
  [
   219,
   171,
   77
  ],
  [
   62,
   86,
   162
  ]
 ],
 "bg": [
  17,
  26,
  43
 ],
 "weight": 0.43,
 "engrave": "overlap",
 "edge": 0.001,
 "limit": 7,
 "single-bounce": true,
 "stride": 3
};
 function trace(a,b,t,angle,n){
  let x=a*Math.cos(t),y=b*Math.sin(t),nx=x/(a*a),ny=y/(b*b),l=Math.hypot(nx,ny);nx/=l;ny/=l;
  let vx=-nx*Math.sin(angle)-ny*Math.cos(angle),vy=-ny*Math.sin(angle)+nx*Math.cos(angle);
  let path=[[x,y]];
  for(let k=0;k<n;k++){
   let h=-2*(x*vx/(a*a)+y*vy/(b*b))/(vx*vx/(a*a)+vy*vy/(b*b));x+=h*vx;y+=h*vy;path.push([x,y]);
   nx=x/(a*a);ny=y/(b*b);l=Math.hypot(nx,ny);nx/=l;ny/=l;
   let dot=2*(vx*nx+vy*ny);vx-=dot*nx;vy-=dot*ny;
  }
  return path;
 }
 function conic(p,q,a,b){let dx=q[0]-p[0],dy=q[1]-p[1],h=Math.hypot(dx,dy),nx=-dy/h,ny=dx/h;return a*a*nx*nx+b*b*ny*ny-(nx*p[0]+ny*p[1])**2}
 function models(seq){
  let mem=0,all=[];
  for(let i=0;i<seq.length;i++){
   let v=seq[i]||0;
   if(v<=0){mem*=.68;continue}
   mem=.68*mem+.32*v;
   let a=1,b=.55+.09*Math.sin(i*.7+mem*.23), t=-2.4+i*.63+.21*v+.17*mem,alpha=.26+.085*v+.05*mem;
   let paths=[];
   for(let j=0;j<S.nr;j++){let u=(j/(S.nr-1)-.5)*2;paths.push(trace(a,b,t+u*S.spread,alpha+u*.045,S.nb))}
   let p=paths[Math.floor(paths.length/2)];let lambda=conic(p[0],p[1],a,b);
   all.push({i,a,b,t,alpha,paths,lambda});
  }
  return all;
 }
 function rasterLine(mask,w,h,p,q,val,width=1){
  let x=Math.trunc(p[0]),y=Math.trunc(p[1]),x2=Math.trunc(q[0]),y2=Math.trunc(q[1]);
  let dx=Math.abs(x2-x),dy=-Math.abs(y2-y),sx=x<x2?1:-1,sy=y<y2?1:-1,err=dx+dy;
  for(let n=0;n<10000;n++){
   if(x>=0&&x<w&&y>=0&&y<h)mask[y*w+x]=val;
   if(width>1&&x+1>=0&&x+1<w&&y>=0&&y<h)mask[y*w+x+1]=val;
   if(x===x2&&y===y2)break;let e=2*err;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}
  }
 }
 function tex(seq,w,h){
  const sz=w*h,k=w/1200;let ps=new Uint8Array(sz),ns=new Uint8Array(sz),early=new Uint8Array(sz),late=new Uint8Array(sz),edge=new Uint8Array(sz),rays=new Uint8Array(sz),lastRay=new Uint8Array(sz),lastPhase=new Uint8Array(sz),lastBound=new Uint8Array(sz),arr=new Uint8Array(sz*3),meta=new Uint8Array(sz*4),all=models(seq),segments=0;
  for(let o=0;o<all.length;o++){
   let f=all[o],i=f.i,last=o===all.length-1,ang=S.rot+i*S.tilt,c=Math.cos(ang),d=Math.sin(ang),Xc=S.cx+i*S.dx,Yc=S.cy+i*S.dy,aa=f.a*f.a,bb=f.b*f.b,da=Math.max(.00001,aa-f.lambda),db=bb-f.lambda;
   db=Math.sign(db||1)*Math.max(.00001,Math.abs(db));
   for(let yy=0,idx=0;yy<h;yy++){
    let y=((yy+.5)/k-Yc)/S.sy;
    for(let xx=0;xx<w;xx++,idx++){
     let x=((xx+.5)/k-Xc)/S.sx,u=c*x+d*y,v=-d*x+c*y;
     let outer=u*u/aa+v*v/bb,q=u*u/da+v*v/db-1,dist=q/(Math.sqrt((2*u/da)**2+(2*v/db)**2)+.000001);
     if(Math.abs(dist)<S.edge)edge[idx]++;
     if(outer<1){
      if(last)lastBound[idx]=1;
      if(dist>0){ps[idx]++;if(i<4)early[idx]++;else late[idx]++}
      else ns[idx]++;
     }
    }
   }
   let proj=p=>[(c*p[0]-d*p[1])*S.sx*k+Xc*k,(d*p[0]+c*p[1])*S.sy*k+Yc*k];
   for(let j=0;j<f.paths.length;j++){
    let pts=f.paths[j].map(proj);
    if(j%S.stride===0)for(let n=S.start||0;n<Math.min(pts.length-1,S.limit||9);n+=S['bounce-step']||1)rasterLine(rays,w,h,pts[n],pts[n+1],255);
    if(last){let length=0;for(let n=0;n<Math.min(12,pts.length-1);n++){
      let P=pts[n],Q=pts[n+1],raw=f.paths[j],ell=Math.hypot(raw[n+1][0]-raw[n][0],raw[n+1][1]-raw[n][1]);
      for(let m=0;m<8;m++){
        let u=m/8,v=(m+1)/8,pp=[P[0]+(Q[0]-P[0])*u,P[1]+(Q[1]-P[1])*u],qq=[P[0]+(Q[0]-P[0])*v,P[1]+(Q[1]-P[1])*v];
        rasterLine(lastRay,w,h,pp,qq,255,Math.max(1,Math.floor(2*k)));
        rasterLine(lastPhase,w,h,pp,qq,Math.round((((length+ell*(u+v)/2)/12)%1)*255),Math.max(1,Math.floor(2*k)));
      }
      length+=ell;
    }}
    segments+=pts.length-1;
   }
  }
  const [C0,C1,C2]=S.palette;let covered=0, engraved=0;
  for(let i=0,j=0,mi=0;i<sz;i++,j+=3,mi+=4){
   let a=early[i],b=late[i],n=ns[i],p=ps[i],diff=b-a,col=S.bg,mask=false;
   if(a+b>0){col=C2;mask=true}
   if(a>0&&n>0){col=C0;mask=true}
   if(b>0&&n>1){col=C1;mask=true}
   if(a>=2&&b>=1&&n===1){col=C0;mask=true}
   if(n>=2&&diff===0){col=S.bg;mask=true}
   if(diff<=-2&&p>0){col=C0;mask=true}
   if(mask)covered++;
   let r=col[0],g=col[1],bl=col[2],lum=r*.299+g*.587+bl*.114,ink=lum>130?[24,45,46]:[234,223,192];
   if(rays[i]&&a>0&&b>0){let t=S.weight;r=Math.round(r*(1-t)+ink[0]*t);g=Math.round(g*(1-t)+ink[1]*t);bl=Math.round(bl*(1-t)+ink[2]*t);engraved++}
   if(mask)for(let q=0;q<edge[i];q++){r=Math.round(r*.65+ink[0]*.35);g=Math.round(g*.65+ink[1]*.35);bl=Math.round(bl*.65+ink[2]*.35)}
   arr[j]=r;arr[j+1]=g;arr[j+2]=bl;
   meta[mi]=lastRay[i]&&lastBound[i]&&mask?255:0;meta[mi+1]=lastPhase[i];meta[mi+2]=Math.min(255,p*32);meta[mi+3]=255;
  }
  return {base:arr,meta,segments,covered,engraved,lambda:all.at(-1)?.lambda??null};
 }
 function finish(base,meta,t,strength){
  let rgba=new Uint8ClampedArray(meta.length);
  for(let i=0,j=0;i<meta.length;i+=4,j+=3){
   let m=meta[i+1]/255,z=meta[i+2]/255,wave=(.5+.5*Math.sin(6.28318530718*m-2.2*t))**5,a=meta[i]>127?Math.min(.8,(.025+.42*wave)*(.7+.3*z)*strength):0;
   rgba[i]=Math.round(base[j]*(1-a)+255*a);rgba[i+1]=Math.round(base[j+1]*(1-a)+234*a);rgba[i+2]=Math.round(base[j+2]*(1-a)+176*a);rgba[i+3]=255;
  }
  return rgba;
 }
 return {A,B,models,tex,finish,S}
}

(function(){const cn=document.getElementById('preview-web-billiard-caustic'),poster=document.getElementById('cover-web-billiard-caustic');if(!cn||!poster||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const eng=makeBilliardEngine(),ctx=cn.getContext('2d'),W=cn.width,H=cn.height;let visible=false,working=false,seq=eng.A.slice(),seed=198041,frame=0;const code='const makeBilliardEngine='+makeBilliardEngine.toString()+';const eng=makeBilliardEngine();onmessage=e=>{const a=e.data,t=eng.tex(a.seq,a.w,a.h),v=eng.finish(t.base,t.meta,a.t,.65);postMessage(v,[v.buffer])}';let wk;try{wk=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})))}catch(e){}function accept(px){working=false;if(!visible)return;const v=new Uint8ClampedArray(px);ctx.putImageData(new ImageData(v,W,H),0,0);let hash=2166136261;for(let x of v)hash=Math.imul(hash^x,16777619);cn.dataset.hash=String(hash>>>0);cn.dataset.frame=String(++frame);poster.hidden=true;cn.hidden=false}if(wk)wk.onmessage=e=>accept(e.data);function run(){if(!visible||working)return;working=true;if(frame){seed=(Math.imul(seed,1664525)+1013904223)>>>0;seq=seq.slice(-7);seq.push(Math.round((2.5+7*seed/4294967296)*10)/10)}if(wk)wk.postMessage({seq,t:performance.now()*.001,w:W,h:H});else setTimeout(()=>{let t=eng.tex(seq,W,H);accept(eng.finish(t.base,t.meta,performance.now()*.001,.65))},0)}new IntersectionObserver(es=>{visible=es.some(e=>e.isIntersecting);if(visible)run()},{rootMargin:"40px"}).observe(cn.parentElement);setInterval(run,750)})();})();