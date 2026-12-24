precision highp float;
uniform sampler2D bed;
uniform float clock;
uniform int edition;
void main(){
 vec2 uv=vec2(gl_FragCoord.x/720.,1.-gl_FragCoord.y/518.);
 vec3 m=texture2D(bed,uv).rgb;
 vec2 px=vec2(1./720.,1./518.);
 float shadow=texture2D(bed,uv-vec2(2.9,3.7)*px).b;
 float stepPhase=fract(clock*.17-m.r*1.37);
 float pulse=(1.-smoothstep(.018,.104,stepPhase))*smoothstep(.0,.021,stepPhase);
 float wake=(1.-smoothstep(.075,.36,stepPhase))*smoothstep(.01,.065,stepPhase);
 vec3 ground=vec3(.105,.127,.119);
 vec3 mineral=vec3(.78,.76,.64);
 vec3 gold=vec3(.85,.77,.56);
 vec3 shade=vec3(.39,.45,.41);
 if(edition>=15)ground=mix(ground,vec3(.026,.039,.032),shadow*.9);
 float tone=.51+.23*m.g+pulse*.24;
 if(edition==14)tone=.50+.42*pulse+.11*m.g;
 if(edition==16)tone=.47+.26*m.g+.24*wake+.12*pulse;
 if(edition==17)tone=.58+.19*m.g+.13*pulse+.17*wake;
 vec3 ink=mix(shade,edition==15?mineral:gold,clamp(tone,0.,1.));
 if(edition==17)ink=mix(ink,mineral,.35+clamp(pulse,0.,1.)*.3);
 float matte=min(1.,m.b*(edition==17?1.17:1.06));
 gl_FragColor=vec4(mix(ground,ink,matte),1.);
}
