const SEED=[1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1];
/* Pure scene. Ports use the same seed, route and event rules as flips.py. */
(function(g){
'use strict';
const Q=22,R=14,P=[[1,0,3,2],[3,2,1,0]],D=[[0,-1],[1,0],[0,1],[-1,0]],port=[[.5,0],[1,.5],[.5,1],[0,.5]];
const A=[4.2,6.1,5.7,12.4,3.6,8.5,4.1,5.4],B=[4.2,6.1,5.7,3.6,12.4,4.1,8.5,5.4];
const initial=()=> Array.from(SEED);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const key=(i,j,p,q)=>(j*Q+i)*16+Math.min(p,q)*4+Math.max(p,q);
function walk(z,i,j,p){
 const path=[],seen=new Set();
 while(i>=0&&i<Q&&j>=0&&j<R){
  const q=P[z[j*Q+i]][p], id=key(i,j,p,q);if(seen.has(id))break;
  seen.add(id);path.push([i,j,p,q]);i+=D[q][0];j+=D[q][1];p=(q+2)%4;
 }
 return [path,[i,j]];
}
function update(events,source=null,offset=0){
 const z=source?Array.from(source.z):initial(),ink=source?Float64Array.from(source.ink):new Float64Array(z.length);let touch=[],last=[];
 for(let i0=0;i0<events.length;i0++){
  const k=offset+i0,v=events[i0],i=v>=7.8?(2+Math.round(v*1.29)+2*k)%Q:0,j=v>=7.8?0:(2+Math.round(v*2.66)+3*k)%R,p=v>=7.8?0:3;
  const [way,[x,y]]=k%3===2?walk(z,Q-1,(2+Math.floor(v*2.80)+3*k)%R,1):walk(z,i,j,p);
  const step=v>=7.8?1:2, limit=Math.min(way.length,4+Math.floor(v*2.7)), flip=[];
  const swap=(a,b,s)=>{const id=b*Q+a;z[id]^=1;ink[id]=Math.min(1,ink[id]+s);flip.push(id)};
  for(let h=0;h<limit;h+=step){
   const [a,b,p]=way[h];swap(a,b,.35+v*.043);
   if(h%3===2&&v>=9.4){const d=D[(p+1)%4],cx=a+d[0],cy=b+d[1];if(cx>=0&&cx<Q&&cy>=0&&cy<R)swap(cx,cy,.5);}
  }
  if(way.length<6){
   const e=x<0?[0,clamp(y+2,0,R-1),3]:x>=Q?[Q-1,clamp(y-2,0,R-1),1]:y<0?[clamp(x-2,0,Q-1),0,0]:[clamp(x+2,0,Q-1),R-1,2];
   const [again]=walk(z,...e);for(let a=1;a<limit&&a<again.length;a+=2){const [x,y]=again[a];swap(x,y,.54)}
  }
  touch=flip;last=way;
 }
 // Some traversals touch a tile twice: illuminate only tiles that actually changed.
 const odd=new Set();touch.forEach(n=>odd.has(n)?odd.delete(n):odd.add(n));
 return {z,ink,recent:Array.from(odd),last};
}
function roads(z){
 const visited=new Set(),out=[];
 const add=(x,y,p)=>{if(visited.has(key(x,y,p,P[z[y*Q+x]][p])))return;const [a,end]=walk(z,x,y,p);
  for(const [i,j,p,q] of a){const id=key(i,j,p,q);if(visited.has(id))throw Error('merged arc');visited.add(id)}
  out.push(a);
 };
 for(let i=0;i<Q;i++){add(i,0,0);add(i,R-1,2)}
 for(let j=0;j<R;j++){add(0,j,3);add(Q-1,j,1)}
 for(let j=0;j<R;j++)for(let i=0;i<Q;i++)for(let p=0;p<4;p++)add(i,j,p);
 if(visited.size!==Q*R*2)throw Error('lost arc');
 return out;
}
function points(i,j,p,q){
 const a=port[p],b=port[q],cx=a[0]===.5?b[0]:a[0],cy=a[1]===.5?b[1]:a[1],
 aa=Math.atan2(a[1]-cy,a[0]-cx),bb=Math.atan2(b[1]-cy,b[0]-cx),d=(bb-aa+3*Math.PI)%(2*Math.PI)-Math.PI;
 return Array.from({length:12},(_,k)=>[i+cx+.5*Math.cos(aa+d*k/11),j+cy+.5*Math.sin(aa+d*k/11)]);
}
const styles={
 14:[.98,1.01,.70,2,11,32,0,[232,217,192],[29,31,39],[178,68,48]],
 15:[1.03,1.12,.84,1,8,37,1,[234,219,194],[27,30,38],[181,66,44]],
 16:[.91,1.03,.62,2,12,29,2,[225,212,184],[35,33,45],[178,66,41]],
 17:[1.03,1.12,.86,2,10,34,3,[229,214,186],[25,31,43],[180,62,41]],
 18:[1.03,1.09,.82,2,10,34,3,[229,214,186],[25,31,43],[180,62,41]],
 19:[1.01,1.12,.91,2,9,37,4,[232,220,195],[27,31,44],[184,68,44]],
 20:[.96,1.00,.76,2,11,41,5,[231,218,195],[21,37,42],[168,57,39]]
};
function scene(events,vers=20,live=null){
 const state=live||update(events),{z,ink,recent}=state,rs=roads(z),[sx,sy,w,limit,noise,spread,mode,paper,solid,rust]=styles[vers],
 rank=rs.map((road,id)=>({road,id,n:road.length,e:road.reduce((s,[i,j])=>s+ink[j*Q+i],0)}));
 rank.sort((a,b)=>b.n+b.e*3.2-(a.n+a.e*3.2));
 const project=(x,y)=>{
  const u=x/Q-.5,v=y/R-.5,k=mode>=4?.019:.044;
  return [1200*(.5+sx*u-.154*w*v+.065*w*Math.sin(6*v-3.4*u)),
          760*(.5+sy*v+.224*w*u+k*w*Math.sin(8.1*u+4*v)-.039*w*Math.sin(v*5.8-3*u))];
 };
 const slabs=[],paths=[],masks=[],dots=[], seen=new Set(recent);
 const rgb=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
 for(let r=rank.length-1;r>=0;r--){
  const {road,n,e,id}=rank[r],mean=e/n;
  for(let k=0;k<n;k++){
   const [i,j,p,q]=road[k],id2=j*Q+i,L=ink[id2],local=seen.has(id2),
   coords=points(i,j,p,q).map(v=>project(...v));
   if(r<limit&&(r===0||L>.20||n>=25)){
    const body=spread*(r===0?1.64:(mode===5?1.32:1.10))*(1+.62*Math.exp(-((i-9)*(i-9)/42+(j-7)*(j-7)/67))+.47*L);
    slabs.push({p:coords,w:body,c:solid, k:r});
   }
   if(local)masks.push({p:coords,w:mode===5?9:mode===4?15:24,phase:((recent.indexOf(id2)+1)/(recent.length+1))});
   const selective=n>=noise||L>.44||r<4;
   if(!selective)continue;
   if(n<20&&r>=3&&(i>Q*.65||j<R*.18)&&L<.68)continue;
   if(mode===1&&r>4&&L<.66)continue;
   if(mode>=3&&n<15&&r>4&&L<.46)continue;
   if(mode>=4&&r>9&&L<.5)continue;
   let v=Math.sin(k*.24+r*.7),width=(r===0?4.0:r===1?2.65:r===2?1.85:mean>.3?1.42:.9);
   width*=1.03+v*.25+L*.41;
   if(mode>=4&&r===0)width*=1.52+(local?.20:0);
   let c=(r===1||L>.82)?rust:rgb(solid,paper,(r<3?.05:.53)+.08*v);
   let light=(r===1||L>.82)?[252,153,100]:rgb([255,243,208],solid,(r<3?.07:.48)+.07*v);
   paths.push({p:coords,w:width,c, light});
   if(mode>=2&&r<4&&L>.49&&k%4===0){
    // An engraved mate follows the real arc and dies out inside the same cell.
    const x=coords[5][0]-coords[4][0],y=coords[5][1]-coords[4][1],f=Math.hypot(x,y)||1;
    const sub=coords.slice(2,10).map(([a,b])=>[a-2.8*y/f,b+2.8*x/f]);
    paths.push({p:sub,w:.62,c:rgb(rust,paper,.34),light:rgb(light,solid,.38)});
   }
   if(mode>=4&&local&&r<8&&k%3===0){
    const [x,y]=coords[5];dots.push({x,y,s:2.4+L,c:r===1?rust:paper});
   }
  }
 }
 return {paper,solid,slabs,paths,masks,dots,z,recent,version:vers,blur:mode===5?10:mode===4?7:mode===3?12:8};
}
const N={A,B,update,scene};
if(typeof module==='object'&&module.exports)module.exports=N;
else g.Turnout=N;
})(typeof window==='object'?window:globalThis);

