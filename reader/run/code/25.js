import {item,seq,arc,polar,line,path,poly,ellipse,circ,pair,tx,center,clamp,TAU} from './core.js';
import { events } from './synthetic.js';
export default item('生活時輪','https://www.moma.org/audio/4020','Lupi 與 Posavec 的第十四週明信片以行程作為抽象圖形資料。本輪把活動跨度與一眼讀時的資訊放在共同時面。',['simulated_daily.sleep_hours','simulated_daily.calendar_hours','time'],'睡眠與行程在各自弧形軌道標出起點與終點，時針指向快照時間，步行事件顯示為短放射印痕','Consolas 時刻和 Georgia 數值，黑底時心','24 小時刻圈圍住時刻，左右由各自軌道引線接出','事件時段來自合成日程，調整總行程按原比例改時長。八方刻度表示 24 小時而非 12 小時。',d=>{
 const {sleep_hours:s,calendar_hours:c,steps}=d.simulated_daily;
 const [h,m]=d.time.split(':').map(Number);
 const now=(h*60+m)/1440*TAU-Math.PI/2;
 const cx=601,cy=373;
 const ang=m=>m/1440*TAU-Math.PI/2;
 const point=(r,a)=>polar(cx,cy,r,a);
 let art=circ(cx,cy,246,'none','#000',3.2)+circ(cx,cy,140)+
 tx(56,95,'生活時輪',55)+tx(1138,704,d.date+'　／　模擬快照',23,{a:'end',font:'mono'});
 for(let i=0;i<48;i++){
  const a=i*TAU/48-Math.PI/2, span=i%6===0;
  art+=line(...point(span?246:254,a),...point(span?277:265,a),span?4.4:2.8);
  if(span){
   const [x,y]=point(311,a);
   art+=tx(Math.round(x),Math.round(y+8),String(i/2).padStart(2,'0'),23,center('mono'));
  }
 }
 for(const e of events){
  const a=ang(e.start), end=ang(Math.min(1440,e.start+e.minutes*(e.kind==='行程'?c/6.5:e.kind==='睡眠'?s/7.2:1)));
  if(e.kind==='步行'){
   art+=seq(clamp(Math.round(steps/540),1,18),i=>{
    const q=a+(end-a)*i/18;
    return line(...point(181,q),...point(i%2===0?204:196,q),3);
   }).join('');
  }else{
   const r=e.kind==='睡眠'?221:187;
   if(end>a) art+=arc(cx,cy,r,a,end,'#000',e.kind==='睡眠'?22:13);
   art+=circ(...point(r,a),7,'#fff','#000',3.5);
  }
 }
 art+=line(...point(144,now),...point(169,now),6)+poly([point(174,now),point(161,now-.044),point(161,now+.044)],'#000','none');
 return art+tx(601,384,d.time,68,center('mono','#fff'))+tx(601,429,'快照時刻',23,center('sans','#fff'))+
 pair(105,498,c,'小時行程',99,{font:'serif'})+path([[272,523],[326,523],[326,449],[358,449]],'#000',3.5)+
 pair(1101,319,s,'小時睡眠',111,{font:'serif',a:'end'})+path([[845,326],[885,326],[885,412],[1057,412]],'#000',3.5)+
 tx(121,648,`${steps} 步`,44,{font:'mono'})+tx(122,683,'三段步行脈衝',24);
});



