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

const BILLIARD_VERT="#version 300 es\nvoid main(){vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(pos*2.0-1.0,0,1);}\n";
const BILLIARD_FRAG="#version 300 es\nprecision highp float;\nprecision highp sampler2D;\nuniform sampler2D uBase,uMeta;\nuniform vec2 uSize;\nuniform float uTime,uStrength;\nout vec4 frag;\nvoid main(){\n ivec2 p=ivec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);\n vec3 b=texelFetch(uBase,p,0).rgb;\n vec4 m=texelFetch(uMeta,p,0);\n // m.r: actual latest ray segment raster within the ellipse and painted domain.\n // m.g: actual accumulated trajectory distance, modulo twelve ellipse-length units. m.b: number of positive confocal regions.\n float wave=pow(.5+.5*sin(6.28318530718*m.g-2.2*uTime),5.0);\n float a=(m.r>.5)?min(.8,(.025+.42*wave)*(.7+.3*m.b)*uStrength):0.;\n vec3 c=vec3(255.,234.,176.)/255.;\n frag=vec4(mix(b,c,a),1.);\n}\n";
(function(){
 const root=document.querySelector('[data-billiard-player]');if(!root)return;
 const stage=root.querySelector('.billiard-stage'),cn=stage.querySelector('canvas'),poster=stage.querySelector('img'),status=root.querySelector('[data-status]'),data=root.querySelector('[data-data]'),labels=[...stage.querySelectorAll('.billiard-label')],ctx=cn.getContext('2d',{alpha:false});
 const eng=makeBilliardEngine(),A=eng.A,B=eng.B,params=new URLSearchParams(location.search),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let paused=reduce||params.has('still'),mode=paused?'A':'live',flat=false,seq=A.slice(),shownSeq=seq.slice(),target=A.slice(),replay=false,index=8;
 let lastDrawBlend=-1,renderer='WebGL2',gl=null,program=null,worker=null,busy=false,queued=null,epoch=0,requestId=0,shownId=0,lastJob=null,waitingReplay=false,due=performance.now()+240,seed=0x541a37,animation=0,blendStart=0,blendDuration=135,hasImage=false;
 const small=innerWidth<620, motionW=600, stillW=small?780:1200;let W=motionW,H=Math.round(W*760/1200);cn.width=W;cn.height=H;
 const off=document.createElement('canvas'),p=document.createElement('canvas'),n=document.createElement('canvas');for(let c of [off,p,n]){c.width=W;c.height=H}
 function h32(bytes){let x=2166136261;for(let v of bytes)x=Math.imul(x^v,16777619);return x>>>0}
 function setupGL(){
  if(params.has('cpu'))return false;
  try{
   gl=off.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return false;
   const compile=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
   program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,BILLIARD_VERT));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,BILLIARD_FRAG));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.viewport(0,0,W,H);return true;
  }catch(e){console.warn('Billiard shader fallback',String(e));return false}
 }
 let glTextures=null;
 function setupWorker(){
  try{
   const src='const makeBilliardEngine='+makeBilliardEngine.toString()+';const eng=makeBilliardEngine();onmessage=e=>{const j=e.data;try{const t=eng.tex(j.seq,j.w,j.h,0),rgba=eng.finish(t.base,t.meta,j.time,j.finish);postMessage({j,base:t.base,meta:t.meta,rgba,segments:t.segments},[t.base.buffer,t.meta.buffer,rgba.buffer])}catch(err){postMessage({j,error:String(err)})}}';
   worker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
   worker.onmessage=e=>{busy=false;const {j,base,meta,rgba,segments,error}=e.data;if(!error&&j.epoch===epoch)complete(j,base,meta,rgba,segments);else if(error&&j.epoch===epoch)status.textContent='實算未完成，保留上一幅';if(queued){const q=queued;queued=null;launch(q)}};
   worker.onerror=e=>{worker=null;busy=false;if(queued){const q=queued;queued=null;launch(q)}};
  }catch(e){worker=null}
 }
 function complete(j,base,meta,rgba,segments){
  root.dataset.segments=String(segments);
  if(renderer==='WebGL2'&&gl){
   try{
    if(!glTextures)glTextures=[gl.createTexture(),gl.createTexture()];
    if(off.width!==j.w||off.height!==j.h){off.width=j.w;off.height=j.h}
    gl.useProgram(program);gl.viewport(0,0,j.w,j.h);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    for(let i=0;i<2;i++){
     gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,glTextures[i]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,i?gl.RGBA8:gl.RGB8,j.w,j.h,0,i?gl.RGBA:gl.RGB,gl.UNSIGNED_BYTE,i?meta:base);
    }
    const loc=x=>gl.getUniformLocation(program,x);gl.uniform1i(loc('uBase'),0);gl.uniform1i(loc('uMeta'),1);gl.uniform2f(loc('uSize'),j.w,j.h);gl.uniform1f(loc('uTime'),j.time);gl.uniform1f(loc('uStrength'),j.finish);gl.drawArrays(gl.TRIANGLES,0,3);if(gl.getError())throw new Error('draw');accept(j,off,null);return;
   }catch(e){console.warn('GL texture fallback',String(e));renderer='Canvas／CPU 真反射'}
  }
  accept(j,null,new ImageData(new Uint8ClampedArray(rgba),j.w,j.h));
 }
 if(!setupGL())renderer='Canvas／CPU 真反射';
 setupWorker();
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.round((2.5+7.0*(seed/4294967296))*10)/10}
 const sum=s=>s.reduce((k,v)=>k+(v||0),0);
 function update(){
   root.dataset.mode=mode;root.dataset.paused=String(paused);root.dataset.inputIndex=String(index);root.dataset.seq=JSON.stringify(seq);root.dataset.renderer=renderer;root.dataset.flat=String(flat);
   status.textContent=renderer+' · '+(mode==='live'?'8筆連續滑窗，240 ms輸入目標':mode+' 固定'+(replay?'逐筆重播':(!small&&W===stillW?' · 1200px 定格':'')))+' · '+(paused?'已暫停':'運行中')+(flat?' · 無光':' · 最近有效光束局部光')+(renderer.startsWith('Canvas')?' · 畫面按實算完成更新':'');
   data.textContent='畫面：'+(shownSeq.length?shownSeq.map(x=>x==null?'—':x.toFixed(1)).join(' · '):'尚未注入光束')+' ｜總量 '+sum(shownSeq).toFixed(1)+' ｜末有效 λ '+(eng.models(shownSeq).at(-1)?.lambda?.toFixed(3)??'—')+(mode==='live'&&JSON.stringify(seq)!==JSON.stringify(shownSeq)?' ｜最新輸入 '+(seq.at(-1)??0).toFixed(1):'');
   const bp=root.querySelector('[data-action="pause"]');bp.textContent=paused?'繼續':'暫停';bp.setAttribute('aria-pressed',String(paused));
   const fb=root.querySelector('[data-action="flat"]');fb.textContent=flat?'開啟局部光':'平光';fb.setAttribute('aria-pressed',String(flat));
 }
 function launch(j){
  busy=true;
  if(worker)worker.postMessage(j);
  else setTimeout(()=>{try{const t=eng.tex(j.seq,j.w,j.h,0),px=eng.finish(t.base,t.meta,j.time,j.finish);busy=false;if(j.epoch===epoch)complete(j,t.base,t.meta,px,t.segments)}catch(e){busy=false;status.textContent='實算未完成，保留上一幅'}if(queued){const q=queued;queued=null;launch(q)}},0);
 }
 function request(s,instant=false,time=.85){
  const rw=paused&&mode!=='live'&&!replay?stillW:motionW;const j={id:++requestId,epoch,seq:s.slice(),w:rw,h:Math.round(rw*760/1200),finish:flat?0:.65,time,instant};if(busy)queued=j;else launch(j);
 }
 function luma(r,g,b){function c(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}return .2126*c(r)+.7152*c(g)+.0722*c(b)}
 const choices=[[.32,.40],[.40,.40],[.24,.35],[.38,.30],[.47,.44],[.08,.09],[.69,.10],[.08,.74],[.68,.75],[.08,.38],[.64,.40],[.45,.10],[.45,.73]];
 function setType(px,s){
  const lm=eng.models(s).at(-1)?.lambda,nums=[sum(s).toFixed(1),lm==null?'—':lm.toFixed(3)],caps=['SUM / SIM',s.length&&s.at(-1)>0?'λ / LAST RAY':'λ / LAST VALID'];
  let used=[],results=[],cand=[[20,26,39],[244,235,211]],cl=cand.map(x=>luma(...x)),boxContext=n.getContext('2d');
  for(let i=0;i<2;i++){
   let el=labels[i];el.querySelector('strong').textContent=nums[i];el.querySelector('small').textContent=caps[i];
   let font=(i?42:82)*W/1200,lab=Math.max(19*W/1200,9*W/stage.clientWidth);
   boxContext.font='bold '+font+'px Arial, sans-serif';let numW=boxContext.measureText(nums[i]).width;boxContext.font=lab+'px Arial, sans-serif';
   let bw=Math.ceil(Math.max(numW,boxContext.measureText(caps[i]).width)+14*W/1200),bh=Math.ceil(font*1.13+lab*1.35+6*W/1200);
   let order=i?[5,6,8,7,11,12,4,2,1,0,3,9,10]:[0,1,2,3,4,5,6,7,8,9,10,11,12],best=null;
   function tryAt(x,y){
    let r=x+bw,b=y+bh;if(x<0||y<0||r>=W||b>=H||used.some(z=>!(r+.01*W<z.x||x>z.r+.01*W||b+.01*H<z.y||y>z.b+.01*H)))return;
    let hits=[0,0],cnt=0;for(let yy=y;yy<b;yy+=2)for(let xx=x;xx<r;xx+=2){let j=(yy*W+xx)*4,L=luma(px[j],px[j+1],px[j+2]);cnt++;for(let c=0;c<2;c++)if((Math.max(L,cl[c])+.05)/(Math.min(L,cl[c])+.05)>=4.5)hits[c]++}
    let color=hits[0]>=hits[1]?0:1,score=hits[color]/cnt;if(!best||score>best.score)best={x,y,r,b,color,score,backup:false};
   }
   for(let k of order){let [X,Y]=choices[k];tryAt(Math.round(X*W),Math.round(Y*H));if(best&&best.score>=.975)break;}
   if(!best||best.score<.94){outer:for(let y=Math.round(.05*H);y<H-bh-2;y+=Math.max(3,Math.round(.035*H)))for(let x=Math.round(.05*W);x<W-bw-2;x+=Math.max(3,Math.round(.035*W))){tryAt(x,y);if(best&&best.score>=.98)break outer}}
   if(!best||best.score<.94){el.hidden=true;results.push({score:best?.score??0,hidden:true});continue}
   used.push(best);results.push(best);el.style.left=(best.x/W*100)+'%';el.style.top=(best.y/H*100)+'%';el.style.color='rgb('+cand[best.color].join(',')+')';el.hidden=false;
  }
  root.dataset.labels=JSON.stringify(results.map(x=>({score:x.score,hidden:!!x.hidden,x:x.x,y:x.y})));
 }
 function accept(j,src,idata){
   if(j.epoch!==epoch||j.id<=shownId)return;const now=performance.now();let old=null,changed=j.w!==W||j.h!==H;
   if(changed){if(hasImage){old=document.createElement('canvas');old.width=W;old.height=H;old.getContext('2d').drawImage(cn,0,0)}W=j.w;H=j.h;for(let c of [cn,p,n]){c.width=W;c.height=H}}
   const nc=n.getContext('2d'),pc=p.getContext('2d');
   if(old)pc.drawImage(old,0,0,W,H);else if(hasImage&&!changed)pc.drawImage(cn,0,0);else if(src)pc.drawImage(src,0,0);else pc.putImageData(idata,0,0);
   if(src)nc.drawImage(src,0,0);else nc.putImageData(idata,0,0);
   let px=nc.getImageData(0,0,W,H).data;shownId=j.id;lastJob=j;shownSeq=j.seq.slice();hasImage=true;poster.hidden=true;cn.hidden=false;
   blendStart=j.instant||reduce?now-blendDuration:now;lastDrawBlend=-1;
   if(j.instant||reduce)ctx.drawImage(n,0,0);
   root.dataset.frameSeq=JSON.stringify(shownSeq);root.dataset.frameHash=String(h32(px));root.dataset.frameId=String(shownId);root.dataset.frameTime=String(j.time);root.dataset.frameW=String(W);root.dataset.frameH=String(H);
   setType(px,shownSeq);
   if(replay&&mode!=='live'){waitingReplay=false;due=now+220;if(shownSeq.length===8){paused=true;replay=false;if(W!==stillW)request(shownSeq,true,.85)}}
   update();
 }
 function tick(t){
  animation=requestAnimationFrame(tick);
  if(!paused){
   if(mode==='live'){
    let changed=false,steps=0;
    while(t>=due&&steps<30){seq=seq.slice(-7);seq.push(rand());index++;due+=240;changed=true;steps++}
    if(changed){update();request(seq,false,t*.001)}
   }else if(replay&&!waitingReplay&&t>=due&&seq.length<8){seq=target.slice(0,seq.length+1);index=seq.length;waitingReplay=true;update();request(seq,true,.85)}
  }
  if(hasImage){
   const s=reduce?1:Math.max(0,Math.min(1,(t-blendStart)/blendDuration));if(s!==lastDrawBlend){ctx.globalAlpha=1;ctx.drawImage(p,0,0);ctx.globalAlpha=s;ctx.drawImage(n,0,0);ctx.globalAlpha=1;lastDrawBlend=s;}
  }
 }
 function reset(){epoch++;queued=null;waitingReplay=false}
 function choose(m,play){reset();mode=m;target=(m==='B'?B:A).slice();seq=play?[]:target.slice();index=seq.length;replay=play;paused=!play;waitingReplay=play;due=performance.now()+220;update();request(seq,true,.85)}
 function act(id){
  if(id==='A'||id==='B')choose(id,false);
  else if(id==='playA'||id==='playB')choose(id.at(-1),true);
  else if(id==='live'){reset();mode='live';seq=A.slice();index=8;replay=false;paused=false;due=performance.now()+240;update();request(seq,true,.85)}
  else if(id==='pause'){
   if(paused){paused=false;if(mode!=='live'&&!replay){mode='live';seq=shownSeq.slice();index=seq.length}due=performance.now()+220}
   else{reset();paused=true;seq=shownSeq.slice();index=mode==='live'?index:seq.length;waitingReplay=false}
   update();
  }else if(id==='flat'){reset();flat=!flat;seq=shownSeq.slice();waitingReplay=replay;update();request(seq,true,flat?.85:lastJob?.time??.85)}
 }
 root.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action)));
 stage.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();act('pause')}});
 off.addEventListener('webglcontextlost',e=>{e.preventDefault();if(renderer==='WebGL2'){renderer='Canvas／CPU 真反射';request(seq,true,.85)}})
 update();request(seq,true,.85);animation=requestAnimationFrame(tick);
})();
})();