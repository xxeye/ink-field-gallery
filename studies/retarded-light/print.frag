precision highp float;
uniform vec2 uSize;
uniform vec4 uState;
uniform float uTime,uLight,uMode;
vec3 airy(vec2 p,vec2 center,vec2 scale,float angle,float amp){
 vec2 d=p-center;
 float co=cos(angle),si=sin(angle);
 float a=1./(scale.x*scale.x),b=1./(scale.y*scale.y);
 float mxx=co*co*a+si*si*b,myy=si*si*a+co*co*b,mxy=co*si*(a-b);
 vec2 g=vec2(mxx*d.x+mxy*d.y,mxy*d.x+myy*d.y);
 float v=amp*exp(-.5*dot(d,g));
 return v*vec3(g.x*g.x-mxx,g.y*g.y-myy,g.x*g.y-mxy);
}
vec2 Cmul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
vec2 Cexp(float a){return vec2(cos(a),sin(a));}
vec2 tensor(vec2 p){
 float a=uState.x,b=uState.y,c=uState.z,d=uState.w;
 vec3 H=vec3(0.);
 for(int i=0;i<15;i++){
  float t=(float(i)+.5)/15.;
  float cy=.55*cos(t*3.2)-.18*sin(t*7.)+.22*b*sin(t*5.)+.17*d*t;
  H+=airy(p,vec2(-1.6+3.1*t,cy),vec2(.38-.08*t,.16-.05*t),-.6*sin(t*3.1)+.4*c,.12*(1.+.42*a+.2*sin(t*4.)));
 }
 for(int i=0;i<9;i++){
  float t=(float(i)+.5)/9.;
  H+=airy(p,vec2(-.65+2.*t,-.96+1.45*t+.3*a*t),vec2(.30,.13),1.1+.25*d,-.078*(1.+.7*b));
 }
 for(int i=0;i<6;i++){
  float t=(float(i)+.5)/6.;
  H+=airy(p,vec2(-1.3+1.6*t,-.29+.3*t+.12*c),vec2(.35,.18),.25+.15*b,.055*(1.+.6*c));
 }
 for(int i=0;i<5;i++){
  float t=(float(i)+.5)/5.;
  H+=airy(p,vec2(.12+1.05*t,.75-.50*t+.16*d),vec2(.34,.09),-.46+.2*a,-.036*(1.+.65*c));
 }
 vec2 z=p/1.75,z2=Cmul(z,z),z3=Cmul(z,z2),z4=Cmul(z,z3);
 vec2 h=(1.3+.9*a)*Cexp(.7+.6*b)+(5.2+.7*c)*Cmul(z,Cexp(-.8+.4*d))+(2.7+.8*b)*Cmul(z2,Cexp(.9+.7*a));
 h+=(1.+.6*d)*Cmul(z3,Cexp(-.4+.5*c))+(.9+.3*a)*Cmul(z4,Cexp(1.3+.4*d))+(1.4+.4*b)*Cmul(z2,Cexp(-.7+.3*c))+(1.6+.5*c)*Cmul(z,Cexp(1.4+.4*d));
 H+=vec3(h.x,-h.x,-h.y);
 return vec2(H.y-H.x,-2.*H.z);
}
void main(){
 vec2 p=(gl_FragCoord.xy/uSize-.5)*vec2(3.6,2.28);
 vec2 t=tensor(p);float r=length(t);
 float tone=.15+.77/(1.+exp(clamp(-2.*t.y/2.7,-40.,40.)));
 float f=abs(sin(r*3.4));
 // softened actual fringe edges based on finite pixel footprint, no texture noise
 float edge=smoothstep(.11,.30,f);
 vec3 flatInk=vec3(tone*(.18+.82*edge));
 if(uMode>1.5){gl_FragColor=vec4(vec3(step(0.,t.y)),1.);return;}
 if(uMode>.5){gl_FragColor=vec4(vec3(clamp(r/35.,0.,1.)),1.);return;}
 if(uLight<.1){gl_FragColor=vec4(flatInk,1.);return;}
 // Crossed linear polarizers: measured intensity's angular factor and retardance.
 // Synthetic length scale, three wavelength samples rather than calibrated spectrum.
 float axis=atan(t.y,t.x);
 float rot=.35+.17*sin(uTime*.36);
 float angle=pow(sin(axis-2.*rot),2.);
 vec3 phase=r*vec3(.78, .78*630./540., .78*630./450.);
 vec3 transmission=sin(phase);transmission=transmission*transmission;
 vec3 optical=angle*transmission;
 vec3 blueBlack=vec3(.028,.054,.074),paper=vec3(.83,.78,.61);
 vec3 col;
 if(uLight<1.5) col=blueBlack+optical*vec3(.86,.87,.88);
 else if(uLight<2.5) col=mix(blueBlack,paper,tone*.58)+optical*vec3(.48,.40,.30);
 else if(uLight<3.5){
    // the strong stress-gradient order remains in the unlit plate; polarized output
    // only modulates the sampled field, not a separate glowing mesh.
    vec3 chroma=vec3(optical.r*.79+optical.g*.09,optical.g*.64+optical.b*.13,optical.b*.72);
    vec3 plate=mix(vec3(.025,.057,.095),vec3(.64,.61,.47),tone*.48);
    col=plate+chroma*.72;
    col*=.78+.22*edge;
 } else {
    // Deliberately false-color two narrowband channels, no calibrated color claim.
    // Split near-horizontal and near-vertical axes; cross-polarized intensities
    // weight their actual transmission. Deep blue ground and pale ochre.
    float orient=1./(1.+exp(clamp(-2.*t.y/3.5,-40.,40.)));
    vec3 cyan=vec3(.22,.62,.70),ochre=vec3(.83,.63,.29);
    vec3 matte=mix(vec3(.016,.033,.054),vec3(.28,.25,.19),tone*.55);
    float near=angle*transmission.b;
    float far=angle*transmission.r;
    col=matte+cyan*near*(.78-.43*orient)+ochre*far*(.27+.65*orient);
    if(uLight>4.5){
      // maintain fine contour as part of the material but avoid green/magenta rainbow.
      vec3 indigo=vec3(.12,.24,.47),copper=vec3(.87,.50,.23);
      vec3 material2=mix(vec3(.012,.019,.035),vec3(.31,.25,.17),tone*.44);
      col=material2+indigo*near*(1.05-.55*orient)+copper*far*(.16+.82*orient)+vec3(.22,.34,.38)*optical.g*.52;
      col*=.83+.17*edge;
    }
 }
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
