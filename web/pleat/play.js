(function(){
 'use strict';
 const F=window.Pleat,Q=window.PleatShader, g=document.getElementById.bind(document);
 const frame=g('still'),gpu=g('gpu'),mat=g('matte'), source=g('source'), meter=g('meter'), label=g('renderer');
 const slow=matchMedia('(prefers-reduced-motion: reduce)').matches, opts=new URLSearchParams(location.search);
 const cx=mat.getContext('2d',{alpha:false});let gl=null, program=null;
 const edition=[15,16,17,18].includes(Number(opts.get('r')))?Number(opts.get('r')):18;
 let forced=opts.get('flat')==='1';
 function init(){
   if(forced)return;
   try{
     const x=gpu.getContext('webgl',{alpha:false,antialias:true,depth:true,failIfMajorPerformanceCaveat:true});
     if(!x)return;
     const P=x.createProgram();
     for(const [ty,src] of [[x.VERTEX_SHADER,Q.vert],[x.FRAGMENT_SHADER,Q.frag]]){
       const s=x.createShader(ty);x.shaderSource(s,src);x.compileShader(s);
       if(!x.getShaderParameter(s,x.COMPILE_STATUS))return;
       x.attachShader(P,s);
     }
     x.linkProgram(P);if(!x.getProgramParameter(P,x.LINK_STATUS))return;
     x.useProgram(P);const buf=x.createBuffer();x.bindBuffer(x.ARRAY_BUFFER,buf);
     for(const [key,count,offset] of [['position',3,0],['normal',3,12],['surface',4,24],['color',3,40]]){
       const k=x.getAttribLocation(P,key);if(k<0)return; x.enableVertexAttribArray(k);x.vertexAttribPointer(k,count,x.FLOAT,false,52,offset);
     }
     x.viewport(0,0,900,630);x.clearColor(23/255,28/255,33/255,1);x.enable(x.DEPTH_TEST);
     const time=x.getUniformLocation(P,'seconds'),ver=x.getUniformLocation(P,'edition');
     x.uniform1i(ver,edition);gl=x;program={time};
   }catch(err){gl=null;}
 }
 init();
 const defaults=F.A;
 let mode='still', paused=slow, lit=Boolean(gl), step=0,sent=0,total=45,clock=0,wait=0,last=0,epoch=0,dirty=true;
 let fixed=defaults, packets=[],values=defaults.slice(), display=values.slice(), target=0, start=0,tween=1,needsWork=true;
 let art=null;
 function metrics(){
   let src=mode==='A'?'固定 A':mode==='B'?'固定 B':mode==='live'?'連續模擬':'固定 A · 定格';
   source.textContent=src+(paused&&mode!=='still'?' · 已暫停':'');
   meter.textContent=mode==='live'?display.length+' / 8 片　／　'+sent+' 筆　／　合計 '+total.toFixed(1):display.length+' / 8 片　／　合計 '+total.toFixed(1);
   label.textContent=lit&&gl?'GLSL 側光':forced?'無 WebGL 預覽 · 形體照常':gl?'平面材質 · 側光已關':'無 WebGL · 形體照常';
   g('pause').textContent=paused?'繼續':'暫停';
   g('light').setAttribute('aria-pressed',String(lit&&Boolean(gl)));g('light').disabled=!gl;
 }
 function begin(which){
   clearTimeout(timer);mode=which;fixed=which==='B'?F.B:defaults;paused=false;step=sent=0;total=clock=wait=0;display=[];values=[];packets=[];tween=1;needsWork=true;dirty=true;metrics();
 }
 function add(v,duration,novel){
   if(novel){start=0;tween=0;display.push(0);}else{start=display[display.length-1]||0;tween=0;}
   target=v;wait=duration;needsWork=true;
 }
 function cycle(){
    if(mode==='A'||mode==='B'){
      if(step<fixed.length){const x=fixed[step++];total+=x;add(x,slow?1:630,true);}
      else{paused=true;metrics();}
    }else if(mode==='live'){
      if(step>=32){step=0;total=0;sent=0;packets=[];display=[];needsWork=true;}
      const x=Math.round((.15+Math.random()*3.05)*10)/10; sent++;total=Math.round((total+x)*10)/10;
      const fresh=(step%4)===0;
      if(fresh)packets.push(0);
      const i=packets.length-1;packets[i]=Math.round((packets[i]+x)*10)/10;
      step++;add(packets[i],slow?1:190,fresh);
    }
    dirty=true;
 }
 function repaint(){
   frame.hidden=true;gpu.hidden=!(lit&&gl);mat.hidden=!gpu.hidden;
   if(lit&&gl){
     if(needsWork||!art){const d=F.buffer(display,13);art=new Float32Array(d);gl.bufferData(gl.ARRAY_BUFFER,art,gl.DYNAMIC_DRAW);}
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(program.time,clock/1000);
     gl.drawArrays(gl.TRIANGLES,0,(art?.length||0)/13);
   }else if(cx&&needsWork){
     cx.fillStyle=F.bg;cx.fillRect(0,0,900,630);
     const mesh=F.model(display,13);
     for(const f of mesh){
       const c=[['#3f575d','#4e666c'],['#526b66','#5e7872'],['#6b735c','#798264'],['#898061','#998d6b'],['#a19270','#b09f7c']][Math.min(4,Math.floor(f.leaf*.64))][Math.abs(f.n[2])<.65?0:1];
       cx.beginPath();for(let i=0;i<3;i++){const [x,y]=f.xyz[i];i===0?cx.moveTo(x,y):cx.lineTo(x,y);}cx.closePath();cx.fillStyle=c;cx.strokeStyle=c;cx.lineWidth=.51;cx.fill();cx.stroke();
     }
   }
   needsWork=false;
 }
 let prevDraw=0;
 function tick(t){
   const d=Math.min(80,t-(last||t));last=t;
   if(!document.hidden&&!paused){
     clock+=d;
     if(mode!=='still'){
       epoch+=d;const interval=mode==='live'?200:1110;
       if(epoch>=interval){epoch=0;cycle();}
       if(tween<1){
         tween=Math.min(1,tween+d/(wait||1));
         const z=tween*tween*(3-2*tween);display[display.length-1]=start+(target-start)*z;needsWork=true;
       }
     }
   }
   if(t-prevDraw>(lit?27:75)&&(dirty||needsWork||(lit&&gl&&!paused&&!slow))){prevDraw=t;repaint();if(dirty)metrics();dirty=false;}
   requestAnimationFrame(tick);
 }
 g('live').onclick=()=>{epoch=200;begin('live');};
 for(const [id,key] of [['aa','A'],['bb','B']])g(id).onclick=()=>{epoch=1110;begin(key);};
 g('pause').onclick=()=>{paused=!paused;metrics();};
 g('light').onclick=()=>{lit=!lit;needsWork=true;dirty=true;metrics();};
 gpu.addEventListener('webglcontextlost',event=>{event.preventDefault();gl=null;lit=false;dirty=needsWork=true;metrics();});
 metrics();requestAnimationFrame(tick);
 const timer=(!slow&&opts.get('auto')!=='0')?setTimeout(()=>{if(!paused){epoch=200;begin('live');}},2600):0;
})();
