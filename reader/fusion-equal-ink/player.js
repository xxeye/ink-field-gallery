(function(){
'use strict';
const $=id=>document.getElementById(id),el=$('flow-stage'),cv=$('flow-canvas'),status=$('flow-status'),select=$('flow-case'),auto=$('flow-auto');
if(!el||!cv||!select)return;
const P=globalThis.MOPACK,keys=Object.keys(P.records),cache=new Map();
const names={
'base':'基準','out':'鞍地：室外 30.9°','core':'鞍地：核心 70.3°','steps':'種盤：多走 2,000 步','unread':'種盤：未讀 34','out-zero':'鞍地：室外 0°','out-missing':'鞍地：室外未記錄','core-zero':'鞍地：核心 0°','core-missing':'鞍地：核心未記錄','steps-zero':'種盤：0 步','steps-missing':'種盤：步數未記錄','unread-zero':'種盤：未讀 0','unread-missing':'種盤：未讀未記錄','tiny-core':'鞍地：核心 +0.1°','tiny-out':'鞍地：室外 +0.1°','stress':'種盤：12,000 步',
'address-mail':'地址：郵件 66','address-tasks':'地址：待辦 48','address-unread':'地址：未讀 29','address-sleep':'地址：休息 5.2 h','address-steps':'地址：步數 7,300','address-memory':'地址：記憶體 67','address-zero-sleep':'地址：休息 0','address-missing-sleep':'地址：休息未記錄','address-zero-unread':'地址：未讀 0','address-missing-unread':'地址：未讀未記錄','address-one-sleep':'地址：休息 +0.09 h','address-all0':'地址：全零','all-zero':'三源全零'
};
for(let i=1;i<=7;i++)names['address-day'+i]='地址：第 '+i+' 日負荷 +8';
for(const k of keys){const o=document.createElement('option');o.value=k;o.textContent=names[k]||k;select.append(o)}
select.value='base';
let key='base',size=600,epoch=0,timer=null;
function val(x){return x==null?'未記錄':String(x)}
function message(p){const q=p.params;return '合成｜'+(names[key]||key)+' · '+val(q.steps)+' 步／未讀 '+val(q.unread)+' · 核心 '+(q.core==null?'未記錄':q.core+'°')+'｜導通 '+p.total.toFixed(5)}
async function get(k){
 if(!cache.has(k))cache.set(k,Press.unpack(P.records[k],P.pool));
 return cache.get(k);
}
async function paint(k,w){
 let token=++epoch,t0=performance.now();key=k;select.value=k;
 try{
  const d=await get(k);if(token!==epoch)return;
  let h=Math.round(w*760/1200),r=Press.render(d,w,h,true);
  if(token!==epoch)return;
  cv.width=w;cv.height=h;cv.getContext('2d',{alpha:false}).putImageData(new ImageData(r.rgba,w,h),0,0);
  status.textContent=message(d.meta);
  Object.assign(el.dataset,{case:k,width:w,height:h,hash:Press.hash(r.gray),count:d.meta.n,total:d.meta.total.toFixed(5),ms:(performance.now()-t0).toFixed(1),engine:'solved-grid-native'});
 }catch(e){status.textContent='無法解壓結構：'+e.message;el.dataset.error=e.message}
}
function stop(){if(timer){clearInterval(timer);timer=null;}auto.textContent='輪換合成對照';auto.setAttribute('aria-pressed','false');el.dataset.auto='off'}
function switchTo(k){stop();paint(k,size)}
select.onchange=()=>switchTo(select.value);
for(const b of document.querySelectorAll('[data-flow-key]'))b.onclick=()=>switchTo(b.dataset.flowKey);
$('flow-size').onclick=()=>{stop();size=size===1200?600:1200;$('flow-size').textContent=size===1200?'半尺預覽':'1200 全尺';paint(key,size)}
auto.onclick=()=>{
 if(timer){stop();return}
 auto.textContent='停止輪換';auto.setAttribute('aria-pressed','true');el.dataset.auto='on';
 timer=setInterval(()=>{let opts=keys.filter(k=>k!==key);paint(opts[Math.floor(Math.random()*opts.length)],size)},5000)
};
el.dataset.auto='off';
paint('base',390).then(()=>{if(key==='base'&&epoch===1)paint('base',size)});
})();
