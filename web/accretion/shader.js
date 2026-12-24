(function(scope){
'use strict';
const vert=`
attribute vec2 position;
attribute vec3 internal;
attribute vec3 normal;
attribute float relief;
varying vec3 p;
varying vec3 n;
varying float f;
void main(){gl_Position=vec4(position,0.,1.);p=internal;n=normal;f=relief;}
`;
const frag=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 p;
varying vec3 n;
varying float f;
uniform float pulse;
uniform int mode;
uniform int count;
uniform vec4 past[12];
float ridge(float d,float w){return exp(-abs(d)/w);}
float noise21(vec2 a){
 return fract(sin(dot(a,vec2(16.6,163.2)))*5571.23);
}
void main(){
 vec3 n2=normalize(n);float light=pow(max(0.,dot(n2,normalize(vec3(-.66,.4,.74)))),1.27);
 float grazing=pow(max(0.,dot(n2,normalize(vec3(.48,-.17,.71)))),3.1);
 float score=0.;
 for(int i=0;i<12;i++){
   if(i>=count)break;
   vec4 plane=past[i];
   float d=dot(p,plane.xyz)-plane.w;
   float exposed=smoothstep(.16,.44,1.-abs(dot(n2,plane.xyz)));
   float slide=.47+.53*cos(4.0*p.z+2.8*p.x-pulse*.48+float(i)*.74);
   float pigment=mode==16?.40:mode==17?.57:.43;
   score=max(score,(ridge(d,mode==18?.0076:.0056)*(.42+slide)*pigment)*exposed);
 }
 float grain=noise21(vec2(p.x+p.y*.63,p.z-.8*p.x)*260.0)-.5;
 vec3 lo=mode==16?vec3(.058,.102,.12):mode==17?vec3(.108,.063,.039):vec3(.041,.090,.083);
 vec3 hi=mode==16?vec3(.52,.64,.61):mode==17?vec3(.71,.56,.39):vec3(.54,.63,.48);
 vec3 tint=mode==16?vec3(.99,.63,.37):mode==17?vec3(.93,.74,.53):vec3(.94,.83,.59);
 vec3 diffuse=mix(lo,hi,.12+light*.71);
 vec3 col=diffuse*(.79+.16*f)+hi*grazing*.18+score*tint*.57+grain*.036;
 if(mode==18){
   float contact=ridge(fract((p.z-.54*p.x)*10.)-.50,.07);
   col=col*.91+vec3(.17,.27,.20)*contact*.37*max(.18,light);
 }
 gl_FragColor=vec4(col,1.);
}
`;
const clear=[17/255,22/255,25/255,1];
function build(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)return null;
 function sh(kind,text){
  const s=gl.createShader(kind);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
 }
 const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,vert));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.useProgram(prog);
 for(const [name,width,offset] of [['position',2,0],['internal',3,8],['normal',3,20],['relief',1,32]]){
  const l=gl.getAttribLocation(prog,name);
  gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,width,gl.FLOAT,false,36,offset);
 }
 gl.clearColor(...clear);
 const time=gl.getUniformLocation(prog,'pulse'),mode=gl.getUniformLocation(prog,'mode'),count=gl.getUniformLocation(prog,'count'),planes=gl.getUniformLocation(prog,'past[0]');
 return function(art,r,t){
  if(gl.isContextLost())return;
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(art.tris),gl.DYNAMIC_DRAW);
  const arr=new Float32Array(48);art.cuts.forEach((cut,i)=>arr.set(cut,4*i));
  gl.uniform1f(time,t);gl.uniform1i(mode,r);gl.uniform1i(count,art.cuts.length);gl.uniform4fv(planes,arr);
  gl.drawArrays(gl.TRIANGLES,0,art.tris.length/9);
 };
}
const out={vert,frag,clear,build};if(typeof module!=='undefined')module.exports=out;else scope.CutShader=out;
})(typeof window==='undefined'?null:window);
