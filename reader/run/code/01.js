import {item,seq,polar,poly,TAU,tx,pair,rect,center,clamp} from './core.js';
export default item('黑紙剪字','https://www.moma.org/collection/works/2724','Albers 的組合模板用少數可重組的幾何元件造字，這裡改用黑紙與字洞的正負形。',['simulated_daily.mail_total','simulated_daily.mail_unread'],'郵件總量擴大輪廓，未讀比例改變邊緣的起伏幅度','Arial Black 粗體與白色大字','單一偏心黑塊中的反白剪字','輪廓是藝術映射，未讀數超過總量時比例會限縮。',d=>{
 const {mail_total:t,mail_unread:u}=d.simulated_daily, ratio=clamp(u/Math.max(t,1),0,1);
 const edge=seq(240,i=>{
  const a=i*TAU/240;
  const m=1+(0.045+ratio*.16)*Math.cos(5*a+.6)+.05*Math.sin(9*a);
  const [x,y]=polar(590,375,(1+Math.min(t,90)/400)*m,a);
  return [590+(x-590)*440,375+(y-375)*215];
 });
 return rect(0,0,1200,760,'#fff')+poly(edge,'#000','none')+
 tx(79,126,'未讀浮島',45)+pair(584,433,u,'封未讀',238,center('heavy','#fff'))+
 pair(1107,626,t,'封郵件',70,{a:'end',font:'serif'})+tx(78,706,'模擬快照',21);
});

