(function(root){
'use strict';
const TAU=2*Math.PI, C=Math.cos, S=Math.sin, X=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const A=[5,2,6,11,4,8,2,7], B=[5,2,6,2,7,4,11,8];
const bg='#171c21', W=900,H=630;
const RGB = [[.30,.46,.45],[.47,.63,.51],[.68,.69,.47],[.80,.72,.48],[.87,.78,.59]];
const col=(v)=>'rgb('+v.map(x=>Math.round(clamp(x,0,1)*255)).join(',')+')';
function normal(a,b,c){
 const u=b.map((p,i)=>p-a[i]),v=c.map((p,i)=>p-a[i]);
 const t=[u[1]*v[2]-v[1]*u[2],u[2]*v[0]-v[2]*u[0],u[0]*v[1]-v[0]];
 const vlen=Math.hypot(...t)||1;return t.map(i=>i/vlen);
}
const specs=[
[.48,.22,0,0,0],[.70,.21,.44,0,1],[.65,.56,.30,0,2],[.56,.40,0,0,3],
[.73,.51,.48,0,4],[.60,.48,.42,0,5],[.72,.40,.58,0,6],[.68,.58,.30,0,7],
[.68,.52,.73,0,8],[.71,.50,.45,0,9],[.62,.62,.60,0,10],[.74,.43,.23,0,11],
[.70,.52,.46,0,12],[.75,.51,.48,0,13]
];
function model(events,variant=13){
 const [tilt,spread,turn,,family]=specs[Math.min(variant,14)-1];
 let prev=0; const facets=[];
 const seg=variant<=8?Math.PI*.216:[.46,.48,.48,.48,.48,.50][Math.min(variant,14)-9], rot=variant<=8?-2.72:Math.min(variant,14)===10?-3.6:-2.96;
 function proj([u,v,z]){
   const sx=variant<=8?135:116, sy=variant<=8?132:117;
   return [(variant<=8?450:440)+sx*(u+.095*v),(variant<=8?304:411)+sy*(v*(1-tilt*.44)-z*tilt*.81), v*tilt+z*.8];
 }
 for(let i=0;i<Math.min(events.length,8);i++){
  const raw=events[i];if(raw===null)continue;
  const val=clamp(raw,0,20), carry=prev;
  prev=carry*.57+(val-5)*.33;
  const polarity=i%2?1:-1, phase=rot+seg*i;
  function surface(s,t){
   const lobe=S(Math.PI*s), pin=(.66+.35*C(2.6*s+i*.36))*t, f=.22+.036*val, mem=carry*.14;
   let θ=phase+seg*(s-.5), Rad=.47+t*(1.53+val*.125)*(0.79+.25*lobe), z=.20+t*(.17+val*.060)*lobe+t*t*(polarity*.28+mem);
   if(family===1){ θ+=turn*t*(s-.5)+mem*t; Rad*=1+.20*pin; z+=t*t*.37*S(s*5.1); }
   if(family===2){ θ+=turn*t*t+spread*t*(s-.5); Rad-=.33*t*t*lobe;z+=.79*t*t*S(s*4.9); }
   if(family===3){ Rad=.24+t*(1.4+val*.104); θ+=.27*pin+mem*t*t; z=.25+t*polarity*f+t*t*1.03*lobe; }
   if(family===4){ θ+=turn*(t-.42)*t + .4*spread*t*(s-.5); Rad-=.53*t*t*t*lobe;z+=.52*t*lobe-.6*t*t; }
   if(family===5){ θ+=turn*(t-.4)*t*polarity+mem*t; Rad*=1-.26*t*t*polarity;z+=.46*t*t*C(5*s+.56*i); }
   if(family===6){ θ+=turn*(t-.35)*t + mem*t; Rad-=.60*t*t*lobe; z+=.76*t*t*lobe-.43*t*t*t; }
   if(family===7){ θ+=turn*t*t+.17*pin; Rad*=1+.12*C(θ*4.5)*t; z+=.67*t*t*lobe-.18*t*t+(.55*t)*S(i*.83); }
   if(family>=8){
     // Outer rims roll under. Every new sector grows from a common spine, with weighted carry.
     θ+=turn*t*t+spread*t*(s-.5)*(.4+f)+mem*t*t;
     Rad=(.37 + .075*C(i*.65))+t*(1.5+val*.107)*( .79+.27*lobe )-.94*Math.pow(t,4)*lobe;
     z=.24+.49*t+.82*t*t*lobe - 1.22*Math.pow(t,4)+.36*polarity*t*t+mem*t;
     if(family===8){Rad+=.41*t*t*polarity;z+=.6*S(i*.92)*t;}
     if(family===9){θ-=.50*t*t*(i>3?1:-1);z+=.46*t*S(θ*1.2);Rad*=.85;}
     if(family===10){θ+=.37*t*t*(2*s-1);z-=.42*t*t*polarity;Rad+=.41*t*t;}
     if(family===11){θ+=.32*t*lobe;Rad=(Rad+.33*t)*(1-.16*S(θ+.52));z-=.50*t*t*lobe;}
     if(family===12){θ+=.19*t*lobe;Rad=(Rad+.55*t)*(1-.23*S(θ+.52));z+=.36*t*t*lobe;}
     if(family===13){θ+=.10*t*lobe;Rad+=.37*t+.31*t*t*polarity;z+=.31*t*lobe;}
   }
   let u=Rad*C(θ), v=Rad*S(θ);
   if(family===3){u+=.32*polarity*t;v*=.83;}
   if(family===4){v*=1.21;u+=.29*t;}
   if(family===5){u-=.53*t;v+=.30*t*polarity;}
   if(family===7){u+=.37*t;v*=.77;}
   if(family>=8){u+=.31*t;v*=.94;}
   return [u,v,z];
  }
  const Q=(s,t)=>({s,t,p:surface(s,t)});
  const S0=15,T0=13; const grid=Array.from({length:S0+1},(_,l)=>Array.from({length:T0+1},(_,m)=>Q(l/S0,m/T0)));
  for(let l=0;l<S0;l++)for(let m=0;m<T0;m++){
    const v=[grid[l][m],grid[l+1][m],grid[l+1][m+1],grid[l][m+1]];
    for(const z of [[0,1,2],[0,2,3]]){
      const w=z.map(k=>v[k]); const xyz=w.map(a=>proj(a.p));
      const n=variant<=8?normal(...w.map(a=>a.p)):normal(surface((l+.5)/S0,(m+.5)/T0),surface((l+.55)/S0,(m+.5)/T0),surface((l+.5)/S0,(m+.55)/T0));
      
      facets.push({xyz,n,uv:w.map(a=>[a.s,a.t]),leaf:i,a:val/20,modern:variant>=9,depth:xyz.reduce((sum,a)=>sum+a[2]/3,0)});
    }
  }
 }
 return facets.sort((a,b)=>a.depth-b.depth);
}
function material(f){
 const k=Math.floor(clamp((f.leaf*1.7+f.a*2)%5,0,4));const c=f.modern?[[.30,.44,.48],[.40,.54,.53],[.57,.62,.53],[.71,.68,.53],[.79,.74,.59]][Math.floor(clamp(Math.floor(f.leaf*.64),0,4))]:RGB[k]; const lit=.71+.26*Math.abs(.34*f.n[0]-.42*f.n[1]+.83*f.n[2]);
 return c.map(v=>v*lit);
}
function svg(events,v=13){
 const mesh=model(events,v);
 let x='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="630" viewBox="0 0 900 630" role="img" aria-label="合成折頁，沿共用脊依序開展"><rect width="900" height="630" fill="'+bg+'"/>';
 x+='<g>';
 for(const f of mesh){ const c=col(material(f));
   x+='<polygon points="'+f.xyz.map(q=>q[0].toFixed(2)+','+q[1].toFixed(2)).join(' ')+'" fill="'+c+'" stroke="'+c+'" stroke-width=".47" stroke-linejoin="round"/>';
 }
 return x+'</g></svg>';
}
function buffer(events,v){
 const mesh=model(events,v), list=[];
 for(const f of mesh)for(let i=0;i<3;i++){
    const p=f.xyz[i];
    list.push((p[0]/W)*2-1,1-(p[1]/H)*2,clamp(-p[2]/8,-.96,.96),...f.n,...f.uv[i],f.a,f.leaf/7,...material(f));
 }
 return list;
}
const api={model,svg,buffer,A,B,W,H,bg};if(typeof module!=='undefined')module.exports=api;else root.Pleat=api;
})(typeof window==='undefined'?null:window);
