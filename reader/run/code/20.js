import {item,seq,random,line,tx,pair,path,circ,polar,TAU,clamp} from './core.js';
export default item('最短的日常連接','https://www.cs.yale.edu/homes/lans/readings/routing/kruskal-1956.pdf#page=2','Kruskal 以由短到長挑邊，拒絕任何會閉成迴路的邊，形成最短生成樹。',['simulated_daily.steps','simulated_daily.calendar_hours'],'步數和行程時數決定從兩個標注主節點長出的事件點樣本量，全圖用歐氏距離最短生成樹','不同大小的等寬直字與重黑節點','沿左下到右上一路接起的傾斜點網','幾何點是合成標本，樹上的距離與點沒有地理或通勤意義。',d=>{
 const {steps,calendar_hours:c}=d.simulated_daily;
 const rng=random(245);
 const p=[[290,498],[905,257],[563,364]];
 const cloud=(n,x,y,rx,ry)=>seq(n,()=>{
  const [a,b]=polar(0,0,Math.sqrt(rng()),TAU*rng());return [x+a*rx,y+b*ry];
 });
 p.push(...cloud(clamp(Math.round(steps/117),2,75),315,430,215,200),
        ...cloud(clamp(Math.round(c*5),2,60),854,325,218,183),...cloud(15,584,383,164,110));
 const graph=[];
 for(let i=0;i<p.length;i++) for(let j=0;j<i;j++)graph.push([Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]),i,j]);
 graph.sort((a,b)=>a[0]-b[0]);
 const parent=p.map((_,i)=>i);
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
 let edges='';
 for(const [len,i,j] of graph){
  const a=root(i),b=root(j);
  if(a===b)continue;
  parent[a]=b;
  edges+=line(...p[i],...p[j],len>68?6:3.5);
 }
 return edges+p.map(([x,y],i)=>circ(x,y,i<2?13:4.8,i<2?'#fff':'#000','#000',i<2?5:0)).join('')+
 path([[290,514],[290,527],[266,546]],'#000',3.7)+path([[905,241],[919,225]],'#000',3.7)+tx(82,108,'最短的日常連接',54)+tx(1130,697,'最短生成樹／模擬',22,{a:'end'})+
 pair(254,612,steps,'步',98,{font:'mono',halo:15})+
 pair(917,199,c,'小時行程',93,{font:'mono',halo:14});
});


