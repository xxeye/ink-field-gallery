const INK = (() => {
const DIG={"0":"M .50 .02 C .14 .02 .07 .23 .07 .50 C .07 .80 .18 .98 .50 .98 C .82 .98 .93 .80 .93 .50 C .93 .23 .85 .02 .50 .02 Z","1":"M .19 .25 L .57 .03 L .57 .97 M .24 .97 L .89 .97","2":"M .09 .24 C .15 .01 .48 -.04 .72 .05 C 1.01 .16 .96 .40 .77 .57 L .14 .97 L .93 .97","3":"M .10 .13 C .30 -.02 .78 -.03 .86 .21 C .93 .42 .65 .49 .47 .49 C .70 .49 .92 .57 .92 .75 C .92 1.00 .49 1.07 .10 .89","4":"M .68 .01 L .07 .63 L .94 .63 M .69 .35 L .69 .98","5":"M .90 .04 L .21 .04 L .15 .48 C .39 .38 .88 .41 .91 .71 C .95 1.00 .45 1.06 .10 .90","6":"M .83 .09 C .28 -.12 .08 .29 .08 .62 C .07 .88 .22 .99 .52 .99 C .93 .98 .99 .72 .87 .55 C .71 .34 .30 .41 .12 .57","7":"M .08 .04 L .92 .04 L .39 .98","8":"M .51 .03 C .05 .03 .01 .38 .51 .48 C 1.08 .59 1.07 .99 .51 .99 C -.02 .99 -.05 .60 .51 .48 C .99 .37 .98 .03 .51 .03 Z","9":"M .16 .91 C .68 1.13 .93 .75 .93 .36 C .94 .12 .80 .01 .49 .01 C .10 .02 .01 .27 .12 .45 C .29 .67 .69 .58 .87 .44"};
const BASE={order:[2.2,4.5,9.1,3.4,5.8,7],load:4,phase:.96,depth:5,sleep:7.2,calendar:6.5,rpm:2800,temp:22};
const GW=480,GH=304,DX=1200/GW,DY=760/GH,cl=(v,a,b)=>Math.min(b,Math.max(a,v)),fr=Math.fround;
function glyphSegments(v,cfg,top){
 let [x,y,h,s,angle]=cfg;let w=top?(v===null?100:75+13*cl(v,0,12)):118;let stroke=top?16:(v===null?12:10+3.9*cl(v,0,12));w*=s;stroke*=s;
 let ch=v===null?'—':v.toFixed(1),tr=24*s;if(v!==null&&v>=10){w*=.8;tr=16*s}
 let widths=Array.from(ch,z=>z==='.'?21*s:z==='—'?48*s:w),x0=x-(widths.reduce((a,b)=>a+b,0)+(ch.length-1)*tr)/2,y0=y-h/2,co=Math.cos(angle),si=Math.sin(angle),out=[];
 const rot=(a,b)=>[x+co*(a-x)-si*(b-y),y+si*(a-x)+co*(b-y)];
 function add(a,b,r){out.push([a[0],a[1],b[0],b[1],r]);}
 if(v===null){add(rot(x0,y),rot(x0+48*s,y),3.5*s);return out;}
 for(let c=0;c<ch.length;c++){
  let z=ch[c],ww=widths[c];
  if(z==='.'){let p=rot(x0+ww/2,y0+h);add(p,p,Math.max(6,Math.min(12,stroke*.35)));}
  else{
   let toks=DIG[z].match(/[A-Z]|-?(?:\d*[.])?\d+/g),i=0,p=null,start=null;
   function point(){return [x0+Number(toks[i++])*w,y0+Number(toks[i++])*h]}
   while(i<toks.length){let t=toks[i++];
    if(t==='M'){p=point();start=p.slice();}
    else if(t==='L'){let q=point();add(rot(...p),rot(...q),stroke/2);p=q;}
    else if(t==='C'){let a=point(),b=point(),q=point(),old=p;
     for(let j=1;j<=16;j++){let t=j/16,k=1-t,u=[k**3*p[0]+3*t*k*k*a[0]+3*t*t*k*b[0]+t**3*q[0],k**3*p[1]+3*t*k*k*a[1]+3*t*t*k*b[1]+t**3*q[1]];add(rot(...old),rot(...u),stroke/2);old=u;}p=q;
    }else if(t==='Z'){add(rot(...p),rot(...start),stroke/2);p=start.slice();}
   }
  }x0+=ww+tr;
 }return out;
}
function sdf(f,c){
 let S=new Float32Array(GW*GH).fill(160),segments=[...glyphSegments(f.sleep,c.top,true),...glyphSegments(f.calendar,c.bottom,false)];
 for(let [ax,ay,bx,by,r] of segments){
  let x0=Math.max(0,Math.trunc((Math.min(ax,bx)-r-140)/DX)),x1=Math.min(GW,Math.trunc((Math.max(ax,bx)+r+140)/DX)+1),y0=Math.max(0,Math.trunc((Math.min(ay,by)-r-140)/DY)),y1=Math.min(GH,Math.trunc((Math.max(ay,by)+r+140)/DY)+1);
  let ux=bx-ax,uy=by-ay,den=Math.max(1e-12,ux*ux+uy*uy);
  for(let y=y0;y<y1;y++){let Y=(y+.5)*DY;for(let x=x0;x<x1;x++){
   let X=(x+.5)*DX,t=cl(((X-ax)*ux+(Y-ay)*uy)/den,0,1),d=Math.hypot(X-ax-t*ux,Y-ay-t*uy)-r,k=y*GW+x;
   if(d<S[k])S[k]=d;
  }}
 }
 return S;
}
function bil(A,x,y){
 let X=cl(x/DX-.5,0,GW-1),Y=cl(y/DY-.5,0,GH-1),i=Math.floor(X),j=Math.floor(Y),tx=X-i,ty=Y-j,k=j*GW+i,ii=Math.min(i+1,GW-1),jj=Math.min(j+1,GH-1);
 return fr((A[k]*(1-tx)+A[j*GW+ii]*tx)*(1-ty)+(A[jj*GW+i]*(1-tx)+A[jj*GW+ii]*tx)*ty);
}
function transport(f,c,barrier=true){
 let S=sdf(f,c),GX=new Float32Array(S.length),GY=GX.slice(),vxout=GX.slice(),vyout=GX.slice(),hit=GX.slice(),len=GX.slice();let crosses=0;
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){
  let k=j*GW+i,im=Math.max(0,i-1),ip=Math.min(GW-1,i+1),jm=Math.max(0,j-1),jp=Math.min(GH-1,j+1);
  GX[k]=(S[j*GW+ip]-S[j*GW+im])/((ip-im)*DX);GY[k]=(S[jp*GW+i]-S[jm*GW+i])/((jp-jm)*DY);
 }
 let a=f.rpm===null?0:cl(f.rpm,0,6500)/2800,b=f.temp===null?0:cl(f.temp,-15,50)/22,steps=c.steps??42,inf=c.influence??65,sgn=c.direction??-1;
 let u=0,w=0;
 function rawVel(x,y){
  let U=(x-414)/121,V=(y-392)/121,p=2.8*a*Math.exp(-(U*U+V*V)*.5);
  u=1.08-V*p;w=-.16+U*p;U=(x-786)/135;V=(y-343)/135;p=-2.58*b*Math.exp(-(U*U+V*V)*.5);u-=V*p;w+=U*p;
  if(barrier){let d=bil(S,x,y),nx=bil(GX,x,y),ny=bil(GY,x,y),n=Math.hypot(nx,ny)+1e-8;nx/=n;ny/=n;let wt=cl(1-d/inf,0,1)**2,dp=(u*nx+w*ny)*wt;u-=dp*nx;w-=dp*ny;}
 }
 let ug=null,wg=null;
 if(c.gridvel){ug=new Float32Array(S.length);wg=new Float32Array(S.length);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){rawVel((i+.5)*DX,(j+.5)*DY);ug[j*GW+i]=u;wg[j*GW+i]=w;}}
 function vel(x,y){if(ug){u=bil(ug,x,y);w=bil(wg,x,y);}else rawVel(x,y);}
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){
  let k=j*GW+i,X=(i+.5)*DX,Y=(j+.5)*DY,x=X,y=Y,hits=0,dist=0;
  if(barrier&&S[k]<0)continue;
  for(let m=0;m<steps;m++){
   vel(x,y);let dt=sgn*3.6/Math.max(Math.hypot(u,w),.75),mx=fr(x+dt*.5*u),my=fr(y+dt*.5*w);vel(mx,my);let nx=fr(x+dt*u),ny=fr(y+dt*w);
   if(barrier){let d=bil(S,x,y),dm=bil(S,mx,my),dn=bil(S,nx,ny);hits+=cl(1-d/inf,0,1)*(d>=0?1:0);
    if(d<0||dm<0||dn<0){
     let good=false;
     if(c.slip&&d>=0){let bx=bil(GX,x,y),by=bil(GY,x,y),bn=Math.hypot(bx,by)+1e-7;bx/=bn;by/=bn;let xx=nx-x,yy=ny-y,nd=xx*bx+yy*by;
      let tx=fr(x+(xx-nd*bx)*.70),ty=fr(y+(yy-nd*by)*.70);
      if(bil(S,tx,ty)>=0&&bil(S,(tx+x)/2,(ty+y)/2)>=0){nx=tx;ny=ty;good=true;}
     }
     if(!good){nx=x;ny=y;}
    }if(d>=0&&bil(S,nx,ny)<-1e-5)crosses++;
   }
   dist+=Math.hypot(nx-x,ny-y);x=nx;y=ny;
  }
  vxout[k]=x-X;vyout[k]=y-Y;hit[k]=hits;len[k]=dist;
 }
 return {S,dx:vxout,dy:vyout,hit,len,crosses};
}
function dark(x,y,f){
 let cx=582,a=-.19,ratio=1.13,sh=1.1,w=1.23,plate=1.15,cut=1.27,k=10,p=f.load||0,deep=Math.max(1,f.depth),s=0;
 if(f._head===undefined)f.order.forEach((v,j)=>s=s*.7+Math.tanh((v-4.7)*.44)*(-1)**j*.74);
 let head=f._head??(58+136*Math.tanh(1.35*s)),u=x-cx,v=y-375-a*u,z=Math.hypot(u/w/542,(v+37*Math.sin(u/218))/(244*ratio));
 let wall=1-z+(.10+.023*k)*Math.sin((u-92)/257)*Math.tanh(v/128)+.10*Math.cos((v+u*.35)/151);
 let bulge=Math.exp(-(((u-head*.27+120)/224)**2)),v0=v+p*11*bulge;wall+=p*.012*bulge*Math.tanh(v/100);
 let p0=head*sh+17+p*7,q=96+.28*(u-p0)+13*Math.sin((u+30)/96)-p*5,pinch=.75+.22*Math.tanh((v0-94)/115);
 let lobe=1-(((u-p0)/((112+p*8)*pinch))**2+((v0-q)/(151+p*5))**2);
 lobe=Math.max(lobe,.56-((u-p0-165)/128)**2-((v0-q+37)/108)**2);
 lobe+=.083*Math.cos((u-p0)/23+f.phase*2)*Math.exp(-(((v0-q-37)/112)**2));
 let fall=v0-q,neck=(u-p0-.44*fall)/(77+p*7+Math.max(0,fall)*.35),lip=(1-neck**2)*cl((fall+100)/140,0,.94);
 lobe=Math.max(lip,lobe*.93)-.15*Math.exp(-(((u-p0+37)/79)**2)-((v0-q-1)/58)**2);
 wall+=.15*Math.cos(u/237)*cl((-v0+40)/174,0,1);wall-=cut*Math.max(lobe,0);
 let A=Math.hypot(u+440,v0+20),B=Math.hypot(u-372+head*.25,v0-128),wave=Math.cos(A/26+f.phase)-Math.cos(B/34-f.phase*.65);
 let ret=0;for(let j=0;j<deep;j++){let d=j/Math.max(1,deep-1),off=.016+.101*d,old=wall+off*(1.26+.72*Math.tanh(-(u+150)/296))-d*.047*Math.cos(v/91);ret+=cl(.5+old*60,0,1)*(24+4*d);}
 let membrane=cl(wall*21,0,1),lower=cl((v0+62)/174,0,1),tone=(24+35*lower)*membrane+48*membrane*cl((65-v0)/153,0,1);
 let stroke=(v0+14*wave+28*Math.sin(u/117)+25*Math.cos((u+v*.22)/97))/(5.3+2.7*Math.exp(-(((u+210)/142)**2)));
 let fine=Math.cos(stroke)**4*(28+30*lower)*cl((wall+.025)*16,0,1)*(.40+.60*lower)*(.52+.48*Math.exp(-(((u-20)/390)**2)))*(.31+.69*Math.exp(-(((v0-q+27)/99)**2)));
 return [wall,ret*plate+tone+fine,stroke,ret];
}
function render(f,c,W=1200,H=760,barrier=true){
 let sum=0;f.order.forEach((v,j)=>sum=sum*.7+Math.tanh((v-4.7)*.44)*(-1)**j*.74);f={...f,_head:58+136*Math.tanh(1.35*sum)};
 let g=transport(f,c,barrier),out=new Uint8Array(W*H),phaseField=c.mode==='engraved'?new Float32Array(W*H):null,baseField=phaseField?new Float32Array(W*H):null,ampField=phaseField?new Float32Array(W*H):null,maskField=phaseField?new Float32Array(W*H):null,subtractField=phaseField?new Float32Array(W*H):null,rimField=phaseField?new Float32Array(W*H):null,sc=c.srcscale??1,[ox,oy]=c.source_shift??[0,0],steps=c.steps??42,shade=c.shade??1;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  let X=(i+.5)*1200/W,Y=(j+.5)*760/H,k=j*W+i,d=bil(g.S,X,Y),px=X+bil(g.dx,X,Y),py=Y+bil(g.dy,X,Y),r=bil(g.hit,X,Y)/steps,ln=bil(g.len,X,Y),
  [wall,D,phase,ret]=dark(600+(px-600)*sc+ox,380+(py-380)*sc+oy,f),[w0,D0]=dark(600+(X-600)*sc+ox,380+(Y-380)*sc+oy,f),m=cl(d*W/1200+.5,0,1),ink=0;
  let main,old,outer,base,line;
  switch(c.mode){
   case 'material':ink=cl(D*shade+50*r*cl(wall*18,0,1),0,238)*m;break;
   case 'impression':ink=cl(cl(D*shade,0,224)+cl((D-D0)*(c.contrast??.8),-75,95)+60*r*cl(wall*16,0,1),0,238)*m;break;
   case 'relief':ink=cl(14+ret*.94+105*cl(wall*18,0,1)+44*r*cl(wall*18,0,1)+18*Math.cos(phase)**4*cl(wall*18,0,1),0,239)*m*cl((wall+.2)*14,0,1);break;
   case 'wake':ink=cl(D*shade*(1-.45*cl((3.6*steps-ln)/30,0,1))+58*r*cl(wall*18,0,1),0,238)*m;break;
   case 'intaglio':main=cl(.5+wall*280,0,1);old=cl(ret/26,0,8);outer=cl(.5+(ret-3)/2,0,1)*cl(Math.floor(old+.5)*27,0,108);ink=cl(cl(main*216+(1-main)*outer,0,238)-Math.cos(phase)**8*(15+50*r)*main+20*r*main,0,239)*m;break;
   case 'etch':main=cl(.5+wall*360,0,1);old=cl(ret/29,0,8);outer=cl(old-.5,0,1)*cl(Math.floor(old+.5)*32,0,124);ink=cl(main*(211+32*cl((D-D0)/70,-1,1))+(1-main)*outer-Math.cos(phase)**10*(34+46*r)*main,0,238)*m;break;
   case 'channel':main=cl(.5+wall*440,0,1);old=cl(Math.floor(ret/26+.5)*24,0,104);base=main*222+(1-main)*old;line=Math.cos(phase)**8*(15+110*cl(r*2.8,0,1)+22*cl(Math.hypot(X-px,Y-py)/210,0,1))*main;ink=cl(base-line-30*main*cl((w0-wall)*3,0,1),0,239)*m;break;
   case 'engraved':
    main=cl(.5+wall*440,0,1);old=cl(Math.floor(ret/26+.5)*(c.oldtone??20),0,118);
    phaseField[k]=phase;baseField[k]=main*226+(1-main)*old;ampField[k]=(26+99*cl(r*2.8,0,1)+18*cl(Math.hypot(X-px,Y-py)/190,0,1))*main; maskField[k]=m;subtractField[k]=23*main*cl((w0-wall)*3,0,1);
    rimField[k]=(c.rim??0)*Math.exp(-(((d-2)/4.5)**2))*cl(wall*12,0,1)*m+(c.reverseGlyph??0)*(1-m)*cl(.5-wall*440,0,1);
    continue;
   case 'seam':main=cl(.5+wall*360,0,1);old=cl(Math.floor(ret/26+.5)*22,0,96);base=main*205+(1-main)*old;line=Math.cos(phase)**10*(20+76*r)*main*(.4+.6*(Math.abs(wall)<.17?1:0));ink=cl(base-line-30*main*cl((w0-wall)*3,0,1),0,239)*m;break;
   default:throw Error(c.mode);
  }
  if(c.reverseGlyph)ink+=c.reverseGlyph*(1-m)*cl(.5-wall*440,0,1);
  if(c.rim)ink+=c.rim*Math.exp(-(((d-2)/4.5)**2))*cl(wall*12,0,1)*m;
  let paper=248-2*Math.cos(X/540+Y/701);out[k]=Math.floor(cl(paper-ink,7,250)+.5);
 }
 if(phaseField)for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  let k=j*W+i,im=Math.max(0,i-1),ip=Math.min(W-1,i+1),jm=Math.max(0,j-1),jp=Math.min(H-1,j+1),x=(i+.5)*1200/W,y=(j+.5)*760/H;
  let gx=(phaseField[j*W+ip]-phaseField[j*W+im])/(ip-im),gy=(phaseField[jp*W+i]-phaseField[jm*W+i])/(jp-jm),foot=Math.hypot(gx,gy),aa=Math.max(.035,foot*.60),dphase=Math.abs(Math.asin(Math.sin(phaseField[k])));
  let line=cl(((c.linew??.16)+aa-dphase)/(2*aa),0,1)*cl(1.55-foot,0,1);
  let ink=cl(baseField[k]-line*ampField[k]-subtractField[k],0,239)*maskField[k]+rimField[k];
  out[k]=Math.floor(cl(248-2*Math.cos(x/540+y/701)-ink,7,250)+.5);
 }return {gray:out,grid:g};
}
return {BASE,DIG,glyphSegments,sdf,transport,render,bil,GW,GH};
})();if(typeof module!=='undefined')module.exports=INK;

