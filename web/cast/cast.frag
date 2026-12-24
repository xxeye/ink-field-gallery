precision mediump float;
varying vec2 v;
uniform sampler2D plate,before,gates;
uniform float tick,ease,version,shade;
void main(){
 vec2 q=vec2(v.x,1.-v.y);
 vec3 old=texture2D(before,q).rgb, lay=texture2D(plate,q).rgb, s=texture2D(gates,q).rgb;
 vec3 base=mix(old,lay,ease);
 // Red encodes newly removed depth; green describes the currently visible face.
 // No motion or tint is written to pixels outside that causally changed wall.
 float wall=smoothstep(.06,.31,s.r)*smoothstep(.14,.29,s.g);
 float phase=clamp(tick*1.05-s.b*.36,0.,1.);
 float edge=exp(-phase*5.)*smoothstep(0.,.16,phase);
 float mica=0.74+0.26*sin(0.82*gl_FragCoord.y+0.13*gl_FragCoord.x);
 vec3 gain;
 if(version<19.) gain=vec3(.22,.118,.066)*edge*2.8*(.35+.65*s.g);
 else gain=(vec3(.30,.174,.105)*edge*2.6-vec3(.032,.045,.060)*(1.-phase)*(1.-s.g)*.9)*(version>=20.?mica:1.);
 gl_FragColor=vec4(clamp(base+gain*wall*shade,0.,1.),1.);
}
