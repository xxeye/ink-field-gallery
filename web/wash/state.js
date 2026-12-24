(function(root){
'use strict';
const A=[3,5,8,11,4,2,10,7], B=[3,5,8,2,10,7,11,4];
const centers=[[-.292,-.131],[-.228,.127],[-.139,-.036],[.022,-.135],[.121,.104],[.222,.210],[.281,.015],[.368,-.109]];
const neutral=[0,0,0,0];
const mix=(a,b,t)=>a+(b-a)*t;
function drops(values){
 let mem=0;
 return values.slice(0,8).map((v,i)=>{
   const [x,y]=centers[i],sign=(i%2?-1:1);
   const val=Math.max(0,Math.min(14,v));
   const r=val>0 ? .053+.037*Math.sqrt(val) : 0;
   const x1=(x+.014*mem)*1.05+((i<3)?-.012:.027);
   const y1=(y+.019*mem*sign)*1.20+((i<4)?-.032:.035)-(i===0?.11:i===7?.072:0);
   const r1=r*([2,3,6].includes(i)?1.15:i===0?.72:i===7?.76:1);
   const d=[x1,y1,r1,.35+val*.043];
   mem=mem*.59+(val-6)*.23;
   return d;
 });
}
function blend(a,b,t){
 return b.map((d,i)=>d.map((x,k)=>mix(a[i]?.[k]??(k===2?0:x),x,t)));
}
const stored=(values)=>drops(values).map((d,i)=>{
   // Separate unscaled source for the archived static sketches.
   let mem=0;
   for(let j=0;j<i;j++)mem=mem*.59+(values[j]-6)*.23;
   return [centers[i][0]+.014*mem,centers[i][1]+.019*mem*(i%2?-1:1),.053+.037*Math.sqrt(values[i]),.35+values[i]*.043];
 });
 const api={A,B,centers,drops,blend,neutral,stored};if(typeof module==='object')module.exports=api;else root.Wash=api;
})(typeof window==='undefined'?null:window);