const CONF={"top":[420,358,151,0.81,-0.22],"bottom":[830,325,133,0.76,-0.1],"steps":52,"mode":"engraved","srcscale":1.34,"source_shift":[125,-37],"rim":0,"influence":68,"slip":true,"linew":0.17,"oldtone":18,"gridvel":true,"reverseGlyph":154};
const CASES={"base":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":2800,"temp":22},"order":{"order":[2.2,4.5,3.4,9.1,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":2800,"temp":22},"load":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":9,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":2800,"temp":22},"phase":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":1.61,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":2800,"temp":22},"depth":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":2,"sleep":7.2,"calendar":6.5,"rpm":2800,"temp":22},"sleep":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":9.4,"calendar":6.5,"rpm":2800,"temp":22},"calendar":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.2,"calendar":9.2,"rpm":2800,"temp":22},"rpm":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":3559,"temp":22},"temp":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":2800,"temp":30.9},"micro":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.3,"calendar":6.5,"rpm":2800,"temp":22},"micro_rpm":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":2861,"temp":22},"zero_load":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":0,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":2800,"temp":22},"unknown_load":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":null,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":2800,"temp":22},"zero_sleep":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":0,"calendar":6.5,"rpm":2800,"temp":22},"unknown_sleep":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":null,"calendar":6.5,"rpm":2800,"temp":22},"zero_rpm":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":0,"temp":22},"unknown_rpm":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":null,"temp":22},"multi":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":7,"phase":0.96,"depth":5,"sleep":10.4,"calendar":9.1,"rpm":4250,"temp":30.1},"no_barrier":{"order":[2.2,4.5,9.1,3.4,5.8,7.0],"load":4,"phase":0.96,"depth":5,"sleep":7.2,"calendar":6.5,"rpm":2800,"temp":22}};
const WORKER="const INK = (() => {\nconst DIG={\"0\":\"M .50 .02 C .14 .02 .07 .23 .07 .50 C .07 .80 .18 .98 .50 .98 C .82 .98 .93 .80 .93 .50 C .93 .23 .85 .02 .50 .02 Z\",\"1\":\"M .19 .25 L .57 .03 L .57 .97 M .24 .97 L .89 .97\",\"2\":\"M .09 .24 C .15 .01 .48 -.04 .72 .05 C 1.01 .16 .96 .40 .77 .57 L .14 .97 L .93 .97\",\"3\":\"M .10 .13 C .30 -.02 .78 -.03 .86 .21 C .93 .42 .65 .49 .47 .49 C .70 .49 .92 .57 .92 .75 C .92 1.00 .49 1.07 .10 .89\",\"4\":\"M .68 .01 L .07 .63 L .94 .63 M .69 .35 L .69 .98\",\"5\":\"M .90 .04 L .21 .04 L .15 .48 C .39 .38 .88 .41 .91 .71 C .95 1.00 .45 1.06 .10 .90\",\"6\":\"M .83 .09 C .28 -.12 .08 .29 .08 .62 C .07 .88 .22 .99 .52 .99 C .93 .98 .99 .72 .87 .55 C .71 .34 .30 .41 .12 .57\",\"7\":\"M .08 .04 L .92 .04 L .39 .98\",\"8\":\"M .51 .03 C .05 .03 .01 .38 .51 .48 C 1.08 .59 1.07 .99 .51 .99 C -.02 .99 -.05 .60 .51 .48 C .99 .37 .98 .03 .51 .03 Z\",\"9\":\"M .16 .91 C .68 1.13 .93 .75 .93 .36 C .94 .12 .80 .01 .49 .01 C .10 .02 .01 .27 .12 .45 C .29 .67 .69 .58 .87 .44\"};\nconst BASE={order:[2.2,4.5,9.1,3.4,5.8,7],load:4,phase:.96,depth:5,sleep:7.2,calendar:6.5,rpm:2800,temp:22};\nconst GW=480,GH=304,DX=1200/GW,DY=760/GH,cl=(v,a,b)=>Math.min(b,Math.max(a,v)),fr=Math.fround;\nfunction glyphSegments(v,cfg,top){\n let [x,y,h,s,angle]=cfg;let w=top?(v===null?100:75+13*cl(v,0,12)):118;let stroke=top?16:(v===null?12:10+3.9*cl(v,0,12));w*=s;stroke*=s;\n let ch=v===null?'\u2014':v.toFixed(1),tr=24*s;if(v!==null&&v>=10){w*=.8;tr=16*s}\n let widths=Array.from(ch,z=>z==='.'?21*s:z==='\u2014'?48*s:w),x0=x-(widths.reduce((a,b)=>a+b,0)+(ch.length-1)*tr)/2,y0=y-h/2,co=Math.cos(angle),si=Math.sin(angle),out=[];\n const rot=(a,b)=>[x+co*(a-x)-si*(b-y),y+si*(a-x)+co*(b-y)];\n function add(a,b,r){out.push([a[0],a[1],b[0],b[1],r]);}\n if(v===null){add(rot(x0,y),rot(x0+48*s,y),3.5*s);return out;}\n for(let c=0;c<ch.length;c++){\n  let z=ch[c],ww=widths[c];\n  if(z==='.'){let p=rot(x0+ww/2,y0+h);add(p,p,Math.max(6,Math.min(12,stroke*.35)));}\n  else{\n   let toks=DIG[z].match(/[A-Z]|-?(?:\\d*[.])?\\d+/g),i=0,p=null,start=null;\n   function point(){return [x0+Number(toks[i++])*w,y0+Number(toks[i++])*h]}\n   while(i<toks.length){let t=toks[i++];\n    if(t==='M'){p=point();start=p.slice();}\n    else if(t==='L'){let q=point();add(rot(...p),rot(...q),stroke/2);p=q;}\n    else if(t==='C'){let a=point(),b=point(),q=point(),old=p;\n     for(let j=1;j<=16;j++){let t=j/16,k=1-t,u=[k**3*p[0]+3*t*k*k*a[0]+3*t*t*k*b[0]+t**3*q[0],k**3*p[1]+3*t*k*k*a[1]+3*t*t*k*b[1]+t**3*q[1]];add(rot(...old),rot(...u),stroke/2);old=u;}p=q;\n    }else if(t==='Z'){add(rot(...p),rot(...start),stroke/2);p=start.slice();}\n   }\n  }x0+=ww+tr;\n }return out;\n}\nfunction sdf(f,c){\n let S=new Float32Array(GW*GH).fill(160),segments=[...glyphSegments(f.sleep,c.top,true),...glyphSegments(f.calendar,c.bottom,false)];\n for(let [ax,ay,bx,by,r] of segments){\n  let x0=Math.max(0,Math.trunc((Math.min(ax,bx)-r-140)/DX)),x1=Math.min(GW,Math.trunc((Math.max(ax,bx)+r+140)/DX)+1),y0=Math.max(0,Math.trunc((Math.min(ay,by)-r-140)/DY)),y1=Math.min(GH,Math.trunc((Math.max(ay,by)+r+140)/DY)+1);\n  let ux=bx-ax,uy=by-ay,den=Math.max(1e-12,ux*ux+uy*uy);\n  for(let y=y0;y<y1;y++){let Y=(y+.5)*DY;for(let x=x0;x<x1;x++){\n   let X=(x+.5)*DX,t=cl(((X-ax)*ux+(Y-ay)*uy)/den,0,1),d=Math.hypot(X-ax-t*ux,Y-ay-t*uy)-r,k=y*GW+x;\n   if(d<S[k])S[k]=d;\n  }}\n }\n return S;\n}\nfunction bil(A,x,y){\n let X=cl(x/DX-.5,0,GW-1),Y=cl(y/DY-.5,0,GH-1),i=Math.floor(X),j=Math.floor(Y),tx=X-i,ty=Y-j,k=j*GW+i,ii=Math.min(i+1,GW-1),jj=Math.min(j+1,GH-1);\n return fr((A[k]*(1-tx)+A[j*GW+ii]*tx)*(1-ty)+(A[jj*GW+i]*(1-tx)+A[jj*GW+ii]*tx)*ty);\n}\nfunction transport(f,c,barrier=true){\n let S=sdf(f,c),GX=new Float32Array(S.length),GY=GX.slice(),vxout=GX.slice(),vyout=GX.slice(),hit=GX.slice(),len=GX.slice();let crosses=0;\n for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){\n  let k=j*GW+i,im=Math.max(0,i-1),ip=Math.min(GW-1,i+1),jm=Math.max(0,j-1),jp=Math.min(GH-1,j+1);\n  GX[k]=(S[j*GW+ip]-S[j*GW+im])/((ip-im)*DX);GY[k]=(S[jp*GW+i]-S[jm*GW+i])/((jp-jm)*DY);\n }\n let a=f.rpm===null?0:cl(f.rpm,0,6500)/2800,b=f.temp===null?0:cl(f.temp,-15,50)/22,steps=c.steps??42,inf=c.influence??65,sgn=c.direction??-1;\n let u=0,w=0;\n function rawVel(x,y){\n  let U=(x-414)/121,V=(y-392)/121,p=2.8*a*Math.exp(-(U*U+V*V)*.5);\n  u=1.08-V*p;w=-.16+U*p;U=(x-786)/135;V=(y-343)/135;p=-2.58*b*Math.exp(-(U*U+V*V)*.5);u-=V*p;w+=U*p;\n  if(barrier){let d=bil(S,x,y),nx=bil(GX,x,y),ny=bil(GY,x,y),n=Math.hypot(nx,ny)+1e-8;nx/=n;ny/=n;let wt=cl(1-d/inf,0,1)**2,dp=(u*nx+w*ny)*wt;u-=dp*nx;w-=dp*ny;}\n }\n let ug=null,wg=null;\n if(c.gridvel){ug=new Float32Array(S.length);wg=new Float32Array(S.length);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){rawVel((i+.5)*DX,(j+.5)*DY);ug[j*GW+i]=u;wg[j*GW+i]=w;}}\n function vel(x,y){if(ug){u=bil(ug,x,y);w=bil(wg,x,y);}else rawVel(x,y);}\n for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){\n  let k=j*GW+i,X=(i+.5)*DX,Y=(j+.5)*DY,x=X,y=Y,hits=0,dist=0;\n  if(barrier&&S[k]<0)continue;\n  for(let m=0;m<steps;m++){\n   vel(x,y);let dt=sgn*3.6/Math.max(Math.hypot(u,w),.75),mx=fr(x+dt*.5*u),my=fr(y+dt*.5*w);vel(mx,my);let nx=fr(x+dt*u),ny=fr(y+dt*w);\n   if(barrier){let d=bil(S,x,y),dm=bil(S,mx,my),dn=bil(S,nx,ny);hits+=cl(1-d/inf,0,1)*(d>=0?1:0);\n    if(d<0||dm<0||dn<0){\n     let good=false;\n     if(c.slip&&d>=0){let bx=bil(GX,x,y),by=bil(GY,x,y),bn=Math.hypot(bx,by)+1e-7;bx/=bn;by/=bn;let xx=nx-x,yy=ny-y,nd=xx*bx+yy*by;\n      let tx=fr(x+(xx-nd*bx)*.70),ty=fr(y+(yy-nd*by)*.70);\n      if(bil(S,tx,ty)>=0&&bil(S,(tx+x)/2,(ty+y)/2)>=0){nx=tx;ny=ty;good=true;}\n     }\n     if(!good){nx=x;ny=y;}\n    }if(d>=0&&bil(S,nx,ny)<-1e-5)crosses++;\n   }\n   dist+=Math.hypot(nx-x,ny-y);x=nx;y=ny;\n  }\n  vxout[k]=x-X;vyout[k]=y-Y;hit[k]=hits;len[k]=dist;\n }\n return {S,dx:vxout,dy:vyout,hit,len,crosses};\n}\nfunction dark(x,y,f){\n let cx=582,a=-.19,ratio=1.13,sh=1.1,w=1.23,plate=1.15,cut=1.27,k=10,p=f.load||0,deep=Math.max(1,f.depth),s=0;\n if(f._head===undefined)f.order.forEach((v,j)=>s=s*.7+Math.tanh((v-4.7)*.44)*(-1)**j*.74);\n let head=f._head??(58+136*Math.tanh(1.35*s)),u=x-cx,v=y-375-a*u,z=Math.hypot(u/w/542,(v+37*Math.sin(u/218))/(244*ratio));\n let wall=1-z+(.10+.023*k)*Math.sin((u-92)/257)*Math.tanh(v/128)+.10*Math.cos((v+u*.35)/151);\n let bulge=Math.exp(-(((u-head*.27+120)/224)**2)),v0=v+p*11*bulge;wall+=p*.012*bulge*Math.tanh(v/100);\n let p0=head*sh+17+p*7,q=96+.28*(u-p0)+13*Math.sin((u+30)/96)-p*5,pinch=.75+.22*Math.tanh((v0-94)/115);\n let lobe=1-(((u-p0)/((112+p*8)*pinch))**2+((v0-q)/(151+p*5))**2);\n lobe=Math.max(lobe,.56-((u-p0-165)/128)**2-((v0-q+37)/108)**2);\n lobe+=.083*Math.cos((u-p0)/23+f.phase*2)*Math.exp(-(((v0-q-37)/112)**2));\n let fall=v0-q,neck=(u-p0-.44*fall)/(77+p*7+Math.max(0,fall)*.35),lip=(1-neck**2)*cl((fall+100)/140,0,.94);\n lobe=Math.max(lip,lobe*.93)-.15*Math.exp(-(((u-p0+37)/79)**2)-((v0-q-1)/58)**2);\n wall+=.15*Math.cos(u/237)*cl((-v0+40)/174,0,1);wall-=cut*Math.max(lobe,0);\n let A=Math.hypot(u+440,v0+20),B=Math.hypot(u-372+head*.25,v0-128),wave=Math.cos(A/26+f.phase)-Math.cos(B/34-f.phase*.65);\n let ret=0;for(let j=0;j<deep;j++){let d=j/Math.max(1,deep-1),off=.016+.101*d,old=wall+off*(1.26+.72*Math.tanh(-(u+150)/296))-d*.047*Math.cos(v/91);ret+=cl(.5+old*60,0,1)*(24+4*d);}\n let membrane=cl(wall*21,0,1),lower=cl((v0+62)/174,0,1),tone=(24+35*lower)*membrane+48*membrane*cl((65-v0)/153,0,1);\n let stroke=(v0+14*wave+28*Math.sin(u/117)+25*Math.cos((u+v*.22)/97))/(5.3+2.7*Math.exp(-(((u+210)/142)**2)));\n let fine=Math.cos(stroke)**4*(28+30*lower)*cl((wall+.025)*16,0,1)*(.40+.60*lower)*(.52+.48*Math.exp(-(((u-20)/390)**2)))*(.31+.69*Math.exp(-(((v0-q+27)/99)**2)));\n return [wall,ret*plate+tone+fine,stroke,ret];\n}\nfunction render(f,c,W=1200,H=760,barrier=true){\n let sum=0;f.order.forEach((v,j)=>sum=sum*.7+Math.tanh((v-4.7)*.44)*(-1)**j*.74);f={...f,_head:58+136*Math.tanh(1.35*sum)};\n let g=transport(f,c,barrier),out=new Uint8Array(W*H),phaseField=c.mode==='engraved'?new Float32Array(W*H):null,baseField=phaseField?new Float32Array(W*H):null,ampField=phaseField?new Float32Array(W*H):null,maskField=phaseField?new Float32Array(W*H):null,subtractField=phaseField?new Float32Array(W*H):null,rimField=phaseField?new Float32Array(W*H):null,sc=c.srcscale??1,[ox,oy]=c.source_shift??[0,0],steps=c.steps??42,shade=c.shade??1;\n for(let j=0;j<H;j++)for(let i=0;i<W;i++){\n  let X=(i+.5)*1200/W,Y=(j+.5)*760/H,k=j*W+i,d=bil(g.S,X,Y),px=X+bil(g.dx,X,Y),py=Y+bil(g.dy,X,Y),r=bil(g.hit,X,Y)/steps,ln=bil(g.len,X,Y),\n  [wall,D,phase,ret]=dark(600+(px-600)*sc+ox,380+(py-380)*sc+oy,f),[w0,D0]=dark(600+(X-600)*sc+ox,380+(Y-380)*sc+oy,f),m=cl(d*W/1200+.5,0,1),ink=0;\n  let main,old,outer,base,line;\n  switch(c.mode){\n   case 'material':ink=cl(D*shade+50*r*cl(wall*18,0,1),0,238)*m;break;\n   case 'impression':ink=cl(cl(D*shade,0,224)+cl((D-D0)*(c.contrast??.8),-75,95)+60*r*cl(wall*16,0,1),0,238)*m;break;\n   case 'relief':ink=cl(14+ret*.94+105*cl(wall*18,0,1)+44*r*cl(wall*18,0,1)+18*Math.cos(phase)**4*cl(wall*18,0,1),0,239)*m*cl((wall+.2)*14,0,1);break;\n   case 'wake':ink=cl(D*shade*(1-.45*cl((3.6*steps-ln)/30,0,1))+58*r*cl(wall*18,0,1),0,238)*m;break;\n   case 'intaglio':main=cl(.5+wall*280,0,1);old=cl(ret/26,0,8);outer=cl(.5+(ret-3)/2,0,1)*cl(Math.floor(old+.5)*27,0,108);ink=cl(cl(main*216+(1-main)*outer,0,238)-Math.cos(phase)**8*(15+50*r)*main+20*r*main,0,239)*m;break;\n   case 'etch':main=cl(.5+wall*360,0,1);old=cl(ret/29,0,8);outer=cl(old-.5,0,1)*cl(Math.floor(old+.5)*32,0,124);ink=cl(main*(211+32*cl((D-D0)/70,-1,1))+(1-main)*outer-Math.cos(phase)**10*(34+46*r)*main,0,238)*m;break;\n   case 'channel':main=cl(.5+wall*440,0,1);old=cl(Math.floor(ret/26+.5)*24,0,104);base=main*222+(1-main)*old;line=Math.cos(phase)**8*(15+110*cl(r*2.8,0,1)+22*cl(Math.hypot(X-px,Y-py)/210,0,1))*main;ink=cl(base-line-30*main*cl((w0-wall)*3,0,1),0,239)*m;break;\n   case 'engraved':\n    main=cl(.5+wall*440,0,1);old=cl(Math.floor(ret/26+.5)*(c.oldtone??20),0,118);\n    phaseField[k]=phase;baseField[k]=main*226+(1-main)*old;ampField[k]=(26+99*cl(r*2.8,0,1)+18*cl(Math.hypot(X-px,Y-py)/190,0,1))*main; maskField[k]=m;subtractField[k]=23*main*cl((w0-wall)*3,0,1);\n    rimField[k]=(c.rim??0)*Math.exp(-(((d-2)/4.5)**2))*cl(wall*12,0,1)*m+(c.reverseGlyph??0)*(1-m)*cl(.5-wall*440,0,1);\n    continue;\n   case 'seam':main=cl(.5+wall*360,0,1);old=cl(Math.floor(ret/26+.5)*22,0,96);base=main*205+(1-main)*old;line=Math.cos(phase)**10*(20+76*r)*main*(.4+.6*(Math.abs(wall)<.17?1:0));ink=cl(base-line-30*main*cl((w0-wall)*3,0,1),0,239)*m;break;\n   default:throw Error(c.mode);\n  }\n  if(c.reverseGlyph)ink+=c.reverseGlyph*(1-m)*cl(.5-wall*440,0,1);\n  if(c.rim)ink+=c.rim*Math.exp(-(((d-2)/4.5)**2))*cl(wall*12,0,1)*m;\n  let paper=248-2*Math.cos(X/540+Y/701);out[k]=Math.floor(cl(paper-ink,7,250)+.5);\n }\n if(phaseField)for(let j=0;j<H;j++)for(let i=0;i<W;i++){\n  let k=j*W+i,im=Math.max(0,i-1),ip=Math.min(W-1,i+1),jm=Math.max(0,j-1),jp=Math.min(H-1,j+1),x=(i+.5)*1200/W,y=(j+.5)*760/H;\n  let gx=(phaseField[j*W+ip]-phaseField[j*W+im])/(ip-im),gy=(phaseField[jp*W+i]-phaseField[jm*W+i])/(jp-jm),foot=Math.hypot(gx,gy),aa=Math.max(.035,foot*.60),dphase=Math.abs(Math.asin(Math.sin(phaseField[k])));\n  let line=cl(((c.linew??.16)+aa-dphase)/(2*aa),0,1)*cl(1.55-foot,0,1);\n  let ink=cl(baseField[k]-line*ampField[k]-subtractField[k],0,239)*maskField[k]+rimField[k];\n  out[k]=Math.floor(cl(248-2*Math.cos(x/540+y/701)-ink,7,250)+.5);\n }return {gray:out,grid:g};\n}\nreturn {BASE,DIG,glyphSegments,sdf,transport,render,bil,GW,GH};\n})();if(typeof module!=='undefined')module.exports=INK;\n\nself.onmessage=e=>{let {id,key,f,c,w,h,barrier}=e.data;try{let t=performance.now(),q=INK.render(f,c,w,h,barrier);self.postMessage({id,key,w,h,gray:q.gray.buffer,ms:performance.now()-t,cross:q.grid.crosses},[q.gray.buffer]);}catch(ex){self.postMessage({id,error:String(ex)});}};\n";
(()=>{
 const stage=document.querySelector('#ink-stage');if(!stage)return;
 const cv=document.querySelector('#ink-canvas'),poster=document.querySelector('#ink-poster'),status=document.querySelector('#ink-status'),select=document.querySelector('#ink-case'),size=document.querySelector('#ink-size'),auto=document.querySelector('#ink-auto');
 const ctx=cv.getContext('2d',{willReadFrequently:true});let res=matchMedia('(min-width:800px)').matches?1200:600,chosen='base',pending=null,queued=null,last=null,id=0,worker=null,timer=null,cache=new Map(),running=false;
 const labels={base:'基準',order:'等量異序',load:'載入 9',phase:'相位 1.61',depth:'沉積 2',sleep:'睡眠 9.4',calendar:'行程 9.2',rpm:'轉速 3559',temp:'溫度 30.9',micro:'睡眠 +0.1',micro_rpm:'轉速 +61',zero_load:'載入 0',unknown_load:'載入 未記錄',zero_sleep:'睡眠 0.0',unknown_sleep:'睡眠 未記錄',zero_rpm:'轉速 0',unknown_rpm:'轉速 未記錄',multi:'多值同改',no_barrier:'障礙輸運關閉（字模仍在）'};
 for(let key of Object.keys(CASES)){const o=document.createElement('option');o.value=key;o.textContent=labels[key];select?.append(o);}
 function text(v){return v===null?'未記錄':String(v)}
 function report(wait){
  let f=CASES[chosen];status.textContent=labels[chosen]+' · 睡眠 '+(f.sleep===null?'未記錄':f.sleep.toFixed(1))+' h · 行程 '+(f.calendar===null?'未記錄':f.calendar.toFixed(1))+' h · 風扇 '+text(f.rpm)+' RPM · 室外 '+text(f.temp)+' °C · 載入 '+text(f.load)+(wait?' · 正在重算，保留前圖':' · 合成資料 · '+res+' px');
  stage.dataset.case=chosen;stage.dataset.pending=String(wait);stage.dataset.res=String(res);size.textContent=res===600?'1200 全尺':'600 半尺';auto.setAttribute('aria-pressed',String(running));auto.textContent=running?'停止輪換':'輪換合成對照';
 }
 function makeWorker(){try{if(window.Worker){let url=URL.createObjectURL(new Blob([WORKER],{type:'text/javascript'}));worker=new Worker(url);URL.revokeObjectURL(url);worker.onmessage=e=>done(e.data);worker.onerror=()=>{worker.terminate();worker=null;if(pending){queued=pending;pending=null;launch();}}}}catch(e){worker=null;}}
 makeWorker();
 function label(gray,key,W,H){
  let f=CASES[key],scale=W/1200,used=[],safe=true,actual=[];ctx.save();ctx.textBaseline='top';ctx.font=Math.round(31*scale)+'px "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';ctx.fillStyle='#2a2a2a';
  for(let [j,field,txt] of [[0,'sleep','睡眠 / h'],[1,'calendar','行程 / h']]){
   if(f[field]===null)txt+=' 未記錄';let cx=j===0?CONF.top[0]:CONF.bottom[0],m=ctx.measureText(txt),w=Math.ceil(m.width),h=Math.ceil(38*scale),pos=null;
   for(let y of [662,692,722,64,94]){
    for(let off of [0,-50,50,-100,100]){
     let x=Math.round((cx+off)*scale-w/2),y0=Math.round(y*H/760),x0=x-4,y1=y0+h+8,x1=x+w+4,yy0=y0-4;
     if(x0<4||x1>W-4||yy0<4||y1>H-4||used.some(a=>!(x1<=a[0]||x0>=a[2]||y1<=a[1]||yy0>=a[3])))continue;
     let ok=true;for(let q=yy0;q<y1&&ok;q++)for(let p=x0;p<x1;p++)if(gray[q*W+p]<235){ok=false;break;}
     if(ok){pos=[x,y0,x0,yy0,x1,y1];break;}
    }if(pos)break;
   }
   if(pos){ctx.fillText(txt,pos[0],pos[1]);used.push(pos.slice(2));actual.push(field);}else safe=false;
  }ctx.restore();stage.dataset.labelsSafe=String(safe);stage.dataset.labels=actual.join(',');
 }
 function hash(a){let h=2166136261;for(let v of a)h=Math.imul(h^v,16777619);return h>>>0;}
 function show(v){let gray=new Uint8Array(v.gray),W=v.w,H=v.h;cv.width=W;cv.height=H;let rgba=new Uint8ClampedArray(W*H*4);for(let i=0;i<gray.length;i++){rgba[4*i]=rgba[4*i+1]=rgba[4*i+2]=gray[i];rgba[4*i+3]=255;}ctx.putImageData(new ImageData(rgba,W,H),0,0);label(gray,v.key,W,H);poster.hidden=true;cv.hidden=false;stage.dataset.hash=String(hash(gray));stage.dataset.ms=String(Math.round(v.ms));stage.dataset.rendered=v.key;stage.dataset.cross=String(v.cross);last=v;report(false);}
 function request(k){chosen=k;select.value=k;queued={id:++id,key:k,f:CASES[k],c:CONF,w:res,h:Math.round(res*760/1200),barrier:k!=='no_barrier'};report(true);launch();}
 function launch(){if(pending||!queued)return;let a=queued;queued=null;let ck=a.key+'-'+a.w;if(cache.has(ck)){show(cache.get(ck));return;}pending=a;
  if(worker){worker.postMessage(a);return;}
  setTimeout(()=>{try{let t=performance.now(),q=INK.render(a.f,a.c,a.w,a.h,a.barrier);done({id:a.id,key:a.key,w:a.w,h:a.h,gray:q.gray.buffer,ms:performance.now()-t,cross:q.grid.crosses});}catch(e){done({id:a.id,error:String(e)})}},0);
 }
 function done(v){let a=pending;if(!a||a.id!==v.id)return;pending=null;if(v.error){if(worker){worker.terminate();worker=null;queued=a;launch();return;}status.textContent='重算未完成，保留之前畫面：'+v.error;return;}cache.set(v.key+'-'+v.w,v);
  if(v.key===chosen&&v.w===res&&!queued)show(v);launch();
 }
 function stop(){running=false;clearInterval(timer);timer=null;auto.setAttribute('aria-pressed','false');auto.textContent='輪換合成對照';}
 document.querySelectorAll('[data-ink-case]').forEach(b=>b.onclick=()=>{stop();request(b.dataset.inkCase);});select.onchange=()=>{stop();request(select.value);};
 size.onclick=()=>{stop();res=res===600?1200:600;request(chosen)};
 auto.onclick=()=>{if(running){stop();return;}running=true;let k=0,keys=['base','order','load','sleep','calendar','rpm','temp','phase'];timer=setInterval(()=>{if(!pending&&!queued){k=(k+1)%keys.length;request(keys[k]);}},8000);report(!!pending);};
 request('base');
})();
