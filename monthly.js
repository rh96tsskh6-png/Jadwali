'use strict';
(() => {
  const fmt=n=>num.format(n);
  const dow=['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
  const lunar=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab',{day:'numeric',timeZone:'UTC'});
  const startWeek=(k,start)=>moveDays(k,-((date(k).getUTCDay()-start+7)%7));
  function shiftMinutes(a){
    const mins=t=>+t.slice(0,2)*60 + +t.slice(3);
    return (mins(a.to)-mins(a.from)+1440)%1440;
  }
  function monthData(key,start,assignment){
    const first=monthStart(key),end=monthStart(first,1),head=startWeek(first,start);
    return rangeData(head,Math.ceil(dayDiff(head,end)/7)*7,first,end,assignment);
  }
  function rangeData(head,length,first,end,assignment){
    const info={work:0,rest:0,leave:0,special:0,minutes:0,untimed:0,cycle:{work:0,rest:0}};
    const items=[];
    for(let n=0;n<length;n++){
      const key=moveDays(head,n),a=assignment(key),inside=key>=first&&key<end;
      items.push({key,a,inside});
      if(!inside)continue;
      if(a.kind)info[a.kind]++;
      if(a.kind==='leave'&&a.cycleKind in info.cycle)info.cycle[a.cycleKind]++;
      if(isDuty(a)){
        if(a.from&&a.to)info.minutes+=shiftMinutes(a);
        else info.untimed++;
      }
    }
    return {info,items,first,end};
  }
  const duration=m=>[Math.floor(m/60)?fmt(Math.floor(m/60))+' س':'',m%60?fmt(m%60)+' د':''].filter(Boolean).join(' ')||'٠ س';
  const short=a=>a.kind==='special'?specialWorkKinds[a.special]?.short||'خاص':a.kind==='work'?(a.label?.includes('ليلي')?'ليلي':a.label?.includes('صباحي')?'صباحي':'عمل'):a.kind==='rest'?'راحة':a.kind==='leave'?'إجازة':'';
  const hijriSpan=(a,b)=>[...new Set([a,b].map(k=>hijriMonth.format(date(k))))].join(' – ');
  const stat=(kind,name,value)=>{
    const part=node('div','','wm-stat');
    part.dataset.tone=kind;
    part.append(node('b',value),node('small',name));
    return part;
  };
  let anchor='';
  const monthLabel=new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{month:'long',timeZone:'UTC'});
  const stamp=k=>fmt(date(k).getUTCDate())+' '+monthLabel.format(date(k));
  function jump(k){
    const now=todayKey();
    anchor=k>now?k:'';
    selectDay(anchor||now);
  }
  function navigate(delta){
    const now=todayKey(),from=anchor>now?anchor:now;
    jump(monthStart(from,delta));
  }
  function renderWork(){
    const first=anchor>today?anchor:today;
    if(first===today)anchor='';
    const length=7*(window.JDView?.weeks||5);
    const end=moveDays(first,length),last=moveDays(end,-1);
    const start=date(first).getUTCDay();
    const {items,info}=rangeData(first,length,first,end,k=>window.ShiftDemo?.active?ShiftDemo.assignment(k):workAssignment(k));
    $('workPrev').disabled=first===today;
    $('wmPick').min=today.slice(0,7);
    $('wmTitle').textContent=stamp(first)+' – '+stamp(last);
    $('wmHijri').textContent=hijriSpan(first,last);
    $('wmPeriod').textContent=first===today?'من اليوم':'فترة قادمة';
    $('wmCount').textContent=fmt(length)+' يومًا';
    $('wmCount').setAttribute('aria-label','إحصائيات '+fmt(length)+' يومًا');
    $('wmDays').dataset.start=first;
    $('wmPick').value=first.slice(0,7);
    if($('wmExport')&&$('wmExport').dataset.last!==first){
      $('wmExport').value=first.slice(0,7);$('wmExport').dataset.last=first;
    }
    const grid=$('wmDays');
    grid.replaceChildren(...dow.map((_,i)=>node('span',dow[(start+i)%7],'wm-name')));
    const holidays=new Map();
    for(const {key,a,inside} of items){
      const d=date(key),k=monthStart(key);
      if(!holidays.has(k))holidays.set(k,publicEvents(k,publicSettings()).filter(t=>t.type==='holiday'));
      const hol=holidays.get(k).filter(e=>e.start<=key&&e.end>=key);
      const cell=btn('',()=>window.ShiftDemo?.active?ShiftDemo.toggle(key):selectDay(key,true));
      cell.className='wm-cell'+(inside?'':' wm-out');
      cell.dataset.tone=a.kind||'empty';
      cell.dataset.key=key;
      cell.dataset.weekend=d.getUTCDay()>=5;
      if(hol.length)cell.dataset.official='yes';
      if(a.manual)cell.dataset.manual='yes';
      if(key===today)cell.setAttribute('aria-current','date');
      cell.setAttribute('aria-pressed',key===selected);
      const base=leaveCycleLabel(a);
      const names=[gregorian.format(d),hijri.format(d),assignmentTitle(a),base,workHours(a),a.manual?'معدّل':'',...hol.map(e=>e.title)].filter(Boolean);
      cell.title=names.join(' · ');cell.setAttribute('aria-label',cell.title);
      const dates=node('span','','wm-numbers');
      dates.append(node('b',fmt(d.getUTCDate())),node('small',lunar.format(d)));
      const boundary=key!==first&&d.getUTCDate()===1;
      const monthEnd=moveDays(key,1).endsWith('-01');
      if(boundary)cell.dataset.newMonth=monthLabel.format(d);
      if(monthEnd)cell.dataset.lastDay='yes';
      const label=short(a);
      cell.append(dates,node('span',label,'wm-kind'));
      if(boundary||monthEnd){
        const marker=node('span',boundary?monthLabel.format(d):'نهاية','jd-marker');
        marker.setAttribute('aria-hidden','true');if(boundary){cell.append(marker);cell.classList.add('monthStart')}
        cell.setAttribute('aria-label',(boundary?'بداية ':'نهاية ')+monthLabel.format(d)+'، '+cell.title);
      }
      if(base)cell.append(node('small',base==='استلام'?'عمل':base,'wm-base'));
      else if(isDuty(a)&&a.from)cell.append(node('small',workHours(a,true),'wm-time'));
      grid.append(cell);
    }
    for(const k of ['work','rest'])grid.style.setProperty('--wm-'+k,state.shift?.[k+'Color']||'var(--jd-'+k+')');
    const summary=[stat('work','عمل',fmt(info.work)),stat('rest','راحة',fmt(info.rest)),stat('leave','إجازة',fmt(info.leave))];
    if(info.special)summary.push(stat('special','خاصة',fmt(info.special)));
    if(info.minutes)summary.push(stat('hours',info.untimed?'ساعات محددة':'المجدول',duration(info.minutes)));
    $('wmStats').replaceChildren(...summary);breakdown(items);
    $('wmNote').textContent=[leaveCycleTotalsText(info.cycle.work,info.cycle.rest),items.some(i=>i.inside&&i.a.manual)?'الخط العلوي ليوم معدّل':'',
      grid.querySelector('[data-official]')?'الحد الأزرق لعطلة رسمية':''].filter(Boolean).join(' · ');
  }
  function exportGrid(value){
    if(!/^\d{4}-\d\d$/.test(value))return toast('حدّد شهر التصدير.');
    const first=value+'-01',start=prefs().weekStart||0;
    const {items,info}=monthData(first,start,workAssignment);
    const canvas=node('canvas'),rows=items.length/7;
    canvas.width=1260;canvas.height=350+rows*188;
    const c=canvas.getContext('2d');
    c.direction='rtl';c.textAlign='center';c.textBaseline='middle';
    const text=(label,x,y,size,color,max=150)=>{
      c.fillStyle=color;c.font='600 '+size+'px system-ui, sans-serif';
      c.fillText(label,x,y,max);
    };
    const fill=c.createLinearGradient(0,0,1260,canvas.height);
    fill.addColorStop(0,'#202e48');fill.addColorStop(1,'#090f1e');
    c.fillStyle=fill;c.fillRect(0,0,canvas.width,canvas.height);
    text('جدولي  ·  '+monthFormat.format(date(first)),630,68,52,'#fff',1150);
    text(state.shift?.name||'جدول العمل',630,131,31,'#c6d8ef',1120);
    for(let i=0;i<7;i++)text(weekLabels[(start+i)%7],1146-i*172,192,27,'#efefef');
    for(const [i,{key,a,inside}] of items.entries()){
      if(!inside)continue;
      const x=1146-i%7*172,y=225+Math.floor(i/7)*188;
      const color=state.shift?.[a.kind+'Color']||state.appearance?.[a.kind]||tones[a.kind]?.[1]||'#aac9ed';
      const tint=/^#[0-9a-f]{6}$/i.test(color)?color:'#aac9ed';
      c.fillStyle=tint+'30';c.strokeStyle=tint+'90';c.lineWidth=2;
      c.beginPath();if(c.roundRect)c.roundRect(x-80,y,160,176,23);else c.rect(x-80,y,160,176);c.fill();c.stroke();
      text(fmt(date(key).getUTCDate()),x,y+36,40,'#fff');
      text(lunar.format(date(key))+' هـ',x,y+75,24,'#cbd6e9');
      text(short(a)||'—',x,y+110,29,tint);
      text(leaveCycleLabel(a)||workHours(a,true),x,y+147,22,'#f7f7fa');
    }
    text('عمل '+fmt(info.work)+'     ·     راحة '+fmt(info.rest)+'     ·     إجازة '+fmt(info.leave)+(info.special?'     ·     خاصة '+fmt(info.special):''),630,canvas.height-65,32,'#f4f7fa',1160);
    canvas.toBlob(blob=>blob?window.JDDownload(blob,'Jadwali-month-'+value+'.png'):toast('تعذّر إنشاء الصورة.'));
  }
  function breakdown(items){
    const out=$('wmWeeks');
    out.replaceChildren(node('summary','تفصيل الأسابيع'));
    for(let n=0;n<items.length;n+=7){
      const slice=items.slice(n,n+7).filter(q=>q.inside);
      const count=kind=>slice.filter(q=>q.a.kind===kind).length;
      const row=btn('',()=>{selected=slice[0].key;month=monthStart(selected);view='week';displaySpace('calendar')});
      const from=slice[0].key,to=slice.at(-1).key;
      const totals=['عمل '+fmt(count('work')),'راحة '+fmt(count('rest'))];
      if(count('leave'))totals.push('إجازة '+fmt(count('leave')));
      if(count('special'))totals.push('خاصة '+fmt(count('special')));
      let minutes=0;
      for(const {a} of slice)if(isDuty(a)&&a.from&&a.to)minutes+=shiftMinutes(a);
      if(minutes)totals.push(duration(minutes));
      row.append(node('strong',from===to?weekDate(from):weekDate(from)+' – '+weekDate(to)),node('small',totals.join(' · ')));
      out.append(row);
    }
  }
  function sheet(key){
    const dialog=$('daySheet'),content=$('sheetInfo'),d=labelsFor(key),a=d.assignment;
    const tags=node('div','','day-badges');
    const badge=(t,k)=>{const span=node('b',t);span.dataset.tone=k;tags.append(span)};
    if(primarySpace==='work'||!(prefs().hideTiles||[]).includes('work')){
      if(a.cycleKind)badge(a.cycleKind==='rest'?'راحة':'عمل',a.cycleKind);
      if(a.kind)badge(assignmentTitle(a),a.kind);
      if(a.manual)badge('معدّل','special');
      if(a.kind&&isDuty(a)&&workHours(a))badge(workHours(a),'work');
    }
    const detail=extraDayCard(key);
    detail.querySelector('.detail-grid').before(tags);
    const stack=node('div','','sheet-actions');
    const action=(name,fn)=>btn(name,()=>{dialog.close();fn()});
    if(primarySpace==='work'){
      const info=workDayDetails();
      info.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>dialog.close(),{capture:true}));
      const buttons=info.querySelector('.actions');
      if(buttons)stack.append(...Array.from(buttons.children));
      for(const b of info.querySelectorAll('button'))stack.append(b);
      if(a.manual&&a.note&&!detail.textContent.includes(a.note))tags.after(node('p',a.note));
    }else if(!(prefs().hideTiles||[]).includes('work')){
      stack.append(action('جدول العمل',()=>displaySpace('work')));
    }
    if(d.events.some(e=>e.finance)&&!(prefs().hideTiles||[]).includes('finance'))stack.append(action('التقويم المالي',()=>{
      displaySpace('finance');$('fin').contentWindow.openLedger?.(key);
    }));
    if(prefs().climateVisible!==false&&prefs().climateDay!==false&&!(prefs().hideTiles||[]).includes('climate'))stack.append(action('المناخي',()=>displaySpace('climate')));
    content.replaceChildren(detail,stack);
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  function renderWeek(){
    const first=startWeek(selected,prefs().weekStart||0),end=moveDays(first,6);
    $('month').textContent=weekDate(first)+' – '+weekDate(end);
    $('hijriMonth').textContent=hijriSpan(first,end);
    $('monthView').setAttribute('aria-pressed','false');$('listView').setAttribute('aria-pressed','false');
    $('monthStats').replaceChildren();
    const week=node('div','','agenda-days'),list=node('div','','agenda-list');
    for(let i=0;i<7;i++){
      const k=moveDays(first,i),d=date(k),b=btn('',()=>selectDay(k,true));
      b.append(node('small',dow[d.getUTCDay()]),node('b',fmt(d.getUTCDate())),node('small',lunar.format(d)));
      b.setAttribute('aria-pressed',k===selected);b.setAttribute('aria-label',gregorian.format(d));
      if(k===today)b.setAttribute('aria-current','date');
      week.append(b);
    }
    const day=labelsFor(selected),a=day.assignment;
    const records=[];
    if(a.kind)records.push({label:assignmentTitle(a),kind:a.kind,when:a.from,extra:[workHours(a),leaveCycleLabel(a),a.note].filter(Boolean).join(' · ')});
    for(const e of [...day.events,...day.official]){
      if(e.type==='leave'&&e.title==='إجازة')continue;
      records.push({label:e.title,kind:e.type==='leave'?'leave':e.finance?'rest':'meeting',when:e.time,extra:e.finance?e.kind:e.notes});
    }
    records.sort((a,b)=>(a.when||'').localeCompare(b.when||''));
    const title=btn(gregorian.format(date(selected)),()=>sheet(selected));title.className='agenda-title';list.append(title);
    if(!records.length)list.append(node('p','لا توجد مواعيد أو مناوبات لهذا اليوم.','muted'));
    for(const entry of records){
      const b=btn('',()=>sheet(selected));b.dataset.tone=entry.kind;
      const info=node('span');info.append(node('strong',entry.label));if(entry.extra)info.append(node('small',entry.extra));
      b.append(node('time',entry.when||'طوال اليوم'),info);list.append(b);
    }
    $('calendar').replaceChildren(week,list);
  }
  function swipe(host,move){
    let start;
    host.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
    host.addEventListener('touchcancel',()=>start=null);
    host.addEventListener('touchend',e=>{
      if(!start||document.documentElement.dataset.range==='yes')return;
      const t=e.changedTouches[0],dx=t.clientX-start.clientX,dy=t.clientY-start.clientY;start=null;
      if(Math.abs(dx)>55&&Math.abs(dx)>1.7*Math.abs(dy)){
        if(e.cancelable)e.preventDefault();move(dx>0?1:-1);
      }
    },{passive:false});
  }
  function arrange(){
    const main=$('workSpace'),hero=main.querySelector('.work-hero'),tools=main.querySelector('.jd-tools');
    const schedules=$('schedules').parentElement;
    const options=panel('أدوات العمل',[tools]);
    const holder=node('div','','wm-tools');
    holder.append(schedules,options);
    const wrap=node('div','','wm-side');wrap.append(holder);
    const layout=node('div','','wm-layout');layout.append($('workMonth'),wrap);
    main.replaceChildren(hero,layout);
    const actions=node('div','','wm-actions');actions.append($('configure'));hero.append(actions);
    const prior=$('calendar').closest('.calendar');
    prior.querySelector('.toolbar').after(prior.querySelector('.controls'));
    const currentSpan=()=>view==='week'?'الأسبوع':'الشهر';
    document.addEventListener('jadwali-render',()=>{
      $('prev').setAttribute('aria-label',currentSpan()+' السابق');
      $('next').setAttribute('aria-label',currentSpan()+' التالي');
    });
    $('weekView').onclick=()=>{view='week';render()};
    const move=n=>selectDay(view==='week'?moveDays(selected,n*7):monthStart(month,n));
    $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
    swipe($('calendar'),move);
    $('workPrev').onclick=()=>navigate(-1);
    $('workNext').onclick=()=>navigate(1);
    $('workNow').onclick=()=>jump(todayKey());
    $('wmPick').onchange=e=>{if(e.target.value)jump(e.target.value+'-01')};
    swipe($('wmDays'),navigate);
    $('wmPick').onclick=e=>{try{e.target.showPicker()}catch{}};
    const sheet=$('daySheet'),head=sheet.querySelector('.dialog-head');
    let start;
    head.addEventListener('touchstart',e=>start=e.touches[0].clientY,{passive:true});
    head.addEventListener('touchend',e=>{if(e.changedTouches[0].clientY-start>65)sheet.close()});
    sheet.addEventListener('click',e=>{
      if(e.target!==sheet)return;
      const r=sheet.getBoundingClientRect();
      if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right||e.clientY>r.bottom)sheet.close();
    });
  }
  const photo=name=>({'المربعانية':'night','الشبط':'mist','العقارب':'mist','الحميمين':'rain','الذراعين':'rain','الوسم':'rain','سهيل':'mist'})[name]||'sand';
  const climateSelection=k=>{
    if(!seasonFor(k))return;
    $('seasonDate').value=k;$('seasonDate').dispatchEvent(new Event('change'));
  };
  function dial(s){
    const box=node('div','','season-dial');
    box.style.setProperty('--progress',String(s.progress));
    box.innerHTML='<svg aria-hidden="true" viewBox="0 0 200 200"><circle cx="100" cy="100" r="89" pathLength="100"/><circle class="arc" cx="100" cy="100" r="89" pathLength="100"/><circle class="ticks" cx="100" cy="100" r="79" pathLength="60"/></svg>';
    box.append(node('small','اليوم'),node('strong',fmt(s.day)),node('b',s.name));return box;
  }
  function seasonSetup(){
    const core=renderSeason,space=$('climateSpace'),hero=node('section','','season-hero'),gallery=node('div','','season-cards');
    const folded=panel('كل المواسم',[gallery]);
    space.querySelector('.extra-head').after(hero,folded);
    const go=n=>{
      const s=seasonFor($('seasonDate').value||selected);if(s)climateSelection(n>0?s.nextStart:moveDays(s.start,-1));
    };

    renderSeason=()=>{
      const k=$('seasonDate').value||selected,s=seasonFor(k);if(!s)return;
      core();
      const info=$('seasonInfo');
      for(const el of info.querySelectorAll(':scope > .season-figure,:scope > progress,:scope > p:nth-child(2),:scope > p:nth-child(4)'))el.remove();
      hero.dataset.photo=photo(s.name);
      const nav=node('div','','season-nav'),stats=node('div','','season-stats');
      const prev=btn('›',()=>go(-1)),next=btn('‹',()=>go(1));
      prev.setAttribute('aria-label','الموسم السابق');next.setAttribute('aria-label','الموسم التالي');
      nav.append(prev,btn('اليوم · '+weekDate(today),()=>climateSelection(today)),next);
      stats.append(stat('elapsed','انقضى',fmt(s.elapsed)),stat('left','المتبقي',fmt(s.remaining)),stat('total','أيام الموسم',fmt(s.duration)));
      const nextUp=btn('القادم · '+s.next+' بعد '+fmt(s.untilNext)+' يوم',()=>go(1));
      nextUp.className='season-up';
      const period=node('div','','basicSeason'),line=node('div','','seasonLine'),meter=node('progress');
      meter.max=s.duration;meter.value=s.day;meter.setAttribute('aria-label','تقدم الموسم');
      const local=k=>date(k).toLocaleDateString('ar-SA-u-ca-gregory',{day:'numeric',month:'long',timeZone:'UTC'});
      line.append(node('span','اليوم '+fmt(s.day)+' من '+fmt(s.duration)),node('span','المتبقي '+fmt(s.remaining)+' يومًا'));
      period.append(node('small',k===today?'الموسم الحالي':'الموسم في '+local(k)),node('h2',s.name),node('p',local(s.start)+' – '+local(s.end)),meter,line);
      const upcoming=node('div','','nextSeason');upcoming.append(node('span','الموسم القادم'),node('strong',s.next),node('span',local(s.nextStart)));
      hero.classList.add('simpleSeason');hero.replaceChildren(period,upcoming);
      const seasons=JDClimate.forYear(+s.start.slice(0,4));
      gallery.replaceChildren(...seasons.map(q=>{
        const active=q.start===s.start;
        const b=btn('',()=>{climateSelection(q.start);hero.scrollIntoView({block:'start'})});
        b.dataset.photo=photo(q.name);b.setAttribute('aria-pressed',active);
        b.append(node('b',q.name),node('small',weekDate(q.start)+' – '+weekDate(q.end)));
        if(active){const p=node('progress');p.max=100;p.value=s.progress;b.append(p)}
        return b;
      }));
    };
  }
  window.JDMonth={exportGrid,monthData,rangeData,renderWork,renderWeek,sheet};
  arrange();seasonSetup();render();
})();
