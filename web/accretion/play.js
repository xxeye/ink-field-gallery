(function(){
'use strict';
const $=id=>document.getElementById(id);
const url=new URLSearchParams(location.search), math=Mass;
const m=Number(url.get('r'))||17,r=[16,17,18].includes(m)?m:17;
const caution=matchMedia('(prefers-reduced-motion: reduce)');
const c=$('gl'),plain=$('plain'),poster=$('poster');
const listen=url.get('flat')!=='1';
let gpu=null,usingLight=true,seed=8701,kind='a',batch=0;
let running=false,img=true,ms=0,elapsed=15,lastDraw=-1,raf=0,cache=null,data=math.A,stamp='';
poster.src='art/'+r+'.png';$('still-link').href=poster.getAttribute('src');
function note(t){$('notice').textContent=t;}
function buttons(){
 for(const k of ['live','a','b'])$(k).setAttribute('aria-pressed',k===kind);
 $('play').textContent=running?'暫停':'播放';
 $('optics').disabled=!gpu;$('optics').setAttribute('aria-pressed',!!gpu&&usingLight);
}
function size(){
 if(!c.clientWidth)return;
 const cap=Math.min(devicePixelRatio||1,1.8,1400/c.clientWidth);
 const w=Math.round(c.clientWidth*cap),h=Math.round(c.clientHeight*cap);
 if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
}
function put(force=false){
 if(img){c.hidden=true;plain.hidden=true;poster.hidden=false;
   if(poster.getAttribute('src')!=='art/'+r+'.png')poster.src='art/'+r+'.png';return}
 const withGpu=!!gpu&&usingLight;
 c.hidden=!withGpu;plain.hidden=withGpu;poster.hidden=true;
 const live=kind==='live', reset=live?10.75:10.2;
 if(live&&elapsed>=reset){data=math.impulse(seed,++batch);elapsed=0;lastDraw=-1;}
 if(force||elapsed-lastDraw>=(withGpu?.027:.055)||!cache){
  lastDraw=elapsed;cache=math.animate(data,elapsed,live,r);
  const k=cache.n+':'+cache.total.toFixed(live?1:0)+':'+kind;
  if(k!==stamp){$('total').textContent=cache.total.toFixed(live?1:0);$('unit').textContent=cache.n+(live?' 筆　／　連續模擬':' 筆合成訊號　／　'+kind.toUpperCase());stamp=k;}
  const fade=live&&elapsed>10.18?Math.max(0,(reset-elapsed)/.57):1;
  if(withGpu){c.style.opacity=String(fade);size();gpu(math.arrays(cache.geom,r),r,elapsed);}
  else{
   plain.style.opacity=String(fade);
   plain.innerHTML=math.planSvg(cache.bands,r,{geometry:cache.geom,words:false});
  }
 }
}
function wake(){if(raf)cancelAnimationFrame(raf);raf=0;ms=0;if(!document.hidden&&running)raf=requestAnimationFrame(tick);}
function tick(t){
 raf=0;if(!running||document.hidden)return;
 if(ms)elapsed+=Math.min(.080,(t-ms)/1000);
 ms=t;put();
 if(kind!=='live'&&elapsed>=10.2){running=false;buttons();return}
 raf=requestAnimationFrame(tick);
}
function begin(k,autostart){
 kind=k;img=false;batch=0;elapsed=0;data=k==='a'?math.A:k==='b'?math.B:math.impulse(seed,0);
 lastDraw=-1;cache=null;running=autostart;buttons();put(true);wake();
}
for(const k of ['live','a','b'])$(k).addEventListener('click',()=>{begin(k,!caution.matches);note(k==='live'?'每秒五筆合成資料；舊切面與現在相交才留下痕。':'固定樣本 '+k.toUpperCase()+'；第四筆起形狀分岔。');});
$('play').addEventListener('click',()=>{
 if(img||!running&&kind!=='live'&&elapsed>=10.2){begin(img?'live':kind,true);return}
 running=!running;buttons();put(true);wake();
});
$('again').addEventListener('click',()=>{begin(kind,!caution.matches);});
$('optics').addEventListener('click',()=>{if(!gpu)return;usingLight=!usingLight;img=false;buttons();put(true);note(usingLight?'折光沿資料切面行進。':'只看結構與舊面交線。');});
document.addEventListener('visibilitychange',wake);
caution.addEventListener('change',e=>{if(e.matches){running=false;buttons();wake();note('已依偏好停止動態，可手動播放。');}});
c.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;buttons();put(true);note('折光暫停，已切換到結構圖。');});
function setup(){
 try{gpu=listen?CutShader.build(c):null;}catch(e){gpu=null;}buttons();put(true);
}
c.addEventListener('webglcontextrestored',setup);
new ResizeObserver(()=>put(true)).observe(document.querySelector('.stage'));
setup();
if(url.get('still')!=='1'&&!caution.matches&&gpu)begin('live',true);
else if(!gpu)note('目前先顯示著色定格，按播放可用結構圖重播。');
else note('已依偏好先顯示定格，可手動播放。');
})();
