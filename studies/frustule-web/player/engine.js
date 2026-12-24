(function(scope){
'use strict';
const A=Object.freeze([2,8,1,3,7,2,0,5,9,3,1,4]);
const B=Object.freeze([2,8,1,9,7,5,4,3,3,2,1,0]);
function stream(seed,window){
 let z=(seed+10007*window)|0, run=3;
 return Array.from({length:12},()=>{
  z=(Math.imul(1664525,z)+1013904223)|0;
  const rnd=(z>>>0)/4294967296;
  run=Math.round(run*.24+12*rnd*.76+(rnd>.92?1:0));return Math.max(0,Math.min(9,run));
 });
}
function state(values,r){
 let x=r>=7?-.62:-.665,y=-.276,carry=0,total=0;
 const segments=values.map((v,i)=>{
  total+=v; carry=.55*carry+(v-3.8);
  const q=i/12,nx=x+.098+.0028*v;
  const rise=r>=7?.032+carry*.012+.041*Math.cos(i*.57):.028+carry*.009+.022*Math.cos(i*.53);
  const ny=Math.max(-.33,Math.min(.39,y+rise));
  const taper=Math.sin(Math.PI*(i+.7)/12)**.69;
  const mass=.016+taper*(r>=7?.105+.009*v:.081+.0057*v);
  const gap=r>=7?.0024+.0012*v:.005+.0031*v;
  const seg={ax:x,ay:y,bx:nx,by:ny,v,depth:mass,gap,taper,order:q};
  x=nx;y=ny;return seg;
 });
 return {segments,total,r};
}
function vector(s,r){
 const pts=[]; const ref=r===3?'#273840':r===4?'#29395b':'#243842';
 for(const [i,p] of s.segments.entries()){
  const a=p.ax, b=p.bx; const col=p.v>=6?'#9b795a':ref;
  const f=(x,y)=>[750+x*1000,500-y*1000].map(t=>t.toFixed(2)).join(',');
  const n=p.depth, g=p.gap, v=p.v;
  const d=r===1?g*.25:g;
  const limb=r===4?n*.46:r>=7?n*.69:r>=5?n*.52:n*.70;
  const cells=[];
  if(r>1) for(let k=1;k<=3;k++) for(let j=1;j<=1+(v>4?2:1);j++){
   const t=(j-.18)/3.1;
   cells.push(`<circle cx="${750+(a+(b-a)*t)*1000}" cy="${500-(p.ay+(p.by-p.ay)*t+d+n*(.19+k*.185))*1000}" r="${3.5+v*.26}" fill="#10141a"/>`);
  }
  if(r===1){pts.push(`<path d="M${f(a,p.ay-.018)} L${f(b,p.by-.018)} L${f(b,p.by+n*.72)} L${f(a,p.ay+n*.72)} Z" fill="${col}" stroke="#101719"/>`);continue}
  pts.push(`<path d="M${f(a,p.ay+d)} L${f(b,p.by+d)} L${f(b,p.by+n)} L${f(a,p.ay+n)} Z" fill="${col}"/><path d="M${f(a,p.ay-d)} L${f(b,p.by-d)} L${f(b,p.by-limb)} L${f(a,p.ay-limb)} Z" fill="${r>3?'#2c4247':'#25333a'}"/><path d="M${f(a,p.ay+d)} L${f(b,p.by+d)}" stroke="#d6ab77" stroke-width="1.4" opacity=".72"/>${cells.join('')}`);
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1000" role="img" aria-label="孔殼斷層：結構原稿"><rect width="1500" height="1000" fill="#10141a"/>${pts.join('')}</svg>`;
}
const pace=.78;
function motion(values,elapsed){
 const fitted=Math.min(Math.max(0,elapsed),13);
 const index=Math.min(11,Math.floor((fitted+1e-10)/pace));
 const phase=Math.max(0,Math.min(1,(fitted-index*pace)/.70));
 const ease=phase*phase*(3-2*phase);
 const result=state(values.slice(0,index+1),10);
 if(!result.segments.length||ease===1)return result;
 if(ease<0.0008){result.segments.pop();return result;}
 const last=result.segments[result.segments.length-1];
 last.bx=last.ax+(last.bx-last.ax)*ease;
 last.by=last.ay+(last.by-last.ay)*ease;
 last.depth*=ease;last.gap*=ease; last.taper*=ease;
 return result;
}
const fastTick=.2, band=4, batch=48;
function streamFast(seed,window){
 const rates=stream(seed,window);
 let z=((seed+97+41081*window)|0),w=rates[0];
 return Array.from({length:batch},(_,i)=>{
  z=(Math.imul(z,1664525)+1013904223)|0;
  const q=(z>>>0)/4294967296, slope=rates[Math.floor(i/band)];
  w=.68*w+.32*slope+(q-.5)*2.15;
  return Math.round(Math.max(0,Math.min(9,w))*10)/10;
 });
}
function flow(readings,seconds){
 const count=Math.min(batch,readings.length,Math.max(0,1+Math.floor((seconds+1e-10)/fastTick)));
 if(!count) return {...state([],11),count:0};
 const mean=(lo,hi)=>{let n=0;for(let i=lo;i<hi;i++)n+=readings[i];return n/Math.max(1,hi-lo);};
 const group=Math.floor((count-1)/band),start=group*band;
 const local=seconds-group*band*fastTick;
 const latest=Math.min(1,Math.max(0,(seconds-(count-1)*fastTick)/.176));
 const blend=latest*latest*(3-2*latest);
 const meanNow=mean(start,count);
 const past=count>start+1?mean(start,count-1):group?mean(start-band,start):meanNow;
 const samples=[];
 for(let j=0;j<group;j++)samples.push(mean(j*band,(j+1)*band));
 samples.push(past+(meanNow-past)*blend);
 const out=state(samples,11);
 const last=out.segments[out.segments.length-1],len=Math.min(1,Math.max(0,local/.77));
 const ease=1-(1-len)*(1-len);
 if(ease<.001)out.segments.pop();
 else {last.bx=last.ax+(last.bx-last.ax)*ease;last.by=last.ay+(last.by-last.ay)*ease;last.depth*=ease;last.gap*=ease;last.taper*=ease;}
 out.total=mean(0,count)*count;out.count=count;
 return out;
}
const api={A,B,stream,state,vector,motion,pace,streamFast,flow};
if(typeof module!=='undefined')module.exports=api;
else scope.Fracture=api;
})(typeof window==='undefined'?null:window);
