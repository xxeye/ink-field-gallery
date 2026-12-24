precision highp float;
uniform vec2 uSize;
uniform vec4 uA,uB;
uniform float uCount,uLight,uMode,uTime;
float value(int i){
  if(i==0)return uA.x;if(i==1)return uA.y;if(i==2)return uA.z;if(i==3)return uA.w;
  if(i==4)return uB.x;if(i==5)return uB.y;if(i==6)return uB.z;return uB.w;
}
vec2 map(vec2 p){
  for(int j=0;j<8;j++){
    int i=7-j;
    if(float(i)>=uCount)continue;
    int k=i-(i/4)*4;
    vec2 c;float r,a,th,sg;
    if(k==0){c=vec2(-.46,-.08);r=.72;sg=1.;th=-.32;}
    else if(k==1){c=vec2(.24,.09);r=.67;sg=-1.;th=1.1;}
    else if(k==2){c=vec2(-.12,.20);r=.68;sg=-1.;th=2.62;}
    else{c=vec2(.42,-.21);r=.64;sg=1.;th=.55;}
    float v=value(i);
    if(i-(i/2)*2==0){
      c.x+=.035*sin(v);vec2 q=p-c;float f=max(0.,1.-dot(q,q)/(r*r));a=-sg*(1.20+v*.11)*f*f;float co=cos(a),si=sin(a);p=c+vec2(co*q.x-si*q.y,si*q.x+co*q.y);
    }else{
      vec2 q=p-c;vec2 e=vec2(cos(th),sin(th));float z=dot(q,vec2(-e.y,e.x))/r;float f=max(0.,1.-z*z);
      p-=e*sg*(.11+v*.044)*f*f;
    }
  }
  return p;
}
float material(vec2 p){
  float u=p.x+.27*p.y,v=p.y-.19*p.x;float m=v<.11+.09*(2./(1.+exp(-8.*u))-1.)?2.:0.;
  if(m>0.&&u<-.22)m=1.;
  if(m>0.&&v<-.24&&u>-.18)m=3.;
  if(m>0.&&fract((v+.7)*24.)<.12&&u<-.3)m=3.;
  if(u>-.22&&u<.45&&v>.08&&v<.30)m=3.;
  return m;
}
vec3 color(vec2 p){
   vec2 q=map(p);
   float mat=material(q);
   if(mat<.5)return vec3(.045,.055,.070);
   if(uLight<.5){
      float c=mat<1.5?71./255.:mat<2.5?224./255.:137./255.;return vec3(c);
   }
   // Local deformation gradient actually derived from inverse map.
   float e=0.002;
   vec2 dx=(map(p+vec2(e,0.))-q)/e,dy=(map(p+vec2(0.,e))-q)/e;
   float st=log(1.+dot(dx,dx)+dot(dy,dy));
   float shear=clamp(st/6.,0.,1.);
   vec3 base;
   if(uMode<.5)base=mat<1.5?vec3(.066,.20,.23):mat<2.5?vec3(.78,.68,.43):vec3(.40,.25,.15);
   else if(uMode<1.5)base=mat<1.5?vec3(.22,.13,.13):mat<2.5?vec3(.78,.78,.72):vec3(.55,.13,.08);
   else base=mat<1.5?vec3(.11,.19,.29):mat<2.5?vec3(.82,.84,.72):vec3(.72,.31,.10);
   // Fine ink ridges in the material's own frame; the directional response is based on the transformed gradient.
   vec2 orient=normalize(vec2(dx.y,dy.y)+vec2(.000001));
   vec2 l=normalize(vec2(cos(.50+uTime*.12),sin(.50+uTime*.12)));
   float edge=pow(abs(dot(orient,l)),8.);
   float ink=.5+.5*sin((q.y-.19*q.x)*480.);
   float relief=ink*(.055+.19*shear)*edge;
   vec3 c=base*(.80+.16*(1.-shear)+.20*edge)+relief*vec3(.82,.74,.62);
   if(mat<1.5)c+=shear*vec3(.055,.12,.12);
   return clamp(c,0.,1.);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x-uSize.x*.5,uSize.y*.5-gl_FragCoord.y)*2./uSize.x;
  vec3 c=color(p);
  // 4 samples anti-alias the material front, not a blur.
  vec2 e=vec2(.45/uSize.x,0.);
  c=(c+color(p+vec2(e.x,e.x))+color(p+vec2(-e.x,e.x))+color(p+vec2(0.,-e.x)))*.25;
  gl_FragColor=vec4(c,1.);
}
