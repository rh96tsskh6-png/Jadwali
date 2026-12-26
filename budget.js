'use strict';
(()=>{
const layouts=['زجاج','تيتانيوم','تدفق الأموال','مدارات','شلال','بطاقات','خزنة الادخار','مسار الديون','تقويم مالي','خريطة حرارية','سيولة'];
function totals(rows){
 const sum=k=>rows.filter(r=>r.kind===k).reduce((a,r)=>a+Math.round(r.amount*100),0)/100;
 return {spent:sum('مصروف'),saved:sum('ادخار'),limit:sum('ميزانية')}
}
function setRows(rows){save({...data,budget:{...data.budget,[current]:rows}})}
function draw(s){
 const rows=data.budget?.[current]||[],{spent,saved,limit}=totals(rows),left=s.remainingIncome-spent-saved;
 const card=document.createElement('section');card.id='budget';card.className='money-card';
 $('moneyRoot').querySelector('header').after(card);
 card.innerHTML='<div class="money-header"><h2>محافظ الشهر</h2></div><div class="bars"></div><div class="plan"></div>';
 const bars=card.querySelector('.bars'),plan=card.querySelector('.plan');

 function graph(){
 const mode=Number(localStorage.getItem('jd-fin-layout')||0);card.dataset.mode=mode;bars.replaceChildren();
 if(hiddenMoney()){plan.hidden=true;bars.textContent='المبالغ مخفية';return}
 let series=[['المتاح بعد الالتزامات',s.remainingIncome],['المصروفات',spent],['الادخار',saved],['المتبقي بعد التوزيع',left]];
 if(mode===4)series=[['الدخل',s.income],['بعد الالتزامات',s.remainingIncome],['بعد الإنفاق',s.remainingIncome-spent],['بعد الادخار',left]];
 if(mode===6)series=rows.filter(x=>x.kind==='ادخار').map(x=>[x.label,x.amount]);
 if(mode===7)series=s.loans.map(l=>[l.name||'التزام',l.remaining??l.value,loanEnd(l)||'مدة مفتوحة']);
 if(mode===8)series=Money.events(data,current).map(x=>[x.title,x.value,x.date]);
 if(mode===9)series=Array.from({length:12},(_,i)=>{const m=Money.plus(current,i),v=totals(data.budget?.[m]||[]);return [arMonth(m),Money.month(data,m).remainingIncome-v.spent-v.saved,m]});
 const peak=Math.max(1,...series.map(x=>Math.abs(x[1])));
 for(const [label,value,caption] of series){
 const b=document.createElement('button');b.type='button';b.style.setProperty('--fill',Math.min(100,100*Math.abs(value)/peak)+'%');b.dataset.negative=value<0;
 b.innerHTML='<span>'+esc(label||'بند')+'</span><b>'+currency(value)+'</b><small>'+esc(caption||'')+'</small>';
 b.onclick=()=>{if(mode===9){current=caption;render()}else if(mode===8)openLedger(caption);else b.classList.toggle('expanded')};bars.append(b)
 }
 if(!series.length)bars.textContent='لا توجد بنود لهذا العرض في الشهر المختار.';
 resize()
 }
 window.refreshBudgetGraph=graph;graph();
 if(hiddenMoney())return;
 plan.innerHTML='<p>حدود الميزانية '+currency(limit)+' · المتاح للإنفاق '+currency(limit-spent)+'</p><details><summary>تسجيل مصروف أو ادخار أو حد ميزانية</summary><form><select name="kind" aria-label="نوع الحركة"><option>مصروف</option><option>ادخار</option><option>ميزانية</option></select><input placeholder="اسم المحفظة" name="label" list="walletNames" required maxlength="60"><select name="basis" aria-label="وحدة المبلغ"><option value="cash">ريال</option><option value="percent">نسبة من المتاح بعد الالتزامات</option></select><input name="amount" type="number" placeholder="المبلغ" required min="0.01" max="999999999" step=".01"><button>إضافة</button><output class="trial"></output></form></details><div class="entries"></div><label>محاكاة الادخار من المتاح<input type="range" min="0" max="100" value="10"></label><output></output>';
 const form=plan.querySelector('form'),range=plan.querySelector('input[type=range]'),output=plan.querySelector(':scope > output');
 const names=[...new Set([...rows.map(x=>x.label),'السكن','الفواتير','الاشتراكات','الطعام','الوقود','الصيانة','الأسرة','الصحة','السفر','الترفيه','الطوارئ','المصاريف الشخصية'])];
 const choices=names.map(x=>'<option>'+esc(x)+'</option>').join('');
 form.insertAdjacentHTML('beforeend','<datalist id="walletNames">'+choices+'</datalist>');
 function trial(){
 const v=Object.fromEntries(new FormData(form)),amount=Math.round((v.basis==='cash'?+v.amount:Math.max(0,s.remainingIncome)*v.amount/100)*100)/100;
 const ok=amount>0&&amount<=999999999&&(v.basis==='cash'||+v.amount<=100);
 form.querySelector('button').disabled=!ok||!v.label.trim();
 form.querySelector('.trial').textContent=ok?currency(amount)+' · '+(v.kind==='ميزانية'?'الإجمالي بعد التخصيص '+currency(limit+amount):'المتبقي بعد الحركة '+currency(left-amount)):'أدخل مبلغًا موجبًا أو نسبة حتى ١٠٠٪';
 return {kind:v.kind,amount,label:v.label.trim()}
 }
 form.oninput=trial;form.onsubmit=e=>{e.preventDefault();const v=trial();if(!form.querySelector('button').disabled)setRows([...rows,v])};trial();
 const actions=document.createElement('details');
 actions.innerHTML='<summary>نقل الميزانية وترحيلها وحفظ نموذج</summary><form><select name="src" aria-label="من">'+choices+'</select><select name="dest" aria-label="إلى">'+choices+'</select><input type="number" required min=".01" step=".01" name="amount" placeholder="المبلغ المنقول"><button>نقل الحد</button></form><input maxlength="45" placeholder="اسم النموذج"><button type="button">حفظ حدود الشهر</button><select aria-label="النماذج"></select><button type="button">تطبيق النموذج</button><button type="button">ترحيل الفائض من الشهر السابق</button><p role="status"></p>';
 const transfer=actions.querySelector('form'),f=transfer.elements,notice=actions.querySelector('p'),model=actions.querySelector(':scope > input'),models=actions.querySelector(':scope > select'),[keep,load,carry]=actions.querySelectorAll(':scope > button');
 const presets=Array.isArray(data.walletTemplates)?data.walletTemplates.filter(x=>x&&typeof x.name==='string'&&Array.isArray(x.rows)):[];
 presets.forEach((x,i)=>models.append(new Option(x.name,i)));load.disabled=!presets.length;
 keep.onclick=()=>{if(!model.value.trim()||!limit)return notice.textContent='سمّ النموذج وأضف حد ميزانية أولًا';if(presets.some(x=>x.name===model.value.trim())&&!confirm('تحديث النموذج المحفوظ بهذا الاسم؟'))return;save({...data,walletTemplates:[...presets.filter(x=>x.name!==model.value.trim()),{name:model.value.trim(),rows:rows.filter(r=>r.kind==='ميزانية')}]})};
 load.onclick=()=>{const x=presets[models.value];if(x&&confirm('استبدال حدود هذا الشهر فقط مع إبقاء المصروفات والادخار؟'))setRows([...rows.filter(r=>r.kind!=='ميزانية'),...x.rows.filter(r=>r?.kind==='ميزانية')])};
 const prev=Money.plus(current,-1),prior=data.budget?.[prev]||[];
 carry.disabled=rows.some(r=>r.carried===prev);
 carry.onclick=()=>{const add=[];for(const label of new Set(prior.map(x=>x.label))){const v=totals(prior.filter(x=>x.label===label)),amount=Math.round((v.limit-v.spent)*100)/100;if(amount>0)add.push({label,amount,kind:'ميزانية',carried:prev})}
 if(!add.length)return notice.textContent='لا يوجد فائض متاح';if(confirm('زيادة حدود الشهر بمقدار '+currency(totals(add).limit)+' دون إضافة دخل؟'))setRows([...rows,...add])};
 transfer.onsubmit=e=>{e.preventDefault();const src=f.src.value,dest=f.dest.value,n=Math.round(f.amount.value*100),v=totals(rows.filter(x=>x.label===src));
 if(src===dest||n<=0||n>Math.round((v.limit-v.spent)*100))return notice.textContent='اختر محفظتين مختلفتين ومبلغًا ضمن الفائض.';
 let remaining=n;const next=rows.flatMap(r=>{if(r.label!==src||r.kind!=='ميزانية'||!remaining)return [r];const c=Math.round(r.amount*100),take=Math.min(c,remaining);remaining-=take;return c>take?[{...r,amount:(c-take)/100}]:[]});
 setRows([...next,{label:dest,kind:'ميزانية',amount:n/100}])};
 plan.querySelector('.entries').after(actions);
 for(const label of new Set(rows.map(r=>r.label))){
 const group=document.createElement('details'),t=totals(rows.filter(r=>r.label===label));
 group.innerHTML='<summary>'+esc(label)+' · إنفاق '+currency(t.spent)+' · ادخار '+currency(t.saved)+(t.limit?' · متاح '+currency(t.limit-t.spent):'')+'</summary>';
 if(t.limit&&t.spent>=.8*t.limit)group.querySelector('summary').append(t.spent>t.limit?' · تجاوز الحد':' · اقتربت من الحد');
 group.draggable=true;group.ondragstart=e=>e.dataTransfer.setData('text/plain',label);group.ondragover=e=>e.preventDefault();group.ondrop=e=>{e.preventDefault();const source=e.dataTransfer.getData('text/plain');if(names.includes(source)&&source!==label){actions.open=true;f.src.value=source;f.dest.value=label;f.amount.focus()}};
 rows.forEach((r,i)=>{if(r.label!==label)return;const b=document.createElement('button');b.textContent='حذف '+r.kind+' '+currency(r.amount);b.onclick=()=>{if(confirm('حذف الحركة المحددة؟'))setRows(rows.filter((_,n)=>n!==i))};group.append(b)});plan.querySelector('.entries').append(group)
 }
 range.oninput=()=>{const amount=Math.max(0,left)*range.value/100;output.textContent=range.value+'٪ · ادخار إضافي '+currency(amount)+' · يتبقى '+currency(left-amount)};range.oninput();
 plan.addEventListener('toggle',resize,true)
}
window.showBudget=draw;draw(Money.month(data,current));resize()
})();
