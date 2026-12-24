import {item,seq,path,tx,pair,clamp,circ,center} from './core.js';
export default item('風穿過數字','https://www.cs.ubc.ca/~rbridson/docs/bridson-siggraph2007-curlnoise.pdf','Bridson 等用勢函數的旋度產生不可壓縮向量場。這裡用可解析的雙渦勢函數取代雜訊。',['pi.fan_rpm','weather.temperature_c'],'風扇轉速控制左渦強度，室外溫度控制右渦強度；流線以中點法積分','Consolas 等寬和 Georgia 襯線形成大小對比','急速向右的流線穿越左右兩個標注眼','向量場由樣本參數生成。風向與速度不代表量測。',d=>{
 const rpm=d.pi.fan_rpm,temp=d.weather.temperature_c;
 const centers=[[413,363,clamp(rpm,0,6500)/4.7,138],[852,450,-clamp(temp,-15,50)*26,143]];
 function velocity(x,y){
  let dx=1.9,dy=-.33;
  for(const [cx,cy,a,r] of centers){
   const u=x-cx,v=y-cy, g=a*Math.exp(-(u*u+v*v)/(2*r*r))/(r*r);
   dx-=v*g;dy+=u*g;
  }
  return [dx,dy];
 }
 const stream=(x,y)=>{
  const p=[[x,y]];
  for(let i=0;i<550;i++){
   const [u,v]=velocity(x,y);
   const [a,b]=velocity(x+u,y+v);
   x+=2*a;y+=2*b;
   if(x>1170||x<30||y<125||y>650)break;
   p.push([x,y]);
  }
  return p.filter((_,i)=>i%4===0);
 };
 const lines=seq(48,i=>stream(36,132+i*10.85)).filter(p=>p.length>1);
 return lines.map((p,i)=>path(p,'#000',i%5===0?4.2:2.5)).join('')+
 tx(61,99,'風穿過數字',56)+tx(1142,703,'模擬快照',22,{a:'end'})+
 pair(413,369,rpm,'風扇轉速／轉每分',100,center('mono','#000',19))+
 pair(852,465,`${temp}°`,'室外攝氏',112,center('serif','#000',17));
});

