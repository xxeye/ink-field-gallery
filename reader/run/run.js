import {document as renderDoc} from './code/core.js';
import {fixtures} from './code/fixtures.js';
import {nextSample} from './code/live.js';
const $=id=>document.getElementById(id);
const number=new URL(location.href).searchParams.get('round');
if(!/^(?:0[1-9]|1[0-9]|2[0-5])$/.test(number??'')){
  $('status').textContent='請先從電子書版選一輪。';
}else{
  try{
    const {default:round}=await import('./code/'+number+'.js');
    $('title').textContent=round.name;
    document.title=round.name+'｜動態模擬';
    $('mapping').textContent=round.mapping;
    $('source').href='private-archive-unpublished'+number+'/source.mjs';
    const play=$('live'),bts=[...document.querySelectorAll('button[data-case]')];
    let active=false,timer=null,revision=0,count=0,last=structuredClone(fixtures.a);
    function clear(){if(timer!==null){clearTimeout(timer);timer=null;}}
    function mode(isLive){
      active=isLive;revision++;clear();
      play.textContent=active?'暫停模擬':'開始動態模擬';
      $('status').textContent=active?'動態模擬中，約每 3 秒更新一筆。不連真實資料。':'已暫停。';
      for(const b of bts)b.setAttribute('aria-pressed','false');
    }
    async function render(data,kind,rev){
      try{
        const raw=renderDoc(round,await round.draw(structuredClone(data)));
        const parsed=new DOMParser().parseFromString(raw,'text/html');
        const art=parsed.querySelector('svg');
        if(!art||parsed.querySelector('script, iframe, object, embed'))throw Error('Missing art');
        if(rev!==revision || (kind==='live' && document.hidden))return false;
        $('canvas').replaceChildren(document.importNode(art,true));
        last=data;
        if(kind==='live'){
          count++;
          $('frame-label').textContent='模擬紀錄';
          $('frame-count').textContent=String(count);
        }else{
          $('frame-label').textContent='固定樣本';
          $('frame-count').textContent=kind.toUpperCase();
          $('status').textContent='已生成固定樣本 '+kind.toUpperCase()+'。';
        }
        return true;
      }catch(err){
        if(rev===revision){mode(false);$('status').textContent='這次沒能生成。可重試，或回電子書版看原圖。';}
        console.error(err);return false;
      }
    }
    function schedule(){
      clear();
      if(active&&!document.hidden)timer=setTimeout(tick,3000);
    }
    async function tick(){
      clear();if(!active||document.hidden)return;
      const rev=revision;
      await render(nextSample(last),'live',rev);
      if(rev===revision)schedule();
    }
    play.onclick=()=>{if(active)mode(false);else{mode(true);void tick();}};
    play.disabled=false;
    for(const b of bts){
      b.disabled=false;
      b.onclick=()=>{
        mode(false);
        b.setAttribute('aria-pressed','true');
        void render(structuredClone(fixtures[b.dataset.case]),b.dataset.case,revision);
      };
    }
    document.addEventListener('visibilitychange',()=>{
      revision++;clear();if(active&&!document.hidden)schedule();
    });
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      mode(false);await render(structuredClone(fixtures.a),'a',revision);
    }else{
      mode(true);await tick();
    }
  }catch(err){$('status').textContent='這輪目前無法載入。請回電子書版看原圖。';console.error(err);}
}
