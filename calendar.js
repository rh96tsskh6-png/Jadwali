
const $=id=>document.getElementById(id), iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),date=x=>new Date(x+'T12:00:00'), diff=(a,b)=>Math.round((Date.UTC(a.getFullYear(),a.getMonth(),a.getDate())-Date.UTC(b.getFullYear(),b.getMonth(),b.getDate()))/86400000),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const [heading,grid,upcoming,assistant,entry,entryForm,formTitle,fields,fin,choices]=["heading","grid","upcoming","assistant","entry","entryForm","formTitle","fields","fin","choices"].map($);let s={work:null,events:[],leaves:[],overrides:{}};try{const saved=JSON.parse(localStorage.getItem('jadwali-public-calendar-v1'));if(saved&&Array.isArray(saved.events)&&Array.isArray(saved.leaves))s={...s,...saved,overrides:saved.overrides||{}};}catch{}let now=new Date(),view=new Date(now.getFullYear(),now.getMonth(),1),kind;
const monthName=x=>x.toLocaleDateString('ar-SA',{calendar:'gregory',month:'long',year:'numeric'});
const holidayKey='jadwali-sa-public-events-v1', holidayToggleKey='jadwali-sa-public-enabled-v1';
let publicDays=[], holidaysEnabled=true, lastSync=0, lastMode='snapshot';
try{const cache=JSON.parse(localStorage.getItem(holidayKey));if(cache&&Array.isArray(cache.events)){publicDays=cache.events;lastSync=cache.checked||0;lastMode=cache.mode||'snapshot';}holidaysEnabled=localStorage.getItem(holidayToggleKey)!=='false';}catch{}
function fixedDays(year){return [
 {date:year+'-02-22',name:'يوم التأسيس',kind:'public'},
 {date:year+'-09-23',name:'اليوم الوطني السعودي',kind:'public'}];}
