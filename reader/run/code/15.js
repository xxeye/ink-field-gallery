import {item,tx,pair,center,svgPath,circ,clamp,TAU} from './core.js';
export default item('雙源波痕','https://annex.exploratorium.edu/xref/exhibits/water_waves.html','Exploratorium 的水槽讓兩個點源疊加圓波，可見相長與相消在平面上分區。',['claude.weekly_remaining_pct','gpt.weekly_remaining_pct'],'兩種週額度各控制一個點源的波長，合成波振幅跨過固定閾值後著墨','重黑數字，兩個波心符號置中對正','傾斜雙焦全頁波場，數值貼在發波中心','二值波痕屬藝術映射，並未模擬硬體或服務。',d=>{
 const a=d.claude.weekly_remaining_pct,b=d.gpt.weekly_remaining_pct;
 const p=[268,264],q=[896,491];
 const wavelength=v=>37+clamp(v,0,100)*1.22;
 let boxes='';
 for(let y=115;y<684;y+=2){
  let run=-1;
  for(let x=44;x<=1156;x+=2){
   const r=Math.hypot(x-p[0],y-p[1]),s=Math.hypot(x-q[0],y-q[1]);
   const wave=Math.cos(TAU*r/wavelength(a))+Math.cos(TAU*s/wavelength(b));
   const ink=x<1156 && wave>.61 && r>103 && s>114;
   if(ink&&run<0)run=x;
   if(!ink&&run>=0){boxes+=`M${run} ${y}h${x-run}v2h-${x-run}z`;run=-1;}
  }
 }
 return svgPath(boxes,'#000','none')+tx(52,83,'雙源波痕',53)+tx(1141,78,'週額度／模擬快照',22,{a:'end'})+
 circ(...p,90,'#fff','#000',4)+circ(...q,101,'#fff','#000',4)+
 pair(...[p[0],p[1]+15],`${a}%`,'Claude',73,center('heavy'))+
 pair(...[q[0],q[1]+15],`${b}%`,'GPT',76,center('heavy'));
});


