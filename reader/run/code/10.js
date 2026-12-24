import {item,seq,random,line,tx,pair,center,circ,clamp,rect} from './core.js';
export default item('根系待辦','https://www.algorithmicbotany.org/papers/colonization.egwnp2007.html','Runions 等讓枝端往其鄰近的吸引點群前進，到達的吸引點退出，枝節從共享空間競爭而生。',['tasks.todo','tasks.review'],'待辦控制左冠吸引點個數；待審控制右冠吸引點，兩根各自逐段朝最近點群成長','Arial Black 樹根大字，粗黑字映在地平線下','上方枝冠往上展開，下方是兩號根部的反白標示','每個待辦經倍率化以維持枝冠連續。枝數不等於事件數。',d=>{
 const {todo,review}=d.tasks,r=random(12);
 const root=[324,551], root2=[870,551];
 let attract=[...seq(clamp(todo,0,110)*5,()=>[90+r()*505,126+r()*390]),...seq(clamp(review,0,30)*14,()=>[665+r()*450,174+r()*340])];
 const nodes=[root,root2], segments=[];
 for(let it=0;it<65;it++){
  const dirs=new Map();
  attract=attract.filter(([x,y])=>{
   let best=-1, dist=174;
   for(const [i,[u,v]] of nodes.entries()){
    const norm=Math.hypot(x-u,y-v);
    if(norm<dist){dist=norm;best=i;}
   }
   if(dist<15)return false;
   if(best>=0){
    const [u,v]=nodes[best], [dx,dy]=dirs.get(best)||[0,0];
    dirs.set(best,[dx+(x-u)/dist,dy+(y-v)/dist]);
   }
   return true;
  });
  if(!dirs.size)break;
  for(const [i,[dx,dy]] of dirs){
   const [x,y]=nodes[i],norm=Math.hypot(dx,dy)||1;
   const p=[x+dx/norm*12,y+dy/norm*12];
   nodes.push(p);segments.push([x,y,...p,clamp((y-125)/52,2.7,8)]);
  }
 }
 return segments.map(s=>line(...s)).join('')+
 rect(0,550,1200,210)+tx(600,95,'根系待辦',58,center('heavy','#000',7))+
 pair(324,681,todo,'件待辦',104,center('heavy','#fff'))+
 pair(870,681,review,'件待審',104,center('heavy','#fff'))+tx(1171,716,'模擬快照',21,{a:'end',c:'#fff'});
});

