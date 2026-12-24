export function nextSample(previous,rng=Math.random){
  const d=structuredClone(previous);
  const pick=(lo,hi)=>lo+Math.floor(rng()*(hi-lo+1));
  const vary=(n,lo,hi,step,places=0)=>{
    const k=pick(1,step)*(rng()<0.5?-1:1)/10**places;
    let v=n+k;
    if(v<lo)v=lo+(lo-v);
    if(v>hi)v=hi-(v-hi);
    return Number(Math.min(hi,Math.max(lo,v)).toFixed(places));
  };
  const clock=(s,min,max)=>{
    const [hh,mm]=s.split(':').map(Number);
    const v=(hh*60+mm+pick(min,max))%1440;
    return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');
  };
  d.time=clock(d.time,7,23);
  d.weather.temperature_c=vary(d.weather.temperature_c,14,33,3);
  if(rng()<0.30){
    const options=['晴','陰天','多雲','小雨'].filter(w=>w!==d.weather.condition);
    d.weather.condition=options[pick(0,options.length-1)];
  }
  for(const a of [d.claude,d.gpt]){
    a.weekly_remaining_pct=vary(a.weekly_remaining_pct,4,98,5);
    a.five_hour_remaining_pct=vary(a.five_hour_remaining_pct,5,98,12);
    a.reset=clock(a.reset,4,12);
  }
  const {pi,tasks,simulated_daily:m}=d;
  pi.temperature_c=vary(pi.temperature_c,39,79,7);
  pi.voltage=vary(pi.voltage,4.85,5.48,15,2);
  pi.fan_rpm=vary(pi.fan_rpm/10,140,420,37)*10;
  pi.memory_pct=vary(pi.memory_pct,15,85,8);
  pi.disk_pct=vary(pi.disk_pct,10,76,5);
  pi.core_errors=vary(pi.core_errors,0,15,2);
  pi.error_log=vary(pi.error_log,0,28,5);
  pi.updates=vary(pi.updates,0,24,4);
  const hours=Number(pi.uptime.match(/(\d+)\s*小時/)?.[1]??0);
  const days=Number(pi.uptime.match(/(\d+)\s*天/)?.[1]??0);
  const total=(hours+days*24+pick(1,3))%240;
  pi.uptime=Math.floor(total/24)+' 天 '+total%24+' 小時';
  tasks.todo=vary(tasks.todo,5,40,7);
  tasks.review=vary(tasks.review,1,Math.min(12,tasks.todo),3);
  tasks.reminders=vary(tasks.reminders,0,15,4);
  m.mail_total=vary(m.mail_total,18,96,14);
  m.mail_unread=vary(m.mail_unread,1,Math.max(2,Math.min(m.mail_total,48)),8);
  m.steps=vary(m.steps,800,11500,900);
  m.sleep_hours=vary(m.sleep_hours,4.5,9.5,9,1);
  m.calendar_hours=vary(m.calendar_hours,1,9,10,1);
  return d;
}
