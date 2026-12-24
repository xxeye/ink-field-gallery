(function(root){
'use strict';
const vert=`attribute vec2 point;
varying vec2 v;
void main(){ gl_Position=vec4(point,0.,1.);v=point*.5+.5; }`;
const frag=`precision highp float;
varying vec2 v;
uniform vec4 weight;
uniform float memory, impulse, clock;
uniform int edition;
const float PI=3.14159265359;
vec2 fixp(vec2 p){
 float cs=0.97133797485;float sn=-0.23770262642;
 return vec2(cs*p.x+sn*p.y,-sn*p.x+cs*p.y);
}
vec2 warp(vec2 q){
 vec2 t=q/vec2(.86,.73);
 return vec2(t.x+.085*sin(t.y*4.3+memory*.22)+.04*t.y*t.y,t.y+.097*t.x+.026*memory);
}
float shape(vec2 t){
 float a=PI*t.x;float b=PI*t.y;
 vec4 c=vec4(
  cos(2.*a)*cos(3.*b)-cos(3.*a)*cos(2.*b),
  cos(4.*a)*cos(2.*b)-cos(2.*a)*cos(4.*b),
  cos(3.*a)*cos(5.*b)-cos(5.*a)*cos(3.*b),
  cos(6.*a)*cos(3.*b)-cos(3.*a)*cos(6.*b));
 return dot(c,weight*vec4(.88,.98,1.12,.85))+.25*sin(3.1*a+2.8*b+memory*.35)+.16*cos(4.2*b-2.9*a);
}
vec3 field(vec2 pos){
 vec2 t=warp(pos);float a=shape(t);
 vec2 g=vec2(shape(t+vec2(.005,0.))-a,shape(t+vec2(0.,.005))-a)/.005;
 float d=abs(a)/(.55+length(g));
 float cover=pow(1.-smoothstep(.007,.046+min(impulse*.0021,.012),d),1.55);
 return vec3(cover,normalize(vec3(g,1.9)).xy*sign(a));
}
float grain(vec2 p){return fract(sin(dot(p,vec2(125.1,64.19)))*19773.11);}
void main(){
 vec2 p=(v-vec2(.5))*vec2(900./630.,-1.);
 vec2 q=fixp(p);
 float D=max(abs(q.x)-.43,abs(q.y)-.365);
 D=max(D,q.x+q.y*.92-.495);
 D=max(D,-.88*q.x-q.y-.475);
 D=max(D,.26*q.x-q.y-.421);
 float face=1.-smoothstep(-.0019,.0019,D);
 float wall=(1.-smoothstep(.001,.019,abs(D-.010)))*(1.-face)*smoothstep(-.26,.19,q.y+.29*q.x);
 float hem=(1.-smoothstep(.002,.009,abs(D)))*face;
 vec3 state=field(q);float f=state.x;
 float h=grain(floor((p+vec2(.8,.5))*650.));
 float g=grain(floor((p+vec2(1.77,.38))*304.));
 vec3 ground=vec3(.072,.086,.102);
 vec3 slab=vec3(.114,.172,.22)*(.92+.08*cos(q.x*5.+q.y*2.));
 vec3 sand=vec3(.90,.826,.679);
 vec2 key=normalize(vec2(-.65+.32*sin(clock*.43),-.73+.21*cos(clock*.27)));
 float lift=dot(state.yz,key);
 float grit=.64+.36*h;
 vec3 paint;
 if(edition==15){
  float enamel=pow(max(0.,lift),9.)*f;
  paint=mix(slab*.84,sand,f*.81)+vec3(.37,.29,.19)*enamel;
 }else if(edition==16){
  float scatter=step(.78-.71*f,g)*(0.44+.56*h);
  paint=mix(slab*.9,sand,scatter*f)+vec3(.07,.045,.02)*f*max(0.,lift);
 }else if(edition==17){
  float bed=pow(f,0.69)*(.75+.24*h);
  paint=mix(slab*(.93-.13*f),sand,bed)+sand*.079*max(0.,lift)*f;
 }else{
  float bank=pow(f,1.47)*(.54+.46*h);
  float brush=(max(0.,lift)*.17-.087*max(0.,-lift))*f;
  paint=mix(slab*(.92-.13*f),sand,bank)+sand*brush;
 }
 vec3 color=mix(ground,paint,face)+vec3(.043,.052,.055)*wall+vec3(.062,.065,.070)*hem;
 color+=(h-.5)*(.008+.018*face);
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
}`;
const api={vert,frag};if(typeof module!=='undefined')module.exports=api;else root.SaltShader=api;
})(typeof window==='undefined'?null:window);
