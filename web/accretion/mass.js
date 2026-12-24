(function(scope){
'use strict';
const A=[2,4,1,7,5,2,8,3,9,4,6,1], B=[2,4,1,9,8,7,6,5,4,3,2,1];
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,c)=>a.map(x=>x*c);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.sqrt(dot(a,a)), unit=a=>mul(a,1/len(a)), mix=(a,b,t)=>a+(b-a)*t;
const normals=[
 [1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],
 [1,1,1],[-1,1,1],[1,-1,1],[-1,-1,1],[-1,-1,-1],[1,1,-1],
 [1,-1,-1],[-1,1,-1],[0,1,1],[1,0,1],[0,1,-1],[-1,0,1]
].map(unit);
const seed=[.74,.79,.66,.59,.70,.59,.95,.92,.92,.99,.88,.76,.78,.90,.86,.91,.83,.98];
let planes=[];
for(let i=0;i<normals.length;i++)for(let j=i+1;j<normals.length;j++)for(let k=j+1;k<normals.length;k++){
 const a=normals[i],b=normals[j],c=normals[k],x=cross(b,c),det=dot(a,x);
 if(Math.abs(det)>1e-7)planes.push([i,j,k,mul(x,1/det),mul(cross(c,a),1/det),mul(cross(a,b),1/det)]);
}
function hull(h){
 const collection=normals.map(()=>[]);
 for(const [i,j,k,a,b,c] of planes){
  const v=add(add(mul(a,h[i]),mul(b,h[j])),mul(c,h[k]));
  if(normals.some((n,i)=>dot(n,v)-h[i]>2e-6))continue;
  for(let t=0;t<normals.length;t++) if(Math.abs(dot(normals[t],v)-h[t])<4e-6 && !collection[t].some(q=>len(sub(q,v))<2e-5))collection[t].push(v);
 }
 return collection.map((points,id)=>{
  if(points.length<3)return null;
  const n=normals[id], basis=unit(cross(n,Math.abs(n[2])>.9?[0,1,0]:[0,0,1])), side=cross(n,basis);
  const center=mul(points.reduce(add,[0,0,0]),1/points.length);
  points.sort((a,b)=>Math.atan2(dot(sub(a,center),side),dot(sub(a,center),basis))-Math.atan2(dot(sub(b,center),side),dot(sub(b,center),basis)));
  return {id,n,points,center};
 }).filter(Boolean);
}
function advance(values){
 const h=seed.slice(), commits=[h.slice()];let last=1,val=0;
 for(let i=0;i<values.length;i++){
  const x=values[i];
  // The previously exposed plane redirects the next pulse; no undeclared data.
  const k=(i*5+Math.round(last*1.7))%12+6;
  val=.49*val+.51*x;
  for(let t=0;t<h.length;t++){
   const tangent=dot(normals[t],normals[k]);
   const ease=t===k?-.033*x:tangent>.54?.018*x*tangent:.0052*x;
   h[t]=Math.max(.34,Math.min(1.48,h[t]+ease+(i%3===1?.0008*val:0)));
  }
  last=.63*last+.37*x;commits.push(h.slice());
 }
 return commits;
}
function block(values,r=1,extend=1){
 const commits=advance(values),pos=commits.length-1;
 const fin=commits[pos],prev=commits[Math.max(0,pos-1)],h=fin.map((x,i)=>mix(prev[i],x,extend));
 // Each version explores actual different cuts or projection strategies.
 if(r===2){h[4]*=.76;h[9]*=.78;}
 if(r===3){h[5]*=.67;h[0]*=.73;}
 if(r===4){h[14]*=.68;h[15]*=.71;h[4]*=1.04;}
 if(r===5){h[12]*=.78;h[13]*=.77;h[3]*=.82;}
 if(r===6){h[4]*=.59;h[1]*=.91;h[16]*=.79;}
 if(r===7){h[5]*=.77;h[16]*=.72;}
 if(r===8){h[4]*=.68;h[12]*=.67;h[15]*=.81;h[10]*=.8;}
 if(r===9){h[7]*=.53;h[10]*=.90;h[2]*=.78;h[14]*=.71;}
 if(r===10){h[14]*=.51;h[7]*=.68;h[4]*=1.14;}
 if(r===11){h[4]*=.74;h[17]*=.63;h[12]*=.55;h[8]*=.82;}
 if(r===12){h[13]*=.62;h[17]*=.65;h[2]*=.87;h[5]*=.79;}
 if(r===13){h[13]*=.60;h[17]*=.66;h[2]*=.84;h[5]*=.78;h[15]*=.71;}
 if(r>=14){h[13]*=.60;h[17]*=.66;h[2]*=.84;h[5]*=.78;h[15]*=.71;h[6]*=.70;h[14]*=.78;}
 if(r===15){h[8]*=.82;h[4]*=.84;h[11]*=.7;}
 if(r===16){h[10]*=.78;h[16]*=.82;}
 if(r===17){h[7]*=.82;h[14]*=.88;h[0]*=.87;}
 if(r===18){h[8]*=.82;h[3]*=.86;h[4]*=1.21;}
 return {faces:hull(h),h,commits,total:values.reduce((a,b)=>a+b,0)};
}
const presets=[
 [.69,.48,.68,558,440,293],
 [.54,.57,.69,634,464,292],
 [.63,-.24,.78,665,407,308],
 [.39,.60,.77,566,427,284],
 [.70,.52,.28,665,397,312],
 [.58,.38,.80,692,393,325],
 [.75,-.20,.63,608,425,320],
 [.48,.65,.79,701,445,304],
 [.73,.81,.46,654,416,350],
 [.74,-.33,.25,737,422,319],
 [.65,.59,.42,686,422,356],
 [.61,-.51,.53,666,414,335],
 [.61,-.51,.53,682,420,356],
 [.63,-.45,.49,671,417,348],
 [.60,-.48,.48,653,416,348],
 [.70,-.42,.58,690,417,365],
 [.46,-.59,.36,689,419,365],
 [.64,-.62,.44,654,416,357]
];
function view(r){
 const [u,v,w,cx,cy,s]=presets[r-1]||presets[7],vc=unit([u,v,w]);
 const ex=unit(cross([0,0,1],vc)),ey=unit(cross(vc,ex));
 return {vc,ex,ey,cx,cy,s,r};
}
const showFaces=(faces,v)=>faces.filter(q=>dot(q.n,v.vc)>.0001).sort((a,b)=>dot(a.center,v.vc)-dot(b.center,v.vc));
function xy(q,v,move=[0,0]){
 const r=v.r;
 const f=r===10?[.85,.84,1.18]:r===11?[1.04,.80,.66]:r===17?[.83,.74,1.26]:r===18?[1.12,.82,.88]:r>=12?[.91,.79,1.10]:[1,1,1];
 const x=q.map((u,i)=>u*f[i]);
 return [v.cx+v.s*dot(x,v.ex)+move[0],v.cy-v.s*dot(x,v.ey)+move[1]];
}
function archives(face,commits,r){
 const result=[];const picks=r>=13?[2,5,8]:r===12?[1,4,7,9]:[2,4,8,10];
 for(const k of picks){
  if(k>=commits.length-1)continue;
  const hk=commits[k];
  for(let j=6;j<normals.length;j++){
    if(j===face.id)continue;
    const s=normals[j], points=face.points, spots=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      const d=dot(s,a)-hk[j],e=dot(s,b)-hk[j];
      if((d<0)!==(e<0))spots.push(add(a,mul(sub(b,a),d/(d-e))));
    }
    if(spots.length===2&&len(sub(spots[0],spots[1]))>.095)
      result.push({k,j,points:spots});
  }
 }
 return result;
}
const rgb=(tone,f)=>tone.map((v,i)=>Math.max(0,Math.min(255,Math.round(v+f*(i===2?.9:i===1?.95:1))))).join(',');
function planSvg(values,r,options){
 const opts=options||{}, t=opts.time ?? 0, b=opts.geometry||block(values,r,opts.extend ?? 1), v=view(r);
 const seq=opts.prefix??false, viewBox="0 0 1200 840";
 const palette=[29,35,42], emissive=[50,57,62];
 const red=r===10||r===13||r===17, pale=r===9;
 const backdrop=pale?'#e9e3d5':red?'#1c1615':'#111619';
 const light=unit([-.49,.08,.86]), lit=n=>Math.max(-.5,dot(n,light));
 const facePieces=showFaces(b.faces,v), out=[];
 const pt=(x)=>xy(x,v).map(z=>z.toFixed(2)).join(',');
 function poly(f){
  const pts=f.points.map(pt).join(' ');
  const l=lit(f.n), shade=30+Math.round(80*(l+.24));
  const hewn=rgb(r===10?[77,37,25]:r===11?[31,45,52]:r===13||r===17?[78,50,37]:r>=14?[39,57,58]:[29,35,42],shade+(r>=9?64*l:0));
  const mixed=rgb(r===10?[97,47,25]:r===13||r===17?[99,49,22]:r>=14?[18,29,30]:[45,49,53],shade*.7);
  const fill=r===7?'none':r>=9?'rgb('+(f.n[2]>.34?hewn:mixed)+')':'rgb('+rgb(palette,shade)+')';
  const edge=r===7?'#a5a5a1':r===5?'#747a81':r===9?'#79736a':r>=13?'#b1b29d':'#a6adb1';
  return `<polygon points="${pts}" fill="${fill}" stroke="${edge}" stroke-width="${r===7?1.4:1}" stroke-linejoin="round"/>`;
 }
 const wire=b.faces.map(f=>`<path d="M${f.points.map(pt).join('L')}Z" fill="none" stroke="#7e8792" stroke-width="1"/>`).join('');
 if(r===3){
  out.push(`<g transform="translate(42 67) scale(.83)" opacity=".34">${wire}</g>`);
 }
 if(r===5){
  const shadow=facePieces.map(f=>`<polygon points="${f.points.map(z=>{const [x,y]=xy(z,v);return [x*.85+115,625+(y-415)*.24].map(w=>w.toFixed(2)).join(',')}).join(' ')}" fill="#121b23" stroke="#67706d" stroke-width=".75"/>`).join('');
  out.push(shadow);
 }
 if(r===7)out.push(`<g opacity=".45">${wire}</g>`);
 if(r===8){
  const before=hull(b.commits[Math.min(5,b.commits.length-1)]).map(f=>`<path d="M${f.points.map(pt).join('L')}Z" fill="none" stroke="#65727e" stroke-width="1"/>`).join('');
  out.push(`<g opacity=".43" transform="translate(-77 41)">${before}</g>`);
 }
 for(const f of facePieces)out.push(poly(f));
 if(r>=9){
   for(const f of facePieces){
     if(r>=14&&r!==17&&f.n[2]<.1)continue;
     for(const v0 of archives(f,b.commits,r)){
       const [x,y]=v0.points.map(pt);const isHigh=r===10||r===13||r===17;
       out.push(`<path d="M${x}L${y}" stroke="${pale?'#e6e2d7':isHigh?'#e1b884':'#ccdac4'}" stroke-width="${v0.k===5?2.2:.85}" opacity="${r===15?.48:r===12?.28:.43}"/>`);
     }
   }
 }
 if(r===4||r===6||r===8){
   for(const f of facePieces){
     if(lit(f.n)<.27)continue;
     const k=f.id;const id="etch-"+k;const points=f.points.map(pt).join(' ');
     const d=xy(f.center,v), a=(f.id*21+22)%115-50;
     const body=Array.from({length:r===6?40:22},(_,i)=>`<path d="M${d[0]-490} ${d[1]+(i-16)*11}H${d[0]+490}" stroke="#c6c8c2" stroke-width="${i%5===0?1.6:.8}"/>`).join('');
     out.push(`<defs><clipPath id="${id}"><polygon points="${points}"/></clipPath></defs><g clip-path="url(#${id})" opacity="${r===6?.26:.15}"><g transform="rotate(${a} ${d.join(' ')})">${body}</g></g>`);
   }
 }
 const label=['等勢晶核','削去頂面','讓背面先出現','刻在面上的折線','底座的殘影','層壓印面','未閉合的輪廓','兩次成形之間','斜面成紙','留在側壁','讓頂面消失','內側何時變外側','赤面小誌','凝面試印','凝面'][r-1]||'凝面';
 let type=opts.words===false?'':`<g fill="#d8dddb" font-family="sans-serif"><text x="54" y="84" font-family="serif" font-size="54">${label}</text><text x="57" y="128" fill="#9bacae" font-size="17">形體研究　/　${String(r).padStart(2,'0')}</text><text x="54" y="748" font-family="monospace" font-size="43">${b.total.toFixed(seq?1:0)}</text><text x="57" y="780" font-size="16" fill="#9bacae">累計合成訊號</text></g>`;
 if(r===2||r===5||r===8||r===11||r===13) type=type.replace('x="54" y="84"','x="1150" y="84" text-anchor="end"').replace('x="57" y="128"','x="1150" y="128" text-anchor="end"');
 if(r>=9){
  const fg=pale?'#343638':red?'#e8d1b9':'#d8e0d4';
  if(opts.words!==false)type=`<g fill="${fg}" font-family="serif"><text x="59" y="201" font-size="${r>=14?82:56}" writing-mode="${r>=14?'vertical-rl':'lr'}">${label}</text><text x="62" y="746" font-family="monospace" font-size="54">${b.total.toFixed(seq?1:0)}</text><text x="62" y="784" font-family="sans-serif" font-size="17">累計合成訊號</text><text text-anchor="end" x="1150" y="68" font-family="monospace" font-size="18">ACCUMULATION / ${String(r).padStart(2,'0')}</text></g>`;
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="1200" height="840" role="img" aria-label="${label}。事件依序改變切面的斜向晶體。"><rect width="1200" height="840" fill="${backdrop}"/>${out.join('')}${type}</svg>`;
}
const sampleRate=5, windowSize=48, stride=4;
function impulse(seed,iteration){
 let q=(seed+iteration*38903)|0,now=3.8;
 return Array.from({length:windowSize},(_,i)=>{
  q=(Math.imul(q,1664525)+1013904223)|0;
  const white=(q>>>0)/4294967296, tide=4.4+2.5*Math.sin(i*.239+iteration*.841);
  now=.33*tide+.67*now+(white-.5)*2.7;
  return Math.round(Math.max(0,Math.min(9,now))*10)/10;
 });
}
function animate(raw,t,live,r){
 const dt=live?1/sampleRate:.84, stride0=live?stride:1;
 const n=Math.max(1,Math.min(raw.length,1+Math.floor(t/dt+.000000001)));
 const prevN=Math.max(0,n-1);
 const band=Math.floor((n-1)/stride0),start=band*stride0;
 const last=raw.slice(start,n), avg=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length);
 const prev=last.length>1?avg(last.slice(0,-1)):avg(last);
 const p=Math.min(1,Math.max(0,(t-prevN*dt)/(dt*.92)));
 const ease=p*p*(3-2*p);
 const bands=[];
 for(let i=0;i<start;i+=stride0)bands.push(avg(raw.slice(i,i+stride0)));
 bands.push(mix(prev,avg(last),ease));
 const grow=Math.min(1,Math.max(0,(t-start*dt)/(dt*(stride0-.07))));
 const phase=grow*grow*(3-2*grow);
 const geom=block(bands,r,phase);
 return {n,geom,phase,bands,total:raw.slice(0,n).reduce((x,y)=>x+y,0)};
}
function arrays(artifact,r){
 const v=view(r),tris=[];
 for(const f of showFaces(artifact.faces,v)){
  const lit=Math.max(.05,dot(f.n,unit([-.41,.11,.84])));
  const coords=f.points.map(q=>xy(q,v));
  for(let j=1;j+1<coords.length;j++)for(const ind of [0,j,j+1]){
   const q=f.points[ind],p=coords[ind];
   tris.push(p[0]/600-1,1-p[1]/420,...q,...f.n,lit);
  }
 }
 const cuts=[];
 for(const snap of [2,5,8]){
  if(snap>=artifact.commits.length-1)continue;
  for (const i of [6,8,12,15]){
      const h=artifact.commits[snap][i];cuts.push([...normals[i],h]);
  }
 }
 return {tris,cuts};
}
const methods={A,B,arrays,animate,impulse,dot,unit,sub,vectorAdd:add,advance,block,hull,view,xy,archives,showFaces,planSvg};
if(typeof module!=='undefined')module.exports=methods;else scope.Mass=methods;
})(typeof window==='undefined'?null:window);
