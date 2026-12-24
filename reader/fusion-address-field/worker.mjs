import {frame} from './engine.mjs';
self.onmessage=e=>{const {key,id,st,w}=e.data,f=frame(st,w);self.postMessage({key,id,w:f.w,h:f.h,gray:f.gray},[f.gray.buffer]);};
