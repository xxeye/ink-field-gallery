export const A=[5.2,4.1,6.3,9.4,2.4,8.1,6.4,8.1],B=[5.2,4.1,6.3,2.4,9.4,8.1,6.4,8.1];
export const bg=[17,20,23], W=1200,H=760;
const sin=Math.sin,cos=Math.cos,PI=Math.PI, ga=x=>Math.exp(-x*x),sm=t=>t*t*(3-2*t);
const colors=[[213,203,174],[164,184,183],[235,219,187],[160,108,62],[220,163,100],[96,126,132]];
export function scene(seq,version=18) {
 const n=version===12?58:72, lanes=Array.from({length:n},(_,i)=>i),held=lanes.map(()=>0);
 const frames=[];let first=0, stored=0;
 for(let j=-2;j<8;j++){
  const prior=[...lanes],over=new Map(),p=j<0?5.7:seq[j]??0;
  const side=p>=6.5?1:-1, mid=n*(.54+side*.20);
  if(p) {
   if(j>=3&&!first) first=(side>0?1:-1)*(0.5+0.085*p);
   if(j>=0) stored=.79*stored+(side*.095*p);
   for(let i=(j+2)%2;i<n-1;i+=2){
    const a=prior[i],b=prior[i+1],aff=1-Math.abs(i-mid)/(6+1.9*p);
    if(aff+.31*sin(i*.52+j*.78)+.15*cos(i*.23-j*1.27)+(held[a]-held[b])*.33*side<=.20)continue;
    const top=side+held[a]-held[b]>0?a:b;
    over.set(a,a===top);over.set(b,b===top);[lanes[i],lanes[i+1]]=[b,a];held[top]+=.21+p*.035;
   }
   for(let i=0;i<n;i++)held[i]*=.87;
  }
  const off=[];for(let i=0;i<n;i++)off[lanes[i]]=i;
  frames.push({j,p,prior,over,off,held:[...held]});
 }
 const long=version===11?565:version===13?733:620;
 function xy(row,lane){
  const t=(row+2)/10, u=2*lane/(n-1)-1;
  const at=.33+(version===11? .08:0)*cos(6*t)+(.13*first)*sin(PI*t);
  const bend=.47+.53*sin(PI*(.07+.88*t));
  let center=560+(version===12?115:143)*sin((t+.06)*4.28);
  center+=(version<10?0:1)*first*(40*sin(PI*t)-24);
  let shift=(version===9?26:30+31*Math.abs(first))*Math.tanh((u-at)/(version===9?.19:.097))*ga((u-at)*3.06)*sin(PI*t)**2;
  if(version===13)shift*=.55;
  if(version>=14)shift*=t<.80?1.0-.21*cos(13*t+stored):.65;
  let x=center+u*510*bend+shift;
  let y=71+long*t+106*u*cos(t*2.9)+(version===11?42:18)*sin(u*5+t*6)*(1-t);
  if(version>=12) y+=first*(33*u*ga((t-.56)*2.9)+12*sin(3*u))*sin(PI*t);
  if(version===13){x=.88*x+105;y=.85*y+17;}
  if(version>=14){x=.94*x+36;y=.91*y+21;}
  return [x,y];
 }
 const strands=[],latest=Math.min(7,seq.length-1);
 for(const {j,p,prior,over,off,held} of frames) {
  const list=prior.map((id,i)=>({id,i,k:off[id],up:over.get(id)})).sort((a,b)=>Number(a.up===true)-Number(b.up===true));
  for(const {id,i,k,up} of list) {
   const z=id/(n-1);
   let c=z<.16?1:z<.26?5:z<.48?2:z<.57?3:z<.72?4:z<.93?0:5;
   if(version===12)c=z<.20?5:z<.39?1:z<.54?3:z<.67?4:2;
   const width=(version===12?4.9:5.5)*(1+Math.min(.21,held[id]*.1)+.10*cos(id*.7));
   const gain=.82+.13*cos(id*2.37)+Math.min(.11,held[id]*.057);
   const gate=up===true&&j===latest?Math.min(230,100+13*p):0;
   const layers=version===9?[[0,1,1]]:version===11?[[-.28,.53,.48],[.17,1.12,.40]]:[[-.34,.61,.39],[-.12,1.08,.35],[.14,.91,.32],[.38,.64,.23]];
   for(const [dl,light,ww] of layers) {
    const col=colors[c].map(x=>Math.min(247,Math.round(x*gain*light)));
    const ranges=up===false?[[0,.36],[.64,1]]:[[0,1]];
    for (const [s,e] of ranges) {
     const pts=Array.from({length:17},(_,q)=>{const v=s+(e-s)*q/16;return xy(j+v,i+(k-i)*sm(v)+dl);});
     strands.push({pts,col,w:width*ww,g:gate,phase:Math.floor((i/n*.66+(j+2)*.081)%1*255),top:up===true});
    }
   }
  }
 }
 return {strands,first:+first.toFixed(5),stored:+stored.toFixed(5)};
}
export function paint(ctx,scene,width,height,useMask=false){
 ctx.setTransform(width/W,0,0,height/H,0,0);
 ctx.fillStyle=useMask?'#000':'rgb(17,20,23)';ctx.fillRect(0,0,W,H);
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const {pts,col,w,g,phase,top} of scene.strands){
  if(useMask&&!g)continue;
  ctx.strokeStyle=useMask?'rgb('+g+','+phase+','+(top?225:10)+')':'rgb('+col.join(',')+')';
  ctx.lineWidth=useMask?w*1.18:w;ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.stroke();
 }
}
