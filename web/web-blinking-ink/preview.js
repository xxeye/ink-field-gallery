(()=>{const ENGINE="// This source is included in the offline viewer and CPU fallback worker.\n// Fixed slot centers; absolute event index and previous known value determine each local twist.\nconst sites=[[-.47,.03,.50],[.35,.22,.65],[-.1,-.20,.58],[.15,.06,.80],[-.41,.26,.51],[.41,-.31,.61],[.0,.24,.55],[-.25,-.3,.68]];\nconst A=[4.4,7.1,3.5,5.7,9.6,2.8,10.8,6.1], B=[4.4,7.1,3.5,9.6,2.8,10.8,6.1,5.7];\nfunction event(q,idx,previous) {\n  let [x,y,r]=sites[idx%8],a=q===null?0:.19*q*(1+.23*Math.tanh((previous===null?0:q-previous)/4))*2.45*((idx%2)?-1:1);\n  return {q,idx,x,y,r,a};\n}\nfunction history(seq){\n let prev=null;return seq.map((q,i)=>{let e=event(q,i,prev);if(q!==null)prev=q;return e});\n}\nfunction eventsFor(old,next,alpha){\n let list=old.slice();\n if(next){list=list.concat(next);if(list.length>8)list[0]={...list[0],a:list[0].a*(1-alpha)};list[list.length-1]={...next,a:next.a*alpha};}\n return list.filter(e=>e.a!==0);\n}\nfunction twistMap(x,y,events){\n let j00=1,j01=0,j10=0,j11=1;\n for(let i=events.length-1;i>=0;i--){\n  const e=events[i],dx=x-e.x,dy=y-e.y,r2=e.r*e.r;\n  const p=1-(dx*dx+dy*dy)/r2;if(p<=0||e.a===0)continue;\n  const phi=-e.a*p*p*p,c=Math.cos(phi),s=Math.sin(phi), gx=6*e.a*p*p*dx/r2,gy=6*e.a*p*p*dy/r2;\n  const m00=1-dy*gx,m01=-dy*gy,m10=dx*gx,m11=1+dx*gy;\n  const l00=c*m00-s*m10,l01=c*m01-s*m11,l10=s*m00+c*m10,l11=s*m01+c*m11;\n  const k00=l00*j00+l01*j10,k01=l00*j01+l01*j11,k10=l10*j00+l11*j10,k11=l10*j01+l11*j11;\n  j00=k00;j01=k01;j10=k10;j11=k11;x=e.x+dx*c-dy*s;y=e.y+dx*s+dy*c;\n }\n return [x,y,j00,j01,j10,j11];\n}\nconst palette=[[22,34,38],[204,184,142],[186,61,45],[80,121,125],[239,231,208]];\nconst clamp=(v,l,h)=>Math.max(l,Math.min(h,v));\nfunction color(x,y,events,light){\n const [u,v,j00,j01,j10,j11]=twistMap(x,y,events);\n const f=Math.max(v+.36*u-.15,-v-.6*u-.26);\n const in0=f>=0,in3=f>-.12&&f<-.07,in2=u>.21&&u<.53&&v>-.43&&v<.36&&f>.02;\n const base=palette[in2?2:in3?3:in0?0:1];\n const f2=j00*j00+j01*j01+j10*j10+j11*j11, logS=Math.log2(Math.sqrt(Math.max(1,(f2+Math.sqrt(Math.max(0,f2*f2-4)))*.5)));\n const g=Math.abs(Math.sin(f*68+u*2)),width=Math.max(.06,.23-.07*logS),strength=clamp((2.5-logS)*.5,0,1);\n const c=base.slice();\n const blend=(pal,v)=>{for(let j=0;j<3;j++)c[j]=c[j]*(1-v)+palette[pal][j]*v;};\n if(!in0&&!in3&&!in2){if(g<width)blend(4,.36*strength);blend(3,clamp((logS-1.75)*.5,0,.52))}\n if(in3&&g<width)blend(0,.21*strength);\n if(!in0&&light){const d=255*clamp((logS-.4)*.65,0,1)*clamp((j00-j11)*.035,-.03,.03);for(let i=0;i<3;i++)c[i]+=d;}\n return c.map(x=>clamp(x,0,255));\n}\nfunction frame(events,w,h,light){\n const p=new Uint8ClampedArray(w*h*4),s=Math.min(w,h),dd=.25/s;\n for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=(i+.5-w*.5)/s,y=(j+.5-h*.5)/s;\n const a=color(x+dd,y+dd,events,light),b=color(x-dd,y-dd,events,light),k=4*(i+j*w);\n p[k]=(a[0]+b[0])*.5;p[k+1]=(a[1]+b[1])*.5;p[k+2]=(a[2]+b[2])*.5;p[k+3]=255;\n }\n return p;\n}\n";// This source is included in the offline viewer and CPU fallback worker.
// Fixed slot centers; absolute event index and previous known value determine each local twist.
const sites=[[-.47,.03,.50],[.35,.22,.65],[-.1,-.20,.58],[.15,.06,.80],[-.41,.26,.51],[.41,-.31,.61],[.0,.24,.55],[-.25,-.3,.68]];
const A=[4.4,7.1,3.5,5.7,9.6,2.8,10.8,6.1], B=[4.4,7.1,3.5,9.6,2.8,10.8,6.1,5.7];
function event(q,idx,previous) {
  let [x,y,r]=sites[idx%8],a=q===null?0:.19*q*(1+.23*Math.tanh((previous===null?0:q-previous)/4))*2.45*((idx%2)?-1:1);
  return {q,idx,x,y,r,a};
}
function history(seq){
 let prev=null;return seq.map((q,i)=>{let e=event(q,i,prev);if(q!==null)prev=q;return e});
}
function eventsFor(old,next,alpha){
 let list=old.slice();
 if(next){list=list.concat(next);if(list.length>8)list[0]={...list[0],a:list[0].a*(1-alpha)};list[list.length-1]={...next,a:next.a*alpha};}
 return list.filter(e=>e.a!==0);
}
function twistMap(x,y,events){
 let j00=1,j01=0,j10=0,j11=1;
 for(let i=events.length-1;i>=0;i--){
  const e=events[i],dx=x-e.x,dy=y-e.y,r2=e.r*e.r;
  const p=1-(dx*dx+dy*dy)/r2;if(p<=0||e.a===0)continue;
  const phi=-e.a*p*p*p,c=Math.cos(phi),s=Math.sin(phi), gx=6*e.a*p*p*dx/r2,gy=6*e.a*p*p*dy/r2;
  const m00=1-dy*gx,m01=-dy*gy,m10=dx*gx,m11=1+dx*gy;
  const l00=c*m00-s*m10,l01=c*m01-s*m11,l10=s*m00+c*m10,l11=s*m01+c*m11;
  const k00=l00*j00+l01*j10,k01=l00*j01+l01*j11,k10=l10*j00+l11*j10,k11=l10*j01+l11*j11;
  j00=k00;j01=k01;j10=k10;j11=k11;x=e.x+dx*c-dy*s;y=e.y+dx*s+dy*c;
 }
 return [x,y,j00,j01,j10,j11];
}
const palette=[[22,34,38],[204,184,142],[186,61,45],[80,121,125],[239,231,208]];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function color(x,y,events,light){
 const [u,v,j00,j01,j10,j11]=twistMap(x,y,events);
 const f=Math.max(v+.36*u-.15,-v-.6*u-.26);
 const in0=f>=0,in3=f>-.12&&f<-.07,in2=u>.21&&u<.53&&v>-.43&&v<.36&&f>.02;
 const base=palette[in2?2:in3?3:in0?0:1];
 const f2=j00*j00+j01*j01+j10*j10+j11*j11, logS=Math.log2(Math.sqrt(Math.max(1,(f2+Math.sqrt(Math.max(0,f2*f2-4)))*.5)));
 const g=Math.abs(Math.sin(f*68+u*2)),width=Math.max(.06,.23-.07*logS),strength=clamp((2.5-logS)*.5,0,1);
 const c=base.slice();
 const blend=(pal,v)=>{for(let j=0;j<3;j++)c[j]=c[j]*(1-v)+palette[pal][j]*v;};
 if(!in0&&!in3&&!in2){if(g<width)blend(4,.36*strength);blend(3,clamp((logS-1.75)*.5,0,.52))}
 if(in3&&g<width)blend(0,.21*strength);
 if(!in0&&light){const d=255*clamp((logS-.4)*.65,0,1)*clamp((j00-j11)*.035,-.03,.03);for(let i=0;i<3;i++)c[i]+=d;}
 return c.map(x=>clamp(x,0,255));
}
function frame(events,w,h,light){
 const p=new Uint8ClampedArray(w*h*4),s=Math.min(w,h),dd=.25/s;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=(i+.5-w*.5)/s,y=(j+.5-h*.5)/s;
 const a=color(x+dd,y+dd,events,light),b=color(x-dd,y-dd,events,light),k=4*(i+j*w);
 p[k]=(a[0]+b[0])*.5;p[k+1]=(a[1]+b[1])*.5;p[k+2]=(a[2]+b[2])*.5;p[k+3]=255;
 }
 return p;
}
const c=document.getElementById('preview-web-blinking-ink');if(c){const ctx=c.getContext('2d');const w=360,h=228;c.width=w;c.height=h;try{const worker=new Worker(URL.createObjectURL(new Blob([ENGINE+'\nself.onmessage=()=>{const p=frame(eventsFor(history(A),null,1),360,228,true);self.postMessage(p,[p.buffer]);}'],{type:'text/javascript'})));worker.onmessage=e=>{ctx.putImageData(new ImageData(new Uint8ClampedArray(e.data),w,h),0,0);c.dataset.drawn='true';worker.terminate();};worker.postMessage(1);}catch(e){const p=frame(eventsFor(history(A),null,1),w,h,true);ctx.putImageData(new ImageData(p,w,h),0,0);c.dataset.drawn='true';}}
})();