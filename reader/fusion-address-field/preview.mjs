import {frame} from './engine.mjs';
const canvas=document.getElementById('preview-fusion-address-field');
if(canvas){
 const st=await (await fetch(new URL('./base-state.json',import.meta.url))).json();
 function draw(f){canvas.width=f.w;canvas.height=f.h;const q=new Uint8ClampedArray(f.gray.length*4);for(let i=0;i<f.gray.length;i++){q[i*4]=q[i*4+1]=q[i*4+2]=f.gray[i];q[i*4+3]=255}canvas.getContext('2d').putImageData(new ImageData(q,f.w,f.h),0,0);canvas.dataset.ready='true'}
 try{const w=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});w.onmessage=e=>{draw(e.data);w.terminate()};w.onerror=()=>draw(frame(st,600));w.postMessage({key:'base',id:1,st,w:600})}catch(e){draw(frame(st,600))}
}
