(function(scope){
'use strict';
const vert='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const frag=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 size;
uniform vec4 geom[12];
uniform vec4 prop[12];
uniform float clockTime;
uniform int n;
uniform int mode;
float ridge(float d,float w){ return exp(-abs(d)/w); }
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*13758.5453);}
float noise2(vec2 p){
 vec2 j=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(h(j),h(j+vec2(1,0)),f.x),mix(h(j+vec2(0,1)),h(j+vec2(1,1)),f.x),f.y);
}
void main(){
 vec2 p=(gl_FragCoord.xy-size*.5)/size.y;
 vec3 bg=vec3(.020,.027,.036)+vec3(.022,.032,.046)*exp(-dot(p,p)*3.);
 if(n==0){gl_FragColor=vec4(bg,1.);return;}
 float best=8.,side=0.,unit=0.,k=0.,th=.01,g=.004,taper=.0;
 for(int i=0;i<12;i++){
  if(i>=n) break;
  vec4 a=geom[i],b=prop[i];
  vec2 d=a.zw-a.xy,q=p-a.xy;
  float j=clamp(dot(q,d)/max(1.e-6,dot(d,d)),0.,1.);
  vec2 v=q-d*j;
  float metric=dot(v,v);
  if(metric<best){
   best=metric; side=(d.x*v.y-d.y*v.x)>=0.?1.:-1.;
   unit=float(i)+j; k=b.x;th=b.y;g=b.z;taper=b.w;
  }
 }
 float u=unit/12., dist=sqrt(best), a=1.65/size.y;
 float micro=noise2(p*680.);float stone=noise2(p*55.);
 float d=dist*side;
 float pulse=pow(.5+.5*cos(6.283*(unit/5.8-clockTime*.19)),5.);
 float pitch=.021;
 float row=floor((dist-g)/pitch);
 vec2 cell=vec2((unit*5.+.46*mod(row,2.))*.021,dist-g);
 vec2 off=abs(mod(cell+vec2(.0105),vec2(.021))-vec2(.0105));
 float hole=length(off*vec2(1.18,1.));
 float edgeIn=g+.003*(stone-.5);
 float edgeOut=th*(side>0.?1.:.55)+.006*(stone-.5);
 vec3 cool=vec3(.115,.305,.395);
 vec3 warm=vec3(.98,.64,.34);
 float pos=clamp((dist-edgeIn)/(max(.005,edgeOut-edgeIn)),0.,1.);
 float cuts=1.;
 float poreR=.0038+.0017*k;
 float wall=1.0-smoothstep(edgeOut-a,edgeOut+a,dist);
 float inhab=smoothstep(edgeIn-a,edgeIn+a,dist)*wall;
 float holes=(1.-smoothstep(poreR-a,poreR+a,hole))*step(1.,row)*step(.78,wall);
 float line=0.,light=0.,fil=0.;
 vec3 color;
 if(mode==1){
  edgeOut=th*.63; edgeIn=.004;
  inhab=(1.-smoothstep(edgeOut-a,edgeOut+a,dist));
  holes=0.;
  light=ridge(dist,.013)*(.3+.56*pulse);
  color=mix(bg,cool,inhab*.76)+warm*light*.83;
 }else if(mode==2){
  light=ridge(dist-g,.009)*(.48+.46*pulse);
  color=mix(bg,cool*.76,inhab*(1.-holes))+warm*light*.88;
 }else if(mode==3){
  // Source-local comb teeth overtrace the outside of the edge.
  fil=pow(.5+.5*sin(unit*137.+5.*sin(dist*30.)),12.)*wall;
  light=ridge(dist-g,.008)*(.27+.48*pulse) + fil*pos*.68;
  color=mix(bg,cool*.83,inhab*(1.-holes))*1.04+vec3(.45,.74,.84)*light;
 }else if(mode==4){
  // Relief stepped by event phase: shear bands disappear into the main gulf.
  float shear=(.6+.4*sin(unit*3.8));
  float sec=abs(d-side*(g+.011+.057*(.5+.5*cos(unit*1.43))))-.0038;
  cuts=smoothstep(-a,a,sec);
  fil=pow(.5+.5*cos(155.*d+unit*8.4),16.)*.46*inhab;
  light=ridge(dist-g,.006)*(.53+.45*pulse);
  color=mix(bg,mix(cool,vec3(.27,.32,.57),shear)*(.56+.28*stone),inhab*cuts*(1.-holes*.96));
  color+=warm*(light*.74+fil*(.26+.45*pulse))*cuts;
 }else if(mode>=7){
  // Fray and move away from the one-piece tubular section.
  // The pulse is evaluated against local geometry, not screen x/y.
  float tip=pow(max(0.,sin(3.14159*(unit+.45)/(mode>=10?12.35:float(n)+.35))),.61);
  float ridgelet=.30+.70*stone;
  float span=(side>0.?1.24:.67)*(.68+.32*tip)*(.86+.14*sin(unit*1.73));
  if(mode==8) span*=(side>0.?1.23:1.12);
  edgeOut=th*span+.014*(stone-.48);
  edgeIn=g*(.75+.25*cos(unit*4.7))+.004*(stone-.5);
  float apert=.0043+.0017*k;
  holes=(1.-smoothstep(apert-a,apert+a,hole))*step(.65,row);
  wall=(1.-smoothstep(edgeOut-a,edgeOut+a,dist));
  float slit=smoothstep(edgeIn-a,edgeIn+a,dist);
  float ring=dist/max(.02,edgeOut);
  float sub=abs(dist-(g+.034+.026*sin(unit*1.7)))-(.0015+.006*k*(.5+.5*cos(unit*4.)));
  float torn=side<0.?smoothstep(-a,a,sub):1.;
  if(mode==7) torn*=1.-smoothstep(.64,.68,ring)*step(.61+1.6*k,fract(unit));
  if(mode==8) torn*=smoothstep(-a,a,abs(dist-(g+.086+.016*cos(unit)))-(.005+.011*k));
  inhab=wall*slit*torn;
  float close=exp(-2.0*max(0.,ring));
  float play=pow(.5+.5*cos(6.283*(unit/6.7-clockTime*.20)+side*.71),4.);
  float stress=.5+.5*cos(120.*(dist-edgeIn)+unit*.87+7.*stone);
  float wavelet=pow(.5+.5*cos(820.*(dist-edgeIn)-unit*5.9+4.*stone),12.);
  vec3 bdy=mix(vec3(.08,.23,.28),vec3(.35,.60,.56),close*(.45+.28*ridgelet));
  if(mode==8)bdy=mix(bdy,vec3(.35,.31,.61),side<0.?.46:.68);
  float outline=ridge(dist-edgeOut,.0023);
  float pore=ridge(hole-apert,.0018)*step(.65,row);
  vec3 lightColor=mix(vec3(.27,.60,.72),vec3(.94,.68,.43),(.17+.74*play)*(.72+.28*k));
  float lumen=ridge(dist-edgeIn,.0052)*(.42+.53*play);
  color=mix(bg,bdy*(.56+.4*stress),inhab*(1.-holes*.95));
  color+=(wavelet*.23+outline*.33)*lightColor*wall*slit*torn;
  color+=inhab*pore*.44*lightColor*(.42+.58*play);
  color+=lightColor*lumen*.91*step(.02,unit)*torn;
  if(mode>=9){
    // A second thin growth membrane catches light on the wide side only.
    float skin=ridge(dist-(edgeOut+.012+.01*sin(unit*2.4)),.0014);
    color+=vec3(.28,.59,.60)*skin*(side>0.?1.:.1)*(.24+.52*play)*tip;
    color+=lightColor*lumen*.20*ridgelet;
  }
 }else {
  // Wavelength bands bend around output geometry, rather than the screen.
  float grain=pow(.5+.5*sin(1340.*(dist-g)-unit*3.2+6.*stone),8.);
  line=ridge(dist-edgeIn,.0028);
  float dispersal=.5+.5*cos(94.*(dist-g)+unit*.62-clockTime*.5);
  vec3 irid=mix(mix(cool,vec3(.22,.22,.43),pos),vec3(.21,.49,.48),dispersal*.66);
  float rim=ridge(hole-poreR,.0028)*step(1.,row);
  float current=(.19+.81*pulse)*(.3+.7*k);
  float aperture=1.-holes;
  if(mode==5){
    color=mix(bg,irid*(.75+.35*stone)+warm*rim*.35,inhab*aperture);
    color+=mix(vec3(.28,.58,1.),warm,dispersal)*line*(.45+.72*current);
    color+=warm*grain*inhab*.22;
  }else{
    // Keep the long roots dark and give the incident light a direction and a local decay.
    float entry=pow(.5+.5*cos(5.9*(unit/7.5-clockTime*.156)+side*.92),3.);
    float dec=exp(-3.4*pos);
    vec3 face=mix(vec3(.075,.13,.19),irid,dec)*(.71+.34*stone);
    color=mix(bg,face,inhab*aperture);
    color+=(line*warm*(.44+.38*current)+ridge(dist-edgeOut,.0023)*cool*.24)*wall;
    color+=inhab*(warm*rim*(.16+.48*entry)*dec + grain*irid*(.2+.38*entry)*aperture);
    color+=warm* ridge(dist-edgeIn,.021)*.24*entry*(1.-inhab*.55);
  }
 }
 color+=(micro-.45)*.014*max(.24,inhab);
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
}
`;
function create(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:true});
 if(!gl)return null;
 function shader(kind,s){const x=gl.createShader(kind);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
 const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vert));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.useProgram(p);const l=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 const names=['size','geom[0]','prop[0]','clockTime','n','mode'];const [sz,gm,pr,tm,n,mo]=names.map(x=>gl.getUniformLocation(p,x));
 const geometry=new Float32Array(48),properties=new Float32Array(48);
 return (state,time)=>{
  if(gl.isContextLost())return;
  let c=0;for(const s of state.segments){
   geometry.set([s.ax,s.ay,s.bx,s.by],c); properties.set([s.v/9,s.depth,s.gap,s.taper],c);c+=4;
  }
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.uniform2f(sz,canvas.width,canvas.height);gl.uniform4fv(gm,geometry);gl.uniform4fv(pr,properties);
  gl.uniform1i(n,state.segments.length);gl.uniform1i(mo,state.r);gl.uniform1f(tm,time);
  gl.drawArrays(gl.TRIANGLES,0,3);
 };
}
scope.FractureGPU={create};
})(window);
