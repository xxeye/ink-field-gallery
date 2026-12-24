
export const W=1200,H=760, TAU=2*Math.PI;
export const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
export const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export const rnd=(v)=>Number(v.toFixed(2));
export const polar=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
export const pts=p=>p.map(q=>q.map(rnd).join(',')).join(' ');
export const poly=(p,fill='none',stroke='#000',sw=3)=>`<polygon points="${pts(p)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
export const path=(p,stroke='#000',sw=3)=>`<polyline points="${pts(p)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const line=(x,y,u,v,sw=3,c='#000')=>path([[x,y],[u,v]],c,sw);
export const rect=(x,y,w,h,c='#000')=>`<rect x="${rnd(x)}" y="${rnd(y)}" width="${rnd(w)}" height="${rnd(h)}" fill="${c}"/>`;
export const circ=(x,y,r,c='#000',stroke='none',sw=3)=>`<circle cx="${rnd(x)}" cy="${rnd(y)}" r="${rnd(r)}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const ellipse=(x,y,u,v,c='#000',stroke='none',sw=3)=>`<ellipse cx="${rnd(x)}" cy="${rnd(y)}" rx="${rnd(u)}" ry="${rnd(v)}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export const tx=(x,y,s,size,{a='start',font='sans',c='#000',w=750,halo=0,rot=0}={})=>`<text class="${font}" x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${c}" text-anchor="${a}" ${halo?`stroke="${c==='#000'?'#fff':'#000'}" stroke-width="${halo}" paint-order="stroke" stroke-linejoin="round"`:''} ${rot?`transform="rotate(${rot} ${x} ${y})"`:''}>${esc(s)}</text>`;
export const pair=(x,y,value,label,size,o={})=>tx(x,y,value,size,o)+tx(x,y+34,label,24,{...o,font:'sans',w:750});
export const center=(font='sans',c='#000',halo=0)=>({a:'middle',font,c,halo});
export const group=(s,transform)=>`<g transform="${transform}">${s}</g>`;
export const svgPath=(d,fill='none',stroke='#000',sw=3)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
export function random(seed){
  let s=seed>>>0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}
export function arc(x,y,r,start,end,c='#000',sw=3){
  return path(seq(Math.max(2,Math.ceil(Math.abs(end-start)*36)+1),i=>polar(x,y,r,start+(end-start)*i/Math.max(1,Math.ceil(Math.abs(end-start)*36)))),c,sw);
}
export const get=(o,k)=>k.split('.').reduce((v,x)=>v[x],o);
export function item(name,url,learning,keys,mapping,type,layout,limit,draw){
  return {name,url,learning,keys,mapping,type,layout,limit,draw};
}
const sheet=`
*{box-sizing:border-box}
html,body{margin:0;background:#fff;color:#000}
main{display:grid;place-items:center;min-height:100vh}
svg{width:min(100vw,calc(100vh * 1200 / 760));height:auto;display:block}
.sans{font-family:"Noto Sans TC","Microsoft JhengHei",Arial,sans-serif}
.serif{font-family:Georgia,"Noto Serif TC","Noto Serif CJK TC","PMingLiU",serif}
.mono{font-family:Consolas,"Liberation Mono","Microsoft JhengHei",monospace}
.heavy{font-family:"Arial Black","Noto Sans TC","Microsoft JhengHei",Arial,sans-serif}
.italic{font-family:Georgia,"Noto Serif TC","PMingLiU",serif;font-style:italic}
`;
export function document(round,art){
  const {name,mapping}=round;
  return `<!doctype html>
<html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(name)}</title><style>${sheet}</style><main>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760" role="img" aria-labelledby="name desc"><title id="name">${esc(name)}</title><desc id="desc">${esc('模擬快照。'+mapping+'。'+[...art.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map(m=>m[1]).join('、'))}</desc>${art}</svg></main></html>`;
}

