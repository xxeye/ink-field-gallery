(function(){function makeRegisterEngine(){
 const NPIX=57000,FW=300,FH=190;
 function unpack(bytes){ bytes=new Uint8Array(bytes);
  const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=dv.getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(bytes.slice(4,4+n)));
  let p=4+n;const b=new Float32Array(bytes.slice(p,p+4*NPIX).buffer);p+=4*NPIX;
  const L=[];for(let j=0;j<meta.levels;j++){L.push(new Uint16Array(bytes.slice(p,p+2*NPIX).buffer));p+=2*NPIX}
  if(p!==bytes.length)throw Error("pack length");
  return {meta,b,L,N:meta.nodes,S:meta.spec};
 }
 function bands(m,s){
  let I=new Map(),R=m.N,root=s.root,base=[],k=0,tree=[null],idd=(j,id)=>base[j]+id;
  for(let j=0;j<R.length;j++){base.push(k);for(let q of R[j])tree[k+q.id]={level:j,node:q};k+=R[j].length}
  let total=R[root].reduce((a,b)=>a+b.area,0),cap=s.cap,start=s.center-cap/2;
  function key(n){if(s.sort==='area')return [-n.area,n.cx,n.id];if(s.sort==='y')return [n.cy,n.cx,n.id];if(s.sort==='max')return [-n.max,n.cx,n.id];if(s.sort==='diag')return [n.cx+.8*n.cy,n.cx,n.id];return [n.cx,n.cy,n.id]}
  function cmp(a,b){let u=key(a),v=key(b);for(let i=0;i<u.length;i++)if(u[i]!==v[i])return u[i]-v[i];return 0}
  function rec(j,id,start,len){
   let n=R[j][id-1];I.set(idd(j,id),[start,start+len]);
   if(!j)return;
   let child=R[j-1].filter(x=>x.parent===id).sort(cmp),t=child.reduce((sum,x)=>sum+x.area,0);
   let q=start+(len-len*t/n.area)*.5;
   for(let x of child){let a=len*x.area/n.area;rec(j-1,x.id,q,a);q+=a}
  }
  for(let q of R[root].slice().sort(cmp)){let len=cap*q.area/total;rec(root,q.id,start,len);start+=len}
  let dest=new Map();
  for(let j=0;j<root;j++)for(let p of R[j+1]){
    let idp=idd(j+1,p.id);if(!I.has(idp))continue;
    let kids=R[j].filter(x=>x.parent===p.id&&I.has(idd(j,x.id))).sort((a,b)=>I.get(idd(j,a.id))[0]-I.get(idd(j,b.id))[0]),sum=kids.reduce((a,b)=>a+b.area,0);
    let [x,y]=I.get(idp),v=x;
    for(let a of kids){let z=(y-x)*a.area/sum;dest.set(idd(j,a.id),[v,v+z]);v+=z}
  }
  let levels=[];
  const X=j=>.04+.90*Math.pow(j/root,s.xp);
  for(let j=0;j<=root;j++){
   let cells=Array.from({length:R[j].length+1},()=>[]);
   for(let z=0;z<NPIX;z++)if(m.L[j][z])cells[m.L[j][z]].push(z);
   // Python uses lexsort((y,x)) for x and lexsort((x,y)) for y; row-major is y.
   if(s.grainorder==='x')for(let a of cells)a.sort((p,q)=>(p%FW-q%FW)||Math.floor(p/FW)-Math.floor(q/FW));
   let nodes=R[j].filter(n=>I.has(idd(j,n.id))).sort((a,b)=>I.get(idd(j,a.id))[0]-I.get(idd(j,b.id))[0]).map(n=>{
    let id=idd(j,n.id),[lo,hi]=I.get(id),[dl,dh]=dest.get(id)??[lo,hi],fac=s.expand??1;
    return {id,level:j,lo,hi,dlo:(dl-lo)*fac,dhi:(dh-hi)*fac,cells:cells[n.id]};
   });
   levels.push({nodes,x0:X(j),x1:j<root?X(j+1):X(j)+(s.tail??.13)});
  }
  return {levels,base,tree};
 }
 function renderLayer(m,s,w,h){
  let mod=bands(m,s),n=w*h,ids=new Uint16Array(n),lv=new Int8Array(n).fill(-1),src=new Int32Array(n).fill(-1),edge=new Uint8Array(n);
  let c=Math.cos(s.rot),d=Math.sin(s.rot),sx=s.sx,sy=s.sy,cx=s.cx,cy=s.cy;
  for(let y=0,i=0;y<h;y++){
   let q=((y+.5)*760/h-cy)/sy;
   for(let x=0;x<w;x++,i++){
    let p=((x+.5)*1200/w-cx)/sx,u=c*p+d*q+.5,v=-d*p+c*q+.5;
    let j=-1;for(let z=0;z<mod.levels.length;z++){if(u>=mod.levels[z].x0&&u<mod.levels[z].x1){j=z;break}}
    if(j<0)continue;let l=mod.levels[j],tt=(u-l.x0)/(l.x1-l.x0);if(s.curve)tt=tt*tt*(3-2*tt);
    let left=0,right=l.nodes.length;
    while(left<right){let mid=(left+right)>>1,n=l.nodes[mid];if(n.lo+tt*n.dlo<=v)left=mid+1;else right=mid}
    if(left===0)continue;let a=l.nodes[left-1],lo=a.lo+tt*a.dlo,hi=a.hi+tt*a.dhi;
    if(v>=hi)continue;
    let f=Math.max(0,Math.min(.999999,(v-lo)/Math.max(hi-lo,1e-12)));
    ids[i]=a.id;lv[i]=j;src[i]=a.cells[Math.min(a.cells.length-1,Math.floor(f*a.cells.length))];
    edge[i]=Math.min(v-lo,hi-v)<s.line||Math.min(u-l.x0,l.x1-u)<s.endline?1:0;
   }
  }
  return {ids,lv,src,edge,base:mod.base,tree:mod.tree}
 }
 function ancestors(tree,base,node,level){
  let n=tree[node];while(n.level<level){node=base[n.level+1]+n.node.parent;n=tree[node];if(!n)throw Error("parent");}return node
 }
 function render(m,w=1800,h=1140){
  let A=renderLayer(m,m.S.a,w,h),B=renderLayer(m,m.S.b,w,h),n=w*h,px=new Uint8ClampedArray(n*4),s=m.S;
  let size=A.tree.length,relmat=new Uint8Array(size*size);
  for(let a=1;a<size;a++)if(A.tree[a])for(let b=1;b<size;b++)if(B.tree[b]){
   let j=A.tree[a].level,k=B.tree[b].level;
   relmat[a*size+b]=(j<=k?ancestors(A.tree,A.base,a,k)===b:ancestors(B.tree,B.base,b,j)===a)?1:0;
  }
  let counts={coverage:0,related:0,cross1:0,cross2:0,crossboth:0};
  function ss(a,b,v){let z=Math.max(0,Math.min(1,(v-a)/(b-a)));return z*z*(3-2*z)}
  for(let i=0,j=0;i<n;i++,j+=4){
   let ai=A.ids[i],bi=B.ids[i],P=ai>0,Q=bi>0,both=P&&Q,rel=both&&relmat[ai*size+bi],val=244;
   if(P||Q)counts.coverage++;
   if(P)val=26;if(Q)val=218;if(both)val=22;if(rel)val=236;
   let c1=false,c2=false,v1=0,v2=0;
   if(rel){
    counts.related++;
    let k=Math.max(A.lv[i],B.lv[i]),par=(A.lv[i]>=B.lv[i]?ai:bi)-A.base[k];
    let sy1=Math.floor(A.src[i]/FW),sx1=A.src[i]%FW,sy2=Math.floor(B.src[i]/FW),sx2=B.src[i]%FW;
    let r1=sy2*FW+sx1,r2=sy1*FW+sx2;c1=m.L[k][r1]===par;c2=m.L[k][r2]===par;v1=m.b[r1];v2=m.b[r2];
    if(c1){counts.cross1++;val=236-207*ss(.17,.225,v1)}
    if(c2)counts.cross2++;if(c1&&c2)counts.crossboth++;
   }
   let ink=val<128?236:24;
   if(s.second&&c1&&c2&&Math.abs(v2-.27)<.007)val=val*(1-s.weight)+ink*s.weight;
   if(c1&&Math.abs(v1-.2)<.006)val=val*.76+ink*.24;
   if((A.edge[i]||B.edge[i])&&(P||Q)&&!rel)val=val*(1-s.linewt)+ink*s.linewt;
   px[j]=px[j+1]=px[j+2]=val;px[j+3]=255;
  }
  return {px,counts};
 }
 return {unpack,bands,renderLayer,render};
}

(function(){
 const root=document.querySelector('[data-register-player]');if(!root)return;
 const cn=root.querySelector('canvas'),poster=root.querySelector('img'),cap=root.querySelector('[data-caption]'),stage=root.querySelector('.register-stage'),labs=[...root.querySelectorAll('.register-label')],eng=makeRegisterEngine();
 const values={'A':[28,12],'memory':[38.6,12],'disk':[28,18.2],'memory-zero':[0,12],'memory-unknown':[null,12],'disk-zero':[28,0],'disk-unknown':[28,null]};
 const packs={'A':'A','memory':'memory','disk':'disk','memory-zero':'memory-zero','memory-unknown':'memory-zero','disk-zero':'disk-zero','disk-unknown':'disk-zero'};
 const cache=new Map();let request=0;
 const off=document.createElement('canvas');off.width=1800;off.height=1140;cn.width=1200;cn.height=760;
 const cx=cn.getContext('2d',{alpha:false,willReadFrequently:true}),ox=off.getContext('2d',{alpha:false});
 function h32(bytes){let v=2166136261;for(let x of bytes)v=Math.imul(v^x,16777619);return v>>>0}
 async function decode(name){
  if(cache.has(name))return cache.get(name);
  let bytes;
  if(typeof EMBEDDED_PACKS!=='undefined'&&EMBEDDED_PACKS[name]){let s=atob(EMBEDDED_PACKS[name]);bytes=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)}
  else{let r=await fetch('packs/'+name+'.bin.gz');if(!r.ok)throw Error('fixture unavailable');bytes=new Uint8Array(await r.arrayBuffer())}
  let raw=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());let m=eng.unpack(raw);cache.set(name,m);return m;
 }
 const CAND=[[.36,.57],[.42,.54],[.24,.61],[.52,.56],[.20,.07],[.28,.04],[.05,.42],[.58,.08],[.69,.13],[.18,.28],[.49,.69],[.75,.64],[.07,.10],[.72,.78]];
 function luma(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}
 function type(px,seq){
  const W=1200,H=760;let rgb=[22,244],lum=rgb.map(luma),used=[],details=[];
  for(let i=0;i<2;i++){
   let el=labs[i],num=seq[i]===null?'—':seq[i]+'%',lab=i?'磁碟 / 移除':'記憶體 / 供給';
   el.querySelector('strong').textContent=num;el.querySelector('small').textContent=lab;
   let font=i?58:91,lf=Math.max(22,9*W/stage.clientWidth);
   cx.font='bold '+font+'px Arial,sans-serif';let nw=cx.measureText(num).width;cx.font=lf+'px system-ui,sans-serif';
   let bw=Math.ceil(Math.max(nw,cx.measureText(lab).width)+14),bh=Math.ceil(font*1.13+lf*1.3+8);
   let order=i?[4,5,12,7,8,9,6,11,13,10,0,2,3,1]:[0,1,2,3,4,5,6,7,8,9,10,11,12,13],best;
   function test(x,y){
    let r=x+bw,b=y+bh;if(x<2||y<2||r>=W||b>=H||used.some(z=>!(r+10<z.x||x>z.r+10||b+8<z.y||y>z.b+8)))return;
    let hit=[0,0],n=0;for(let yy=y;yy<b;yy+=3)for(let xx=x;xx<r;xx+=3){let t=luma(px[(yy*W+xx)*4]);n++;for(let z=0;z<2;z++)if((Math.max(t,lum[z])+.05)/(Math.min(t,lum[z])+.05)>=4.5)hit[z]++}
    let c=hit[0]>=hit[1]?0:1,score=hit[c]/n;
    if(!best||score>best.score)best={x,y,r,b,c,score};
   }
   for(let j of order){let [X,Y]=CAND[j];test(Math.round(X*W),Math.round(Y*H));if(best&&best.score>=.975)break}
   if(!best||best.score<.94){search:for(let y=25;y<H-bh;y+=26)for(let x=36;x<W-bw;x+=42){test(x,y);if(best&&best.score>=.98)break search}}
   if(!best||best.score<.94){el.hidden=true;details.push({score:best?.score??0,hidden:true});continue}
   used.push(best);details.push({score:best.score,hidden:false,x:best.x,y:best.y});el.style.left=best.x/W*100+'%';el.style.top=best.y/H*100+'%';el.style.color='rgb('+[rgb[best.c],rgb[best.c],rgb[best.c]].join(',')+')';el.hidden=false;
  }
  root.dataset.labels=JSON.stringify(details);
 }
 async function choose(id){
  let num=++request,seq=values[id];if(!seq)return;
  root.dataset.pending=id;cap.textContent='載入真反應擴散格與連通層級…';
  try{
   let m=await decode(packs[id]);if(num!==request)return;
   let t=performance.now(),r=eng.render(m,1800,1140);if(num!==request)return;
   // 1800-native reconstruction plus browser high-quality antialias scaling.
   ox.putImageData(new ImageData(r.px,1800,1140),0,0);cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.drawImage(off,0,0,1200,760);
   let px=cx.getImageData(0,0,1200,760).data;type(px,seq);poster.hidden=true;cn.hidden=false;
   const f=x=>x===null?'未記錄':x+'%';cap.textContent='固定合成資料｜記憶體 '+f(seq[0])+' ／ 磁碟 '+f(seq[1])+' ｜真共焦級域重繪'.replace('共焦','連通');
   root.dataset.case=id;root.dataset.rawHash=String(h32(r.px));root.dataset.frameHash=String(h32(px));root.dataset.counts=JSON.stringify(r.counts);root.dataset.ms=String(performance.now()-t);root.dataset.pending='';
   for(let b of root.querySelectorAll('[data-case]'))b.setAttribute('aria-pressed',String(b.dataset.case===id));
  }catch(e){root.dataset.error=String(e);root.dataset.pending='';cap.textContent='無法重繪；保留已保存的完整基準圖。';}
 }
 for(let b of root.querySelectorAll('button[data-case]'))b.addEventListener('click',()=>choose(b.dataset.case));choose('A');
})();
})();