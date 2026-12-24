export const A=[5.1,6.2,4.3,9.2,2.6,7.8,6.4,8.4],B=[5.1,6.2,4.3,2.6,9.2,7.8,6.4,8.4];
const W=96,H=64,jit=(a,b)=>Math.sin(27.1+a*29.3+b*9.8);
const initial=[[13,51,16,6,1],[30,52,22,7,1],[53,51,20,8,0],[73,49,17,9,0],[12,44,15,7,1],[22,39,10,5,2],[27,46,14,5,3],[42,45,15,6,3],[57,43,12,8,1],[6,37,6,9,2],[8,28,9,9,1],[17,32,8,7,1],[10,23,9,5,1],[69,41,9,8,0],[78,42,12,7,0],[26,36,11,3,2],[32,31,5,5,1],[78,36,8,6,0],[56,38,8,5,3],[67,33,11,8,0],[50,40,6,5,3]];
const feed=[5.7,8.2,4.8,6.6,7.4,5.5,8.1,4.3,7.6,6.3,4.9];
export function scene(seq,ver=20,carry=null){
 const t=carry?carry.t.map(x=>({...x})):[],g=carry?carry.g.slice():new Int16Array(W*H).fill(-1);
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const set=(id,x,y,w,h)=>{for(let j=y;j<y+h;j++)g.fill(id,j*W+x,j*W+x+w)};
 const ok=(x,y,w,h)=>{if(x<0||y<0||x+w>W||y+h>H)return false;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(g[j*W+i]!==-1)return false;return true};
 const add=(x,y,w,h,m,e)=>{const id=t.length;set(id,x,y,w,h);t.push({x,y,w,h,m,e,id})};
 if(!carry)initial.forEach(([x,y,w,h,m])=>{if(ok(x,y,w,h))add(x,y,w,h,m,0)});
 const all=carry?seq:feed.concat(seq), offset=carry?feed.length+carry.batch:0;let memo=carry?.memo??0, prior=null;
 for(let ii=0;ii<all.length;ii++){
  const j=offset+ii,p=all[ii],real=j>=feed.length,e=real?j-feed.length+1:0,salt=Math.round(p*10),side=p>=6.5?1:-1;
  if(e===4)memo=side;
  if(ii===all.length-1&&real)prior={g:g.slice(),t:t.map(v=>({...v}))};
  if(real){
   const ox=51+memo*8+6*Math.sin(salt*.129),oy=31+7*Math.cos(salt*.094);
   const seek=v=>((v.x+v.w/2-ox)*.81)**2+(v.y+v.h/2-oy)**2;
   const ordered=t.slice().sort((a,b)=>seek(a)-seek(b));let moved=0;
   for(const v of ordered){
    const {x,y,w,h,id}=v;if(x<=12||x>=78||y<=12||y>=45||v.m===0)continue;
    set(-1,x,y,w,h);let xt=x,yt=y;
    for(const [dx,dy] of [[side,0],[0,-side],[0,side],[-side,0]]){
     for(let k=0;k<1+salt%5;k++){if(!ok(xt+dx,yt+dy,w,h))break;xt+=dx;yt+=dy}
     if(xt!==x||yt!==y)break;
    }
    set(id,xt,yt,w,h);
    if(xt!==x||yt!==y){v.x=xt;v.y=yt;v.e=e;if(++moved>=2+Math.floor(p/2))break;}
   }
  }
  for(let z=0;z<3+Math.floor(p*2)%4;z++){
   let h=3+(salt+z*13+j*3)%8,w=6+(salt*3+z*5+j*7)%14;
   const lateral=e>=4?(salt+z+j)%7<(memo>0?4:2):(z+salt+j)%5<3;
   if(real&&z===0){w=15+Math.floor(p*.72);h=5+Math.floor(p/2.5)}
   if(real&&z%3===1){h+=2;w=Math.max(7,w-4)}
   if(z>=2&&(j+z)%3===0){w=Math.max(3,w>>1);h=Math.max(2,h>>1)}
   if(z===1&&!real&&[0,2,4].includes(j)){w=21;h=10}
   let target;
   if(lateral){
    let v=(j*9+z*7+salt*3)%29+20;
    target=Math.trunc(30+.63*(v-30)+(real&&memo>0?7:real?-1:0))+Math.trunc(4.6*Math.sin(j*.71+z*.9))+(j%3===2?5:0);
   }else{
    let v=(salt*2+z*21+j*17)%66+8;
    target=Math.trunc(37+.75*(v-37))+(real?(memo<0?14:memo>0?-9:0):0);
   }
   for(const off of [0,-1,1,-2,2,-4,4,-7,7,-11,11,-15,15,-20,20]){
    let x=lateral?W-w:clamp(target+off,1,W-w-1), y=lateral?clamp(target+off,2,H-h-2):0;
    if(!ok(x,y,w,h))continue;
    while(ok(x-(lateral?1:0),y+(lateral?0:1),w,h)){x-=lateral?1:0;y+=lateral?0:1}
    if(lateral&&(x>W-w-7||x<4)||!lateral&&y<4)continue;
    const a=.86*x+1.42*y+5*Math.sin(y*.11+x*.058);
    let m=a<64?1:a<78?2:a<100?3:0;
    if(lateral&&m===0&&(x<68||y<35))m=2;
    if(z===0&&e===4)m=memo>0?3:2;
    add(x,y,w,h,m,e);break;
   }
  }
 }
 return {t,g,prior,batch:(carry?.batch??0)+seq.length,ver,memo};
}
const rgb=(v,k)=>v.map(a=>Math.round(Math.max(0,Math.min(255,a*k))));
const face=[[30,57,60],[33,63,64],[177,76,46],[212,174,115]];
export function shapes(Q){
 const {t,g,prior,batch,ver}=Q, draws=[], lamps=[];
 const at=(x,y,v=g)=>(x>=0&&x<W&&y>=0&&y<H)?v[y*W+x]:-1;
 const pos=(x,y)=>{
  const crop=ver>=18;
  const u=(.14+.062*Math.sin(y*.15))*y+.94*x+(ver>=17?1.65*Math.sin(y*.104+x*.093):0);
  const v=y-(crop?.24:.166)*x+(ver>=19?.061*(x-45)**2/45:0);
  return [(crop?-47:-25)+(crop?13.68:13.1)*u,(crop?-46:-78)+(crop?12.9:13.1)*v];
 };
 const poly=(q,c)=>{draws.push([q,c]);lamps.push([q,[0,0,0]])};
 const pointHeight=(v)=>ver===16?3.4:Math.max(3,4+.18*v.h+(v.m<2?3.2:1.1));
 const frac=(x,y,l)=>[(x*9+y*13+l*17)%67/67,(x*11+y*23+l*19)%73/73];
 for(const v of t){
  const {x,y,w,h,m,id,e}=v,q=[pos(x,y),pos(x+w,y),pos(x+w,y+h),pos(x,y+h)];
  const k=.98+.068*jit(x,y)+(ver>=19&&m<2?.08*Math.sin((x+y)*.051):0);
  const col=rgb(face[m],k);
  const prev=prior?.t[id],changed=batch>0&&(!prev||prev.x!==x||prev.y!==y);
  const slab=pointHeight(v);
  // Visible facet is limited to a free cell immediately beyond the current contour.
  for(let i=x;i<x+w;i++){
   if(at(i,y+h)>=0)continue;
   const p=pos(i,y+h),r=pos(i+1,y+h),k=[[p[0]+slab*.67,p[1]+slab],[r[0]+slab*.67,r[1]+slab]];
   const a=[p,r,k[1],k[0]];
   poly(a,rgb(col,.54+(m===2?.08:0)));
   if(prior && batch && (changed || at(i,y+h,prior.g)>=0))lamps[lamps.length-1]=[a,[224,120,22]];
  }
  if(ver>=17)for(let j=y;j<y+h;j++){
   if(at(x+w,j)>=0)continue;
   const a=pos(x+w,j),b=pos(x+w,j+1), p=[a,b,[b[0]+slab*.67,b[1]+slab],[a[0]+slab*.67,a[1]+slab]];
   poly(p,rgb(col,.72));
   if(prior && batch && (changed || at(x+w,j,prior.g)>=0))lamps[lamps.length-1]=[p,[151,165,45]];
  }
  poly(q,col);
  if(ver>=19){
   // Fine pigment voids use the very same projective tile coordinates.
   for(let l=0;l< (ver===20?26:14);l++){
    const [a,b]=frac(x,y,l), u=x+.19+(w-.50)*a,t=y+.15+(h-.48)*b;
    const b1=Math.min(x+w-.10,u+(.3+(l%5===0?1.7:l%3*.13)));
    const q0=[pos(u,t),pos(b1,t),pos(b1,t+.052),pos(u,t+.052)];
    draws.push([q0,rgb(col,l%3===0?1.22:.80)]);
   }
  }
 }
 return {draws,lamps,paper:ver>=19?[224,211,184]:[217,203,174]};
}
export function paint(ctx,Q,w,h,mask=false){
 const m=shapes(Q);ctx.setTransform(w/1200,0,0,h/760,0,0);
 ctx.fillStyle=mask?'#000':'rgb('+m.paper.join(',')+')';ctx.fillRect(0,0,1200,760);
 for(const [p,c] of (mask?m.lamps:m.draws)){
  ctx.fillStyle='rgb('+c.join(',')+')';ctx.beginPath();ctx.moveTo(...p[0]);for(const a of p.slice(1))ctx.lineTo(...a);ctx.closePath();ctx.fill();
 }
 if(!mask){
  ctx.fillStyle='rgba(240,237,216,.10)';
  for(let i=0;i<2500;i++){const x=(i*13277%12647)/12647*1200,y=(i*22723%23431)/23431*760;ctx.fillRect(x,y,(i%3)*.35+.45,.55);}
 }
 ctx.setTransform(1,0,0,1,0,0);
}
