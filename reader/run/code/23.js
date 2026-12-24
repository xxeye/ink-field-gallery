import {item,seq,tx,pair,line,rect,path,clamp,TAU,circ} from './core.js';
export default item('板橋晨版','https://www.pentagram.com/work/stern?page=1&rel=search','Pentagram 的 Stern 改版用不對等的圖像尺度與欄線維持編輯節奏。實驗將資料本身放在頭條，並以刻印替代插圖。',['weather.temperature_c','simulated_daily.mail_unread'],'板橋氣溫驅動主欄等距尺度上的指針位置，未讀控制第二欄直排郵件印痕','Georgia 頭條襯線數字與正黑中文，Consolas 日期','通欄報頭下有偏左的頭條，靠右的手記跨欄落在一組印痕上','板橋天氣與私人活動皆為快照資料，刻度只涵蓋 0 到 40°C。',d=>{
 const c=d.weather.temperature_c,m=d.simulated_daily.mail_unread;
 const x=78+clamp(c,0,40)*14.1;
 let art=tx(62,92,'板橋晨版',58)+tx(1137,90,d.date+'　／　模擬快照',24,{font:'mono',a:'end'})+
 line(63,119,1138,119,8)+line(63,134,1138,134,2.8)+line(704,164,704,637,3.6)+
 tx(66,209,'今日氣溫',41)+tx(66,255,d.weather.condition,29)+
 tx(60,469,`${c}°`,251,{font:'serif'})+tx(595,452,'攝氏',31,{a:'end'});
 art+=seq(41,i=>{
  const u=78+i*14.1;
  return line(u,574,u,574-(i%5===0?27:12),i%5===0?4:2.5)+(i%10===0?tx(u,611,i,23,{a:'middle',font:'mono'}):'');
 }).join('')+rect(x-5,522,10,55)+circ(x,520,9);
 art+=tx(756,210,'收件手記',35)+pair(758,343,m,'封未讀',135,{font:'heavy'})+
 tx(1114,386,`共 ${d.simulated_daily.mail_total} 封`,28,{a:'end'})+
 seq(clamp(d.simulated_daily.mail_total,0,100),i=>{
  const col=i%14,row=Math.floor(i/14), a=762+col*26,b=415+row*24;
  return i<m?rect(a,b,15,17):line(a,b+15,a+15,b+15,3.1);
 }).join('');
 return art+line(63,641,1138,641,5)+tx(69,704,`昨晚睡 ${d.simulated_daily.sleep_hours} 小時`,28)+
 tx(1135,704,`今日行程 ${d.simulated_daily.calendar_hours} 小時`,28,{a:'end'});
});

