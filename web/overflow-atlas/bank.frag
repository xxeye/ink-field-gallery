precision highp float;
uniform vec2 resolution;
uniform sampler2D field;
uniform sampler2D oldField;
uniform float fade;
uniform float phase;
uniform float route;
uniform int edition;
float hash(vec2 p){return fract(sin(dot(p,vec2(71.3,127.91)))*17455.835);}
vec4 bankSample(vec2 p){ return mix(texture2D(oldField,p),texture2D(field,p),fade); }
void main(){
 vec2 uv=vec2(gl_FragCoord.x/resolution.x,1.-gl_FragCoord.y/resolution.y);
 vec2 p=(uv-vec2(.24,.06))*vec2(1.,.81);
 float a=atan(p.y,p.x),r=length(p);
 vec4 s=bankSample(uv);
 vec2 d=1./resolution;
 float h=bankSample(uv+vec2(d.x*2.,0.)).r-bankSample(uv-vec2(d.x*2.,0.)).r;
 float v=bankSample(uv+vec2(0.,d.y*2.)).r-bankSample(uv-vec2(0.,d.y*2.)).r;
 float focus=route+.18*r;
 float channel=exp(-pow((a-focus)/(.023+.035*r),2.));
 float contour=r*(1.+.11*cos(4.*a+.45))+.015*sin(a*17.)-(.62+.075*sin(a*4.));
 if(edition>=19){
   p=(uv-vec2(.244,.045))*vec2(1.05,.81); a=atan(p.y,p.x);r=length(p); focus=route+.53*r*(.34+.85*sin(route*1.1));
   channel=exp(-pow((a-focus)/(.022+.049*r),2.));
   contour=r*(1.+.095*cos(3.*a+.38))+.012*sin(7.*a+uv.x*8.)+.006*sin(25.*a)-(.66+.052*sin(a*5.23-.9)+.031*cos(a*2.4));
 }
 float edge=exp(-pow(contour/.037,2.));
 float tapered=smoothstep(.30,.43,r)*(1.-smoothstep(.68,.95,r));
 float wave=.5+.5*cos(48.*r-3.8*phase+sin(a*13.)*.55);
 float fine=hash(floor(gl_FragCoord.xy))-.5;
 float body=smoothstep(.02,.8,s.x);
 float dust=cos(218.*r+4.*sin(17.*a)+s.y*7.);
 float tone=clamp(.9*s.y-.10+.26*sin(a*4.+r*12.),0.,1.);
 vec3 cold=vec3(.23,.45,.49);vec3 warm=vec3(.90,.68,.43);vec3 bed=vec3(.067,.095,.112);
 vec3 color=mix(bed,mix(cold,warm,tone)*(.72+.22*s.z+.12*dust),body);
 float flux=channel*tapered*body;
 float grade=.08*body*clamp(10.*h-7.*v,-1.,1.);
 if(edition==15){color+=vec3(.31,.49,.53)*wave*flux+grade; }
 if(edition==16){ 
    float hinge=exp(-pow(contour/.048,2.)-pow((a-focus-.08)/.22,2.))*body;
    color+=vec3(.62,.43,.21)*hinge*pow(wave,3.)+grade;
 }
 if(edition==17){
    vec2 down=vec2(cos(focus),sin(focus))*d*(3.+6.*wave);
    vec4 washed=bankSample(uv-down*channel*edge*body);
    color+=vec3(.25,.405,.41)*flux*wave*edge
       +(washed.r-s.r)*vec3(.85,.61,.28)*channel*edge;
    color+=1.6*grade-vec3(.17,.12,.075)*s.a*body;
 }
 if(edition==18){
    float branch=exp(-pow((a-focus-.27*contour)/(.018+.036*r),2.));
    float cloud=clamp(edge*branch*body*(.18+.82*pow(wave,4.)),0.,1.);
    float grit=smoothstep(.16,.47,fine+.15*s.z);
    color+=grade+vec3(.37,.39,.25)*cloud*(.30+.7*grit);
    color-=vec3(.18,.12,.06)*s.a*body;
    color+=vec3(.045,.08,.085)*flux*pow(wave,2.);
 }
 if(edition>=19){
   float stepContour=clamp(s.a*1.6,0.,1.);
   float wake=channel*body*tapered;
   float rel=exp(-pow(contour/.078,2.));
   float bankflow=pow(.5+.5*cos(a*31.+r*37.-phase*4.8),4.);
   float filaments=sin(a*111.+11.*sin(12.*r+a*3.)+phase*.55);
   vec3 slate=vec3(.24,.41,.43),ochre=vec3(.84,.65,.43);
   float strata=.77+.19*s.z+.08*cos(r*72.+3.*sin(a*6.)+s.y*8.5);
   color=mix(bed,mix(slate,ochre,clamp(s.y*.84-.11+sin(a*4.+r*13.)*.21,0.,1.))*strata,body);
   color+=grade*2.1;
   color-=vec3(.19,.13,.08)*stepContour*body;
   if(edition==19)color+=vec3(.29,.35,.31)*wake*(.2+.8*rel)*(.39+.61*wave);
   if(edition==20){
      float crease=exp(-pow((a-focus+.35*contour)/(.018+.034*r),2.))*rel*body;
      color+=vec3(.42,.62,.53)*crease*bankflow*(.22+.78*smoothstep(.04,.85,filaments));
      color+=vec3(.15,.25,.21)*wake*pow(wave,3.);
      color+=vec3(.077,.049,.020)*edge*stepContour*body;
      color+=fine*.019*body;
   }
 }
 color+=fine*(.014+.016*body);
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
}
