(function(){
'use strict';
// BEGIN xxeye rights metadata - applied only to downloads, not rendered artwork.
function rightsPNG(dataURL){
 const prefix='data:image/png;base64,';
 if(!dataURL.startsWith(prefix))throw new Error('Expected PNG data URL');
 const src=Uint8Array.from(atob(dataURL.slice(prefix.length)),c=>c.charCodeAt(0));
 if(src.length<8||[137,80,78,71,13,10,26,10].some((v,i)=>src[i]!==v))throw new Error('Invalid PNG');
 const encoder=new TextEncoder(), decoder=new TextDecoder();
 const fields={Author:'xxeye',Copyright:'All rights reserved',URL:'https://xxeye.github.io/rights/'};
 function chunk(key,value){
  const payload=encoder.encode(key+'\0'+value),type=encoder.encode('tEXt');
  const out=new Uint8Array(payload.length+12),view=new DataView(out.buffer);
  view.setUint32(0,payload.length);out.set(type,4);out.set(payload,8);
  let crc=0xffffffff;
  for(let i=4;i<out.length-4;i++){crc^=out[i];for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  view.setUint32(out.length-4,(crc^0xffffffff)>>>0);return out;
 }
 const pieces=[src.subarray(0,8)],view=new DataView(src.buffer,src.byteOffset,src.byteLength);
 let pos=8,inserted=false;
 while(pos<src.length){
  if(pos+12>src.length)throw new Error('Truncated PNG');
  const n=view.getUint32(pos),end=pos+n+12;if(end>src.length)throw new Error('Invalid PNG chunk');
  const type=decoder.decode(src.subarray(pos+4,pos+8));
  if(type==='IDAT'&&!inserted){for(const [k,v] of Object.entries(fields))pieces.push(chunk(k,v));inserted=true;}
  let skip=false;
  if(['tEXt','iTXt','zTXt'].includes(type)){const d=src.subarray(pos+8,pos+8+n),zero=d.indexOf(0);if(zero>=0)skip=Object.hasOwn(fields,decoder.decode(d.subarray(0,zero)));}
  if(!skip)pieces.push(src.subarray(pos,end));
  pos=end;
 }
 if(!inserted)throw new Error('Missing PNG image');
 let binary='';for(const piece of pieces)for(let i=0;i<piece.length;i+=8192)binary+=String.fromCharCode(...piece.subarray(i,i+8192));
 return prefix+btoa(binary);
}
function rightsSVG(svg){
 const meta='<metadata id="xxeye-rights"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"><rdf:Description rdf:about="" xmpRights:WebStatement="https://xxeye.github.io/rights/"><dc:creator><rdf:Seq><rdf:li>xxeye</rdf:li></rdf:Seq></dc:creator><dc:rights><rdf:Alt><rdf:li xml:lang="x-default">All rights reserved</rdf:li></rdf:Alt></dc:rights><dc:source>https://xxeye.github.io/rights/</dc:source></rdf:Description></rdf:RDF></metadata>';
 if(svg.includes('id="xxeye-rights"'))return svg;
 if(!/<svg\b[^>]*>/i.test(svg))throw new Error('Invalid SVG');
 return svg.replace(/<svg\b[^>]*>/i,tag=>tag+meta);
}
// END xxeye rights metadata

const $=id=>document.getElementById(id);
const {A,B,state,stream,vector,motion,pace,streamFast,flow}=Fracture;
const url=new URLSearchParams(location.search);
const rr=Number(url.get('r'))||11;
const r=Math.max(1,Math.min(11,Math.trunc(rr)));
const media=matchMedia('(prefers-reduced-motion: reduce)');
const stillMode=url.get('still')==='1';
let photograph=false,activated=false;
let mode=stillMode||media.matches?'a':'live',windowNo=0;
let elapsed=stillMode?19:media.matches?19:0, paused=stillMode||media.matches;
let shaderOn=true, render=null, last=0, frame=0, current, lastCount=-1,staticSVG='',vectorAt=-1;
const canvas=$('gl'),still=$('still'),outline=$('outline');
$('proof-link').href='proof/'+String(r).padStart(2,'0')+'-a.png';
const seed=5079, step=r>=10?pace:1.06, hold=r>=10?1.65:2.0;
const feed=n=>r>=11?streamFast(seed,n):stream(seed,n);
let active=mode==='live'?feed(0):A;
$('specimen').textContent='SPECIMEN / '+String(r).padStart(2,'0');
function say(s){$('announcement').textContent=s}
function setButtons(){
 for(const x of ['live','a','b'])$(x).setAttribute('aria-pressed',x===mode?'true':'false');
 $('play').textContent=paused?'播放':'暫停';
 $('light').setAttribute('aria-pressed',shaderOn&&render?'true':'false');
 $('light').disabled=!render;
}
function attach(){
 try{render=url.get('flat')==='1'?null:FractureGPU.create(canvas)}catch(e){render=null}
 if(!render&&!activated&&url.get('flat')!=='1'){
   mode='a';elapsed=19;active=A;paused=true;lastCount=-1;photograph=true;
   say('無法開啟 WebGL，先顯示著色定格；按播放可重播結構。');
 }else{
   photograph=false;
   if(!render)say('未使用 WebGL，目前顯示可重播的結構圖。');
 }
 setButtons();draw(true);
}
const size=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 // Cap pixel count to keep live distance evaluation bounded on phones and high-DPI panels.
 const pd=Math.min(devicePixelRatio||1,1.75,1380/w,930/h);
 const nw=Math.round(w*pd),nh=Math.round(h*pd);
 if(canvas.width!==nw||canvas.height!==nh){canvas.width=nw;canvas.height=nh}
};
function draw(refresh){
 const rapid=r>=11&&mode==='live';
 const end=rapid?10.62:11*step+hold;
 let count=Math.min(12,Math.max(1,Math.floor(elapsed/step)+1));
 if(mode==='live'&&elapsed>=end){
  windowNo++;active=feed(windowNo);elapsed=0;count=1;lastCount=-1;
 }
 const eased=r>=10;
 if(rapid){current=flow(active,elapsed);count=current.count;}
 else if(eased)current=motion(active,elapsed);
 else if(!current||count!==lastCount||refresh)current=state(active.slice(0,count),r);
 if(count!==lastCount||refresh){
  lastCount=count;$('event').textContent=String(count).padStart(2,'0');
  $('total').textContent=rapid?current.total.toFixed(1):String(current.total);
  $('state').textContent=mode==='live'?(rapid?'連續模擬 · 5 筆／秒':'連續模擬'):mode==='a'?'固定樣本 A':'固定樣本 B';
 }
 const on=!!render&&shaderOn;
 let fade=1;
 if(eased&&mode==='live'&&!photograph){
  if(elapsed>end-.61) fade=Math.min(1,Math.max(0,(end-elapsed)/.48));
 }
 canvas.hidden=!on;still.hidden=on||(eased&&!photograph);
 outline.hidden=on||!eased||photograph;
 if(on){canvas.style.opacity=String(fade);size();render(current,rapid?elapsed*1.32:elapsed)}
 else if(photograph){
  const next='proof/'+String(r).padStart(2,'0')+'-a.png';
  if(still.getAttribute('src')!==next)still.src=next;
 }
 else if(eased){
  outline.style.opacity=String(fade);
  // Preserve a continuous inline drawing without reloading an image for each tick.
  if(refresh||vectorAt<elapsed-.044||vectorAt>elapsed){
   vectorAt=elapsed;const svg=vector(current,r);
   if(svg!==staticSVG){staticSVG=svg;outline.innerHTML=svg;}
  }
 }else{
  const svg=vector(current,r);
  if(refresh||staticSVG!==svg){staticSVG=svg;still.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);}
 }
}
function tick(ms){
 frame=0;
 if(document.hidden||paused)return;
 if(last){const dt=Math.min(.09,(ms-last)/1000);elapsed+=dt;}
 last=ms;draw(false);
 if(mode!=='live'&&elapsed>=11*step+hold){paused=true;setButtons();return}
 frame=requestAnimationFrame(tick);
}
function wake(){
 if(frame)cancelAnimationFrame(frame);frame=0;last=0;
 if(!paused&&!document.hidden)frame=requestAnimationFrame(tick);
}
function seek(x){
 activated=true;photograph=false;mode=x;elapsed=0;windowNo=0;active=x==='a'?A:x==='b'?B:feed(0);
 paused=media.matches;
 lastCount=-1;setButtons();
 say(x==='live'?'開始新的合成序列。': '固定樣本 '+x.toUpperCase()+'：12 筆按順序出現。');
 draw(true);wake();
}
for(const x of ['live','a','b'])$(x).addEventListener('click',()=>seek(x));
$('play').addEventListener('click',()=>{
 if(photograph&&r>=11){seek('live');paused=false;draw(true);setButtons();wake();return;}
 if(paused&&mode!=='live'&&elapsed>=11*step+hold){seek(mode);paused=false;}
 else paused=!paused;
 setButtons();draw(true);wake();
});
$('replay').addEventListener('click',()=>seek(mode));
$('light').addEventListener('click',()=>{shaderOn=!shaderOn;setButtons();draw(true);say(shaderOn?'顯示沿縫折光。':'顯示結構圖，不加折光。')});
$('export').addEventListener('click',()=>{
 if(!render||!shaderOn)staticSVG=vector(current,r);
 const a=document.createElement('a');
 if(photograph){a.href=still.src;a.download='frustule-'+String(r).padStart(2,'0')+'.png';a.click();return;}
 a.download='frustule-'+String(r).padStart(2,'0')+(render&&shaderOn?'.png':'.svg');
 a.href=render&&shaderOn?rightsPNG(canvas.toDataURL('image/png')):'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(rightsSVG(staticSVG));
 a.click();
});
document.addEventListener('visibilitychange',wake);
media.addEventListener('change',e=>{if(e.matches){paused=true;setButtons();wake();say('已依偏好暫停動態，可手動播放。')}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();render=null;setButtons();draw(true);say('著色內容暫停，顯示可重播的結構圖。')});
canvas.addEventListener('webglcontextrestored',attach);
new ResizeObserver(()=>draw(true)).observe(document.querySelector('.stage'));
attach();if(media.matches&&render)say('已依偏好先顯示靜態，可手動播放。');wake();
})();
