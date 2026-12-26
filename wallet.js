'use strict';
let walletIndex=0,ledgerMode='schedule',ledgerDay='';
function walletRatio(s){
  if(s.income<=0)return null;
  return Math.min(100,Math.max(0,100*s.remainingIncome/s.income));
}
function walletPage(s){
  const money=n=>esc(currency(n)),digits=n=>n.toLocaleString('ar-SA-u-nu-arab');
  const list=fetched(current);
  const salary=[...fetched(ym(today())),...fetched(Money.plus(ym(today()),1))].find(e=>e.kind==='راتب'&&e.date>=today());
  const wait=salary?Math.round((Date.parse(salary.date)-Date.parse(today()))/86400000):null;
  const countdown=salary?(wait===0?'الراتب اليوم':wait===1?'الراتب غدًا':'باقي '+digits(wait)+' يوم على الراتب'):'لا يوجد راتب قريب مجدول';
  const cards=[
    ['صافي الراتب',s.net,'قبل الحسميات',s.gross],
    ['الدعم والإيرادات',s.support,'إجمالي الدخل',s.income],
    ['الالتزامات',s.commitments,'المخصوم بعد الصافي',s.additional]
  ];
  const card=cards[walletIndex];
  const categories=cards.map(([name],i)=>button('wallet',name,'data-index="'+i+'" aria-pressed="'+(walletIndex===i)+'"')).join('');
  const deck='<section class="pay-box"><div class="pay-deck" data-card="'+walletIndex+'"><i></i><i></i><button type="button" class="pay-front" data-act="balance-info" aria-label="'+card[0]+'، عرض التفاصيل"><span>'+card[0]+'</span><strong>'+money(card[1])+'</strong><small>'+card[2]+' · '+money(card[3])+'</small><b>التفاصيل</b></button></div><div class="pay-tabs">'+categories+'</div>'+
    (salary?button('salary-date',countdown,'data-date="'+salary.date+'" class="pay-due"'):s.salaries.length?'<p class="money-muted">'+countdown+'</p>':button('create','إضافة مصدر راتب','data-k="salaries" class="pay-due"'))+'</section>';
  const ratio=walletRatio(s);
  const amount='<div class="pay-orbit" data-empty="'+(ratio===null||hiddenMoney())+'" style="--progress:'+(hiddenMoney()?0:ratio??0)+'"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="87" pathLength="100"/><circle cx="100" cy="100" r="87" pathLength="100"/><circle cx="100" cy="100" r="75" pathLength="100"/></svg><small>المتبقي من الدخل</small><strong>'+money(s.remainingIncome)+'</strong>'+(ratio!==null&&!hiddenMoney()?'<small>'+pct(ratio)+'</small>':'')+'</div>';
  const gauge='<section class="pay-box pay-balance">'+amount+line('إجمالي الدخل',currency(s.income))+line('التزامات بعد الصافي',currency(s.additional))+(s.additional!==s.commitments?'<small>استُبعد من هذا الخصم ما حُسم في الراتب مسبقًا.</small>':'')+'</section>';
  const bar='<div class="pay-switch">'+button('prev','›','aria-label="الشهر السابق"')+'<label>'+arMonth(current)+'<input type="month" id="moneyMonth" value="'+current+'" aria-label="شهر العرض"></label>'+button('next','‹','aria-label="الشهر التالي"')+'</div>';
  return bar+'<div class="pay-row">'+deck+gauge+'</div>'+ledgerHTML(list);
}
function ledgerHTML(list){
  const dates=[...new Set(list.map(e=>e.date))].sort();
  const dayName=k=>new Date(k+'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-arab',{weekday:'short',day:'numeric'});
  if(ledgerDay&&!dates.includes(ledgerDay))ledgerDay='';
  const dateButtons=dates.map(d=>button('ledger-day',dayName(d),'aria-pressed="'+(ledgerDay===d)+'" data-date="'+esc(d)+'"')).join('');
  const rows=list.filter(e=>!ledgerDay||e.date===ledgerDay).map(e=>{
    const income=['راتب','إيراد','بدل','مستحق','زيادة','علاوة'].includes(e.kind);
    return '<button type="button" class="pay-entry" data-flow="'+(income?'in':'out')+'" data-act="day" data-date="'+esc(e.date)+'"><time>'+dayName(e.date)+'</time><span><b>'+esc(e.title)+'</b><small>'+esc(e.kind)+(e.confirmed?' · مؤكد':' · مجدول')+'</small></span><strong>'+currency(e.value)+'</strong></button>';
  }).join('');
  const schedule=rows?'<div class="pay-days">'+button('ledger-day','الكل','data-date="" aria-pressed="'+(!ledgerDay)+'"')+dateButtons+'</div><div class="pay-rows">'+rows+'</div>':'<p class="money-muted">لا توجد استحقاقات مسجلة لهذا الشهر.</p>';
  return '<section id="payLedger" class="money-card"><div class="pay-head"><h2>التقويم المالي</h2>'+button('ledger-mode',ledgerMode==='month'?'عرض الاستحقاقات':'عرض الشهر')+'</div>'+(ledgerMode==='month'?calendar():schedule)+'</section>';
}
function openLedger(key){
  if(!/^\d{4}-\d\d-\d\d$/.test(key))return;
  current=ym(key);ledgerMode='schedule';ledgerDay=key;render();
  requestAnimationFrame(()=>$('payLedger').scrollIntoView({block:'start'}));
}
function mountWallet(){
  const deck=document.querySelector('.pay-deck');
  if(!deck)return;
  $('moneyMonth').onclick=e=>{try{e.target.showPicker()}catch{}};
  let finger;
  deck.addEventListener('touchstart',e=>finger=e.touches.length===1?e.touches[0]:null,{passive:true});
  deck.addEventListener('touchcancel',()=>finger=null);
  deck.addEventListener('touchend',e=>{
    if(!finger)return;
    const end=e.changedTouches[0],dx=end.clientX-finger.clientX,dy=end.clientY-finger.clientY;finger=null;
    if(Math.abs(dx)>48&&Math.abs(dx)>1.6*Math.abs(dy)){
      if(e.cancelable)e.preventDefault();
      walletIndex=(walletIndex+(dx>0?1:2))%3;render();
    }
  },{passive:false});
}
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-act]');if(!target)return;
  const {act,index,date}=target.dataset;
  if(act==='wallet'){walletIndex=Number(index);render();document.querySelector('.pay-tabs [aria-pressed=true]')?.focus({preventScroll:true})}
  if(act==='salary-date')openLedger(date);
  if(act==='balance-info'){
    const s=Money.month(data,current);
    const rows=[
      [['إجمالي الراتب',s.gross],['إجمالي الحسميات',s.gross-s.net],['صافي الراتب',s.net],['المتبقي من الراتب',s.remainingSalary]],
      [...s.revenues.map(r=>[(r.name||r.type||'إيراد')+(r.included===false?' · مستبعد من الإجمالي':''),r.value]),['الإيرادات المحتسبة',s.support],['إجمالي الدخل',s.income]],
      [['التزامات بنكية',s.bank],['التزامات شخصية',s.personal],['محتسب في الحسميات',s.commitments-s.additional],['التزامات بعد الصافي',s.additional],['المتبقي من الدخل',s.remainingIncome]]
    ];
    show(['صافي الراتب','الدعم والإيرادات','الالتزامات'][walletIndex],rows[walletIndex].map(([k,v])=>line(k,currency(v))).join(''));
  }
  if(act==='ledger-mode'||act==='ledger-day'){
    if(act==='ledger-mode')ledgerMode=ledgerMode==='month'?'schedule':'month';
    else ledgerDay=date;
    const el=$('payLedger');el.outerHTML=ledgerHTML(fetched(current));
    const active=$('payLedger').querySelector('[aria-pressed=true]')||$('payLedger').querySelector('button');
    active?.focus({preventScroll:true});active?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
});
