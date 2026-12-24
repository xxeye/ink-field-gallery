precision mediump float;
varying vec2 v;
uniform sampler2D plate,before,gates;
uniform float ease,shade,tick;
void main(){
 vec2 uv=vec2(v.x,1.0-v.y);
 vec3 c=mix(texture2D(before,uv).rgb,texture2D(plate,uv).rgb,ease);
 float edge=texture2D(gates,uv).r;
 vec2 px=vec2(1.0/360.,1.0/228.);
 vec3 a=texture2D(plate,uv+3.0*px*vec2(1.,-.5)).rgb;
 vec3 b=texture2D(plate,uv-3.0*px*vec2(1.,-.5)).rgb;
 float tide=sin(3.14159*clamp(tick/.20,0.,1.));
 vec3 mixEdge=0.67*(a-b)+(vec3(.026,-.009,-.015));
 gl_FragColor=vec4(c+shade*edge*tide*mixEdge,1.);
}
