(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {now,resolve,eventDates,seasons,holidays,periods}=HomeCalendar;
  const dialog=$('dialog');
  const appearance=document.documentElement.dataset.appearance;
  let dark=appearance ? appearance==='dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const getImage=(theme,period,extended=true)=>HomeArt.render(theme.id,period.id,extended,dark?'dark':'light');
  const two=n=>String(n).padStart(2,'0');
  const interval=i=>two(periods[i].start)+':00–'+two(periods[i+1]?.start??24)+':00';
  const sampleDays=['04-17','07-16','10-18','12-18'];
  let current=now(), automatic=true, detail=null, toastTimer;
  const downloadIcon='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>';
  const year=()=>current.calendarCovered?Number(current.iso.slice(0,4)):HomeCalendar.yearRange[1];
  function dateOf(theme){
    if(theme===current.theme)return current.iso;
    if(theme.kind!=='season')return eventDates(year())[theme.id];
    let day=year()+'-'+sampleDays[seasons.indexOf(theme)];
    while(resolve(day,12).holiday)day=new Date(Date.parse(day)+86400000).toISOString().slice(0,10);
    return day;
  }
  function monthDay(day){
    return Number(day.slice(5,7))+'月'+Number(day.slice(-2))+'日';
  }
  function formatDay(day){
    return monthDay(day)+'　星期'+'日一二三四五六'[new Date(day).getUTCDay()];
  }
  function greeting(text){
    const name=$('nickname').value.trim();
    return name?text+'，'+name:text;
  }
  function scene(theme,period,day,art){
    const picture=document.createElement('span');
    picture.className='art';
    picture.style.backgroundColor=art.background;
    const source=document.createElement('img');
    source.alt=art.title;
    source.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art.svg);
    const copy=document.createElement('span');
    copy.className='copy';
    const title=document.createElement('b');
    const text=theme.greeting||period.greeting;
    if(theme.kind==='season')title.dataset.greeting=text;
    title.textContent=theme.kind==='season'?greeting(text):text;
    title.style.color=art.ink;
    title.title=title.textContent;
    const date=document.createElement('span');
    date.style.color=art.date;
    date.textContent=formatDay(day);
    copy.append(date,title);
    picture.append(source,copy);
    return picture;
  }
  function choice(theme,period,day,isDetail){
    const button=document.createElement('button');
    button.className='scene';
    const art=getImage(theme,period);
    const detailIndex=periods.indexOf(period);
    const label=isDetail?period.name:theme.name;
    const secondary=isDetail?interval(detailIndex):theme.kind==='season'?art.title:monthDay(day);
    const caption=document.createElement('span');
    caption.className='caption';
    caption.innerHTML='<b>'+label+'</b><small>'+secondary+'</small>';
    button.setAttribute('aria-label',isDetail?'选择'+label+' '+art.title:'查看'+label+'全天插画');
    button.append(scene(theme,period,day,art),caption);
    if(isDetail){
      button.dataset.id=period.id;
      button.onclick=()=>selectPeriod(period);
    }else button.onclick=()=>openDay(theme,period,day);
    return button;
  }
  function selectPeriod(period){
    detail.period=period;
    const art=getImage(detail.theme,period);
    for(const button of $('variants').children){
      button.setAttribute('aria-pressed',String(button.dataset.id===period.id));
    }
    $('selection').textContent=art.title+' · '+period.name;
  }
  function openDay(theme,period,day){
    detail={theme,period,day};
    $('themeTitle').textContent=theme.name+' · 全天';
    $('variants').replaceChildren(...periods.map(p=>choice(theme,p,day,true)));
    selectPeriod(period);
    dialog.showModal();
    $('close').focus({preventScroll:true});
    dialog.scrollTop=0;
    const active=$('variants').querySelector('[aria-pressed="true"]');
    if(active.getBoundingClientRect().bottom>dialog.querySelector('.dialogBottom').getBoundingClientRect().top)
      active.scrollIntoView({block:'center'});
  }
  function show(){
    document.documentElement.classList.toggle('dark',dark);
    $('darkMode').setAttribute('aria-checked',String(dark));
    const {theme,period,iso}=current;
    const art=getImage(theme,period);
    $('day').value=iso;
    $('period').value=period.id;
    $('hero').replaceChildren(scene(theme,period,iso,art));
    $('currentTitle').innerHTML=art.title+' <small>'+(theme.kind==='season'?theme.name+' · ':'')+period.name+'</small>';
    $('status').classList.toggle('manual',!automatic);
    $('status').textContent=automatic?'北京时间 · 自动切换':'手动预览 · '+formatDay(iso);
    if(!current.calendarCovered)$('status').textContent='超出历表范围，自动模式仅使用公历节日与四季。';
    $('now').hidden=automatic;
    $('year').textContent=year()+' 年 · 按节日当日预览';
    for(const button of $('times').children)button.setAttribute('aria-pressed',String(button.dataset.id===period.id));
    const byDate=eventDates(year());
    const ordered=holidays.slice().sort((a,b)=>byDate[a.id].localeCompare(byDate[b.id]));
    $('seasonGrid').replaceChildren(...seasons.map(s=>choice(s,period,dateOf(s),false)));
    $('holidayGrid').replaceChildren(...ordered.map(h=>choice(h,period,byDate[h.id],false)));
  }
  function setManual(id){
    const hour=periods.find(p=>p.id===id).start;
    automatic=false;
    current=resolve(current.iso,hour);
    show();
  }
  function update(){
    if(!automatic||document.hidden||dialog.open)return;
    const fresh=now();
    if(fresh.iso!==current.iso||fresh.key!==current.key){current=fresh;show()}
  }
  function toast(message){
    clearTimeout(toastTimer);
    const label=$('toast');
    (dialog.open?dialog:document.body).append(label);
    label.textContent=message;
    toastTimer=setTimeout(()=>{label.textContent=''},2300);
  }
  async function png(blob){
    const img=new Image();
    const url=URL.createObjectURL(blob);
    try{
      img.src=url;
      await img.decode();
      const canvas=document.createElement('canvas');
      const {width,height}=HomeArt.frame;
      canvas.width=img.naturalWidth;canvas.height=canvas.width*height/width;
      // 与批量导出一样从完整画面底部取景，避免单独改变 SVG 视口造成边缘像素偏差。
      canvas.getContext('2d',{willReadFrequently:true}).drawImage(img,0,canvas.height-img.naturalHeight);
      const result=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!result)throw new Error('PNG');
      return result;
    }finally{URL.revokeObjectURL(url)}
  }
  async function save(button){
    if(button.disabled)return;
    const {theme,period}=dialog.open?detail:current;
    const ext=button.dataset.save;
    const art=getImage(theme,period,ext==='png');
    const source=new Blob([art.svg],{type:'image/svg+xml;charset=utf-8'});
    button.disabled=true;
    try{
      const file=ext==='png'?await png(source):source;
      const link=document.createElement('a');
      link.download=theme.id+'-'+period.id+(dark?'-dark':'')+'.'+ext;
      link.href=URL.createObjectURL(file);
      (dialog.open?dialog:document.body).append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch{toast('导出失败，请重试或下载 SVG。')}
    finally{button.disabled=false}
  }
  for(const button of document.querySelectorAll('[data-save]')){
    const fmt=button.textContent;
    button.innerHTML=downloadIcon+fmt;
    button.setAttribute('aria-label','下载无字 '+fmt);
    button.title='下载无字 '+fmt;
    button.onclick=()=>save(button);
  }
  periods.forEach((p,i)=>{
    const option=document.createElement('option');
    option.value=p.id;
    option.textContent=p.name+' '+two(p.start)+'–'+two(periods[i+1]?.start??24)+' 时';
    $('period').append(option);
    const btn=document.createElement('button');
    btn.dataset.id=p.id;
    btn.innerHTML=p.name+'<span>'+interval(i)+'</span>';
    btn.onclick=()=>setManual(p.id);
    $('times').append(btn);
  });
  $('day').onchange=()=>{
    const field=$('day');
    if(!field.value||!field.validity.valid){
      field.value=current.iso;
      toast('请使用 2024–2040 年的有效日期。');return;
    }
    automatic=false;
    current=resolve(field.value,current.period.start);
    show();
  };
  $('period').onchange=()=>setManual($('period').value);
  $('darkMode').onclick=()=>{dark=!dark;show()};
  $('now').onclick=()=>{current=now();automatic=true;show()};
  $('hero').onclick=$('showDay').onclick=()=>openDay(current.theme,current.period,current.iso);
  $('showCopy').onclick=()=>{
    const hide=document.body.classList.toggle('bare');
    $('showCopy').setAttribute('aria-checked',String(!hide));
    $('nickname').disabled=hide;
  };
  $('nickname').oninput=()=>{
    document.querySelectorAll('[data-greeting]').forEach(el=>{
      el.textContent=greeting(el.dataset.greeting);el.title=el.textContent;
    });
  };
  $('close').onclick=()=>dialog.close();
  dialog.onclick=event=>{
    const r=dialog.getBoundingClientRect();
    if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();
  };
  dialog.onclose=()=>{detail=null;$('variants').replaceChildren();update()};
  dialog.onkeydown=event=>{
    if(event.key!=='ArrowRight'&&event.key!=='ArrowLeft')return;
    event.preventDefault();
    const index=(periods.indexOf(detail.period)+(event.key==='ArrowRight'?1:-1)+periods.length)%periods.length;
    selectPeriod(periods[index]);
    $('variants').children[index].focus();
  };
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pageshow',update);
  setInterval(update,30000);
  show();
})();
