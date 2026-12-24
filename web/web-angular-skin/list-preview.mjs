import {render,state,A} from './field.mjs';
const canvas=document.querySelector('#preview-web-angular-skin');
function draw(){if(!canvas)return;const c=canvas.getContext('2d'),w=600,h=380,z=render(state(A),w,h,84),rgb=new Uint8ClampedArray(z.a);for(let k=3;k<rgb.length;k+=4)rgb[k]=255;c.putImageData(new ImageData(rgb,w,h),0,0);c.fillStyle='#e5dcc3';c.textBaseline='top';c.font='24px monospace';c.fillText('50.0',w*.67,h*.79);c.fillStyle='#99aaa6';c.font='13px monospace';c.fillText('SIGNAL SUM',w*.67,h*.87);canvas.dataset.rendered='true';}
if(canvas){if('IntersectionObserver' in window){const obs=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){obs.disconnect();draw();}},{rootMargin:'300px'});obs.observe(canvas);}else draw();}
