import {item,seq,poly,line,tx,pair,circ,clamp,TAU} from './core.js';
import { days } from './synthetic.js';
export default item('一週的沉積切面','https://www.cambridge.org/core/services/aop-cambridge-core/content/view/085E6BEDC4FD45EE330E23395E387F3F/S0007087423000122a.pdf/div-class-title-representing-noise-stacked-plots-and-the-contrasting-diplomatic-ambitions-of-radio-astronomy-and-post-punk-div.pdf#page=8','圖版收錄 Craft 原始論文的 CP1919 堆疊序列。平移基線讓不同期的形態仍能比較。',['simulated_daily.mail_total','simulated_daily.steps'],'每日步數決定主脊高度，郵件數決定次脊高度，並在主脊線外標出最新值','等寬日期階梯與大小反差襯線數字','由左上早期薄片堆向右下粗黑近期切面','每日脊線是由兩個總量合成的地層，每日事件並無完整取樣。',d=>{
 const recent={...days.at(-1),steps:d.simulated_daily.steps,mail:d.simulated_daily.mail_total};
 const history=[...days.slice(0,-1),recent];
 let art=tx(63,101,'一週的沉積切面',49)+tx(1144,99,'七日模擬快照',23,{a:'end'});
 for(let i=0;i<history.length;i++){
  const {date,steps,mail}=history[i], y=219+i*69,x=154+i*17;
  const wave=seq(181,j=>{
   const t=j/180;
   return [x+t*622,y-clamp(steps/95,0,142)*Math.exp(-((t-.39-i*.012)**2)*38)*(0.93+.07*Math.cos(t*TAU*9))
                     -clamp(mail*1.4,0,120)*Math.exp(-((t-.76+i*.009)**2)*77)*(0.88+.12*Math.sin(t*TAU*13))];
  });
  art+=poly([...wave,[x+622,y+11],[x,y+11]],i===6?'#000':'#fff','#000',i===6?5:3.5);
  art+=tx(x-18,y+5,date,23,{font:'mono',a:'end'});
  if(i===6){
   art+=line(876,y+5,1038,y+5,4)+circ(876,y+5,5)+tx(1115,556,recent.steps,83,{a:'end',font:'serif'})+
   tx(1118,592,'步',26,{a:'end'})+tx(1109,675,`${recent.mail} 封郵件`,33,{a:'end',font:'mono'});
  }
 }
 return art;
});


