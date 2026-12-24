precision highp float;
varying vec2 v;
uniform sampler2D plate, before, gates;
uniform float tick, ease, shade;
void main(){
 vec2 p=vec2(v.x,1.-v.y);
 vec3 ink=texture2D(plate,p).rgb;
 vec3 d=texture2D(gates,p).rgb;
 float phase=max(0.,tick-.18*d.g-.06*(1.-d.b));
 float bloom=(1.-exp(-phase*58.))*exp(-phase*7.3);
 float grain=.67+.33*sin(1920.*d.g+105.*d.b)*sin(700.*d.b);
 vec3 reflect=vec3(.136,.156,.096)*d.r*bloom*grain*shade;
 vec3 ground=mix(texture2D(before,p).rgb,ink,smoothstep(0.,1.,ease));
 gl_FragColor=vec4(ground+reflect,1.);
}
