(function(root){
'use strict';
const A=[5,3,8,12,4,9,2,7], B=[5,3,8,2,9,4,12,7]; // both 50
const mix=(a,b,t)=>a+(b-a)*t;
const MODES=[[2,3],[4,2],[3,5],[6,3]];
function state(){
 return {w:[.82,.2,.13,.05],mem:0,last:0,count:0,impulse:0};
}
function push(a, v){
 const sign=(a.count%2)?-1:1, onset=(a.count%4), old=a.w;
 const gain=v*.067, mem=.56*a.mem+.11*v*sign, variation=(v-a.last)*.053;
 const w=[old[0]*.69+.35,old[1]*.78,old[2]*.73,old[3]*.68];
 w[onset]+=gain;
 w[(onset+1)%4]+=variation*sign;
 w[(onset+2)%4]+=mem*.27;
 return {w,mem,last:v,count:a.count+1,impulse:(a.impulse*.72+Math.abs(v-a.last)*.11)};
}
const run=(seq)=>seq.reduce(push,state());
function blend(a,b,t){return {w:a.w.map((v,i)=>mix(v,b.w[i],t)),mem:mix(a.mem,b.mem,t),impulse:mix(a.impulse,b.impulse,t)};}
const api={A,B,MODES,state,push,run,blend};if(typeof module!=='undefined')module.exports=api;else root.SaltState=api;
})(typeof window==='undefined'?null:window);
