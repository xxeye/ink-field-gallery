import {item,random,svgPath,tx,center,rect,clamp,ellipse} from './core.js';
export default item('雙槽培養','https://www.karlsims.com/rd.html','Sims 的教學提供 Gray–Scott 方程、離散 Laplacian 和供給率及移除率的典型範圍。',['pi.memory_pct','pi.disk_pct'],'記憶體佔用改變反應供給率，磁碟佔用改變移除率，兩側共用擴散格','Consolas 粗等寬，左黑右白','滿版培養膜，兩個巨字輪廓鏤出相反底色','樣本值是方程參數的視覺對照，紋理可形變或消失。',d=>{
 const m=d.pi.memory_pct,p=d.pi.disk_pct,w=160,h=100,N=w*h;
 let a=new Float32Array(N).fill(1),b=new Float32Array(N),na=new Float32Array(N),nb=new Float32Array(N);
 const rand=random(403);
 for(let i=0;i<40;i++){
  const x=5+Math.floor(rand()*(w-10)),y=5+Math.floor(rand()*(h-10));
  for(let j=-2;j<=2;j++) for(let k=-2;k<=2;k++){
   const at=(y+j)*w+x+k;a[at]=.48;b[at]=.27;
  }
 }
 for(let t=0;t<279;t++){
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
   const i=y*w+x,u=a[i],v=b[i];
   const lap=(z,c)=>-.95*c+.19*(z[i-1]+z[i+1]+z[i-w]+z[i+w])+.0475*(z[i-w-1]+z[i-w+1]+z[i+w-1]+z[i+w+1]);
   const f=.036+clamp(m,0,100)*.00048+(x>w/2?.009:0),k=.057+clamp(p,0,100)*.00033;
   const uvv=u*v*v;
   na[i]=u+lap(a,u)-uvv+f*(1-u);nb[i]=v+.5*lap(b,v)+uvv-(f+k)*v;
  }
  [a,na]=[na,a];[b,nb]=[nb,b];
 }
 let black='',white='';
 for(let y=0;y<h;y++) for(let x=0;x<w;x++){
  const right=x>=w/2, dye=b[y*w+x]>.14;
  if(!dye) continue;
  const box=`M${x*7.5} ${y*7.6}h7.51v7.61h-7.51z`;
  if(right)white+=box;else black+=box;
 }
 return rect(600,0,600,760)+svgPath(black,'#000','none')+svgPath(white,'#fff','none')+
 ellipse(305,408,185,99,'#fff')+ellipse(895,292,188,98,'#000')+
 tx(58,83,'雙槽培養',46,{halo:10})+tx(1150,714,'模擬快照',22,{a:'end',c:'#fff',halo:8})+
 tx(305,443,`${m}%`,137,center('mono'))+tx(305,490,'記憶體',28,center())+
 tx(895,324,`${p}%`,137,center('mono','#fff'))+tx(895,369,'磁碟',28,center('sans','#fff'));
});


