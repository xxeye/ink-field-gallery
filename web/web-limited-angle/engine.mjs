export const A=[4.1,6.2,5.8,8.2,3.5,4.6,9.1,8.5], B=[4.1,6.2,5.8,3.5,8.2,9.1,4.6,8.5];
const M=768,L=1536, MIN=-2.2,STEP=4.4/767,pi=Math.PI;
const sources=[["rect", -0.38, -0.23, 1.48, 0.29, -0.4, 0.88], ["rect", 0.12, 0.29, 1.28, 0.19, 0.23, 0.77], ["ell", 0.18, 0.01, 0.57, 0.28, 0.25, -0.8], ["rect", 0.56, -0.1, 0.75, 0.19, 1.08, 0.59], ["rect", -1.01, 0.07, 0.2945983985492239, 0.007, -0.51, 0.37], ["rect", -0.9727450980392156, 0.07980392156862745, 0.2738577661956294, 0.007, -0.5170588235294117, 0.37], ["rect", -0.9354901960784312, 0.08960784313725492, 0.2537550443995801, 0.007, -0.5241176470588235, 0.37], ["rect", -0.898235294117647, 0.09941176470588237, 0.23456815075222398, 0.007, -0.5311764705882352, 0.37], ["rect", -0.8609803921568626, 0.10921568627450981, 0.21656234163616356, 0.007, -0.538235294117647, 0.37], ["rect", -0.8237254901960784, 0.11901960784313725, 0.19998654508945124, 0.007, -0.5452941176470587, 0.37], ["rect", -0.786470588235294, 0.12882352941176473, 0.18506991940688688, 0.007, -0.5523529411764705, 0.37], ["rect", -0.7492156862745099, 0.13862745098039217, 0.17201868505552043, 0.007, -0.5594117647058823, 0.37], ["rect", -0.7119607843137254, 0.1484313725490196, 0.1610132737027269, 0.007, -0.5664705882352941, 0.37], ["rect", -0.6747058823529413, 0.15823529411764706, 0.15220583377118216, 0.007, -0.5735294117647058, 0.37], ["rect", -0.6374509803921569, 0.16803921568627453, 0.14571812700612588, 0.007, -0.5805882352941176, 0.37], ["rect", -0.6001960784313725, 0.17784313725490197, 0.14163984513460437, 0.007, -0.5876470588235294, 0.37], ["rect", -0.5629411764705883, 0.18764705882352942, 0.14002736988866632, 0.007, -0.5947058823529411, 0.37], ["rect", -0.5256862745098039, 0.19745098039215686, 0.14090299353503485, 0.007, -0.6017647058823529, 0.37], ["rect", -0.4884313725490196, 0.20725490196078433, 0.1442546106873339, 0.007, -0.6088235294117647, 0.37], ["rect", -0.45117647058823523, 0.21705882352941178, 0.15003588566152687, 0.007, -0.6158823529411764, 0.37], ["rect", -0.413921568627451, 0.22686274509803922, 0.15816689306089926, 0.007, -0.6229411764705882, 0.37], ["rect", -0.37666666666666665, 0.2366666666666667, 0.16853522273457863, 0.007, -0.6299999999999999, 0.37], ["rect", -0.33941176470588236, 0.2464705882352941, 0.18099753383368047, 0.007, -0.6370588235294117, 0.37], ["rect", -0.302156862745098, 0.2562745098039216, 0.19538153648044898, 0.007, -0.6441176470588235, 0.37], ["rect", -0.2649019607843137, 0.26607843137254905, 0.21148837365406822, 0.007, -0.6511764705882352, 0.37], ["rect", -0.22764705882352942, 0.27588235294117647, 0.22909537036387181, 0.007, -0.658235294117647, 0.37], ["rect", -0.1903921568627451, 0.28568627450980394, 0.2479591121029794, 0.007, -0.6652941176470588, 0.37], ["rect", -0.15313725490196078, 0.29549019607843136, 0.26781881002312674, 0.007, -0.6723529411764705, 0.37], ["rect", -0.11588235294117646, 0.3052941176470588, 0.2883999063075719, 0.007, -0.6794117647058823, 0.37], ["rect", -0.07862745098039216, 0.3150980392156863, 0.3094178698982528, 0.007, -0.686470588235294, 0.37], ["rect", -0.04137254901960784, 0.3249019607843137, 0.3305821301017472, 0.007, -0.6935294117647058, 0.37], ["rect", -0.0041176470588235314, 0.3347058823529412, 0.3516000936924281, 0.007, -0.7005882352941176, 0.37], ["rect", 0.033137254901960775, 0.34450980392156866, 0.3721811899768733, 0.007, -0.7076470588235294, 0.37], ["rect", 0.07039215686274511, 0.3543137254901961, 0.39204088789702063, 0.007, -0.7147058823529411, 0.37], ["rect", 0.10764705882352943, 0.36411764705882355, 0.41090462963612817, 0.007, -0.7217647058823529, 0.37], ["rect", 0.14490196078431372, 0.37392156862745096, 0.42851162634593176, 0.007, -0.7288235294117646, 0.37], ["rect", 0.182156862745098, 0.38372549019607843, 0.44461846351955103, 0.007, -0.7358823529411764, 0.37], ["rect", 0.21941176470588236, 0.3935294117647059, 0.45900246616631957, 0.007, -0.7429411764705882, 0.37], ["rect", 0.25666666666666665, 0.4033333333333333, 0.47146477726542135, 0.007, -0.75, 0.37], ["rect", 0.293921568627451, 0.4131372549019608, 0.48183310693910075, 0.007, -0.7570588235294117, 0.37], ["rect", 0.33117647058823524, 0.42294117647058826, 0.48996411433847314, 0.007, -0.7641176470588235, 0.37], ["rect", 0.3684313725490196, 0.4327450980392157, 0.4957453893126661, 0.007, -0.7711764705882352, 0.37], ["rect", 0.4056862745098039, 0.44254901960784315, 0.49909700646496513, 0.007, -0.778235294117647, 0.37], ["rect", 0.4429411764705882, 0.4523529411764706, 0.4999726301113337, 0.007, -0.7852941176470588, 0.37], ["rect", 0.4801960784313725, 0.46215686274509804, 0.49836015486539564, 0.007, -0.7923529411764705, 0.37], ["rect", 0.5174509803921568, 0.47196078431372546, 0.49428187299387416, 0.007, -0.7994117647058823, 0.37], ["rect", 0.5547058823529412, 0.481764705882353, 0.4877941662288179, 0.007, -0.806470588235294, 0.37], ["rect", 0.5919607843137256, 0.4915686274509804, 0.4789867262972731, 0.007, -0.8135294117647058, 0.37], ["rect", 0.6292156862745097, 0.5013725490196078, 0.4679813149444796, 0.007, -0.8205882352941176, 0.37], ["rect", 0.6664705882352939, 0.5111764705882353, 0.45493008059311313, 0.007, -0.8276470588235294, 0.37], ["rect", 0.7037254901960783, 0.5209803921568628, 0.4400134549105488, 0.007, -0.8347058823529412, 0.37], ["rect", 0.7409803921568627, 0.5307843137254902, 0.42343765836383646, 0.007, -0.8417647058823529, 0.37], ["rect", 0.7782352941176469, 0.5405882352941176, 0.40543184924777603, 0.007, -0.8488235294117646, 0.37], ["rect", 0.8154901960784313, 0.5503921568627451, 0.38624495560041994, 0.007, -0.8558823529411764, 0.37], ["rect", 0.8527450980392157, 0.5601960784313725, 0.3661422338043706, 0.007, -0.8629411764705882, 0.37], ["rect", 0.8899999999999999, 0.5700000000000001, 0.3454016014507761, 0.007, -0.8699999999999999, 0.37]];
function line(theta,s,p){
 const [tag,cx,cy,a,b,phi,w]=p, s0=s-cx*Math.cos(theta)-cy*Math.sin(theta),cc=Math.cos(theta-phi),ss=Math.sin(theta-phi);
 if(tag==='ell'){const r=Math.hypot(a*cc,b*ss);return w*2*a*b/r*Math.sqrt(Math.max(0,1-(s0/r)**2));}
 function slab(c,v,h){if(Math.abs(v)<1e-12)return Math.abs(c)<=h?[-1e30,1e30]:[1e30,-1e30];const x=(-h-c)/v,y=(h-c)/v;return [Math.min(x,y),Math.max(x,y)];}
 const [l1,h1]=slab(s0*cc,-ss,a),[l2,h2]=slab(s0*ss,cc,b);
 return w*Math.max(0,Math.min(h1,h2)-Math.max(l1,l2));
}
// actual FFT length 3×512, identical grid/padding to numpy, not a pre-rendered photo.
function radix2(re,im,sign){
 const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
 for(let len=2;len<=n;len*=2){const half=len>>1,ang=sign*2*pi/len;for(let j=0;j<half;j++){const c=Math.cos(j*ang),s=Math.sin(j*ang);for(let i=j;i<n;i+=len){const k=i+half,vr=re[k]*c-im[k]*s,vi=re[k]*s+im[k]*c,ur=re[i],ui=im[i];re[i]=ur+vr;im[i]=ui+vi;re[k]=ur-vr;im[k]=ui-vi;}}}
}
export function fft(re,im,sign){
 const N=re.length,n=N/3,rs=[],is=[];
 for(let j=0;j<3;j++){const a=new Float64Array(n),b=new Float64Array(n);for(let k=0;k<n;k++){a[k]=re[3*k+j];b[k]=im[3*k+j];}radix2(a,b,sign);rs.push(a);is.push(b);}
 const a=new Float64Array(N),b=new Float64Array(N);
 for(let k=0;k<N;k++){const ix=k%n;for(let j=0;j<3;j++){const p=sign*2*pi*j*k/N,c=Math.cos(p),s=Math.sin(p);a[k]+=rs[j][ix]*c-is[j][ix]*s;b[k]+=rs[j][ix]*s+is[j][ix]*c;}}
 return [a,b];
}
export function projection(theta){
 const p=new Float64Array(L);
 for(let i=0;i<M;i++){const s=MIN+i*STEP;let v=0;for(const x of sources)v+=line(theta,s,x);p[i]=v;}
 return p;
}
export function filt(p){
 let [re,im]=fft(p,new Float64Array(L),-1);
 for(let k=0;k<L;k++){const fr=Math.min(k,L-k)/(L*STEP),q=fr*Math.exp(-fr/45);re[k]*=q;im[k]*=q;}
 [re,im]=fft(re,im,1);return Float64Array.from(re.subarray(0,M),x=>x/L);
}
const cache=new Map();
function field(q,theta,w,h){
 const key=[q,theta,w,h].join('|');if(cache.has(key))return cache.get(key);
 const out=new Float64Array(w*h);
 for(let j=0;j<9;j++){const ang=theta+(j+.5-4.5)*(.07+.005*q),f=filt(projection(ang)),c=Math.cos(ang)*2.1/h/STEP,s=Math.sin(ang)*2.1/h/STEP,offset=-MIN/STEP;
  for(let y=0;y<h;y++){const base=(y+.5-h/2)*s+(.5-w/2)*c+offset;for(let x=0;x<w;x++){const z=base+x*c,i=Math.floor(z);let val=0;if(i>=0&&i<M-1)val=f[i]+(f[i+1]-f[i])*(z-i);else if(z===M-1)val=f[M-1];out[y*w+x]+=val*q/9;}}
 }
 cache.set(key,out);while(cache.size>19)cache.delete(cache.keys().next().value);return out;
}
function setupBasic(seq,w,h){
 let phase=.24,mem=0;const events=[];
 for(let i=0;i<seq.length;i++){const q=seq[i];if(q===null)continue;const theta=phase+.065*q+.12*mem;events.push({i,q,theta});phase=(phase+.033*q+.23)%pi;mem=.65*mem+.35*q;}
 const current=events.length && events[events.length-1].i===seq.length-1?events[events.length-1]:null;
 const prior=(current?events.slice(0,-1):events).slice(-8);
 const baseE=new Float64Array(w*h),baseO=new Float64Array(w*h),deltaE=new Float64Array(w*h),deltaO=new Float64Array(w*h);
 for(const e of prior){if(e.q===0)continue;const f=field(e.q,e.theta,w,h),base=e.i%2?baseO:baseE;for(let k=0;k<f.length;k++)base[k]+=f[k];}
 if(current){
  if(prior.length===8&&prior[0].q!==0){const e=prior[0],f=field(e.q,e.theta,w,h);const d=e.i%2?deltaO:deltaE;for(let k=0;k<f.length;k++)d[k]-=f[k];}
  if(current.q!==0){const f=field(current.q,current.theta,w,h),d=current.i%2?deltaO:deltaE;for(let k=0;k<f.length;k++)d[k]+=f[k];}
 }
 return {w,h,baseE,baseO,deltaE,deltaO,known:events.length};
}
export function setup(seq,w,h){
 const st=setupBasic(seq,w,h),prev=setupBasic(seq.slice(0,-1),w,h);
 return {...st,lagE:prev.baseE,lagO:prev.baseO,lagDE:prev.deltaE,lagDO:prev.deltaO};
}
const clip=(x)=>Math.max(0,Math.min(x,1));
function mix(c,t,r,g,b){c[0]=c[0]*(1-t)+r*t;c[1]=c[1]*(1-t)+g*t;c[2]=c[2]*(1-t)+b*t;}
export function frame(st,alpha){
 const {w,h,baseE,baseO,deltaE,deltaO}=st,nb=w*h;
 const rgb=new Uint8Array(nb*3),mask=new Uint8Array(nb*4),r=new Float64Array(nb),c=[0,0,0];
 for(let i=0;i<nb;i++){const e=baseE[i]+alpha*deltaE[i],o=baseO[i]+alpha*deltaO[i],val=e+o,agree=e*o>0; r[i]=val;
  const pos=clip(val/30)**.72,neg=clip(-val/11),s=clip(Math.abs(e-o)/18)*(!agree),q=clip(Math.min(Math.abs(e),Math.abs(o))/8)*(!agree),common=clip(Math.min(Math.max(e,0),Math.max(o,0))/12);
  c[0]=15;c[1]=20;c[2]=27;mix(c,pos,222,215,194);mix(c,s*.72,67,102,111);mix(c,neg*.88,177,71,48);mix(c,q*.78,12,29,35);mix(c,common*.26,230,224,211);
  for(let j=0;j<3;j++)rgb[3*i+j]=Math.min(255,Math.max(0,c[j]));
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,prev=st.lagE[i]+st.lagO[i]+alpha*(st.lagDE[i]+st.lagDO[i]),val=r[i],change=Math.abs(val-prev);
  // Actual signed reconstructed density exchange; only real change above a fixed threshold is eligible.
  const amount=clip((change-.5)/6), dx=r[y*w+Math.min(x+1,w-1)]-r[y*w+Math.max(x-1,0)],dy=r[Math.min(y+1,h-1)*w+x]-r[Math.max(y-1,0)*w+x],len=Math.hypot(dx,dy);
  mask[i*4]=Math.round(amount*255);mask[i*4+1]=Math.round((.5+.5*dx/(len+1e-8))*255);mask[i*4+2]=Math.round((.5+.5*dy/(len+1e-8))*255);mask[i*4+3]=val>=prev?255:0;
 }
 return {rgb,mask};
}
