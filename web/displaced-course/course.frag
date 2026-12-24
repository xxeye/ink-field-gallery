precision mediump float;
varying vec2 v;
uniform sampler2D plate,before,gates;
uniform float tick,ease,version,shade;
void main(){
 vec2 uv=vec2(v.x,1.-v.y);
 float e=ease*ease*(3.-2.*ease);
 vec3 c=mix(texture2D(before,uv).rgb,texture2D(plate,uv).rgb,e);
 vec3 g=texture2D(gates,uv).rgb;
 float f=smoothstep(0.,.065,tick)*(1.-smoothstep(.105,.48,tick));
 float face=smoothstep(.02,.76,g.r);
 vec3 light=(.72+.28*g.g)*vec3(.42,.29,.13);
 light=mix(vec3(.45,.34,.19),light,step(19.5,version));
 gl_FragColor=vec4(min(c+light*face*f*shade*e,1.),1.);
}
