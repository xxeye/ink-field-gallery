import{frame,A}from'./engine.mjs';
self.onmessage=()=>{const st=frame(A,1,600);self.postMessage(st,[st.rgb.buffer,st.mask.buffer]);};
