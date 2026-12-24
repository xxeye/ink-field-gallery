import {frame,A} from './engine.mjs';
const c=document.getElementById('preview-web-nodal-print');
function show(st){const {w,h,rgb}=st;c.width=w;c.height=h;const a=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){a[i*4]=rgb[i*3];a[i*4+1]=rgb[i*3+1];a[i*4+2]=rgb[i*3+2];a[i*4+3]=255;}c.getContext('2d').putImageData(new ImageData(a,w,h),0,0);c.dataset.ready='true';}
if(c){try{const worker=new Worker(new URL('./preview-worker.mjs',import.meta.url),{type:'module'});worker.onmessage=e=>{show(e.data);worker.terminate()};worker.onerror=()=>show(frame(A,1,600));worker.postMessage(1);}catch(e){show(frame(A,1,600));}}
