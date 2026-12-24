import {item,seq,poly,polar,TAU,tx,pair,center,clamp,circ} from './core.js';
export default item('生長環','https://github.com/inconvergent/differential-line','Anders Hoff 的差異生長作品把局部排斥與節點增生合成為互相擠壓的線。',['simulated_daily.sleep_hours','simulated_daily.steps'],'睡眠時數控制迭代，步數控制局部伸展與分裂距離；閉曲線鄰近節點拉攏，遠鄰在接近時推開','Georgia 大襯線與傾斜文字','環從右下向左上斜生長，睡眠刻在洞中，步數沿邊緣讀','迭代量與形態不具線性關係，數值以大字讀取。',d=>{
 const {sleep_hours:s,steps:t}=d.simulated_daily;
 let p=seq(48,i=>polar(0,0,190+9*Math.cos(i*TAU/8),i*TAU/48));
 let out='';
 const iterations=clamp(Math.round(s*12),12,160), threshold=28-clamp(t,0,14000)/420;
 for(let step=0;step<iterations;step++){
  const n=p.length;
  p=p.map(([x,y],i)=>{
   const a=p[(i+1)%n],b=p[(i+n-1)%n];
   const expansion=.0026+clamp(t,0,12000)/2800000*(.35+.65*Math.sin(i*TAU/n*7)**4); let dx=(a[0]+b[0]-2*x)*.155+x*expansion,dy=(a[1]+b[1]-2*y)*.155+y*expansion;
   for(let j=0;j<n;j++){
    if(j===i||j===(i+1)%n||j===(i+n-1)%n) continue;
    const u=x-p[j][0],v=y-p[j][1],dist=Math.hypot(u,v);
    if(dist>0 && dist<24){ const f=(24-dist)*.061/dist;dx+=u*f;dy+=v*f; }
   }
   return [x+dx,y+dy];
  });
  if(step%4===0 && p.length<285){
   p=p.flatMap((q,i)=>{
    const a=p[(i+1)%p.length],dist=Math.hypot(a[0]-q[0],a[1]-q[1]);
    if(dist<threshold)return [q];
    return [q,[(q[0]+a[0])/2+(q[1]-a[1])*.32,(q[1]+a[1])/2+(a[0]-q[0])*.32]];
   });
  }
  if(step%8===3||step===iterations-1)out+=poly(p.map(([x,y])=>[537+x*1.51+y*.63,365+y*.89-x*.22]),'none','#000',step===iterations-1?7:2.7);
 }
 return out+tx(92,115,'生長環',55,{halo:8})+
 pair(524,412,s,'小時睡眠',151,center('serif','#000',12))+
 pair(1115,596,t,'步',80,{a:'end',font:'italic',halo:12})+tx(1118,682,'模擬快照',22,{a:'end',halo:8});
});


