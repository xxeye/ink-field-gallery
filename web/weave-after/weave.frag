precision mediump float;
varying vec2 v;
uniform sampler2D plate,before,gates;
uniform float tick,ease,version,shade;
void main(){
 vec2 uv=vec2(v.x,1.-v.y);
 vec3 cold=texture2D(before,uv).rgb;
 vec3 warm=texture2D(plate,uv).rgb;
 vec3 base=mix(cold,warm,smoothstep(0.,1.,ease));
 vec3 gate=texture2D(gates,uv).rgb;
 float hasYarn=smoothstep(.06,.48,gate.r)*smoothstep(.12,.44,gate.b);
 float p=gate.g;
 float wave=0.5+0.5*sin(26.*(uv.y+.08*uv.x)-9.*tick+p*10.);
 float f=pow(wave,version<16.?1.3:3.);
 float arrive=exp(-max(0.,tick)*2.2);
 vec3 dye=version<17.?vec3(.95,.76,.57):vec3(.86,.68,.49);
 if(version>=17.&&version<18.){f=exp(-pow((uv.y-(.16+.64*p)-tick*.27)*17.,2.));}
 if(version>=18.){ f=.25+.75*f;dye=mix(vec3(.50,.71,.82),vec3(1.,.72,.43),smoothstep(.27,.80,p));}
 vec3 c=base+(version<16.?.34:.24)*shade*hasYarn*arrive*f*dye;
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}
