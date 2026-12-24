import {item,seq,tx,pair,center,path,ellipse} from './core.js';
export default item('熱源地名','https://giscience-research.github.io/geog281a/readings/wk5/Imhof-1975.pdf','Imhof 把地圖標注與周圍線條一起安排，字形、標注位置與可留出的空間同樣重要。',['pi.temperature_c','weather.temperature_c'],'室外與核心溫度控制兩股高斯峰；等值線沿試算高度場追蹤','Georgia 粗襯線數字與本機正黑體','上落雙峰的斜向地圖，數字坐在峰區','兩點樣本生成的合成地形，沒有實測空間溫度分布。',d=>{
 const a=d.pi.temperature_c,b=d.weather.temperature_c;
 const field=(x,y)=>Math.max(1,a)*Math.exp(-(((x-820)/230)**2+((y-290)/162)**2))+
  Math.max(1,b)*Math.exp(-(((x-315)/240)**2+((y-480)/150)**2));
 let contours='';
 for(let y=125;y<685;y+=9) for(let x=38;x<1160;x+=9){
  const p=[[x,y],[x+9,y],[x+9,y+9],[x,y+9]];
  const v=p.map(([u,w])=>field(u,w));
  const min=Math.min(...v),max=Math.max(...v);
  for(let h=Math.max(3,Math.ceil(min/3)*3);h<max;h+=3){
   const cross=[];
   for(let j=0;j<4;j++){
    const k=(j+1)%4;
    if((v[j]<h)!==(v[k]<h)){
     const t=(h-v[j])/(v[k]-v[j]);
     cross.push(p[j].map((u,n)=>u+t*(p[k][n]-u)));
    }
   }
   if(cross.length>=2) contours+=path(cross.slice(0,2),'#000',2.6);
   if(cross.length===4) contours+=path(cross.slice(2),'#000',2.6);
  }
 }
 return contours+ellipse(322,475,95,63,'#fff')+ellipse(821,279,110,71,'#fff')+tx(73,97,'熱源地名',45)+pair(322,498,`${b}°`,'板橋氣溫',88,center('serif','#000',13))+
 pair(821,303,`${a}°`,'樹莓派核心',102,center('serif','#000',13))+
 tx(1115,704,'攝氏　／　模擬快照',22,{a:'end'});
});


