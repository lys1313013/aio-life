/* AIO Life · 只处理画面切换。日期按 UTC+8，节日主题不代表法定假期。 */
(function (root) {
  'use strict';
  const periods = [
    ['midnight','凌晨',0,'夜深了'], ['dawn','清晨',5,'早安'], ['morning','上午',8,'上午好'],
    ['noon','中午',11,'中午好'], ['afternoon','下午',14,'下午好'], ['sunset','傍晚',17,'傍晚好'],
    ['evening','晚上',19,'晚上好'], ['night','深夜',22,'晚安']
  ].map(([id,name,start,greeting])=>({id,name,start,greeting}));
  const seasons = [
    ['spring','春天'],['summer','夏天'],['autumn','秋天'],['winter','冬天']
  ].map(([id,name])=>({id,name,kind:'season'}));
  const holidays = [
    ['new-year','元旦','01-01','新年好'],['spring-eve','除夕',null,'除夕快乐'],
    ['spring-festival','春节',null,'新春快乐'],['lantern','元宵节',null,'元宵快乐'],
    ['valentine','情人节','02-14','情人节快乐'],['womens-day','妇女节','03-08','妇女节快乐'],
    ['qingming','清明',null,'清明时节'],['labour','劳动节','05-01','劳动节快乐'],
    ['children','儿童节','06-01','童心常在'],['dragon-boat','端午节',null,'端午安康'],
    ['qixi','七夕',null,'七夕快乐'],['teachers','教师节','09-10','教师节快乐'],
    ['mid-autumn','中秋节',null,'中秋快乐'],['national','国庆节','10-01','国庆快乐'],
    ['double-nine','重阳节',null,'重阳安康'],['halloween','万圣夜','10-31','万圣夜快乐'],
    ['solstice','冬至',null,'冬至安康'],['christmas-eve','平安夜','12-24','平安喜乐'],
    ['christmas','圣诞节','12-25','圣诞快乐'],['year-end','跨年夜','12-31','新年将至']
  ].map(([id,name,fixed,greeting])=>({id,name,fixed,greeting,kind:'holiday'}));
  // 香港天文台公历与农历对照表 https://www.hko.gov.hk/sc/gts/time/conversion.htm
  // 每年依次为正月初一、清明、五月初五、七月初七、八月十五、九月初九、冬至。
  const annual = {
    2024: '02-10 04-04 06-10 08-10 09-17 10-11 12-21',
    2025: '01-29 04-04 05-31 08-29 10-06 10-29 12-21',
    2026: '02-17 04-05 06-19 08-19 09-25 10-18 12-22',
    2027: '02-06 04-05 06-09 08-08 09-15 10-08 12-22',
    2028: '01-26 04-04 05-28 08-26 10-03 10-26 12-21',
    2029: '02-13 04-04 06-16 08-16 09-22 10-16 12-21',
    2030: '02-03 04-05 06-05 08-05 09-12 10-05 12-22',
    2031: '01-23 04-05 06-24 08-24 10-01 10-24 12-22',
    2032: '02-11 04-04 06-12 08-12 09-19 10-12 12-21',
    2033: '01-31 04-04 06-01 08-01 09-08 10-01 12-21',
    2034: '02-19 04-05 06-20 08-20 09-27 10-20 12-22',
    2035: '02-08 04-05 06-10 08-10 09-16 10-09 12-22',
    2036: '01-28 04-04 05-30 08-28 10-04 10-27 12-21',
    2037: '02-15 04-04 06-18 08-17 09-24 10-17 12-21',
    2038: '02-04 04-05 06-07 08-07 09-13 10-07 12-22',
    2039: '01-24 04-05 05-27 08-26 10-02 10-26 12-22',
    2040: '02-12 04-04 06-14 08-14 09-20 10-14 12-21',
  };
  const varied = ['spring-festival','qingming','dragon-boat','qixi','mid-autumn','double-nine','solstice'];
  function shift(iso,days) {
    return new Date(Date.parse(iso+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);
  }
  function eventDates(year) {
    const dates = {};
    holidays.forEach(h=>{if(h.fixed)dates[h.id]=year+'-'+h.fixed});
    if(annual[year]) {
      annual[year].split(' ').forEach((md,i)=>{dates[varied[i]]=year+'-'+md});
      dates['spring-eve']=shift(dates['spring-festival'],-1);
      dates.lantern=shift(dates['spring-festival'],14);
    }
    return dates;
  }
  function timeAt(hour) {
    if(!Number.isInteger(hour)||hour<0||hour>23)throw new RangeError('小时需为 0 至 23 的整数');
    return periods.filter(p=>p.start<=hour).pop();
  }
  function seasonAt(month) {
    return seasons[(Math.floor(month/3)+3)%4];
  }
  function resolve(iso,hour) {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||!Number.isFinite(Date.parse(iso))||shift(iso,0)!==iso)
      throw new RangeError('日期应为有效的 yyyy-MM-dd');
    const year=Number(iso.slice(0,4)),month=Number(iso.slice(5,7));
    const dates=eventDates(year);
    const season=seasonAt(month),period=timeAt(hour);
    // 正日相遇优先农历与节气，其次固定节日，再次春节初二至初七延续。
    const matches=holidays.filter(h=>dates[h.id]===iso);
    let holiday=matches.find(h=>!h.fixed)||matches[0]||null;
    const first=dates['spring-festival'];
    if(!holiday&&first&&iso>first&&iso<=shift(first,6))holiday=holidays.find(h=>h.id==='spring-festival');
    const theme=holiday||season;
    return {iso,hour,season,period,holiday,theme,matches,calendarCovered:!!annual[year],
      key:theme.id+'/'+period.id,greeting:holiday?holiday.greeting:period.greeting};
  }
  function now(instant=new Date()){
    const china=new Date(instant.getTime()+8*3600000);
    return resolve(china.toISOString().slice(0,10),china.getUTCHours());
  }
  const api={periods,seasons,holidays,resolve,now,eventDates,yearRange:[2024,2040]};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.HomeCalendar=api;
})(globalThis);
