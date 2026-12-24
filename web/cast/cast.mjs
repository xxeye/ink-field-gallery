export const A=[4.4,6.8,5.2,9.1,3.6,8.4,7.3,5.2], B=[4.4,6.8,5.2,3.6,9.1,7.3,8.4,5.2];
export const W=1200,H=760,N=144,M=76;
const clip=(v,l=0,r=1)=>Math.max(l,Math.min(r,v)),pi=Math.PI;
const xx=j=>(j+.5)/N, yy=i=>(i+.5)/M;
const params={
 14:[.37,1,142,186,876,447,74,-68,1.45,.18],
 15:[.64,1,120,188,913,448,66,-54,1.65,.19],
 16:[.74,2,162,204,831,436,88,-91,1.74,.23],
 17:[.81,3,145,193,879,446,62,-77,1.85,.21],
 18:[.81,3,145,193,879,446,62,-77,1.85,.21],
 19:[.93,4,124,212,922,432,57,-80,1.95,.19],
 20:[.93,4,124,212,922,432,57,-80,1.95,.19]
};
export function state(samples,k=20){
 const [memory,mode]=params[k], n=N*M;
 const h=Float64Array.from({length:n},(_,q)=>{
    const x=xx(q%N),y=yy(q/N|0);
    return .80+.065*Math.sin(x*10+y*5)*Math.cos(y*12-x*5)+.012*Math.sin((q%N)*2.45+(q/N|0)*5.31);
 });
 let last=new Float64Array(n), lock=-1, strength=0;
 for(const v of samples){
  last=new Float64Array(n);
  if(v==null||v<=0)continue;
  const gate=v<5.6?0:v>7.6?1:2;
  // The first sufficiently large impulse to enter either side writes the junction's strain.
  // Neutral impulses never choose a branch. Later cuts can follow or fight that indentation.
  if(lock<0&&gate<2&&(v<4.15||v>8.75)){lock=gate;strength=clip(.52+.12*Math.abs(v-6));}
  const [ax,ay,bx,by]=[[0,.28,.83,.67],[.998,.66,.18,.31],[.57,0,.43,.89]][gate];
  const local=new Float64Array(n);
  let prev=0;
  for(let j=0;j<37;j++){
   const t=.09+j*.025, arch=Math.sin(pi*t), core=Math.exp(-((t-.57)**2)/.083);
   let x=ax+(bx-ax)*t+(gate===2?(v-6)*.03*arch:0);
   let y=ay+(by-ay)*t+(gate!==2?(v-6)*.036*arch:0);
   if(lock>=0){
    const stress=memory*strength*core*(lock===0?-1:1);
    if(gate<2)y+=stress*(lock===gate?.21:.16);else x-=stress*.105;
   }
   let best=1e9, choose=0;
   for(const s of [-.086,-.054,-.026,0,.026,.054,.086]){
    const u=clip(x+(gate===2?s:0)),w=clip(y+(gate!==2?s:0));
    const mat=h[Math.min(M-1,w*M|0)*N+Math.min(N-1,u*N|0)];
    const goal=(lock===gate?.29:.43);
    const score=Math.abs(mat-goal)*1.19+Math.abs(s-prev)*3.35+Math.abs(s)*1.8;
    if(score<best){best=score;choose=s;}
   }
   prev=choose;
   if(gate===2)x+=choose;else y+=choose;
   x=Math.round(x*72)/72;y=Math.round(y*64)/64;
   const rx=(.029+.0026*v)*(1+.22*arch)*(lock===gate?1.16:1.0);
   const ry=(.048+.0038*v)*(1-.23*t)*(lock===gate?1.20:1.0);
   for(let i=Math.max(0,Math.floor((y-ry)*M));i<Math.min(M,Math.ceil((y+ry)*M));i++)
    for(let p=Math.max(0,Math.floor((x-rx)*N));p<Math.min(N,Math.ceil((x+rx)*N));p++){
     const du=Math.abs(xx(p)-x)/rx,dv=Math.abs(yy(i)-y)/ry;
     const r=gate===2?Math.max(du,dv):Math.max(du*.87,dv);
     const q=i*N+p;local[q]=Math.max(local[q],clip(1-r));
    }
  }
  for(let q=0;q<n;q++){
   const x=xx(q%N),y=yy(q/N|0);
   const anchor=lock<0?0:Math.exp(-((x-.52)**2)/.042-((y-(lock===0?.64:.31))**2)/.007)*strength*memory;
   const cut=local[q]*(.157+.044*v)*(1+.12*Math.cos((y*6-x*2)*pi)**2)*(1-anchor*(lock===gate?.37:.76));
   const initial=h[q];h[q]=clip(initial-cut);last[q]=initial-h[q];
  }
 }
 return {h,last,lock};
}
const rgb=(a,t)=>a.map(q=>Math.round(clip(q*t,0,255)));
export function scene(samples,k=20){
 const [,,sx,sy,sw,sh,skx,sky,ex,cutoff]=params[k], mode=params[k][1];
 const {h,last,lock}=state(samples,k);
 const paper=[213,204,191], cool=[182,182,175], dune=[175,149,127], rust=[163,95,70];
 const carbon=[87,73,70], bg=[19,18,20], polys=[];
 const u=(x,y,z)=>[sx+sw*x+skx*y+29*ex*z,sy+sh*y+sky*x-50*ex*z];
 const poly=(p,c,m=[0,0,0])=>polys.push([p,c,m]);
 const step=mode===1?3:2;
 const avg=(v,i,j)=>{let s=0;for(let y=i;y<Math.min(M,i+step);y++)s+=v[y*N+j];return s/Math.min(step,M-i);};
 for(let i=0;i<M;i+=step){
  const y=i/M,y1=Math.min(1,(i+step)/M);
  for(let j=N-1;j>=0;j--){
   const x=j/N,x1=(j+1)/N;
   if(x<.015+.062*Math.pow(Math.max(0,.52-y)*1.92,2)||x>.999-.088*Math.pow(Math.max(0,y-.56)*2.27,2))continue;
   let z=avg(h,i,j);
   if(z<cutoff)continue;
   const next=i+step<M?avg(h,i+step,j):0;
   const left=j>0?avg(h,i,j-1):0;
   const delta=avg(last,i,j), decrease=Math.max(delta,i+step<M?avg(last,i+step,j):0);
   const edge=next<cutoff?0:next, side=left<cutoff?0:left;
   const y2=y1-(y1-y)*(mode===2?.34:mode===1?.18:.09);
   const grain=1+(mode===1?.067:.029)*Math.cos(j*2.8+i*1.4)+.031*Math.sin(j*.19-i*.39);
   const zone=.50+.33*Math.sin(y*7.2-x*1.8)+.20*Math.cos(x*4.1+y*.9);
   let top=zone>.64?paper:zone>.34?cool:dune;
   if(mode===2)top=zone>.43?paper:rust;
   if(y>.72+.12*Math.sin(x*5)&&mode>=3)top=carbon;
   const P=[u(x,y,z),u(x1,y,z),u(x1,y2,z),u(x,y2,z)];
   const mx=Math.round(clip(decrease*3.6)*255), t=Math.round(25+210*(x*.55+y*.45));
   const warm=z<.66&&edge+.125<z;
   const wall=warm?rust:top;
   if(edge+.048<z){
    poly([P[3],P[2],u(x1,y2,edge),u(x,y2,edge)],rgb(wall,.31+.38*edge),[mx,235,t]);
    if(z-edge>.19)for(const p of [.19,.39,.67]){
     const b=edge+(z-edge)*p,w=.009+(p>.4?.002:0);
     poly([u(x,y2,b+w),u(x1,y2,b+w),u(x1,y2,b),u(x,y2,b)],rgb(wall,.47+.14*p),[mx,218,t]);
    }
   }
   if(side+.073<z)
    poly([P[0],P[3],u(x,y2,side),u(x,y,side)],rgb(warm?rust:top,.55+.13*side),[Math.round(clip(Math.max(delta,j>0?avg(last,i,j-1):0)*3.6)*255),79,t]);
   poly(P,rgb(top,(.37+.66*z)*grain),[Math.round(clip(delta*2)*255),0,t]);
  }
 }
 return {polys,lock,bg};
}
