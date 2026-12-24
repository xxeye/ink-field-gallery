import {item,tx,line,path,rect,circ,clamp,seq} from './core.js';
import { events } from './synthetic.js';
const clock=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
export default item('並行生活譜','https://static.cse.iitk.ac.in/users/amit/books/marey-1895-movement.html','Marey 的原始圖版將腳與地面的接觸期記在同一時間座標，讓離散事件保有位置和跨度。',['simulated_daily.steps','simulated_daily.calendar_hours'],'橫向時間固定。步數控制步行脈衝，行程時數按原時長比例重算四段持續時間','Consolas 等寬時間與粗黑中文','從左上到右下三條各有節奏的聲部','事件起點與原始分段為合成補充資料。修改總行程時只重算時長，可能產生重疊。',d=>{
 const {calendar_hours:c,steps:s}=d.simulated_daily, X=m=>126+m*0.69;
 const rows={睡眠:275,行程:437,步行:598};
 let out=tx(100,104,'並行生活譜',56)+tx(1117,102,'24 小時／模擬快照',24,{a:'end'});
 for(const [k,y] of Object.entries(rows)){
  out+=line(126,y,1119,y,3)+tx(125,y-72,k,30);
 }
 for(const m of [0,360,720,1080,1440]){
  out+=line(X(m),175,X(m),646,2.6)+tx(X(m),689,clock(m),21,{a:m===0?'start':m===1440?'end':'middle',font:'mono'});
 }
 for(const e of events){
  const y=rows[e.kind], x=X(e.start);
  const duration=e.minutes*(e.kind==='行程'?c/6.5:e.kind==='睡眠'?d.simulated_daily.sleep_hours/7.2:1), end=X(Math.min(1440,e.start+duration));
  if(e.kind==='行程') out+=rect(x,y-35,Math.max(0,end-x),35)+line(x,y-51,x,y+17,5);
  else if(e.kind==='睡眠') out+=path([[x,y],[x,y+20],[(x+end)/2,y+67],[end,y+20],[end,y]],'#000',7);
  else out+=seq(clamp(Math.round(s/240),1,42),i=>line(x+i*4.4,y,x+i*4.4,y-(i%3===0?38:21),2.4)).join('')+circ(x,y,6);
 }
 return out+tx(397,250,d.simulated_daily.sleep_hours+' 小時',54,{font:'mono',halo:7})+
 tx(1114,399,`${c} 小時`,54,{font:'mono',a:'end',halo:7})+tx(1109,571,`${s} 步`,64,{font:'mono',a:'end',halo:7});
});


