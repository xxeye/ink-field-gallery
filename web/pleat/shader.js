(function(root){
'use strict';
const vert=`attribute vec3 position, normal, color;
attribute vec4 surface;
varying vec3 nrm, base;
varying vec4 st;
void main(){gl_Position=vec4(position,1.0); nrm=normal; base=color; st=surface;}`;
const frag=`precision mediump float;
varying vec3 nrm,base;
varying vec4 st;
uniform int edition;
uniform float seconds;
void main(){
  float t=st.y, s=st.x, dose=st.z, leaf=st.w;
  vec3 n=normalize(nrm);
  if(n.z<0.) n=-n;
  vec3 l=normalize(vec3(-.57+.23*sin(seconds*.26),-.46,.80));
  float key=max(0.,dot(n,l));
  float gloss=pow(max(0.,dot(n,normalize(l+vec3(0.,-.2,1.)))),22.);
  float folds=1.-smoothstep(.20,.60,abs(n.z));
  float hem=exp(-pow((t-.966)/.052,2.));
  float warp=sin(t*157.+s*18.+leaf*9.)*sin(s*81.-t*17.);
  vec3 col=base;
  if(edition==15){
    col=base*(.49+.76*key)+vec3(.58,.55,.46)*gloss;
  }else if(edition==16){
    col=base*(.77+.32*key-.22*folds+.030*warp);
  }else if(edition==17){
    float trans=hem*(.16+.34*clamp(dot(n,-l),0.,1.)+.29*folds);
    col=base*(.64+.47*key-.085*folds+.014*warp)+vec3(.29,.22,.092)*trans;
  }else{
    float rim=hem*(.10+.20*pow(1.-abs(n.z),2.))*(.50+.36*key+.14*dose);
    float pocket=exp(-pow(t/.24,2.))*.14 + .055*folds*(1.-hem);
    col=base*(.85+.27*key-pocket+.013*warp)+vec3(.21,.185,.136)*rim;
  }
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;
const api={vert,frag};if(typeof module!=='undefined')module.exports=api;else root.PleatShader=api;
})(typeof window==='undefined'?null:window);
