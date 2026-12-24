import {item,seq,rect,path,circ,pair,tx,center,clamp} from './core.js';
function hilbert(index){
 let x=0,y=0;
 for(let size=1,t=index;size<8;size*=2,t>>=2){
  const rx=1&(t>>1),ry=1&(t^rx);
  if(!ry){ if(rx){ x=size-1-x;y=size-1-y; } [x,y]=[y,x]; }
  x+=size*rx;y+=size*ry;
 }
 return [322+x*79,126+y*75];
}
export default item('折入一天','https://perso.uclouvain.be/jean-francois.remacle/LMECA2170/CS-2006-07.pdf','Hamilton 討論 Hilbert 索引的鄰近性與索引到格點的轉換。用固定階數把一天折進方形。',['simulated_daily.sleep_hours','simulated_daily.calendar_hours'],'每格代表 22.5 分鐘，睡眠從第一格算起，行程緊接著使用相鄰索引','Consolas 粗等寬與重字重正黑體','中間方形折線由兩側註記直接接進起點和轉段','睡眠與行程僅有總量。連續時段是為了顯示而排的模擬序列，格點是近似量化。',d=>{
 const {sleep_hours:s,calendar_hours:c}=d.simulated_daily;
 const p=seq(64,hilbert);
 const split=clamp(Math.round(s/24*64),1,63),end=clamp(split+Math.round(c/24*64),split+1,64);
 const marker=p[split-1],dest=p[end-1];
 return path(p,'#000',3)+path(p.slice(0,split),'#000',22)+
 path(p.slice(split-1,end),'#000',8)+p.slice(split,end).map(([x,y])=>circ(x,y,10,'#fff','#000',4)).join('')+
 circ(...marker,18,'#fff','#000',5)+circ(...dest,14)+
 tx(69,93,'折入一天',39)+pair(69,206,s,'小時睡眠',74,{font:'mono'})+
 pair(1130,590,c,'小時行程',74,{font:'mono',a:'end'})+
 path([[207,254],[256,254],[256,126],p[0]],'#000',4)+path([[974,610],[946,610],[946,dest[1]+25],[dest[0],dest[1]+25],dest],'#000',3)+
 tx(1128,704,'每格 22.5 分鐘　／　模擬',21,{a:'end',font:'mono'});
});


