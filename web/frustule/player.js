(function(){
'use strict';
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
 a.href=render&&shaderOn?canvas.toDataURL('image/png'):'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(staticSVG);
 a.click();
});
document.addEventListener('visibilitychange',wake);
media.addEventListener('change',e=>{if(e.matches){paused=true;setButtons();wake();say('已依偏好暫停動態，可手動播放。')}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();render=null;setButtons();draw(true);say('著色內容暫停，顯示可重播的結構圖。')});
canvas.addEventListener('webglcontextrestored',attach);
new ResizeObserver(()=>draw(true)).observe(document.querySelector('.stage'));
attach();if(media.matches&&render)say('已依偏好先顯示靜態，可手動播放。');wake();
})();
