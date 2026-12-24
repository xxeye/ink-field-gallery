(function(root){
const vert='attribute vec2 point; varying vec2 uv; void main(){uv=point;gl_Position=vec4(point,0.,1.);}';
const frag=`precision highp float;
varying vec2 uv;
uniform vec4 blades[8], span[8];
uniform vec3 inks[8];
uniform int count,edition;
uniform float clock;
float box(vec2 q,vec2 b){vec2 d=abs(q)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
vec2 local(vec2 q,float a){float c=cos(a),s=sin(a);return vec2(c*q.x+s*q.y,-s*q.x+c*q.y);}
float cut(vec2 p, vec4 b,vec4 e,int i){
 vec2 q=local(p-b.xy,b.z);
 float h=e.x*e.w;
 float d=box(q,vec2(b.w,h));
 for(int n=0;n<3;n++){
  float cy=(float(n)-1.)*.41*h;
  float cutout=box(q-vec2(0.,cy),vec2(b.w*(mod(float(i),2.)>.5?.52:.68),min(h*.071,.017)));
  d=max(d,-cutout);
 }
 return d;
}
void main(){
 vec2 p=vec2(uv.x*900./1260.,-uv.y*.5);
 float panel=1.-smoothstep(-.002,.002,p.y+.428*p.x);
 vec3 ground=mix(vec3(.157,.178,.223),vec3(.188,.212,.259),panel);
 float grain=fract(sin(dot(floor(p*910.),vec2(51.212,122.4)))*27188.11);
 ground+=(grain-.5)*.036;
 vec2 light=vec2(-.177+.047*sin(clock*.67),.143+.039*cos(clock*.64));
 float shadow=0.,bounce=0.,contact=0.;
 for(int i=0;i<8;i++){
  if(i>=count)break;
  vec4 b=blades[i],e=span[i];
  if(e.w<.001)continue;
  vec2 offset=light*e.y*(edition==15?.70:1.0);
  float sd=cut(p-offset,b,e,i), w=edition==15?.0017:edition==16?.010+e.y*.015:.004+e.y*.009;
  float f=1.-smoothstep(-w,w,sd);
  shadow=1.-(1.-shadow)*(1.-f*(edition==15?.64:.48)*e.w);
  if(edition>=17){
   bounce=max(bounce,exp(-abs(sd)/.0045)*exp(-length(p-b.xy)*2.2)*e.w*(edition==17?.22:.083));
   float d=cut(p-offset*.21,b,e,i);
   contact=max(contact,(1.-smoothstep(-.019,.022,d))*.15*e.w);
  }
 }
 vec3 rgb=ground*(1.-shadow)*(1.-contact)+bounce*vec3(.85,.61,.36);
 for(int i=0;i<8;i++){
   if(i>=count)break;
   vec4 b=blades[i],e=span[i];
   if(e.w<.001)continue;
   vec2 q=local(p-b.xy,b.z);
   float d=cut(p,b,e,i),f=(1.-smoothstep(-.0015,.0015,d))*min(1.,3.*e.w);
   float tone=edition==15?1.:.82+.16*sin(b.z-.28+light.x*2.)+.08*q.y/max(.001,e.x);
   float rim=(1.-smoothstep(0.0,.002,abs(d)))*(q.x<0.?1.:.45);
   // A narrow polished bevel, not self-illumination.
   vec3 src=inks[i]*(tone+(grain-.45)*.075)+rim*vec3(.19,.14,.11);
   rgb=mix(rgb,src,f);
 }
 gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
}`;
const api={vert,frag};if(typeof module!=='undefined')module.exports=api; else root.HingeShader=api;
})(typeof window==='undefined'?globalThis:window);
