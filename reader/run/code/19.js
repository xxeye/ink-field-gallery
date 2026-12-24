import {item,random,path,line,tx,pair,clamp,seq,circ} from './core.js';
const roads=[
 [[65,581],[302,487],[526,437],[738,359],[1137,200]],
 [[120,164],[335,302],[568,339],[838,546],[1104,648]],
 [[434,129],[526,437],[581,594],[694,688]],
 [[335,302],[568,339],[608,223],[916,169]],
 [[127,675],[344,581],[581,594],[838,546],[1058,440]]
];
function length(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
function at(road,t){
 const l=road.slice(1).map((p,i)=>length(road[i],p));
 let rest=t*l.reduce((a,b)=>a+b,0);
 let i=0;
 while(i<l.length-1&&rest>l[i])rest-=l[i++];
 const p=road[i],q=road[i+1],k=rest/l[i];
 return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,(q[1]-p[1])/l[i],(p[0]-q[0])/l[i]];
}
export default item('地址借給事件','https://wellcomecollection.org/works/uqa27qrt/items?canvas=11&page=2&shouldScrollToCanvas=true','Snow 的原始地圖沿街放置細短事件記號，事件及定位共用同一張圖。',['simulated_daily.mail_total','tasks.todo'],'郵件短劃分布在南斜線，待辦沿北斜線。順序等距鋪放、未讀用加長記號','平直大數字與隨道路傾斜的地名','不規則路網有兩條穿畫面的資訊街','底圖及落點為合成座標，不能用來定位人物。每類最多顯示 120 筆。',d=>{
 const t=d.simulated_daily.mail_total,u=d.simulated_daily.mail_unread,p=d.tasks.todo;
 let art=roads.map((r,i)=>path(r,'#000',i<2?13:4)).join('')+roads.slice(0,2).map(r=>path(r,'#fff',4.8)).join('');
 for(const [r,count,unread] of [[roads[0],t,u],[roads[1],p,0]]){
  art+=seq(clamp(count,0,120),i=>{
   const [x,y,a,b]=at(r,.05+.9*i/Math.max(1,count-1)),h=i<unread?29:15;
   return line(x+a*8,y+b*8,x+a*(8+h),y+b*(8+h),i<unread?4.5:3);
  }).join('');
 }
 return art+tx(68,91,'地址借給事件',50)+tx(1137,100,'合成路網／模擬',22,{a:'end'})+
 tx(702,374,'郵件街',28,{rot:-20,halo:9})+tx(590,370,'待辦路',28,{rot:37,halo:9})+
 pair(1069,321,t,'封郵件',88,{a:'end',font:'mono',halo:12})+
 pair(1003,668,p,'件待辦',88,{a:'end',font:'mono',halo:10})+
 tx(92,717,`長劃表示未讀　${u} 封`,29,{halo:8});
});


