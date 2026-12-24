/* Original design; plain JS, usable in browser or Node. */
(function(g){
 const A=[4.2,5.9,3.8,11.6,2.3,8.1,7.2,6.9], B=[4.2,5.9,3.8,2.3,11.6,8.1,7.2,6.9];
 const W=960,H=610, TAU=2*Math.PI;
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t)};
 const rand=(()=>{let x=728637;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}})();
 const normal=()=>rand()+rand()+rand()+rand()+rand()+rand()-3;
 const rows=Array.from({length:3500},()=>[rand(),normal(),normal(),rand(),rand(),rand(),rand(),rand(),rand(),rand(),rand()]);
 const colors=[[117,146,155],[153,169,167],[210,192,162],[218,181,143],[171,118,97],[230,177,126],[126,119,140],[175,191,183]];
 function state(ev){
   const wakes=[];let base=.0;
   for(let i=0;i<ev.length;i++){const e=ev[i], impulse=Math.tanh((e-5.9)/2.7),phase=i%8;
     base=base*.86+impulse*.14;
     wakes.push([.32+phase*.075,.055*impulse+.12*base,7.6-phase*.35,e]);
   }
   return {wakes,wave:wakes.at(-1),total:ev.reduce((a,b)=>a+b,0)}
 }
 function transform(t,i,S){
   if(i!==1||t<.22)return 0;
   return S.wakes.reduce((s,[c,a,k],j)=>s+a*Math.exp(-Math.pow((t-c)*k,2))*(.35+.65*(j+1)/S.wakes.length),0)*smooth(.22,.39,t);
 }
 function pathPoint(t,row,S,r){
   const [R,n,m,d,lag,side,lean,grain,slot,pick,depth]=row;
   const i=R<(r===11?.27:r>=19?.49:.31)?1:0;
   const cluster=Math.floor(slot*(i===0?7:5)), bias=(cluster-(i===0?3:2))*(r===11?.013:.021);
   // x/y cubic backbones, trajectory spread narrows and expands by region.
   const q=1-t, s=t*t, q3=q*q*q, mid1=3*q*q*t,mid2=3*q*s,end=s*t;
   let x,y,bunch;
   const etch=r>=13, seam=r>=14, inclined=r>=15, fork=r>=19;
   if (!i){
     x= q3*(.10+bias*1.95) + mid1*(.21+bias*2.4) + mid2*(inclined?.27:seam?.19:.47) + end*(seam?.68:.57);
     y= q3*1.14+mid1*(seam?.62:.58)+mid2*(seam?.27:.54)-end*.20;
     bunch=(.085+.035*Math.sin(Math.PI*t))*(1-.73*smooth(.32,.86,t));
     x+=n*bunch + bias*(.62 + .42*Math.sin(t*6.0+cluster));
     y+=m*bunch*.75 + bias*(.77*Math.sin(t*6+cluster*.4));
     if(etch) {x+=.026*(depth-.5)*Math.sin(13*t+cluster*.3);y+=.019*(depth-.5)*Math.sin(8*t+cluster*.7);}
   }else{
     x=q3*1.10 + mid1*(.78+bias*2.2)+mid2*((inclined?.28:.47)+bias*1.6)+end*(inclined?.76:seam?.83:.93);
     y=q3*(.94+bias*2.7)+mid1*(.96+bias)+mid2*((inclined?.26:.32)+bias*.43)+end*(inclined?.51:seam?.57:.38);
     bunch=(.073+.033*Math.sin(Math.PI*t))*(1-.38*smooth(.44,.92,t));
     x+=n*bunch + bias*.41; y+=m*bunch*.74-bias*.48;
     const push=transform(t,i,S), lift=seam?1.12:1.03;
     x+=push*.25;y+=push*lift;
     if(fork){
       const win=smooth(.27,.51,t)*(1-smooth(.83,1.02,t)), branch=(cluster<2?-1:1);
       x+=win*(-.079+branch*.019);
       y+=win*(branch*(.069+.012*Math.cos(t*14+depth*5))+.21*push);
       y+=.042*Math.sin(t*20+cluster)*win*(depth-.4);
     }
     if(inclined){y+=.019*Math.sin(t*18+cluster*.78)*smooth(.36,.73,t);x-=.068*Math.exp(-((t-.71)**2)/.015)*(depth-.2);}
   }
   return [x*W,y*H];
 }
 function traces(r,ev,count=2600){
   const S=state(ev), lines=[];
   for(let i=0;i<count;i++){
     const row=rows[i],[R,n,m,d,lag,side,lean,grain,slot,pick,depth]=row;
     const grp=R<(r===11?.27:r>=19?.49:.31)?1:0;
     const chunks= r===11?4:r===12?6:7;
     const a=(grp?.095:.045)*lag;
     const stop=r>=13&&pick<.22?.59+side*.36:1.03;
     for(let z=0;z<chunks;z++){
       const t=a+z/chunks+(.023*lean), len=(1/chunks)*(r>=13? .57+.3*grain:.84+.1*grain);
       if(t>stop)break;
       const coords=[];
       for(let j=0;j<=5;j++){const [x,y]=pathPoint(t+j*Math.min(len,stop-t)/5,row,S,r);coords.push(Math.round(x*10)/10,Math.round(y*10)/10);}
       let color=grp?(r>=14?[4,5,7,6,3][Math.min(4,Math.floor(depth*5))]:[4,3,5][Math.floor(depth*3)]):[0,1,2,6,0][Math.floor(depth*5)];
       const taper=1-.73*smooth(.63,1.05,t), left=(!grp&&r>=12?.55:1);
       const contrast=r>=14&&grp?.92+.32*Math.sin(t*6):1;
       const opacity=(.07+.22*d**2)*taper*left*contrast*(pick<.91?.62:1.03)*(r>=19?(grp?2.46:1.43):r>=15?(grp?1.59:1.31):1);
       lines.push([color,Math.round(opacity*128)/128,depth>.94&&r>=13?.94:.56,coords]);
     }
   }
   return lines;
 }
 function motes(ev,time,r=18){
   const S=state(ev);if(!S.wave)return [];
   const out=[];
   for(let i=0;i<160;i++){
     const row=rows[i+2020]; if(row[0]>=(r>=19?.49:.31))continue;
     const t=(time*.29+row[6])%1; if(t<.12||t>.98)continue;
     const a=clamp(.35+Math.abs(S.wave[1])*5)*smooth(.28,.51,t)*(1-smooth(.81,.99,t));
     const [x,y]=pathPoint(t,row,S,r);const [u,v]=pathPoint(t+.007,row,S,r);
     out.push([x,y,u,v,a*(.24+.43*row[9])]);
   } return out;
 }
 const out={A,B,W,H,colors,traces,motes,state};
 if(typeof module==='object')module.exports=out;else g.Roost=out;
})(globalThis);
