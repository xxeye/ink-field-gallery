import {item,seq,tx,poly,rect,group,clamp} from './core.js';
const glyphs=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
function number(value,x,y,scale,ink){
 const shapes={
  a:[[10,0],[102,0],[119,16],[97,39],[19,39],[0,20]],
  b:[[102,3],[124,19],[124,98],[106,117],[86,97],[86,41]],
  c:[[106,116],[124,135],[124,218],[105,239],[86,213],[86,140]],
  d:[[20,201],[98,201],[117,222],[100,241],[15,241],[0,224]],
  e:[[19,119],[40,141],[40,200],[21,222],[0,209],[0,139]],
  f:[[16,12],[40,39],[40,95],[18,117],[0,98],[0,29]],
  g:[[20,99],[99,99],[117,121],[100,140],[18,140],[0,121]]
 };
 return group(String(Math.abs(Math.round(value))).split('').map((c,i)=>group([...glyphs[+c]].map(s=>poly(shapes[s],ink,'none')).join(''),`translate(${143*i} 0)`)).join(''),`translate(${x} ${y}) scale(${scale})`);
}
export default item('熱度鉛塊','https://www.moma.org/collection/works/86484','Weingart 的 Typographic Process 將字與排印的實體排列一起推到版面前景。這裡讓兩組向量數碼本身形成主畫面。',['pi.temperature_c','weather.temperature_c'],'數值決定巨型七段字形，下方斜切墨面的落差也依兩個溫度差更新','自製實心切角七段向量字，搭配正黑中文標注','巨大正負字形跨越兩塊斜切版面，先看數字再找單位','巨字取整數；可讀標注保留原值，實作僅處理基準附近的正溫度排版。',d=>{
 const p=d.pi.temperature_c,w=d.weather.temperature_c;
 const split=clamp(566+(p-w)*2.6,530,705);
 const shade=poly([[0,276],[split,177],[split-90,760],[0,760]],'#000','none');
 return shade+
 tx(53,108,'熱度鉛塊',66)+tx(1146,101,'模擬快照',25,{a:'end'})+
 number(p,56,335,1.45,'#fff')+number(w,713,241,1.48,'#000')+
 tx(58,732,`核心攝氏 ${p}°`,33,{c:'#fff'})+tx(1100,675,`室外攝氏 ${w}°`,33,{a:'end'});
});

