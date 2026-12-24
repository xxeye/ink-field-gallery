import {item,seq,polar,circ,tx,pair,center,clamp} from './core.js';
export default item('步數種盤','https://doi.org/10.1016/0025-5564(79)90080-4','Vogel 以黃金角與平方根半徑近似種子排列，讓新增種子維持近似等面積密度。',['simulated_daily.steps','simulated_daily.mail_unread'],'每 20 步一顆種子，未讀數從外緣回數並以空心環表示','Georgia 大襯線與正黑體','偏左的黑色種盤與右側擴展的單粒種子','單位為 20 步，步數畫到 12000 為止。未讀只是借用最外側種子位置。',d=>{
 const {steps:s,mail_unread:u}=d.simulated_daily;
 const n=clamp(Math.round(s/20),0,600), cx=473,cy=393;
 let art=seq(n,i=>{
  const a=i*Math.PI*(3-Math.sqrt(5)), r=Math.sqrt(205**2+22**2*(i+1));
  const [x,y]=polar(cx,cy,r,a);
  const px=cx+(x-cx)*.88,py=cy+(y-cy)*.65;
  return i>=n-u?circ(px,py,8,'#fff','#000',4):circ(px,py,7.4);
 }).join('');
 return art+tx(80,109,'步數種盤',53)+tx(1119,106,'一粒代表 20 步／模擬',23,{a:'end'})+
 pair(cx,415,s,'步',106,center('serif'))+
 circ(945,531,12,'#fff','#000',4)+pair(1117,554,u,'空心／未讀',74,{a:'end',font:'mono',halo:9});
});



