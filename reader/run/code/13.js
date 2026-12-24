import {item,tx,pair,center,clamp,svgPath} from './core.js';
export default item('熱與電的訪跡','https://paulbourke.org/fractals/clifford/','Bourke 把吸引子的點打進計數網格，再用停留密度顯示；這裡保留兩個以上命中才著墨。',['pi.temperature_c','pi.voltage'],'核心溫度與電壓映射至 Clifford 映射參數，二值化命中密度','斜體 Georgia 描述電壓，重無襯線強調熱度','蠶絲般的斜長輪廓，字體從輪廓兩端切入','參數是藝術映射，不能從紋理反算數值。',d=>{
 const t=d.pi.temperature_c,v=d.pi.voltage, W=278,H=178;
 const a=-1.62-(t-47)*.011,b=1.52,c=1.03,f=.66+(v-5)*.21;
 let x=.11,y=.09;
 const bins=new Uint16Array(W*H);
 for(let i=0;i<122000;i++){
  [x,y]=[Math.sin(a*y)+c*Math.cos(a*x),Math.sin(b*x)+f*Math.cos(b*y)];
  const px=Math.floor(W/2+(x+y*.18)*49),py=Math.floor(H/2+(y-x*.26)*40);
  if(i>30&&px>=0&&px<W&&py>=0&&py<H)bins[py*W+px]++;
 }
 let shapes='';
 for(let i=0;i<bins.length;i++) if(bins[i]>=3){
  const px=(i%W)*4+44,py=Math.floor(i/W)*3.6+84;
  shapes+=`M${px} ${py.toFixed(1)}h4.05v3.65h-4.05z`;
 }
 return svgPath(shapes,'#000','none')+tx(87,125,'熱與電的訪跡',47)+
 pair(102,650,`${t}°`,'樹莓派核心／攝氏',129,{font:'heavy',halo:14})+
 pair(1105,235,v,'伏特',91,{a:'end',font:'italic',halo:14})+tx(1121,704,'模擬快照',22,{a:'end'});
});

