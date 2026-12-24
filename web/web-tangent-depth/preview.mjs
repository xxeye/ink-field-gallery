import {A,raster} from './engine.mjs';
const c=document.getElementById('preview-web-tangent-depth');
if(c){let q=raster(A,600);const ctx=c.getContext('2d');ctx.putImageData(new ImageData(new Uint8ClampedArray(q.base),q.w,q.h),0,0);ctx.fillStyle='#e6dec1';ctx.font='28px "Noto Serif CJK TC",Georgia,serif';ctx.textBaseline='top';ctx.fillText('相切',26,30);ctx.fillText('以前',27,64);ctx.font='16px system-ui';ctx.fillStyle='#b79961';ctx.fillText('50.0',28,111);c.dataset.rendered='true';c.dataset.circles=String(q.visible);}
