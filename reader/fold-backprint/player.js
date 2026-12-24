/* The controls generate a fresh plate from the selected synthetic fixture.
   JS renders 1800×1140 then downsamples; its antialiasing differs from Python Lanczos. */
(()=> {
const cases={base:[7.2,6.5],sleep:[12.1,6.5],calendar:[7.2,11.3],'sleep-micro':[7.29,6.5],'calendar-micro':[7.2,6.59],'sleep-zero':[0,6.5],'sleep-missing':[null,6.5],'calendar-zero':[7.2,0],'calendar-missing':[7.2,null],empty:[0,0],unknown:[null,null],full:[13,11],one:[1,1]};
const cnv=document.querySelector('#live'),img=document.querySelector('#plate'),status=document.querySelector('#caption'),ctx=cnv?.getContext('2d'),buttons=[...document.querySelectorAll('button[data-case]')];
if(!ctx)return;let ticket=0;
function rank(raw,boxes,ww,hh,anchors,threshold,col){
 const H=760,W=1200,stride=W+1,integ=new Uint32Array(stride*(H+1));
 for(let y=1;y<=H;y++){let row=0;for(let x=1;x<=W;x++){let v=raw[(y-1)*W+x-1];row+=col>200?(v<=threshold):(v>=threshold);integ[y*stride+x]=integ[(y-1)*stride+x]+row}}
 let best=null;
 for(let y=22;y<H-hh-20;y+=10)for(let x=22;x<W-ww-20;x+=10){
  if(boxes.some(([X,Y,w,h])=>!(x+ww+18<=X||y+hh+18<=Y||X+w+18<=x||Y+h+18<=y)))continue;
  const frac=(integ[(y+hh)*stride+x+ww]-integ[y*stride+x+ww]-integ[(y+hh)*stride+x]+integ[y*stride+x])/(ww*hh),dist=Math.min(...anchors.map(([X,Y])=>Math.hypot(x-X,y-Y))),score=frac-.00035*dist;
  if(!best||Number(frac>=.985)>Number(best.frac>=.985)||(Number(frac>=.985)===Number(best.frac>=.985)&&score>best.score))best={score,frac,box:[x,y,ww,hh],col}
 }
 return best;
}
const showval=v=>v===null?'—':String(v);
function label(raw,s,c){
 const boxes=[],out=[];ctx.textBaseline='alphabetic';const opts=[[s,'睡眠 / 小時',128,32,[[900,45],[790,35]]],[c,'行程 / 小時',82,32,[[35,595],[35,40]]]];
 for(const [value,cap,ns,cs,anchors]of opts){
  const txt=showval(value);let n,m,ww,hh,ch,z,ns2;
  for(const factor of [1,.86,.75,.65]){
   ns2=Math.round(ns*factor);ctx.font='bold '+ns2+'px "DejaVu Sans Condensed","Arial Narrow",Arial,sans-serif';n=ctx.measureText(txt);let nw=Math.ceil(n.width),nh=Math.ceil(n.actualBoundingBoxAscent+n.actualBoundingBoxDescent);
   ctx.font='bold '+cs+'px "Noto Sans CJK TC","Noto Sans CJK",sans-serif';m=ctx.measureText(cap);let cw=Math.ceil(m.width);ch=Math.ceil(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent);
   ww=Math.max(nw,cw)+20;hh=nh+ch+30;z=rank(raw,boxes,ww,hh,anchors,62,246);
   if(z.frac<.985){let alt=rank(raw,boxes,ww,hh,anchors,193,16);if(alt&&alt.frac>z.frac+.015)z=alt}
   if(z.frac>=.975)break;
  }
  boxes.push(z.box);let[x,y]=z.box;ctx.fillStyle=z.col===246?'#f6f6f6':'#101010';ctx.font='bold '+ns2+'px "DejaVu Sans Condensed","Arial Narrow",Arial,sans-serif';ctx.textBaseline='alphabetic';ctx.fillText(txt,x+10,y+5+n.actualBoundingBoxAscent);ctx.font='bold '+cs+'px "Noto Sans CJK TC","Noto Sans CJK",sans-serif';ctx.fillText(cap,x+10,y+hh-ch-6+m.actualBoundingBoxAscent);out.push({text:txt,caption:cap,box:z.box,score:z.frac,color:z.col})
 }
 return out;
}
function show(k){
 const pair=cases[k];if(!pair)return;let t=++ticket;status.textContent='正在重算 64 格鉸接紙帶…';status.dataset.case='loading';for(let b of buttons)b.setAttribute('aria-pressed',String(b.dataset.case===k));
 requestAnimationFrame(()=>setTimeout(()=>{
 if(t!==ticket)return;
 try{
  let p=DAY.paint(pair[0],pair[1],1800,1140),off=document.createElement('canvas');off.width=1800;off.height=1140;let o=off.getContext('2d'),data=o.createImageData(1800,1140);
  for(let i=0,j=0;i<p.g.length;i++,j+=4){data.data[j]=data.data[j+1]=data.data[j+2]=p.g[i];data.data[j+3]=255}
  o.putImageData(data,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(off,0,0,1200,760);
  let rgba=ctx.getImageData(0,0,1200,760).data,raw=new Uint8Array(1200*760);for(let i=0;i<raw.length;i++)raw[i]=rgba[i*4];
  let labels=label(raw,...pair);cnv.hidden=false;img.hidden=true;cnv.dataset.case=k;cnv.dataset.labels=JSON.stringify(labels);
  let checksum=0;for(let q of raw)checksum=(Math.imul(checksum,31)+q)|0;cnv.dataset.checksum=String(checksum);
  status.dataset.case=k;status.textContent='睡眠 '+(pair[0]===null?'未記錄':pair[0]+' 小時')+' ／ 行程 '+(pair[1]===null?'未記錄':pair[1]+' 小時')+'。合成時長，折向與印面實算。';
 }catch(e){status.textContent='重算失敗，保留靜態入選稿。';status.dataset.case='error';console.error(e)}
 },0));
}
buttons.forEach(b=>b.addEventListener('click',()=>show(b.dataset.case)));show('base');
})();