function holidayEvents(year){
 if(!holidaysEnabled)return [];
 if(publicDays.some(e=>e.date.startsWith(String(year)+'-')))return publicDays.filter(e=>e.date.startsWith(String(year)+'-'));
 return fixedDays(year);
}
function getDayEvents(d){
 const x=iso(d);
 return [...s.events.filter(e=>e.date===x),...holidayEvents(d.getFullYear()).filter(e=>e.date===x),...financialEvents(d).map(e=>({...e,kind:'finance'}))];
}
const rules=window.workRules;
function dayRecord(d){
 const key=iso(d), w=s.work, base=rules.planned(w,d,key,w?.start?diff(d,date(w.start)):0), override=s.overrides?.[key];
 const leave=s.leaves.find(l=>key>=l.start&&key<=l.end);
 const pair=override&&rules.states[override.state];
 return {base,override:pair?override:null,leave,category:leave?'leave':pair?pair[1]:base, label:pair?pair[0]:base==='work'?'عمل':base==='rest'?'راحة':'',
         name:override?.name||(base==='work'?w?.workName:'')||'',
         from:pair?(override.from||''):(base==='work'?w?.from:'')||'',
         to:pair?(override.to||''):(base==='work'?w?.to:'')||''};
}
function viewDay(x){
 const d=date(x), block=$('dayInfoBody'), record=dayRecord(d), events=getDayEvents(d);
 const greg=d.toLocaleDateString('ar-SA',{calendar:'gregory',weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const hijri=d.toLocaleDateString('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'});
 const season=rules.climate(d);
 let work='<p class="day-line"><small>الجدول الأساسي</small><b>'+ (record.base==='work'?'عمل':record.base==='rest'?'راحة':'لا يوجد دوام مجدول') +'</b></p>';
 if(record.leave)work+='<p class="day-line"><small>الإجازة</small><b>'+esc(record.leave.name||'إجازة')+'</b></p>';
 if(record.override)work+='<p class="day-line"><small>حالة اليوم المسجّلة</small><b>'+esc(record.label)+'</b></p>';
 if(record.name)work+='<p class="day-line"><small>اسم العمل</small><b>'+esc(record.name)+'</b></p>';
 const times=rules.hours(record.from,record.to);
 if(times)work+='<p class="day-line"><small>الوقت</small><b>'+esc(times)+'</b></p>';
 if(season)work+='<div class="climate-card"><small>التقويم المناخي الشعبي</small><b>'+new Intl.NumberFormat('ar-SA').format(season[2])+' '+esc(season[0])+'</b><span>اليوم '+new Intl.NumberFormat('ar-SA').format(season[2])+' من '+new Intl.NumberFormat('ar-SA').format(season[3])+'</span><span>'+esc(season[1])+' تقريبًا</span><span>تقسيم موسمي، وليس توقعًا للطقس.</span><a href="https://faculty.kfupm.edu.sa/phys/alshukri/phys215/%D8%A7%D9%84%D9%85%D9%86%D8%A7%D8%B2%D9%84_%D8%A7%D9%84%D9%81%D9%84%D9%83%D9%8A%D8%A9.htm" target="_blank" rel="noopener noreferrer">جدول المنازل الفلكية</a></div>';
 else work+='<div class="climate-card"><small>التقويم المناخي الشعبي</small><span>لا يوجد موسم مدرج لهذا اليوم.</span></div>';
 block.innerHTML='<div class="day-card-head"><span class="day-date-num">'+esc(d.toLocaleDateString('ar-SA',{calendar:'gregory',day:'numeric'}))+'</span><div><h2 id="dayInfoTitle">'+esc(greg)+'</h2><p>'+esc(hijri)+'</p></div></div>'+work+(events.length?'<h3>المناسبات</h3><ul>'+events.map(e=>'<li>'+esc(e.name)+(e.kind==='public'?' <small>(مناسبة عامة)</small>':'')+'</li>').join('')+'</ul>':'<p class="quiet-note">لا توجد مناسبات في هذا اليوم.</p>');
 $('dayInfo').showModal();
}
function removeEventAt(x){const e=s.events[Number(x)];if(e&&confirm('حذف الموعد؟')){s.events.splice(Number(x),1);save();}}
function renderCountdown(){
 const today=iso(now), nextYear=now.getFullYear()+1, formatter=new Intl.NumberFormat('ar-SA');
 const a=[...s.events.map((e,i)=>({...e,index:i})),...holidayEvents(now.getFullYear()),...holidayEvents(nextYear)]
  .filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
 const label=e=>e.kind==='public'?'مناسبة عامة':esc(e.type||'مناسبة شخصية');
 const days=e=>diff(date(e.date),now);
 const niceDate=e=>date(e.date).toLocaleDateString('ar-SA',{calendar:'gregory',day:'numeric',month:'long',year:'numeric'});
 const count=e=>days(e)===0?'اليوم':days(e)===1?'غدًا':formatter.format(days(e))+' يوم';
 const first=a[0];
 const remaining=first?Math.max(0,Math.floor((new Date(first.date+'T00:00:00')-now)/60000)):0;
 const clock=remaining>0?'<span class="clock-pill">'+formatter.format(Math.floor(remaining/60)%24)+' ساعة · '+formatter.format(remaining%60)+' دقيقة</span>':'';
 $('nextEvent').innerHTML=first?'<small>'+label(first)+'</small><h3>'+esc(first.name)+'</h3><strong>'+count(first)+'</strong>'+clock+'<p>'+esc(niceDate(first))+'</p>':'<p>لا توجد مناسبات قادمة. أضف مناسبة من أعلى التقويم.</p>';
 upcoming.innerHTML=a.length?a.slice(0,60).map(e=>'<div class="count-row"><div><b>'+esc(e.name)+'</b><small>'+esc(niceDate(e))+' · '+label(e)+'</small></div><div><span class="count-pill">'+count(e)+'</span>'+(Number.isInteger(e.index)?'<button type="button" class="remove-event" onclick="removeEventAt('+e.index+')" aria-label="حذف المناسبة">حذف</button>':'')+'</div></div>').join(''):'<p>لا توجد مناسبات في القائمة.</p>';
}
function publicStatus(message){$('onlineStatus').textContent=message;}
function publicSourceStatus(){return lastMode==='snapshot'?'المناسبات السعودية • نسخة محفوظة من Office Holidays':'المناسبات السعودية • Office Holidays';}
async function refreshHolidays(force=false){
 if(!holidaysEnabled){publicStatus('المناسبات العامة مخفية');return;}
 if(!force&&Date.now()-lastSync<6*3600_000){publicStatus(publicSourceStatus());return;}
 publicStatus('جارٍ جلب المناسبات العامة…');
 try{
   const reply=await fetch('./api/sa-holidays',{credentials:'same-origin',referrerPolicy:'no-referrer',cache:'no-cache'});
   if(!reply.ok)throw Error('feed unavailable');
   const result=await reply.json();
   if(!Array.isArray(result.events)||!result.events.length)throw Error('empty feed');
   const cleaned=result.events.filter(e=>e&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&typeof e.name==='string'&&e.name.length&&e.name.length<=150);
   if(!cleaned.length)throw Error('invalid feed');
   publicDays=cleaned.map(({date,name})=>({date,name,kind:'public'}));
   lastSync=Date.now();lastMode=result.status==='live'?'live':'snapshot';
   try{localStorage.setItem(holidayKey,JSON.stringify({events:publicDays,checked:lastSync,mode:lastMode}));}catch{}
   publicStatus(publicSourceStatus());
 }catch{publicStatus(publicDays.length?'دون تحديث • تُعرض آخر نسخة محفوظة':'تعذر التحديث • تُعرض التواريخ الوطنية الثابتة');}
 render();
}function save(){try{localStorage.setItem('jadwali-public-calendar-v1',JSON.stringify(s))}catch{}render()}function tab(x){if(x==='calendar'||x==='countdown'){now=new Date();render();}for(const id of ['calendar','finance','countdown','settings'])$(id).classList.toggle('hide',id!==x);document.querySelectorAll("nav [data-tab]").forEach(b=>{if(b.dataset.tab===x)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}function move(n){view.setMonth(view.getMonth()+n);render()}function dayStatus(d){return dayRecord(d).category;}function financialEvents(d){try{let f=JSON.parse(localStorage.getItem('jadwali-public-finance-v1'));if(!f)return [];let arr=[];for(let [day,name,enabled] of [[f.salaryDay,'الراتب',f.basic>0],[f.supportDay,'الدعم',f.support>0]]){if(!enabled)continue;for(let k=-1;k<=1;k++){let t=new Date(d.getFullYear(),d.getMonth()+k,1);t.setDate(Math.min(day,new Date(t.getFullYear(),t.getMonth()+1,0).getDate()));if(t.getDay()===5)t.setDate(t.getDate()-1);if(t.getDay()===6)t.setDate(t.getDate()+1);if(iso(t)===iso(d))arr.push({name})}}return arr}catch{return []}}function render(){heading.textContent=view.toLocaleDateString('ar-SA',{calendar:'gregory',month:'long',year:'numeric'});let start=new Date(view);start.setDate(1-view.getDay());let h=['أحد','اثن','ثلا','أرب','خمي','جمع','سبت'].map(x=>`<small style="text-align:center">${x}</small>`).join('');let count=Math.ceil((view.getDay()+new Date(view.getFullYear(),view.getMonth()+1,0).getDate())/7)*7;for(let i=0;i<count;i++){let d=new Date(start);d.setDate(start.getDate()+i);let x=iso(d),detail=dayRecord(d),st=detail.category,weekend=d.getDay()>=5,ev=getDayEvents(d);h+=`<button class="cell ${st} ${weekend?'weekend':''} ${d.getMonth()!==view.getMonth()?'outside':''} ${x===iso(now)?'today':''}" onclick="viewDay('${x}')"><b>${d.getDate()}</b><small>${d.toLocaleDateString('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'numeric'})}</small><small>${esc(detail.category==='leave'?(detail.base==='work'?'عمل':detail.base==='rest'?'راحة':''):detail.label)}</small>${detail.category==='leave'?'<span class="leave-tag">'+esc(detail.leave?.name||detail.label||'إجازة')+'</span>':''}${ev.map(e=>'<div class="event '+(e.kind==='public'?'public-event':'')+'">'+esc(e.name)+'</div>').join('')}</button>`}grid.innerHTML=h;renderCountdown();}const workModes={
 official:['دوام رسمي','الأحد إلى الخميس عمل، والجمعة والسبت راحة.'],
 cycle:['شفتات / مناوبات يومية','يتكرر عدد أيام العمل والراحة دون استثناء الويكند.'],
 fortnight:['أسبوعان دوام / أسبوعان راحة','الأحد إلى الخميس في أول أسبوعين، ثم أسبوعان راحة.'],
 custom:['أسبوعي مخصص','اختر أيام العمل التي تتكرر كل أسبوع.'],
 weekly:['مناوبات بالأسابيع','حدد عدد أسابيع العمل المتتالية وأسابيع الراحة، واختر أيام العمل داخل أسبوع الدوام.'],
 monthly:['نظام شهري مخصص','حدد أرقام أيام العمل التي تتكرر كل شهر. اليوم غير الموجود في الشهر يُتخطى.'],
 flexible:['عمل مرن','ما له تكرار ثابت. سجّل العمل أو الراحة ليوم محدد من زر إضافة للتقويم.']};
const weekdays=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const timesInput='<div class="form-pair"><label>من الساعة <input type="time" name="from"></label><label>إلى الساعة <input type="time" name="to"></label></div><small>إذا كانت النهاية قبل البداية تنتهي المناوبة في اليوم التالي.</small>';
function openForm(k,x){
 assistant.close();kind=k;
 const today=iso(now);const inputDate=/^\d{4}-\d{2}-\d{2}$/.test(x||'')?x:today;
 formTitle.textContent={work:'إعداد نظام العمل',event:'إضافة مناسبة أو موعد',leave:'إضافة إجازة',override:'حالة يوم محدد'}[k];
 if(k==='work'){
  fields.innerHTML=`<label>اسم العمل <input name="workName" maxlength="28" placeholder="مثال: الشفت المسائي"></label>
   <label>نظام العمل <select name="mode" id="workMode">${Object.entries(workModes).map(([v,w])=>'<option value="'+v+'">'+w[0]+'</option>').join('')}</select></label>
   <small id="workHelp" aria-live="polite"></small><label>تاريخ بداية النظام <input name="start" type="date" value="${today}" required></label>${timesInput}
   <div id="cycleFields"><div class="form-pair"><label>أيام العمل <input name="on" type="number" min="1" max="365" value="2" required></label><label>أيام الراحة <input name="off" type="number" min="1" max="365" value="2" required></label></div></div>
   <div id="weekFields"><div class="form-pair"><label>أسابيع العمل <input name="onWeeks" type="number" min="1" max="26" value="1" required></label><label>أسابيع الراحة <input name="offWeeks" type="number" min="1" max="26" value="1" required></label></div></div>
   <fieldset id="customWorkFields"><legend>أيام العمل</legend><div class="weekday-checks">${weekdays.map((d,i)=>'<label><input type="checkbox" name="customDay" value="'+i+'">'+d+'</label>').join('')}</div></fieldset>
   <fieldset id="monthWorkFields"><legend>أيام العمل من كل شهر</legend><div class="month-checks">${Array.from({length:31},(_,i)=>'<label><input type="checkbox" name="monthDay" value="'+(i+1)+'"><span>'+new Intl.NumberFormat('ar-SA').format(i+1)+'</span></label>').join('')}</div></fieldset>`;
  const mode=$('workMode'), work=s.work||{}, e=entryForm.elements;
  const month=$('monthWorkFields'), custom=$('customWorkFields');
  const weekdaysChecks=[...custom.querySelectorAll('input')], monthChecks=[...month.querySelectorAll('input')];
  const set=(k,v)=>{if(v!=null&&v!=='')e[k].value=v;};
  for(const key of ['start','workName','from','to','on','off','onWeeks','offWeeks'])set(key,work[key]);
  mode.value=Object.hasOwn(workModes,work.mode)?work.mode:'cycle';
  for(const box of weekdaysChecks)box.checked=(work.days||[0,1,2,3,4]).includes(Number(box.value));
  for(const box of monthChecks)box.checked=(work.monthDays||[]).includes(Number(box.value));
  const show=(group,on)=>{group.hidden=!on;for(const e of group.querySelectorAll('input'))e.disabled=!on;};
  const validity=()=>{
   weekdaysChecks[0].setCustomValidity(['custom','weekly'].includes(mode.value)&&!weekdaysChecks.some(x=>x.checked)?'اختر يومًا واحدًا على الأقل.':'');
   monthChecks[0].setCustomValidity(mode.value==='monthly'&&!monthChecks.some(x=>x.checked)?'اختر يومًا واحدًا على الأقل.':'');
  };
  const update=()=>{
   const m=mode.value;
   show($('cycleFields'),m==='cycle');show($('weekFields'),m==='weekly');
   show(custom,m==='custom'||m==='weekly');show(month,m==='monthly');
   $('workHelp').textContent=workModes[m]?.[1]||'';validity();
  };
  for(const box of [...weekdaysChecks,...monthChecks])box.addEventListener('change',validity);
  mode.addEventListener('change',update);update();
 }else if(k==='override'){
  fields.innerHTML=`<label>التاريخ <input type="date" name="date" value="${inputDate}" required></label>
   <label>الحالة <select name="state"><option value="auto">حسب الجدول الأساسي (إزالة التعديل)</option>${Object.entries(rules.states).map(([v,w])=>'<option value="'+v+'">'+w[0]+'</option>').join('')}</select></label>
   <label>اسم العمل أو ملاحظة مختصرة <input name="name" maxlength="40" placeholder="اختياري"></label>${timesInput}`;
  const f=entryForm.elements,dateField=f.namedItem('date');
  const restore=()=>{const old=s.overrides?.[dateField.value]||{};for(const [k,v] of Object.entries({state:'auto',name:'',from:'',to:'',...old}))f.namedItem(k)?.matches('input,select')&&(f.namedItem(k).value=v);};
  dateField.addEventListener('change',restore);restore();
 }else if(k==='leave'){
  fields.innerHTML=`<label>البداية<input name="start" type="date" value="${today}" required></label><label>عدد الأيام<input name="length" type="number" min="1" max="365" value="14" required></label><label>نوع الإجازة <select name="name"><option>إجازة</option><option>إجازة سنوية</option><option>إجازة مرضية</option><option>إجازة اضطرارية</option></select></label>`;
 }else{
  fields.innerHTML=`<label>اسم المناسبة<input name="name" required></label><label>التاريخ<input name="date" type="date" value="${inputDate}" required></label><label>النوع<select name="type"><option>شخصي</option><option>مالي</option><option>عمل</option><option>قضائي</option><option>تذكير</option></select></label>`;
 }
 entry.showModal();
}
entryForm.onsubmit=e=>{
 e.preventDefault();
 const submitted=new FormData(entryForm), v=Object.fromEntries(submitted), ints=(key,min,max)=>[...new Set(submitted.getAll(key).map(Number))].filter(n=>Number.isInteger(n)&&n>=min&&n<=max);
 if(kind==='work'){
  if(!Object.hasOwn(workModes,v.mode))return;
  if(v.mode==='custom'||v.mode==='weekly'){v.days=ints('customDay',0,6);if(!v.days.length)return;}
  if(v.mode==='monthly'){v.monthDays=ints('monthDay',1,31);if(!v.monthDays.length)return;}
  delete v.customDay;delete v.monthDay;
  v.workName=(v.workName||'').trim().slice(0,28);s.work=v;
 }else if(kind==='override'){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v.date))return;
  s.overrides||={};
  if(v.state==='auto')delete s.overrides[v.date];
  else if(Object.hasOwn(rules.states,v.state))s.overrides[v.date]={state:v.state,name:(v.name||'').trim().slice(0,40),from:v.from||'',to:v.to||''};
 }else if(kind==='leave'){
  const t=date(v.start);t.setDate(t.getDate()+Number(v.length)-1);s.leaves.push({start:v.start,end:iso(t),name:v.name||'إجازة'});
 }else s.events.push({...v,id:Date.now().toString()});
 save();entry.close();tab('calendar');
};
function financeAction(action){assistant.close();tab('finance');try{fin.contentWindow[action]()}catch{}}choices.innerHTML=`<p><button onclick="openForm('work')">إعداد العمل والمناوبات</button></p><p><button onclick="financeAction('salarySetup')">إعداد الراتب والدعم</button></p><p><button onclick="financeAction('addLoan')">إضافة تمويل أو قسط</button></p><p><button onclick="openForm('event')">إضافة مناسبة أو موعد</button></p><p><button onclick="openForm('leave')">إضافة إجازة</button></p><p><button onclick="openForm('override')">حالة يوم محدد</button></p>`;window.addEventListener('storage',render);
const themeChoice=$('themeChoice');
themeChoice.value=window.jadwaliTheme.get();
themeChoice.addEventListener('change',()=>window.jadwaliTheme.set(themeChoice.value));
const enabled=$('onlineEnabled');
enabled.checked=holidaysEnabled;
enabled.addEventListener('change',()=>{
 holidaysEnabled=enabled.checked;
 try{localStorage.setItem(holidayToggleKey,String(holidaysEnabled));}catch{}
 render();refreshHolidays();
});
$('refreshHolidays').addEventListener('click',()=>refreshHolidays(true));
setInterval(()=>{const current=new Date();const nextDay=iso(current)!==iso(now);now=current;if(nextDay)render();else if(!$('countdown').classList.contains('hide'))renderCountdown();},60000);
render();refreshHolidays();
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(console.error);
