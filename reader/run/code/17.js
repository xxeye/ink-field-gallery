import {item,seq,rect,tx,pair,center,line,clamp,poly} from './core.js';
export default item('倒生的三角','https://content.wolfram.com/sw-publications/2020/08/statistical-mechanics-cellular-automata.pdf#page=19','Wolfram 的 Rule 90 將左右鄰值做 XOR，三角空洞由每代局部規則形成。',['tasks.todo','tasks.reminders'],'待辦及提醒各控制一側初始種子距中點的距離。以 Rule 90 的 61 代形成倒三角','等寬數字沿機械刻度切口，粗體中文','主圖方向向下，數字從兩個起始種子進入','單憑圖樣難以讀回原數值，種子偏移可由第零列逆讀，越出左右邊緣後依零邊界規則消失。',d=>{
 const {todo:t,reminders:r}=d.tasks;
 let row=new Uint8Array(137);
 const at=62-clamp(Math.floor(t),0,60),bt=73+clamp(Math.floor(r*4),0,61);
 row[at]=row[bt]=1;
 let ink='';
 for(let y=0;y<61;y++){
  for(let x=0;x<row.length;x++) if(row[x]) ink+=rect(51+x*7.95,222+y*7.1,8,7.15);
  row=Uint8Array.from(row,(_,i)=>(row[i-1]||0)^(row[i+1]||0));
 }
 const x1=55+at*7.95,x2=55+bt*7.95;
 return ink+tx(58,76,'倒生的三角',44)+tx(1144,105,'規則 90／模擬',23,{a:'end',font:'mono'})+
 pair(328,158,t,'件待辦',88,center('mono'))+
 pair(923,158,r,'則提醒',88,center('mono'))+
 line(328,203,x1,219,4)+line(923,203,x2,219,4)+
 tx(1145,727,'第 60 代',29,{a:'end',font:'mono'})+line(55,687,1145,687,3);
});


