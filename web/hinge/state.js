(function(root){
const A=[4,6,3,11,8,2,9,7],B=[4,6,3,2,8,11,9,7];
const W=900,H=630,X=900/630;
const body=['#d9ceb1','#b88b58','#e8dbbe','#ae694f','#d7a86e','#c3bea8','#ebd5a7','#9d895e'];
const mats=body.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
function form(values,r=14){
 let acc=0;
 return values.map((v,i)=>{
  const t=i-3.5, a=.07+v*.061+(acc%7)*.013;
  let x=t*.098-.06,y=t*-.050+.005*Math.cos(i), angle=a-.54+.15*Math.sin(i*.78), w=.030+.0013*v,h=.091+.019*v,slot=3,depth=.44+.035*v;
  const variants=[
   [t*.147,0,0,.04,h,0],[t*.143,t*-.042,a-.3,.046,h,0],
   [Math.cos(i*Math.PI/4)*.24,Math.sin(i*Math.PI/4)*.21,i*Math.PI/4,w,h,0],
   [(i%4-1.5)*.176,i<4?-.155:.155,(i<4?1:-1)*a,w,h,0],
   [x,y,a-.65,.040,h,1],[x,y,angle,.038,h,5],
   [t*.104-.18,t*-.058,angle,w,h,3],
   [x,y,(i%2?1:-1)*(.19+a),w,h,3],
   [x+.087*Math.sin(i*1.22),y,angle,w*1.18,h,3],
   [x,y,angle+.34,w,h*.79,2],
   [x,y,angle,w*.87,h*1.16,3],
   [x-.10,y+.062,angle,w,h,3],
   [x,y,angle,w,h,3]
  ];
  if(r<14)[x,y,angle,w,h,slot]=variants[r-1];
  if(r>=13){
    // Plates hang off alternating short brackets, leaving one long axial void.
    x+=(-1)**i*.032;y+=(i%3===1?.044:-.018);
    angle+=(i%3-1)*.19;h*=i<2?.82:i>5?.89:1.06;
    w*=i===3?1.27:i===6?1.11:.93;
    if(r>=14){if(i===4||i===7)y+=.063; if(i===4)angle+=.29; if(i===1)x-=.047;}
  }
  acc+=v;
  return [x,y,angle,w,h,depth,slot,1];
 });
}
const blend=(a,b,t)=>b.map((s,i)=>s.map((x,j)=>j===6?x:(a[i]?.[j]??(j===7?0:x))*(1-t)+x*t));
function dark(r){return r>=12?'#282d38':'#34363c'}
function paint(c,rows,r,w,h){
 const k=h; c.setTransform(k,0,0,k,w/2,h/2);
 c.fillStyle=dark(r);c.fillRect(-w/k/2,-.5,w/k,1);
 if(r>=11){
  c.fillStyle='#303642';c.beginPath();c.moveTo(-X/2,-.5);c.lineTo(X/2,-.5);c.lineTo(X/2,-.307);c.lineTo(-X/2,.303);c.closePath();c.fill();
 }
 rows.forEach(([x,y,a,rx,ry,d,m,q],i)=>{
  if(q<.002)return;c.save();c.translate(x,y);c.rotate(a);c.scale(1,q);c.globalAlpha=Math.min(1,3*q); c.fillStyle=body[i];
  c.beginPath();c.rect(-rx,-ry,rx*2,ry*2);
  if(m)for(let j=0;j<m;j++){
   const cy=(j-(m-1)*.5)*ry*(m===5?.24:.41), sw=rx*(i%2?.52:.68), sh=Math.min(ry*.071,.017);
   c.rect(-sw,cy-sh,sw*2,sh*2);
  }
  c.fill('evenodd');c.restore();
 });
}
const api={A,B,form,blend,paint,body,mats,H,W,X,dark};
if(typeof module!=='undefined')module.exports=api;else root.Hinge=api;
})(typeof window==='undefined'?globalThis:window);
