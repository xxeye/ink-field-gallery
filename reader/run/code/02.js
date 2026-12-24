import {item,seq,rect,line,tx,pair,clamp} from './core.js';
export default item('鉛字計數','https://www.si.edu/object/visuele-communicatie-nederland-visual-communication-netherlands-stedelijk-museum-amsterdam%3Achndm_2009-13-1','Crouwel 海報的厘米格是設計依據也是可見印痕。讓字與計數使用同一組座標。',['tasks.todo','tasks.reminders'],'黑白鉛字塊逐一表示待辦和提醒，依蛇行順序在大數字周圍排版','Consolas 粗等寬與正黑體','橫向版心中兩段交錯蛇行與偏右大標','每段以 100 筆為顯示上限，秒讀依靠阿拉伯數字。',d=>{
 const {todo,reminders:r}=d.tasks;
 let art=tx(112,127,'鉛字計數',42)+tx(1110,111,'模擬快照',22,{a:'end',font:'mono'});
 const slots=seq(100,i=>{
  const row=Math.floor(i/20),col=i%20;
  return [115+(row%2===0?col:19-col)*50,185+row*91];
 });
 art+=slots.map(([x,y],i)=>{
  const v=i<clamp(todo,0,100), flagged=i<clamp(r,0,100);
  return (v?rect(x,y,37,60):line(x,y+57,x+37,y+57,3.4))+
    (flagged?rect(x+8,y+9,21,21,v?'#fff':'#000'):'');
 }).join('');
 return art+tx(110,699,todo,82,{font:'mono'})+tx(230,693,'件待辦',30)+
 tx(870,699,r,82,{font:'mono'})+tx(936,693,'則提醒',30);
});



