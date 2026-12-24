import {item,seq,poly,path,line,tx,pair,circ,clamp,center} from './core.js';
export default item('數字標本切片','https://www.biodiversitylibrary.org/bibliography/102214','Haeckel 的自然形態圖版將外形與描述配對，利用清楚輪廓與可複查的細節分層閱讀。',['pi.temperature_c','pi.memory_pct'],'核心溫度決定中軸可見節點數，記憶體佔比決定開展幅度，主輪廓由兩條帶脈邊緣包覆','等寬節點數、Georgia 記憶體字','縱向標本與兩條測量引線，讀值位於不同高度','示意外形依固定函數產生。節點是溫度的整數映射，幅寬有固定限制。',d=>{
 const heat=d.pi.temperature_c,mem=d.pi.memory_pct,n=clamp(Math.round(heat),10,85);
 const span=clamp(146+mem*2.8,100,342);
 const x=t=>582+76*Math.sin(t*Math.PI)*Math.cos(t*4.1);
 const y=t=>115+t*554;
 const width=t=>Math.sin(Math.PI*t)**.8*span*(.95+.11*Math.cos(t*35));
 const edge=(t,s)=>[x(t)+width(t)*s,y(t)];
 const left=seq(151,i=>edge(i/150,-1)),right=seq(151,i=>edge(i/150,1));
 let art=poly([...left,...right.reverse()],'#fff','#000',5)+path(seq(111,i=>[x(i/110),y(i/110)]),'#000',5);
 art+=seq(n,i=>{
  const t=(i+2)/(n+3), u=Math.min(.996,t+.05), [lx,ly]=edge(u,-1),[rx,ry]=edge(u,1), c=x(t),z=y(t);
  const rib=(a,b)=>path(seq(10,j=>{const k=j/9;return [c+(a-c)*k,z+(b-z)*k+(1-k)*k*38];}),'#000',i%5===0?3.2:1.75);
  return rib(lx,ly)+rib(rx,ry)+circ(c,z,i%5===0?5:2.5);
 }).join('');
 const a=.37,b=.66, rightAt=edge(a,1),leftAt=edge(b,-1);
 return art+path([rightAt,[923,rightAt[1]],[923,292],[1107,292]],'#000',4)+
 path([leftAt,[280,leftAt[1]],[280,587],[73,587]],'#000',4)+
 tx(66,92,'數字標本切片',46)+tx(1141,714,'合成標本／模擬',23,{a:'end'})+
 pair(1101,238,`${heat}°`,'核心攝氏',89,{font:'mono',a:'end'})+
 pair(73,558,`${mem}%`,'記憶體',87,{font:'serif',halo:11});
});


