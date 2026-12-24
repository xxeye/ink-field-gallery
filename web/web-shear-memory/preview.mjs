import{render,A}from'./engine.mjs';
const c=document.getElementById('preview-web-shear-memory');if(c){let r=render(c.width,c.height,A);c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.base),r.w,r.h),0,0);c.dataset.ready='true'}
