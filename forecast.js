'use strict';
function hiddenMoney(){return localStorage.getItem('jd-hide-money')==='yes'}
function loanEnd(loan) {
  const candidates=[ym(loan.end)];
  if(loan.start&&Number(loan.count))candidates.push(Money.plus(ym(loan.start),Number(loan.count)-1));
  if(loan.phases?.length){
    const phases=Money.installment(loan,ym(loan.start)||current).phases;
    if(phases?.length)candidates.push(phases.map(p=>p.end).sort().at(-1));
  }
  return candidates.filter(Boolean).sort()[0]||'';
}
function timeline(s){
  const rows=s.loans.map(loan=>({loan,end:loanEnd(loan)})).sort((a,b)=>(a.end||'9999').localeCompare(b.end||'9999'));
  if(!rows.length)return '';
  const list=rows.map(({loan,end})=>{
    const name=esc(loan.name||loan.type||'التزام');
    const caption=loan.prepaid?'اكتمل السداد':end?(end<current?'نهاية الجدولة · ':'حتى ')+arMonth(end):'مدة مفتوحة';
    const badge=loan.bank&&window.JDBanks?JDBanks.badge(loan.bank):'';
    const progress=loan.progress==null?'':'<progress max="100" value="'+loan.progress+'"></progress><small>المسدّد فعليًا '+pct(loan.progress)+'</small>';
    return '<article class="loan-point"><div>'+badge+'</div><div><b>'+name+'</b><small>'+esc(loan.bank||'')+'</small>'+progress+'</div><div><b>'+currency(loan.value)+'</b><small>'+caption+'</small></div></article>';
  }).join('');
  return '<section class="money-card"><h2>مواعيد انتهاء الالتزامات</h2>'+list+'</section>';
}
function overviewReport(s){
  const previous=Money.month(data,Money.plus(current,-1));
  const delta=s.net-previous.net;
  const sign=delta>0?'زيادة':delta<0?'انخفاض':'دون تغيّر';
  const comparison=previous.salaries.length&&s.salaries.length?line('مقارنة بالشهر السابق',sign+(delta?' '+currency(Math.abs(delta)):'')):'';
  const split=[['بنكي',s.loans.filter(l=>l.bankRatio).reduce((a,l)=>a+l.additional,0),'#f09a93'],['شخصي',s.loans.filter(l=>!l.bankRatio).reduce((a,l)=>a+l.additional,0),'#e7bd73'],['متبقٍ',s.remainingSalary,'#83e0be']];
  const sum=split.reduce((a,r)=>a+Math.max(0,r[1]),0);
  const start=sum?Math.max(0,split[0][1])*100/sum:0,end=sum?start+Math.max(0,split[1][1])*100/sum:0;
  const fill=sum?'conic-gradient(#f09a93 0 '+start+'%,#e7bd73 '+start+'% '+end+'%,#83e0be '+end+'% 100%)':'var(--m-track)';
  const breakdown='<section class="money-card"><h2>توزيع صافي الراتب</h2><div class="split"><div class="donut" style="background:'+fill+'"></div><div>'+split.map(([t,v,c])=>line(t,currency(v)).replace('money-line"','money-line" style="border-inline-start:3px solid '+c+';padding-inline-start:8px"')).join('')+'</div></div></section>';
  const series=Array.from({length:12},(_,i)=>Money.month(data,Money.plus(current,i)));
  const peak=Math.max(1,...series.map(r=>Math.abs(r.net)));
  const annual=series.map(r=>{
    const label=new Date(r.m+'-02T12:00').toLocaleString('ar',{month:'short',calendar:'gregory'});
    const title=arMonth(r.m)+' · '+currency(r.net);
    return '<button title="'+title+'" aria-label="'+title+'" data-period="'+r.m+'"><i style="height:'+Math.max(2,Math.abs(r.net)*100/peak)+'%;background:'+(r.net<0?'var(--m-red)':'var(--m-mint)')+'"></i><small>'+esc(label)+'</small></button>';
  }).join('');
  const chart='<section class="money-card"><h2>صافي الراتب خلال ١٢ شهرًا</h2>'+comparison+(data.salaries.length?'<div class="year-view">'+annual+'</div><small>اختر شهرًا لعرض تفاصيله المتوقعة.</small>':'<p class="money-muted">أضف مصدر راتب لعرض التوقعات الشهرية.</p>')+'</section>';
  return '<div class="money-grid">'+breakdown+chart+'</div>'+timeline(s);
}
function simulate(spec){
  const trial=structuredClone(data);
  const start=spec.month+'-01';
  if(spec.kind==='raise'){
    const salary=trial.salaries.find(s=>s.id===spec.ref);
    if(!salary)throw Error('أضف راتبًا أولًا.');
    salary.raises=[...(salary.raises||[]),{date:start,amount:spec.amount}];
  }else{
    const prior=trial.loans.find(l=>l.id===spec.ref);
    if(spec.kind==='replace'&&!prior)throw Error('اختر التمويل المراد تعديله.');
    if(prior&&spec.kind==='replace'&&trial.deductions.some(d=>d.loanId===prior.id))throw Error('التمويل مرتبط بحسم راتب. راجع الحسم قبل تجربة إعادة الجدولة.');
    const next={id:spec.kind==='replace'?prior.id:'trial',name:'محاكاة',amount:spec.amount,day:1,start,count:spec.count,bankRatio:spec.kind==='replace'?prior.bankRatio:true};
    if(spec.kind==='replace')trial.loans=trial.loans.filter(l=>l.id!==prior.id);
    trial.loans.push(next);
  }
  return [Money.month(data,spec.month),Money.month(trial,spec.month)];
}
function whatIf(){
  show('ماذا لو؟','<form class="money-form" id="scenario"><label>نوع التجربة<select name="kind"><option value="raise">زيادة الراتب الأساسي</option><option value="new">تمويل بنكي جديد</option><option value="replace">إعادة جدولة تمويل</option></select></label><label id="refLabel">البند<select name="ref"></select></label><label>شهر التطبيق<input name="month" type="month" value="'+current+'" required></label><label><span id="amountLabel"></span><input name="amount" type="number" min=".01" step=".01" required></label><label id="termLabel">المدة بالأشهر<input name="count" type="number" min="1" max="1200" step="1" value="12" required></label><button class="primary">احسب الأثر</button><output id="impact"></output><small>تجربة مؤقتة. لن تُحفظ في سجلك أو تُؤكّد أي دفعة.</small></form>');
  const form=$('scenario'),f=form.elements;
  function refresh(){
    const k=f.kind.value;
    $('refLabel').hidden=k==='new';
    $('termLabel').hidden=f.count.disabled=k==='raise';
    $('amountLabel').textContent=k==='raise'?'مبلغ الزيادة':'قيمة القسط الجديد';
    f.ref.replaceChildren(...(k==='raise'?data.salaries:data.loans).map(r=>new Option(r.name||r.type,r.id)));
    $('impact').replaceChildren();
  }
  f.kind.onchange=refresh;refresh();
  form.oninput=()=>$('impact').replaceChildren();
  form.onsubmit=e=>{
    e.preventDefault();
    try{
      const [before,after]=simulate({kind:f.kind.value,ref:f.ref.value,month:f.month.value,amount:+f.amount.value,count:+f.count.value});
      $('impact').innerHTML=line('المتبقي حاليًا',currency(before.remainingIncome))+line('المتبقي بعد التغيير',currency(after.remainingIncome))+line('فرق الدخل المتاح',currency(after.remainingIncome-before.remainingIncome))+line('نسبة الالتزامات قبل التغيير',pct(before.bankRatio))+line('النسبة بعد التغيير',pct(after.bankRatio));
    }catch(err){$('impact').textContent=err.message}
  };
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.act==='privacy'){
    localStorage.setItem('jd-hide-money',hiddenMoney()?'no':'yes');
    render();parent.render?.();
  }
  if(b.dataset.act==='scenario')whatIf();
  if(b.dataset.period){current=b.dataset.period;render();window.scrollTo(0,0)}
});
