import {A,raster} from './engine.mjs';
const c=document.getElementById('preview-web-lift-cross');
if(c){let q=raster(A,1,600);const ctx=c.getContext('2d');ctx.putImageData(new ImageData(new Uint8ClampedArray(q.base),q.width,q.height),0,0);ctx.fillStyle='#0f161b';ctx.textBaseline='top';ctx.font='31px "Noto Serif CJK TC",Georgia,serif';ctx.fillText('殘留在',36,27);ctx.font='38px "Noto Serif CJK TC",Georgia,serif';ctx.fillText('低頻',36,63);ctx.font='bold 32px system-ui';ctx.textAlign='right';ctx.fillText('50.0',568,310);c.dataset.rendered='true';c.dataset.intersection=String(q.intersection)}
