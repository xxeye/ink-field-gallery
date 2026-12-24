import {item,tx,pair,seq,path,TAU,poly,center,line} from './core.js';
import { days } from './synthetic.js';
function series(values){
 const n=values.length;
 const waves=seq(n,k=>values.reduce(([re,im],v,j)=>{
  const t=-TAU*k*j/n;return [re+v*Math.cos(t)/n,im+v*Math.sin(t)/n];
 },[0,0]));
 return (t,k)=>waves.slice(1,k+1).reduce((sum,[r,i],j)=>sum+2*(r*Math.cos(TAU*(j+1)*t/n)-i*Math.sin(TAU*(j+1)*t/n)),waves[0][0]);
}
export default item('七日諧波','https://www.diwww.dspguide.com/ch8/8.htm','Steven W. Smith 的 DFT 教材把週期取樣分解成有振幅與相位的正餘弦。展示逐步納入三組頻率的重建。',['simulated_daily.sleep_hours','pi.temperature_c'],'最近一筆樣本由原始快照給定，其餘來自合成七日資料。上下紙帶分別畫睡眠、核心溫度的三階傅立葉重建','上帶 Georgia 襯線，下帶 Consolas 數字','上方保留七日標尺，兩條不同節奏的波在頁面上相遇','七點離散資料可完整重建；畫出的中間值與週期接合是數學插值。',d=>{
 const sleep=d.simulated_daily.sleep_hours,temp=d.pi.temperature_c;
 const upper=series([...days.slice(0,6).map(x=>x.sleep),sleep]);
 const lower=series([...days.slice(0,6).map(x=>x.temp),temp]);
 const plot=(f,y,mean,scale)=>seq(3,i=>{
  const point=(j,offset)=>{const t=6*j/175;return [74+t*147,y-(f(t,i+1)-mean)*scale+offset];};
  const p=seq(176,j=>point(j,0));
  return i===2?poly([...p,...seq(176,j=>point(175-j,23))],'#000','none'):path(p,'#000',3.1);
 }).join('');
 let art=tx(84,108,'七日諧波',57)+tx(1125,102,'模擬七日',24,{a:'end'});
 art+=days.map(({date},i)=>tx(75+i*147,182,date,23,{font:'mono',a:i===0?'start':'middle'})).join('');
 return art+plot(upper,322,7,41)+plot(lower,541,52,12)+
 pair(1127,316,sleep,'小時睡眠',74,{a:'end',font:'serif',halo:10})+
 pair(1127,552,`${temp}°`,'核心攝氏',77,{a:'end',font:'mono',halo:10})+line(75,682,1127,682,3);
});


