'use strict';
(()=>{
  const board = $('calendar');
  const legend = document.querySelector('.legend-row');
  const controls = document.querySelector('.calendar .controls');
  const top = $('topActions');
  const summary = node('div','','quick-glance');
  const weekdays = node('div','','weekdays');
  const cal = document.querySelector('.calendar');
  $('dailyCard').hidden = true;
  cal.after(summary);
  board.before(weekdays);
  legend.after($('monthStats'),controls);
  $('now').after($('monthJump'));
  $('guide').hidden = true;
  const title = $('month').parentElement;
  const jump = $('monthJump');
  title.classList.add('pick-month');
  title.append(jump);
  jump.title = 'اختيار الشهر والسنة';
  jump.addEventListener('click',()=>{try{jump.showPicker()}catch{}});
  const brand = document.querySelector('.brand small');
  brand.dir='ltr';brand.textContent = '3.0.21';
  const dayOnly = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',timeZone:'UTC'});
  function card(label,main,sub,onClick){
    const b=btn('',onClick);
    b.append(node('small',label),node('strong',main),node('small',sub));
    return b;
  }
  function overview(){
    const work=nextAssignment();
    const upcoming=counterRows();
    const pay=upcoming.find(c=>c.type==='salary');
    const days=k=>k===today?'اليوم':weekDate(k);
    summary.replaceChildren(
      card('العمل القادم',work?days(work.key):'أضف جدولًا',work?.assignment.from||state.shift?.name||'العمل',()=>work?selectDay(work.key,true):displaySpace('work')),
      card('الراتب القادم',pay?days(pay.key):'أضف راتبًا','راتبي',()=>displaySpace('finance')),
    );
    if(window.JDIcons) ['work','finance'].forEach((key,i)=>{
      const label=summary.children[i].firstElementChild;
      label.insertAdjacentHTML('afterbegin',JDIcons[key]);
    });
  }
  function compactGrid(){
    weekdays.hidden=view!=='month';
    if(weekdays.hidden)return;
    const start=Number(prefs().weekStart)||0;
    weekdays.replaceChildren(...Array.from({length:7},(_,i)=>{
      const day=(i+start)%7, label=node('span',weekLabels[day]);
      if(day>=5)label.classList.add('weekend-label');
      return label;
    }));
    const rows=board.querySelectorAll('.schedule-days');
    board.style.setProperty('--weeks',rows.length);
    let key=moveDays(month,-((date(month).getUTCDay()-(prefs().weekStart||0)+7)%7));
    for(const cell of board.querySelectorAll('.schedule-day')){
      const hij=cell.querySelector('.schedule-hijri');
      const label=dayOnly.format(date(key));
      if(hij)hij.textContent=label;
      if(cell.classList.contains('adjacent')){
        const active=labelsFor(key);
        cell.dataset.status=active.leave?'leave':active.shift||'none';
        cell.dataset.weekend=date(key).getUTCDay()>=5;
        cell.dataset.holiday=active.official.some(e=>e.type==='holiday');
      }
      const chips=cell.querySelectorAll('.chip-event,.chip-official,.chip-holiday');
      if(chips.length){
        cell.classList.add('has-event');
        cell.title=Array.from(chips,c=>c.textContent).join('، ');
      }
      key=moveDays(key,1);
    }
  }
  function fit(){
    if(primarySpace!=='calendar'||view!=='month'||scrollY>2||board.hidden)return;
    const cells=board.querySelectorAll('.schedule-day'),weeks=board.querySelectorAll('.schedule-days').length;
    if(!cells.length||!weeks)return;
    board.style.removeProperty('--fit');
    const last=cells[cells.length-1].getBoundingClientRect(),limit=$('dock').getBoundingClientRect().top;
    const legendSpace=innerHeight>=800 && !legend.hidden ? 44 : 12;
    const excess=last.bottom-limit+legendSpace;
    if(excess>0)board.style.setProperty('--fit',Math.max(48,Math.floor(last.height-excess/weeks))+'px');
  }
  // Fonts and optional controls can change the space above the grid after render.
  let frame;
  function scheduleFit(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(fit);
  }
  if(window.ResizeObserver){
    const layoutObserver=new ResizeObserver(scheduleFit);
    for(const el of [summary,top,weekdays,document.querySelector('.top'),controls,cal.querySelector('.toolbar'),$('dock')])layoutObserver.observe(el);
  }
  addEventListener('load',scheduleFit);
  addEventListener('resize',scheduleFit);
  document.fonts?.ready.then(()=>requestAnimationFrame(fit));
  const oldCalendar=renderCalendar;
  renderCalendar=()=>{oldCalendar();compactGrid()};
  function climateTint(){
    const s=seasonFor($('seasonDate').value||selected);
    if(s)$('climateSpace').dataset.season=s.start.slice(5,7);
  }
  $('seasonDate').addEventListener('change',climateTint);
  document.addEventListener('jadwali-render',()=>{
    if(primarySpace==='calendar'){overview();requestAnimationFrame(fit)}
    if(primarySpace==='climate')climateTint();
    top.parentElement.hidden=primarySpace!=='calendar';
  });
  const local=node('section');
  $('weatherSpace').append(local);
  window.JDLocal?.mount(local);
  render();
})();
