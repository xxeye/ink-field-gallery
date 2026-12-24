export const A=[5.2,6.1,4.7,13.7,3.1,8.4,4.4,4.4];
export const B=[5.2,6.1,4.7,3.1,13.7,8.4,4.4,4.4];
const TAU=2*Math.PI,cl=(x,m=0,M=1)=>Math.min(M,Math.max(m,x));
const sq=x=>x*x, exp=Math.exp,cos=Math.cos,sin=Math.sin;
const lanes=Array.from({length:11},(_,i)=>.14+.138*i);
const prior=[.43,.52,.70,.54,.41,.47,.56,.38,.50,.63,.53];
export const boot=[5.2,6.1,4.7,13.7,3.1,8.4,4.4,4.4];
export class Deposits {
 constructor(w=400,h=260,edition=20){
  this.w=w;this.h=h;this.size=w*h;this.edition=edition;
  const n=this.size;
  for(const k of ['rad','arg','X','Y','shelf','fold','toe','ribs','speck','base']) this[k]=new Float32Array(n);
  for(let k=0;k<n;k++){
   const x=k%w/w,y=(k/w|0)/h;
   const xx=(x-.244)*1.05,yy=(y-.045)*.81;
   const a=Math.atan2(yy,xx),r=Math.hypot(xx,yy);
   const f=r*(1+.095*cos(3*a+.38))+.012*sin(7*a+x*8)+.006*sin(25*a);
   const stop=.76+.064*sin(2.7*a-.4)+.02*sin(a*11)+.013*sin(a*22);
   this.X[k]=x;this.Y[k]=y;this.rad[k]=r;this.arg[k]=a;
   this.shelf[k]=cl((stop-f)*21)*cl((a+.10)*12)*cl((1.94-a)*8)*cl((r-.12)*6);
   this.fold[k]=f;
   this.toe[k]=.66+.052*sin(a*5.23-.9)+.031*cos(a*2.4);
   this.ribs[k]=.5+.5*cos(a*37+5*sin(r*14+a*2)+1.4*sin(a*89-r*60));
   this.speck[k]=((Math.imul(k+29,1136930381)^Math.imul(k+33,246997639))>>>0)/4294967295;
   this.base[k]=sin(x*54+y*18+2*sin(y*14))*cos(y*37-x*12);
  }
  this.reset();
 }
 reset(){
  this.z=new Float32Array(this.size);this.age=new Float32Array(this.size);this.g=new Float32Array(this.size);
  this.use=Float32Array.from(prior,()=>0);this.steps=[];this.routes=[];this.sum=0;this.angle=0;this.tick=0;
 }
 push(q){
  const j=this.tick++, stage=j%8,last=this.routes.at(-1);
  let slot=0, s=-Infinity;
  const bias=.78+.42*sin(stage*.81+.8);
  for(let l=0;l<11;l++){
   const p=prior[l]-.082*sq(lanes[l]-bias)-.49*this.use[l];
   if(p>s){s=p;slot=l;}
  }
  if(j && (this.steps[j-1]>=10 || q>=10)) slot=cl(last+(q>=10?2:-3),0,10);
  const center=lanes[slot]+.022*q;
  const len=1.02*(.49+.033*q+.021*stage),width=.13+.023*q;
  const warp=.53*(.34+.85*sin(center*1.1)),cohort=.42+.065*stage;
  for(let k=0;k<this.size;k++){
   const r=this.rad[k],a=this.arg[k];
   if(a<-.31 || a>2.71||r>1.13)continue;
   const bend=a-warp*r+.014*sin(r*45+stage);
   if(Math.abs(bend-center)>width*2.5)continue;
   const f=exp(-1.65*sq((bend-center)/width));
   const hard=cl((len*f-this.fold[k])*(30.8-5.0*sin(a*6))+0.43);
   if(hard<=0)continue;
   const delta=bend-center+.043*sin(r*21)+.015*sin(r*49+a*4);
   const bank=exp(-sq(delta/(.009+.025*r)));
   const split=exp(-sq((delta-(.026+.047*this.ribs[k])*r)/(.009+.014*r)));
   const cuts=cl((r-.165)*4)*(.68*bank+.38*split);
   let depth=hard*cl((r-.013)*43)*(1-cuts)*(1-.45*cl(this.z[k]));
   if(this.edition>=20)depth*=.54+.46*cl(1.2-.82*exp(-sq((this.fold[k]-this.toe[k])/.055))+.25*sin(a*9+r*2));
   this.z[k]=cl(this.z[k]*.975+.48*depth,0,1.46);
   this.g[k]=this.g[k]*(1-.46*depth)+depth*(.39+.37*this.ribs[k]+.24*cos(136*r+sin(a*17)*2+stage*.89));
   if(depth>.20)this.age[k]=cohort;
  }
  if(j>=8)for(let l=0;l<11;l++)this.use[l]*=.95;
  this.use[slot]+=.13+.042*q;
  this.steps.push(q);this.routes.push(slot);this.angle=center;this.sum+=q;
  if(this.steps.length>12){this.steps.shift();this.routes.shift();}
 }
 pack(field,flat){
  const {w,h,size:n,z}=this;
  for(let k=0;k<n;k++){
    const a=this.arg[k],r=this.rad[k],f=this.fold[k],toe=this.toe[k];
    const neighbour=(z[Math.max(0,k-4)]+z[Math.min(n-1,k+4)]+z[Math.max(0,k-w*3)]+z[Math.min(n-1,k+w*3)])*.25;
    let margin=cl(neighbour*1.45);
    let tail=this.shelf[k]*(.14+.50*margin);
    if(this.edition>=20){
      tail*=.28+.72*cl(1.2-Math.abs(f-toe)*3.8);
      tail*=.73+.27*sin(a*11+f*4);
    }
    const erosion=exp(-sq((f-toe)/(.025+.035*sq(cos(a*3.0)))));
    const q=this.steps.length?cl(Math.max(z[k]*(.80+.20*cl(r*2.3)),tail)*(1-.32*erosion)):0;
    const bank=cl(Math.max(0,neighbour-z[k])*5.3+.29*erosion*q);
    const grain=cl(.26+this.g[k]*.28+.23*this.ribs[k]+.22*this.speck[k]);
    const age=this.age[k];
    field[4*k]=q*255;field[4*k+1]=age*255;field[4*k+2]=grain*255;field[4*k+3]=bank*255;
    // No-WebGL and shader-off share the same field and same unlit stratigraphy.
    const body=cl(q*1.28),tone=cl(.85*age+.12*sin(a*5+r*14)-.13);
    const lines=.5+.5*cos((this.edition>=20?63:93)*f+2*sin(a*5)+8*age);
    const luma=.70+.22*grain+.14*lines;
    const b=.31*bank*body;
    flat[4*k]=255*(.061+body*((.28+.53*tone)*luma-.061)-.44*b+.011*this.base[k]);
    flat[4*k+1]=255*(.084+body*((.43+.21*tone)*luma-.084)-.33*b+.014*this.base[k]);
    flat[4*k+2]=255*(.098+body*((.46-.10*tone)*luma-.098)-.23*b+.018*this.base[k]);
    flat[4*k+3]=255;
  }
 }
}
export function synthetic(rng=Math.random){return Math.round((rng()<.09?10+4*rng():1+7.8*rng())*10)/10;}
