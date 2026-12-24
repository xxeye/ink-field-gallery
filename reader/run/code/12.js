import {item,random,rect,line,tx,pair,seq,clamp,circ,path,center} from './core.js';
function crystal(count,seed){
 const random01=random(seed), cells=new Set([0]), pairs=[[0,0,0,0]];
 const id=(x,y)=>x*2048+y;
 const moves=[[1,0],[-1,0],[0,1],[0,-1]];
 let reach=3;
 for(let tries=0;pairs.length<=count&&tries<count*22;tries++){
  const a=random01()*Math.PI*2,r=reach+5;
  let x=Math.round(r*Math.cos(a)),y=Math.round(r*Math.sin(a));
  for(let i=0;i<2400&&x*x+y*y<(r+25)**2;i++){
   const hit=moves.find(([u,v])=>cells.has(id(x+u,y+v)));
   if(hit){
    cells.add(id(x,y));pairs.push([x,y,x+hit[0],y+hit[1]]);
    reach=Math.max(reach,Math.hypot(x,y));break;
   }
   const [u,v]=moves[Math.floor(random01()*4)];x+=u;y+=v;
  }
 }
 return {reach,pairs};
}
export default item('墨霜計數','https://jfi.uchicago.edu/~tten/DLA/PRAv33p3341_1.pdf','Witten 與合作者以擴散粒子黏附說明不可逆生長。本輪著重貼附位置而非隨機點裝飾。',['tasks.todo','pi.error_log'],'待辦與錯誤紀錄分別轉成隨機游走黏附的粒子數，粒子之間保留連接','反白大字、橫向等寬標注','黑底汲取光白枝晶，兩筆資料從各自晶核周邊讀取','粒子按倍率近似計數，達安全迭代上限時可能少生。兩邊各自縮放以保留空間。',d=>{
 const t=d.tasks.todo,e=d.pi.error_log;
 let art=rect(0,0,1200,760)+tx(75,100,'墨霜計數',54,{c:'#fff'})+tx(1120,98,'模擬快照',22,{a:'end',c:'#fff'});
 for(const [x,y,amount,seed,maxRadius] of [[357,404,t*29,41,232],[869,374,e*26,72,170]]){
  const {reach,pairs}=crystal(clamp(amount,10,1300),seed);
  const scale=Math.min(9,maxRadius/reach);
  art+=pairs.map(([a,b,c,f])=>line(x+a*scale,y+b*scale,x+c*scale,y+f*scale,Math.max(3.5,scale*.79),'#fff')).join('');
  art+=circ(x,y,11,'#000','#fff',4);
 }
 return art+pair(125,647,t,'件待辦',108,{font:'heavy',c:'#fff',halo:12})+
 pair(1101,612,e,'筆錯誤紀錄',77,{a:'end',font:'mono',c:'#fff',halo:12});
});

