import {item,seq,poly,polar,TAU,pair,center,tx,clamp} from './core.js';
export default item('彼此擠壓的三地','https://www.cs.jhu.edu/~misha/Spring20/Aurenhammer87.pdf#page=1','Aurenhammer 的 power diagram 用距離平方減去權重判定歸屬，單一邊界可同時表達兩側競爭。',['tasks.todo','simulated_daily.mail_unread'],'待辦和未讀調整兩個主種子的權重，步數作為第三主種子權重；較小種子構成外緣','依底色反轉的粗黑字與等寬數字','斜切畫面的三塊不等面積凸形區域','各量先用固定倍率映射到權重，以便比較同一畫面的變動。面積並非原始數量的比例。',d=>{
 const t=d.tasks.todo,u=d.simulated_daily.mail_unread,s=d.simulated_daily.steps;
 const seeds=[[249,258,3500+clamp(t,0,120)*2350,t,'件待辦'],[655,477,7000+clamp(u,0,120)*2350,u,'封未讀'],[972,267,8000+clamp(s,0,15000)*8,s,'步']];
 const outer=seq(11,i=>[...polar(605,380,510,i*TAU/11+.16),-5000]);
 const border=[[42,129],[1158,129],[1158,663],[42,663]];
 const sites=[...seeds,...outer];
 const out=sites.map(([x,y,w],i)=>{
  let cell=border;
  for(const [j,[a,b,v]] of sites.entries()){
   if(i===j||!cell.length) continue;
   const f=([p,q])=>2*(a-x)*p+2*(b-y)*q-(a*a+b*b-v-x*x-y*y+w);
   cell=cell.flatMap((p,k)=>{
    const q=cell[(k+1)%cell.length],g=f(p),h=f(q);
    const cross=(g<=0)!==(h<=0);
    const v=cross?[p[0]+g/(g-h)*(q[0]-p[0]),p[1]+g/(g-h)*(q[1]-p[1])]:null;
    return [...(g<=0?[p]:[]),...(v?[v]:[])];
   });
  }
  return cell.length>=3?poly(cell,i===1||i%3===0?'#000':'#fff',i===1?'#fff':'#000',3.5):'';
 }).join('');
 return out+tx(46,95,'彼此擠壓的三地',44)+tx(1155,713,'模擬快照',22,{a:'end'})+
 seeds.map(([x,y,,n,k],i)=>pair(x,y+14,n,k,i===2?77:108,center('mono',i===2?'#000':'#fff',7))).join('');
});


