import {item,seq,rect,tx,pair,line,center} from './core.js';
export default item('郵件經緯','https://csrc.nist.gov/pubs/fips/180-4/upd1/final','NIST 的 SHA-256 將輸入歸結為固定 256 位元雜湊摘要。畫面另保留可逆的固定寬度計數經線。',['simulated_daily.mail_total','simulated_daily.mail_unread'],'以 16 格直讀總量及未讀（高位在左），SHA-256 則沿 16×16 交織圖保留摘要位元','Consolas 等寬阿拉伯數字與粗體中文','黑底窄幅織邊中置入兩排可逆編碼，中間是織紋','雜湊供辨認資料變動，不是加密。編碼經線只保留 16 位元無號整數。',async d=>{
 const {mail_total:t,mail_unread:u}=d.simulated_daily;
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([t,u]))));
 const start=119,dx=62.2;
 const bit=(v,i)=>(v>>>(15-i))&1;
 let art=rect(0,0,1200,760)+tx(82,90,'郵件經緯',50,{c:'#fff'})+
 tx(1122,91,'模擬快照',22,{a:'end',c:'#fff'});
 for(let i=0;i<16;i++){
  const x=start+i*dx;
  art+=line(x,269,x,604,2.5,'#fff');
  art+=seq(16,j=>{
   const p=j*16+i,on=(digest[p>>3]>>(7-(p%8)))&1,y=283+j*19.1;
   return on?rect(x-26,y,52,8.6,'#fff'):rect(x-4,y-2,8,13,'#fff');
  }).join('');
  art+=rect(x-15,218,30,33,'#fff')+rect(x-11,221,22,27,bit(t,i)?'#fff':'#000');
  art+=rect(x-15,609,30,33,'#fff')+rect(x-11,612,22,27,bit(u,i)?'#fff':'#000');
 }
 return art+tx(87,193,`${t} 封郵件`,68,{font:'mono',c:'#fff'})+
 tx(1090,710,`${u} 封未讀`,61,{font:'mono',c:'#fff',a:'end'})+
 tx(92,687,'邊線為二進位　／　織紋為雜湊',23,{c:'#fff'});
});

