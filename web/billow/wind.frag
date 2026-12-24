precision highp float;
uniform vec2 resolution;
uniform vec4 events[8]; // xy center in drawing units, z amount, w presence
uniform float clock;
uniform int edition;
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float dust(vec2 p){
 vec2 a=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
}
float plume(vec2 p) {
 return .56*dust(p)+.26*dust(p*2.04+15.)+.11*dust(p*4.18-27.)+.07*dust(p*9.1+37.);
}
vec2 relax(vec2 p){
 for(int j=0;j<8;j++){
   vec4 e=events[7-j];vec2 d=p-e.xy;
   float z=e.z;
   float r=24.+z*4.3;
   float ratio=dot(d,d)/(r*r);
   float mask=1.-smoothstep(2.3,7.5,ratio);
   float w=e.w*mask*exp(-ratio*.62);
   float tv=1.+.095*sin(clock*.97+float(j)*1.43);
   float a=-(z-1.)*.315*w*tv;
   p=e.xy+mat2(cos(a),sin(a),-sin(a),cos(a))*d;
 }
 return p;
}
void main(){
  vec2 px=vec2(gl_FragCoord.x/resolution.x*960.,(1.-gl_FragCoord.y/resolution.y)*620.);
  vec2 orig=vec2(px.x,300.+(px.y-298.+.117*(px.x-480.))/1.52);
  vec2 p=relax(orig);
  vec2 f=p;
  float signY=(2.*smoothstep(-45.,45.,f.y-300.)-1.);
  f.x+=sin(f.y*.026+clock*.44)*4.7+clock*(signY-.22)*3.2;
  float nose=plume(f*vec2(.010,.033));
  float gravel=dust(f*vec2(.073,.32));
  float sheetY=f.y-306. + (nose-.5)*(edition==11?6.:14.);
  float h=f.y-305.;
  float above=1.-smoothstep(-4.4,3.7,sheetY);
  float rim=exp(-abs(sheetY)/5.2);
  float cone=exp(-abs(sheetY)/71.);
  vec3 cold=vec3(.12,.185,.229);
  vec3 dark=vec3(.08,.10,.13);
  vec3 warm=vec3(.40,.344,.25);
  float grain=(hash(px+17.)-.5)*.05;
  float flow=sin(f.y*.94+(plume(f*vec2(.013,.004))-.5)*6.);
  float thread=smoothstep(.50,.97,flow)*(.5+.5*gravel);
  vec3 c;
  if(edition==11){
    c=mix(warm,cold,above)+vec3(.30,.28,.24)*rim*.6+vec3(.155,.153,.135)*cone*thread;
  } else if(edition==12) {
    float cool=plume(f*vec2(.017,.056));
    c=mix(mix(dark,warm,smoothstep(.25,.69,nose)*.84),mix(dark,cold, .33+.67*cool),above);
    c+=vec3(.31,.34,.38)*rim*.48+vec3(.20,.17,.12)*cone*thread;
  } else {
    float fog=smoothstep(.26,.71,nose+(edition==14?.13:.06)*cone);
    vec3 sepia=vec3(.48,.34,.22),blue=vec3(.21,.30,.34);
    float cloudy=.17+.83*exp(-abs(h)/86.);
    float warmPatch=(.44+.56*dust(vec2(f.x*.011,15.2)))*
      smoothstep(12.,34.,abs(h))*(1.-smoothstep(66.,183.,abs(h)));
    c=mix(dark,mix(sepia,blue,above),clamp(fog*cloudy*(.55+warmPatch),0.,1.));
    c+=vec3(.36,.307,.25)*thread*cone*(edition==14?.44:.65);
    if(edition==13) c+=vec3(.34,.30,.23)*rim*.37;
    if(edition==14){
      float peel=exp(-abs(sheetY+15.+(gravel-.5)*8.)/7.);
      float broken=smoothstep(.39,.70,dust(f*vec2(.035,.05)));
      c+=vec3(.46,.39,.27)*(.20*rim+.33*peel*broken);
      c*=.93+.18*dust(px*.006+6.);
    }
  }
  if(edition==15){
    float cleft = smoothstep(.27,.72,plume(f*vec2(.008,.076)));
    float slab = exp(-abs(h+18.)/105.);
    c=mix(c,vec3(.43,.35,.25)*( .28+.72*cleft),.63*(1.-above)*slab);
    c*=.77+.23*(1.-smoothstep(.12,1.,abs(px.x-420.)/580.));
  }
  if(edition==16){
    float undertow=(.30+.7*plume(f*vec2(.009,.066)))*exp(-abs(h-20.)/128.);
    float ash=.32+.68*plume(f*vec2(.003,.021)+11.);
    c+=vec3(.25,.116,.042)*(1.-above)*undertow;
    c=mix(c,vec3(.24,.33,.37)*ash*(.43+.57*thread),above*exp(-abs(h+43.)/94.)*.30);
    c+=vec3(.125,.095,.066)*rim*(.23+.77*smoothstep(.24,.67,plume(f*.026)));
  }
  float off=length((px-vec2(482.,310.))*vec2(.00087,.00122));
  c*=1.-smoothstep(.25,.80,off)*.24;
  gl_FragColor=vec4(c+grain,1.);
}
