import{setup,A}from'./engine.mjs';
self.onmessage=()=>{const st=setup(A,600,380);self.postMessage(st);};
