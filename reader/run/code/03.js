import {item,seq,line,tx,group,clamp} from './core.js';
export default item('呼吸字寬','https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview','OpenType 規格將寬度與粗度視為獨立設計軸。本輪測試離線字形的水平仿射伸縮。',['simulated_daily.sleep_hours','simulated_daily.calendar_hours'],'睡眠及行事曆時數分別控制數字列的字面寬度與筆畫粗度','Georgia 襯線與 Arial Black 黑體交錯','字寬往左右相反方向拉伸的雙行對讀','水平縮放是對系統字形的仿射轉換，未使用可變字型。',d=>{
 const {sleep_hours:s,calendar_hours:c}=d.simulated_daily;
 const stripe=(v,y,x,sgn)=>seq(Math.floor(clamp(v,1,14)*3),i=>line(x+sgn*i*17,y,x+sgn*i*17,y+42,i%3===0?5:2)).join('');
 const scale=v=>.65+clamp(v,0,14)*.075;
 return tx(90,100,'呼吸字寬',42)+tx(1110,96,'模擬快照',21,{a:'end'})+
 group(tx(0,0,s,245,{font:'serif',w:s>=6?750:400}),`translate(93 351) scale(${scale(s)} 1)`)+
 stripe(s,217,1090,-1)+tx(1090,309,'小時睡眠',31,{a:'end'})+
 line(91,411,1110,411,4)+stripe(c,484,110,1)+tx(110,586,'小時行程',31)+
 group(tx(0,0,c,234,{font:'heavy',w:c>=6?900:600,a:'end'}),`translate(1097 649) scale(${scale(c)} 1)`);
});


