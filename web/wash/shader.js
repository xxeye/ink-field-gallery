(function(root){
'use strict';
const vert=`attribute vec2 point; varying vec2 uv;
void main(){gl_Position=vec4(point,0.,1.); uv=point*.5+.5;}`;
const frag=`precision highp float;
uniform vec4 drops[8];
uniform int count,edition;
uniform float clock;
varying vec2 uv;
vec3 dye(int i){
 if(i==0)return vec3(.510,.443,.298);
 if(i==1)return vec3(.180,.255,.251);
 if(i==2)return vec3(.361,.439,.384);
 if(i==3)return vec3(.600,.224,.153);
 if(i==4)return vec3(.659,.341,.220);
 if(i==5)return vec3(.545,.467,.278);
 if(i==6)return vec3(.133,.220,.239);
 return vec3(.306,.404,.341);
}
float hash(vec2 k){return fract(sin(dot(k,vec2(167.81,83.92)))*22538.12);}
float dist(vec2 xy,vec4 e,float k){
 float a=-.44+.21*mod(k,4.)-.072*k;
 float cs=cos(a),sn=sin(a);vec2 q=xy-e.xy;
 vec2 v=vec2(cs*q.x+sn*q.y,-sn*q.x+cs*q.y)/(max(e.z,.0002)*vec2(1.23,.86));
 float polar=atan(v.y,v.x+1e-5);
 return pow(pow(abs(v.x),2.7)+pow(abs(v.y),2.7),1./2.7)-1.-
        .146*(.56*cos(3.*polar+.83*k)+.44*sin(5.*polar+1.24*k)+.44*sin(22.*xy.x-31.*xy.y+k*.87));
}
void main(){
 vec2 px=(uv-.5)*vec2(900./630.,-1.);
 vec2 fxy=(px+vec2(.75,.55))*630.;
 float noise=hash(floor(fxy*.60));
 float coarse=hash(floor((fxy+1.)*.22));
 float fibers=.53*sin(fxy.x*1.09+sin(fxy.y*.093)*.28)+.47*sin(fxy.y*.91+.13*sin(fxy.x*.108));
 vec3 paper=vec3(.918,.871,.769);
 vec3 c=paper;
 float edge=0., q=0.,density=0.;
 for(int i=0;i<8;i++){
  if(i>=count)break;
  vec4 e=drops[i];if(e.z<.003)continue;
  float k=float(i),d=dist(px,e,k);
  float wet=1.-smoothstep(-.044,.035,d);
  float rim=exp(-pow((d+.043)/.036,2.))*(.53+.47*noise);
  float shadow=exp(-pow((d+.097)/.041,2.));
  float per=sin(px.x*12.-px.y*10.+clock*.55+.19*k);
  vec3 wash=mix(dye(i),paper,.10+.17*(1.-e.w));
  c=mix(c,wash,wet*(.71+.225*e.w));
  if(edition==15){
   edge=edge*(1.-.52*wet)+rim*.54;
   q=q*(1.-wet)+rim*.104*(.61+.36*per);
  }else if(edition==16){
   edge=edge*(1.-.93*wet)+rim*(.17+.28*step(.50,coarse));
   q=q*(1.-wet)+wet*.025*per;
  }else if(edition==17){
   edge=edge*(1.-.97*wet)+rim*.38+shadow*.076;
   q=q*(1.-wet)+rim*.036*(.5+.48*per);
  }else{
   edge=edge*(1.-.96*wet)+rim*.30+shadow*.028;
   q=q*(1.-wet)+rim*.031*(.42+.45*per);
  }
  density=density*(1.-.51*wet)+.58*wet*e.w;
 }
 c-=edge*vec3(.274,.231,.194);
 c+=q*vec3(.82,.72,.55);
 c+=(noise-.5)*(.014+.033*density)+fibers*(.004+.010*density);
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
const api={vert,frag};if(typeof module==='object')module.exports=api;else root.WashShader=api;
})(typeof window==='undefined'?null:window);
