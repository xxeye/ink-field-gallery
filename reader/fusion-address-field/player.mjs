import {frame} from './engine.mjs';
const STATES=await (await fetch(new URL('./states.json',import.meta.url))).json();
const makeWorker=()=>new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
// App receives fixed precomputed structural fixture tables, not images.
const cn=document.getElementById('plate'),ctx=cn.getContext('2d',{alpha:false}),status=document.getElementById('state'),select=document.getElementById('fixture'),art=document.getElementById('artframe');
const names={'base':'基準','mail':'郵件增','tasks':'待辦增','unread':'未讀增','sleep':'休止縮短','steps':'步數增','memory':'肋幅增','zero-sleep':'休止＝0','missing-sleep':'休止未知','zero-unread':'未讀＝0','missing-unread':'未讀未知','one-sleep':'休止7.29','all0':'全零（保留初始開線）',day1:'第一日負荷增',day2:'第二日負荷增',day3:'第三日負荷增',day4:'第四日負荷增',day5:'第五日負荷增',day6:'第六日負荷增',day7:'第七日負荷增'};
const btnBase=document.getElementById('base'),btnRandom=document.getElementById('random'),btnAuto=document.getElementById('auto'),btnFull=document.getElementById('full');
for(const [k,v] of Object.entries(names)){const o=document.createElement('option');o.value=k;o.textContent=v;select.append(o)}
let current='base',serial=0,wide=false,aut=null,worker=null,busy=false,pending=null;
try{worker=makeWorker()}catch(e){worker=null;}
const text=v=>v===null?'未知':String(v);
function update(d){
 const {w,h,gray}=d;
 if(cn.width!==w||cn.height!==h){cn.width=w;cn.height=h;}
 const pixels=new Uint8ClampedArray(w*h*4);let hash=2166136261;
 for(let i=0;i<gray.length;i++){pixels[i*4]=pixels[i*4+1]=pixels[i*4+2]=gray[i];pixels[i*4+3]=255;hash=Math.imul(hash^gray[i],16777619)>>>0}
 ctx.putImageData(new ImageData(pixels,w,h),0,0);
 const p=STATES[d.key].params;
 if(!art.dataset.ready)art.dataset.firstMs=String(Math.round(performance.now()));
 art.dataset.ready='true';art.dataset.fixture=d.key;art.dataset.width=String(w);art.dataset.hash=String(hash);art.dataset.worker=worker?'true':'false';
 status.textContent=names[d.key]+'｜合成：郵件 '+text(p.mail)+'、待辦 '+text(p.tasks)+'、未讀 '+text(p.unread)+'；休止 '+text(p.sleep)+' h、步數 '+text(p.steps)+'、肋幅 '+text(p.memory)+'；七日 '+p.days.join('／')+'。'+w+'px 實重算';
}
function accept(d){busy=false;if(d.id===serial)update(d);if(pending){const q=pending;pending=null;run(q)}}
if(worker){worker.onmessage=e=>accept(e.data);worker.onerror=()=>{worker.terminate();worker=null;busy=false;pending=null;request()}}
function run(q){busy=true;if(worker)worker.postMessage({...q,st:STATES[q.key]});else setTimeout(()=>{try{accept({...q,...frame(STATES[q.key],q.w)})}catch(e){busy=false;status.textContent='計算未成功：'+e.message}},0)}
function request(){let q={key:current,id:++serial,w:wide?1200:600};status.textContent=names[current]+'：正在從結構重算…';if(busy)pending=q;else run(q);}
function choose(key){current=key;select.value=key;request();}
function random(){const keys=Object.keys(names).filter(k=>k!==current);choose(keys[Math.floor(Math.random()*keys.length)])}
btnBase.onclick=()=>choose('base');
select.onchange=()=>choose(select.value);
btnRandom.onclick=random;
btnAuto.onclick=()=>{if(aut){clearInterval(aut);aut=null}else aut=setInterval(random,5000);btnAuto.textContent=aut?'停止抽樣':'5秒抽樣';btnAuto.setAttribute('aria-pressed',String(!!aut))};
btnFull.onclick=()=>{wide=!wide;btnFull.textContent=wide?'半尺寸':'全尺寸';btnFull.setAttribute('aria-pressed',String(wide));request()};
window.addEventListener('pagehide',()=>{if(aut)clearInterval(aut)});
select.value='base';btnAuto.setAttribute('aria-pressed','false');btnFull.setAttribute('aria-pressed','false');
const first=frame(STATES.base,390);update({...first,key:'base',id:0});request();
