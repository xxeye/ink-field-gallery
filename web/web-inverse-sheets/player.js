const INV_VERT="#version 300 es\nprecision highp float;\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}\n";const INV_FRAG="#version 300 es\nprecision highp float;\nprecision highp int;\nuniform vec2 uSize;\nuniform float uData[8];\nuniform int uCount;\nuniform float uTime;\nuniform int uFinish;\nuniform int uVariant;\nuniform int uDebug;\nout vec4 frag;\nconst vec3 p0=vec3(236.,230.,211.),p1=vec3(202.,197.,169.),p2=vec3(90.,113.,103.),p3=vec3(35.,70.,74.),p4=vec3(17.,31.,37.),p5=vec3(163.,55.,35.);\nvec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}\nstruct Pull {vec2 q;vec2 d;vec2 q1;vec2 d1;float r0;bool inside;};\nPull calc(vec2 z,int count,int take){\n vec2 q=z,d=vec2(1.,0.),q1=q,d1=d;float prev=5.,r0=length(z);bool on=true;int n=count+3,start=max(0,n-take);\n for(int j=0;j<11;j++){\n  if(j>=n)break;\n  float v=j==0?4.1:j==1?5.3:j==2?7.2:max(0.,uData[j-3]);\n  float J=float(j);\n  vec2 a=vec2(.17*sin(.71*v+.41*J),.12*cos(.45*v-.67*J));\n  vec2 c=vec2(-.56+.25*sin(.41*v+.57*prev),.51*sin(.84*v+.19*J)+.09*cos(.24*prev));\n  prev=.68*prev+.32*v;\n  if(j<start)continue;\n  if(on){vec2 w=q-a;d=mul(d,2.*w);q=mul(w,w)+c;if(length(q)>4.)on=false;}\n  if(j==max(start,n-3))r0=length(q);\n  if(j==max(start,n-2)){q1=q;d1=d;}\n }\n return Pull(q,d,q1,d1,r0,on);\n}\nfloat gline(float v,float g,float step,float width){return clamp(1.-abs(v-step*floor(v/step+.5))/max(g*width,1e-7),0.,1.);}\nvec2 gradv(vec2 d,vec2 dx,vec2 dy){vec2 a=mul(d,dx),b=mul(d,dy);return vec2(length(vec2(a.x,b.x)),length(vec2(a.y,b.y)));}\nfloat grid(vec2 q,vec2 d,vec2 dx,vec2 dy,float step){vec2 g=gradv(d,dx,dy);float a=gline(q.x,g.x,step,.72),b=gline(q.y,g.y,step,.72);return 1.-(1.-a)*(1.-b);}\nfloat radline(vec2 q,vec2 d,vec2 dx,vec2 dy){\n float r=length(q);vec2 u=q/max(r,1e-9);float g=length(vec2(dot(u,mul(d,dx)),dot(u,mul(d,dy))));float e=9e3;\n e=min(e,abs(r-.52));e=min(e,abs(r-.82));e=min(e,abs(r-1.05));e=min(e,abs(r-1.31));e=min(e,abs(r-1.62));e=min(e,abs(r-2.1));e=min(e,abs(r-2.7));\n return clamp(1.-e/max(g*.68,1e-7),0.,1.);\n}\nvoid main(){\n vec2 center=vec2(-.51,.06);float span=.55,angle=.86,shear=.10,slot=.46,slot2=.34,skew=.68,ctxalpha=.26,oldalpha=.54,spacing=.115,gridalpha=.55,contouralpha=.52;int context=5;\n if(uVariant==1){center=vec2(-.47,.09);span=.45;angle=1.05;shear=.10;slot=.39;slot2=.49;skew=.72;ctxalpha=.37;oldalpha=.70;}\n if(uVariant==2){center=vec2(-.54,.10);span=.61;angle=-.42;shear=.03;slot=.41;slot2=.42;context=4;ctxalpha=.20;oldalpha=.70;gridalpha=.65;contouralpha=.30;}\n if(uVariant==3){center=vec2(-.52,.10);span=.58;angle=.51;shear=.035;slot=.42;slot2=.39;context=5;ctxalpha=.21;gridalpha=.65;contouralpha=.37;}\n vec2 rot=vec2(cos(angle),sin(angle));\n float X=(gl_FragCoord.x/uSize.x-.5)*span,Y=(gl_FragCoord.y-uSize.y*.5)*span/uSize.x;\n vec2 z=center+mul(vec2(X+shear*Y,Y),rot);\n vec2 dx=mul(vec2(span/uSize.x,0.),rot),dy=mul(vec2(shear,1.)*span/uSize.x,rot);\n Pull f=calc(z,uCount,6),prev=calc(z,max(0,uCount-1),6),old=calc(z,uCount,context);\n bool inside=f.inside&&length(f.q)<1.34,prior=prev.inside&&length(prev.q)<1.34,older=old.inside&&length(old.q)<1.45;\n bool gone=prior&&!inside,born=inside&&!prior,outer=f.r0<1.62;\n float a=f.q.x+skew*f.q.y,b=f.q.y-skew*f.q.x;\n bool m1=inside&&abs(a+.2)<slot,m2=inside&&abs(b+.25)<slot2;\n vec3 rgb=p0;\n if(outer)rgb=mix(rgb,p1,.97);if(older&&!outer)rgb=mix(rgb,p2,oldalpha);if(prior&&!inside)rgb=mix(rgb,p2,.92);\n if(inside)rgb=mix(rgb,p4,.98);if(m1)rgb=mix(rgb,p3,.98);if(m1&&m2)rgb=mix(rgb,p0,.99);if(m2&&!m1)rgb=mix(rgb,p5,.97);\n if(gone&&older&&!m2)rgb=mix(rgb,p5,.86);\n float ogrid=older&&!inside?grid(old.q,old.d,dx,dy,.16):0.;rgb=mix(rgb,p3,ogrid*ctxalpha);\n float gr=f.inside&&length(f.q)<1.7?grid(f.q,f.d,dx,dy,spacing):0.;rgb=mix(rgb,p0,gr*gridalpha);\n float ca=radline(f.q,f.d,dx,dy),cb=radline(f.q1,f.d1,dx,dy);\n rgb=mix(rgb,p1,ca*contouralpha);rgb=mix(rgb,p1,cb*contouralpha);\n // Only actual changed membership can light. Phase comes from P(z), and\n // the contours are inverse images of the actual target-plane grid.\n float support=float((gone||born)&&f.inside);\n float pulse=.5+.5*cos(4.*atan(f.q.y,f.q.x)-uTime*2.1);\n float eff=support*(.20+.80*gr)*(.25+.75*pulse);\n if(uFinish==1)rgb=mix(rgb,vec3(251.,234.,189.),eff*.42);\n if(uFinish==2)rgb=mix(rgb,vec3(255.,238.,163.),eff*.82);\n if(uDebug==1){frag=vec4(vec3(support),1.);return;}\n if(uDebug==2){frag=vec4(float(inside),float(prior),float(older),1.);return;}\n frag=vec4(clamp(rgb/255.,0.,1.),1.);\n}\n";
function makeInverseEngine(){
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

(function(){
 const root=document.querySelector('[data-inverse-player]');if(!root)return;
 const stage=root.querySelector('.inverse-stage'),cn=stage.querySelector('canvas'),poster=stage.querySelector('img'),status=root.querySelector('[data-status]'),data=root.querySelector('[data-data]'),labels=[...stage.querySelectorAll('.inverse-label')],ctx=cn.getContext('2d',{alpha:false});
 const eng=makeInverseEngine(),A=eng.A,B=eng.B,params=new URLSearchParams(location.search),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let paused=reduce||params.has('still'),mode=paused?'A':'live',flat=false,seq=A.slice(),shownSeq=seq.slice(),target=A.slice(),replay=false,index=8;
 let lastDrawBlend=-1,renderer='WebGL2',gl=null,program=null,worker=null,busy=false,queued=null,epoch=0,requestId=0,shownId=0,lastJob=null,waitingReplay=false,due=performance.now()+200,seed=0x541a37,animation=0,blendStart=0,blendDuration=135,hasImage=false;
 const W=innerWidth<620?390:600,H=Math.round(W*760/1200);cn.width=W;cn.height=H;
 const off=document.createElement('canvas'),p=document.createElement('canvas'),n=document.createElement('canvas');for(let c of [off,p,n]){c.width=W;c.height=H}
 function h32(bytes){let x=2166136261;for(let v of bytes)x=Math.imul(x^v,16777619);return x>>>0}
 function setupGL(){
  if(params.has('cpu'))return false;
  try{
   gl=off.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return false;
   const compile=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
   program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,INV_VERT));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,INV_FRAG));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.viewport(0,0,W,H);return true;
  }catch(e){console.warn('Inverse shader fallback',String(e));return false}
 }
 function setupCPU(){
  renderer='Canvas／CPU 真逆像';
  try{
   const src='const makeInverseEngine='+makeInverseEngine.toString()+';const eng=makeInverseEngine();onmessage=e=>{const j=e.data;try{const rgba=eng.render(j.seq,j.time,j.w,j.h,j.finish,0,0);postMessage({j,rgba},[rgba.buffer])}catch(err){postMessage({j,error:String(err)})}}';
   worker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));worker.onmessage=e=>{busy=false;const {j,rgba,error}=e.data;if(!error&&j.epoch===epoch)accept(j,null,new ImageData(new Uint8ClampedArray(rgba),j.w,j.h));else if(error&&j.epoch===epoch)status.textContent='實算未完成，保留上一幅';if(queued){const q=queued;queued=null;launch(q)}};
   worker.onerror=e=>{worker=null;busy=false;if(queued){const q=queued;queued=null;launch(q)}};
  }catch(e){worker=null}
 }
 if(!setupGL())setupCPU();
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.round((2.5+7.0*(seed/4294967296))*10)/10}
 const sum=s=>s.reduce((k,v)=>k+(v||0),0);
 function update(){
   root.dataset.mode=mode;root.dataset.paused=String(paused);root.dataset.inputIndex=String(index);root.dataset.seq=JSON.stringify(seq);root.dataset.renderer=renderer;root.dataset.flat=String(flat);
   status.textContent=renderer+' · '+(mode==='live'?'8筆連續滑窗，200 ms輸入目標':mode+' 固定'+(replay?'逐筆重播':''))+' · '+(paused?'已暫停':'運行中')+(flat?' · 無光':' · 新逆像局部光')+(renderer.startsWith('Canvas')?' · 畫面按實算完成更新':'');
   data.textContent='畫面：'+(shownSeq.length?shownSeq.map(x=>x==null?'—':x.toFixed(1)).join(' · '):'初始三映射')+' ｜總量 '+sum(shownSeq).toFixed(1)+(mode==='live'&&JSON.stringify(seq)!==JSON.stringify(shownSeq)?' ｜最新輸入 '+(seq.at(-1)??0).toFixed(1):'');
   const bp=root.querySelector('[data-action="pause"]');bp.textContent=paused?'繼續':'暫停';bp.setAttribute('aria-pressed',String(paused));
   const fb=root.querySelector('[data-action="flat"]');fb.textContent=flat?'開啟局部光':'平光';fb.setAttribute('aria-pressed',String(flat));
 }
 function launch(j){
   busy=true;
   if(worker)worker.postMessage(j);
   else setTimeout(()=>{try{const px=eng.render(j.seq,j.time,j.w,j.h,j.finish,0,0);busy=false;if(j.epoch===epoch)accept(j,null,new ImageData(px,j.w,j.h))}catch(e){busy=false;status.textContent='實算未完成，保留上一幅'}if(queued){const q=queued;queued=null;launch(q)}},0);
 }
 function request(s,instant=false,time=.85){
   const j={id:++requestId,epoch,seq:s.slice(),w:W,h:H,finish:flat?0:1,time,instant};
   if(renderer==='WebGL2'){
    try{
     gl.useProgram(program);const loc=x=>gl.getUniformLocation(program,x);let vals=new Float32Array(8).fill(-1);s.forEach((v,i)=>vals[i]=v==null?-1:v);
     gl.uniform2f(loc('uSize'),W,H);gl.uniform1fv(loc('uData[0]'),vals);gl.uniform1i(loc('uCount'),s.length);gl.uniform1f(loc('uTime'),time);gl.uniform1i(loc('uFinish'),j.finish);gl.uniform1i(loc('uVariant'),0);gl.uniform1i(loc('uDebug'),0);gl.drawArrays(gl.TRIANGLES,0,3);if(gl.getError())throw new Error('draw');accept(j,off,null);
    }catch(e){console.warn(e);setupCPU();launch(j)}
   }else if(busy){queued=j}else launch(j);
 }
 function luma(r,g,b){function c(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}return .2126*c(r)+.7152*c(g)+.0722*c(b)}
 const choices=[[.925,.085,'r'],[.925,.77,'r'],[.075,.085,'l'],[.075,.77,'l'],[.66,.09,'r'],[.33,.09,'l'],[.66,.75,'r'],[.33,.75,'l'],[.90,.40,'r'],[.10,.42,'l'],[.20,.70,'l'],[.27,.68,'l'],[.37,.70,'l'],[.45,.72,'l']];
 function setType(px,s){
   const nums=[sum(s).toFixed(1),s.length&&s.at(-1)!=null?s.at(-1).toFixed(1):'—'],caps=['合成總量',s.length&&s.at(-1)!=null?'末筆':'末筆未記錄'];let used=[],results=[];
   const cand=[[22,32,34],[244,238,217]],cl=cand.map(x=>luma(...x));let boxContext=n.getContext('2d');
   for(let i=0;i<2;i++){
     let el=labels[i];el.querySelector('strong').textContent=nums[i];el.querySelector('small').textContent=caps[i];
     let font=(i?22:30)*W/600,lab=Math.max(10,11*W/600);
     boxContext.font='bold '+font+'px system-ui,sans-serif';let bw=Math.ceil(Math.max(boxContext.measureText(nums[i]).width,caps[i].length*lab)+8*W/600),bh=Math.ceil(font*1.32+lab*1.4+6*W/600);
     let order=i?[10,11,12,13,3,1,7,6,9,8,2,0,5,4]:[0,2,4,5,1,3,6,7,8,9],best=null;
     for(let k of order){let [X,Y,side]=choices[k],x=Math.round(X*W)-(side==='r'?bw:0),y=Math.round(Y*H),r=x+bw,b=y+bh;
      if(x<0||y<0||r>=W||b>=H||used.some(z=>!(r+.025*W<z.x||x>z.r+.025*W||b+.025*H<z.y||y>z.b+.025*H)))continue;
      let hits=[0,0],cnt=0;for(let yy=y;yy<b;yy+=2)for(let xx=x;xx<r;xx+=2){let j=(yy*W+xx)*4,L=luma(px[j],px[j+1],px[j+2]);cnt++;for(let c=0;c<2;c++)if((Math.max(L,cl[c])+.05)/(Math.min(L,cl[c])+.05)>=4.5)hits[c]++}
      let color=hits[0]>=hits[1]?0:1,score=hits[color]/cnt;
      if(score>=.94){best={x,y,r,b,side,color,score,backup:false};break}
     }
     if(!best){const [X,Y,side]=choices[i?3:0],x=Math.round(X*W)-(side==='r'?bw:0),y=Math.round(Y*H);best={x,y,r:x+bw,b:y+bh,side,color:0,score:0,backup:true}}
     used.push(best);results.push(best);el.style.left=(best.x/W*100)+'%';el.style.top=(best.y/H*100)+'%';el.style.color='rgb('+cand[best.color].join(',')+')';el.style.textAlign=best.side==='r'?'right':'left';el.dataset.backup=String(best.backup);el.hidden=false;
   }
   root.dataset.labels=JSON.stringify(results.map(x=>({score:x.score,backup:x.backup,x:x.x,y:x.y})));
 }
 function accept(j,src,idata){
   if(j.epoch!==epoch||j.id<=shownId)return;const now=performance.now(),nc=n.getContext('2d'),pc=p.getContext('2d');
   if(hasImage)pc.drawImage(cn,0,0);else if(src)pc.drawImage(src,0,0);else pc.putImageData(idata,0,0);
   if(src)nc.drawImage(src,0,0);else nc.putImageData(idata,0,0);
   let px=nc.getImageData(0,0,W,H).data;shownId=j.id;lastJob=j;shownSeq=j.seq.slice();hasImage=true;poster.hidden=true;cn.hidden=false;
   blendStart=j.instant||reduce?now-blendDuration:now;lastDrawBlend=-1;
   if(j.instant||reduce)ctx.drawImage(n,0,0);
   root.dataset.frameSeq=JSON.stringify(shownSeq);root.dataset.frameHash=String(h32(px));root.dataset.frameId=String(shownId);root.dataset.frameTime=String(j.time);root.dataset.frameW=String(W);root.dataset.frameH=String(H);
   setType(px,shownSeq);
   if(replay&&mode!=='live'){waitingReplay=false;due=now+220;if(shownSeq.length===8){paused=true;replay=false}}
   update();
 }
 function tick(t){
  animation=requestAnimationFrame(tick);
  if(!paused){
   if(mode==='live'){
    let changed=false,steps=0;
    while(t>=due&&steps<30){seq=seq.slice(-7);seq.push(rand());index++;due+=200;changed=true;steps++}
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
  else if(id==='live'){reset();mode='live';seq=A.slice();index=8;replay=false;paused=false;due=performance.now()+200;update();request(seq,true,.85)}
  else if(id==='pause'){
   if(paused){paused=false;if(mode!=='live'&&!replay){mode='live';seq=shownSeq.slice();index=seq.length}due=performance.now()+220}
   else{reset();paused=true;seq=shownSeq.slice();index=mode==='live'?index:seq.length;waitingReplay=false}
   update();
  }else if(id==='flat'){reset();flat=!flat;seq=shownSeq.slice();waitingReplay=replay;update();request(seq,true,flat?.85:lastJob?.time??.85)}
 }
 root.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action)));
 stage.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();act('pause')}});
 off.addEventListener('webglcontextlost',e=>{e.preventDefault();if(renderer==='WebGL2'){setupCPU();request(seq,true,.85)}})
 update();request(seq,true,.85);animation=requestAnimationFrame(tick);
})();
