'use strict';
const btn=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=fn;return b};
const prefs=()=>state.preferences||{};
const setPref=(k,v)=>save({...state,preferences:{...prefs(),[k]:v}});
function linkTo(title,url){const a=node('a',title);a.href=url;a.rel='noopener';a.target='_blank';return a}
function panel(title,children){const d=node('details','','panel setting-section');d.append(node('summary',title),...children);return d}
function ctl(label,type,value,change,opts){const l=node('label',label),i=node(opts?'select':'input');if(opts){for(const [key,name] of opts){const o=node('option',name);o.value=key;i.append(o)}}else i.type=type;if(type==='checkbox')i.checked=value;else i.value=value;i.onchange=()=>change(type==='checkbox'?i.checked:i.value);l.append(i);return l}
function section(title,rows){const usable=rows.filter(Boolean);if(!usable.length)return null;const d=node('section','','detail-tile');d.append(node('h3',title),...usable.map(v=>typeof v==='string'?node('p',v):v));return d}
const originalEvents=eventsOn;eventsOn=key=>originalEvents(key).filter(e=>!(state.hiddenFeeds||[]).includes(e.feedId));
const corePublic=publicEvents;publicEvents=(m,s)=>JDHolidayFeed.merge(m,s,corePublic(m,s));
const oldAccount=accountEvents;accountEvents=key=>{try{const w=$('fin')?.contentWindow;if(w?.financialEventsFor)return w.financialEventsFor(key)}catch{}return oldAccount(key)};
seasonFor=key=>JDClimate.forDate(key);
renderSeason=()=>{const k=$('seasonDate').value||selected,s=seasonFor(k),p=$('seasonInfo');if(!s)return;const prog=node('progress');prog.value=s.progress;prog.max=100;
 p.replaceChildren(node('h2',num.format(s.day)+' '+s.name,'season-figure'),node('p',s.start+' — '+s.end),prog,node('p','انقضى '+num.format(s.elapsed)+' يومًا · المتبقي '+num.format(s.remaining)+' · مجموع الأيام '+num.format(s.duration)),section('المنزلة الحالية',[s.mansion.name+' · اليوم '+num.format(s.mansion.day),s.period]),section('خصائص الموسم',[s.description,s.weather,s.agriculture]),section('الموسم القادم',[s.next+' · '+s.nextStart+' · بعد '+num.format(s.untilNext)+' يومًا']),node('p',JDClimate.notice,'muted'),panel('المواسم ومنازل السنة',JDClimate.forYear(+k.slice(0,4)).map(q=>panel(q.name+' · '+q.start+' — '+q.end,q.mansions.map(m=>node('p',m.name+' · '+m.start+' — '+m.end))))),panel('مصادر التقويم وطريقة الحساب',[node('p',JDClimate.method),...s.sources.map(q=>linkTo(q.title,q.url))]));};
function additionalSchedules(){return state.otherSchedules||[]}
function nextDay(key,predicate){for(let i=1;i<=366;i++){const k=moveDays(key,i);if(predicate(k))return k}return ''}
function nextKnownEvent(key){return state.events.filter(e=>!(state.hiddenFeeds||[]).includes(e.feedId)).map(e=>({e,k:nextOccurrence(e,moveDays(key,1))})).filter(x=>x.k).sort((a,b)=>a.k.localeCompare(b.k))[0]}
extraDayCard=key=>{const box=node('div','','selected-day-card'),tiles=node('div','','detail-grid'),d=labelsFor(key),s=seasonFor(key),base=standardAssignment(key,state.shift),manual=state.workOverrides?.[key],cl=prefs(),fmt=e=>e.title+(e.time?' · '+e.time:'')+(e.notes?' · '+e.notes:'');
 box.append(node('strong',gregorian.format(date(key))),node('p',hijri.format(date(key)),'muted'),tiles);
 const leave=d.events.filter(e=>e.type==='leave'), restBorder=e=>{let before=0,after=0;while(before<366&&standardAssignment(moveDays(e.start,-before-1),state.shift).kind==='rest')before++;while(after<366&&standardAssignment(moveDays(e.end,after+1),state.shift).kind==='rest')after++;return (before||after)?'راحة متصلة · قبل الإجازة '+num.format(before)+' وبعدها '+num.format(after):''};
 const ev=nextKnownEvent(key),wk=state.shift?nextDay(key,k=>isDuty(workAssignment(k))):'',future=[ev&&{k:ev.k,label:ev.e.title},wk&&{k:wk,label:'عمل'}].filter(Boolean).sort((a,b)=>a.k.localeCompare(b.k))[0];
 const parts=[['work',section('العمل والمناوبات',[base.kind&&[(state.shift.name||'جدول العمل'),assignmentTitle(base),workHours(base)].filter(Boolean).join(' · '),manual&&[assignmentTitle(manual),manual.label,workHours(manual),manual.note].filter(Boolean).join(' · '),...additionalSchedules().filter(q=>q.visible!==false).map(q=>{const a=standardAssignment(key,q.shift);return a.kind&&[q.shift.name||'جدول عمل',assignmentTitle(a),workHours(a)].filter(Boolean).join(' · ')})])],['work',section('الإجازات',leave.flatMap(e=>[fmt(e),e.start+' — '+e.end,restBorder(e)]))],['events',section('المناسبات العامة',d.official.map(fmt))],['events',section('المناسبات والمواعيد',d.events.filter(e=>!e.finance&&!['leave','reminder'].includes(e.type)).map(fmt))],['events',section('التذكيرات',d.events.filter(e=>e.type==='reminder').map(fmt))],['finance',section('الاستحقاقات المالية',d.events.filter(e=>e.finance).map(e=>e.title+' · '+(e.kind||'')+(e.value!=null&&localStorage.getItem('jd-hide-money')!=='yes'?' · '+num.format(e.value)+' ر.س':'')))],['climate',cl.climateDay!==false&&section('التقويم المناخي',[(cl.seasonNumber!==false?num.format(s.day)+' ':'')+s.name,'انقضى '+num.format(s.elapsed)+' · المتبقي '+num.format(s.remaining),cl.showNext!==false&&'القادم '+s.next])],['next',section('أقرب موعد', [future&&future.label+' · '+weekDate(future.k)])]];
 for(const [id,t] of parts)if(t&&!(cl.hideTiles||[]).includes(id))tiles.append(t);return box};
spaces.splice(4,0,'weather','ask','events');
$('addUpcoming').onclick=()=>openEvent();
const eventsTab=btn('اليوم',()=>displaySpace('events'));
eventsTab.dataset.space='events';$('dock').append(eventsTab);
const wxSpace=node('section');wxSpace.id='weatherSpace';wxSpace.hidden=true;$('settingsSpace').before(wxSpace);const wxBtn=btn('الطقس',()=>displaySpace('weather'));wxBtn.dataset.space='weather';wxBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8" cy="7" r="4"/><path d="M7 19h12a4 4 0 0 0 0-8h-2a5 5 0 0 0-9 2H7a3 3 0 0 0 0 6Z"/></svg><span>الطقس</span>';$('dock').querySelector('[data-space="settings"]').before(wxBtn);
const nav=$('dock'),ask=node('section');ask.id='askSpace';ask.hidden=true;$('settingsSpace').before(ask);
const askBtn=btn('اسألني',()=>displaySpace('ask'));askBtn.dataset.space='ask';askBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 4h16v12H9l-5 4z"/><path d="M10 8a2 2 0 1 1 3 1.7L12 11m0 1.5v1"/></svg><span>اسألني</span>';nav.querySelector('[data-space="settings"]').before(askBtn);
for(const [id,name] of [['finance','راتبي'],['climate','المناخ'],['calendar','التقويم']])nav.querySelector('[data-space="'+id+'"]').lastChild.textContent=name;$('guide').onclick=()=>displaySpace('ask');
const tabs={work:'العمل',finance:'راتبي',calendar:'التقويم الأساسي',events:'اليوم',climate:'المناخ',weather:'الطقس',ask:'اسألني',settings:'الإعدادات'};
const topics=[
 ['كيف أراجع شهر العمل؟','work','اضغط اسم الشهر لتغييره أو اسحب لتتنقل بين الأشهر|اضغط يومًا لعرض المناوبة أو تعديلها|افتح تفصيل الأسابيع لعرض أسبوع في التقويم',()=>displaySpace('work')],
 ['كيف أصدّر تقويم العمل؟','work','افتح أدوات العمل ثم تصدير جدول العمل صورة|اختر الشهر ثم تنزيل التقويم الشهري أو قائمة الأيام',()=>displaySpace('work')],
 ['كيف أتنقل بين بطاقات راتبي؟','finance','اسحب البطاقة أو اختر اسمها|اضغطها للتفاصيل|اختر عرض الشهر في التقويم المالي لمراجعة التواريخ',()=>displaySpace('finance')],
 ['كيف أبدأ استخدام جدولي؟','calendar','اختر اليوم من التقويم|افتح بطاقة اليوم لقراءة التفاصيل|أضف أول موعد من أعلى الصفحة',()=>displaySpace('calendar')],
 ['كيف أضيف راتبي؟','salary','افتح راتبي ثم إضافة بيانات مالية|اختر مصادر الراتب وأدخل الأساسي والقطاع|حدد يوم الصرف وتاريخ البداية واحفظ'],
 ['كيف أضيف بدلًا؟','allowance','اختر البدلات والمكافآت|حدد مصدر الراتب وطريقة احتساب المبلغ|أدخل القيمة والفترة واحفظ'],
 ['كيف أضيف حسمًا؟','deduction','اختر الحسميات|حدد المرجع والنسبة أو المبلغ|حدد المدة والسقف، واربط القسط بالحسم إذا كان مدرجًا فيه'],
 ['كيف أضيف دعمًا؟','income','افتح الدعم والإيرادات|أدخل النوع والمبلغ ويوم الصرف|حدد هل يدخل في إجمالي الدخل'],
 ['كيف أضيف تمويلًا عقاريًا؟','loan','اختر التمويل والالتزامات ثم عقاري|حدد الجهة والمبلغ والقسط والمدة|فعّل التصنيف البنكي واحفظ'],
 ['كيف أضيف تمويلًا متعدد المراحل؟','loan','احفظ التمويل أولًا|افتح قائمة التمويلات ثم مرحلة / إعادة جدولة|أدخل تاريخ البداية والقسط والمدة لكل مرحلة'],
 ['كيف أعرف نسبة التزاماتي البنكية؟','finance','افتح راتبي واختر الشهر|اقرأ مؤشر الالتزام البنكي|افتح تفاصيل النسب لمراجعة حصة كل بنك',()=>displaySpace('finance')],
 ['كيف أضيف جدول عمل؟','work','افتح العمل ثم إعداد العمل|حدد اسم الجدول وتاريخ البداية|اختر الدورة وراجع المعاينة ثم احفظ'],
 ['كيف أضيف أسبوعين عمل وأسبوعين راحة؟','work','اختر نظام أسبوعين دوام / أسبوعين راحة|حدد أول يوم للدورة|اختر أيام الأسبوع الرسمية أو الأيام السبعة'],
 ['كيف أضيف مناوبات؟','work','اختر دورة مخصصة|أضف مراحل العمل والراحة بالترتيب|حدد الساعات لكل مرحلة ثم احفظ'],
 ['كيف أضيف إجازة؟','leave','أدخل اسم الإجازة وتاريخ بدايتها|أدخل عدد الأيام أو تاريخ النهاية|راجع المدة واحفظ ثم افتح بطاقة اليوم'],
 ['كيف أضيف مناسبة؟','event','اضغط إضافة مناسبة|أدخل عنوانها وتاريخها|حدد التكرار ثم احفظ'],
 ['كيف أضيف تقويمًا مخصصًا؟','feed','اختر إضافة تقويم|أدخل الاسم ورابط ICS أو اختر ملفًا|اضغط استيراد ثم تحكم بظهوره'],
 ['كيف أغير الألوان؟','appearance','افتح الإعدادات ثم المظهر|اختر السمة وألوان الحالات|اضغط حفظ'],
 ['كيف أستخدم التقويم المناخي؟','climate','اسحب بطاقة الموسم للتنقل بين المواسم|اضغط اليوم للرجوع للتاريخ الحالي|اختر كل المواسم لعرض بطاقاتها',()=>displaySpace('climate')],
 ['كيف أحفظ نسخة احتياطية؟','backup','افتح البيانات والخصوصية|اختر تصدير نسخة كاملة|احتفظ بالملف للاستعادة على جهاز آخر'],
 ['كيف أثبّت التطبيق على الجوال؟','install','على الآيفون افتح الرابط في سفاري ثم مشاركة|اختر إضافة إلى الشاشة الرئيسية|على أندرويد اختر تثبيت التطبيق من قائمة المتصفح']];
const search=node('input');search.type='search';search.placeholder='ابحث عن الراتب، المناوبات، الألوان…';search.setAttribute('aria-label','ابحث في دليل جدولي');const articles=node('div');ask.append(node('h1','اسألني'),search,articles);
function drawTopics(){articles.replaceChildren();for(const [q,id,steps,go] of topics){if(!(q+steps).includes(search.value.trim()))continue;const list=node('ol');for(const step of steps.split('|'))list.append(node('li',step));articles.append(panel(q,[list,btn('الانتقال إلى القسم',go||(()=>commands[id]()))]))}if(!articles.children.length)articles.append(node('p','لم نجد موضوعًا مطابقًا.'))}search.oninput=drawTopics;drawTopics();
Object.assign(commands,{income:()=>financeAction('incomeSetup'),claim:()=>financeAction('claimSetup'),pay:()=>financeAction('paymentSetup'),limits:()=>financeAction('thresholdSetup')});
const keys=[stateKey,'jd-iphone-view-20','jd-letters','jd-cycle','jd-towns','jd-studio-next-vault','jd-atlas','jd-suite','jd-type','jd-fin-layout','jd-studio-next','jd-flow-next','jadwali-v3-appearance','jd-moments-v33','jadwali-public-calendar-v1','jadwali-public-finance-v1','jadwali-money-v2','jadwali-glass-appearance-v1','jadwali-sa-public-events-v1','jadwali-day-colors-v1','jadwali-sa-public-enabled-v1',JDHolidayFeed.storageKey];
commands.backup=()=>{const payload={app:'جدولي',version:1,values:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))};const a=node('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}));a.download='Jadwali-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
const restore=node('input');restore.type='file';restore.accept='.json';restore.hidden=true;document.body.append(restore);
restore.onchange=async()=>{try{restoreBackup(JSON.parse(await restore.files[0].text()))}catch(e){toast(e.message)}finally{restore.value=""}};function restoreBackup(x){if(x.app!=='جدولي'||x.version!==1||!x.values||!Object.hasOwn(x.values,stateKey))throw Error('اختر نسخة احتياطية كاملة من جدولي.');const old={};for(const k of keys){old[k]=localStorage.getItem(k);const v=x.values[k];if(v!=null&&typeof v!=='string')throw Error('تنسيق غير صالح');if(v&&k===stateKey&&!Array.isArray(JSON.parse(v).events))throw Error('تقويم غير صالح');if(v&&k==='jadwali-money-v2')window.JDMoney.validate(JSON.parse(v));if(v&&k==='jadwali-public-finance-v1')window.JDMoney.migrate(JSON.parse(v))}if(!confirm('استبدال بيانات هذا الجهاز بالنسخة المختارة؟'))return;try{for(const k of keys){if(!Object.hasOwn(x.values,k))continue;const v=x.values[k];if(v!=null)localStorage.setItem(k,v);else localStorage.removeItem(k)}}catch(e){for(const k of keys)if(old[k]!=null)localStorage.setItem(k,old[k]);else localStorage.removeItem(k);throw e}location.reload()};
const toggleList=(k,id,show)=>{const a=new Set(prefs()[k]||[]);if(show)a.delete(id);else a.add(id);setPref(k,[...a])};
const counts={salary:'الراتب',income:'الدعم والإيرادات',loan:'الأقساط',work:'العمل',rest:'الراحة',leave:'الإجازات',public:'المناسبات العامة',event:'المواعيد الشخصية',season:'الموسم القادم',custom:'مواعيد محفوظة'};
function counterRows(all=false,expand=false){const result=[],now=Date.now();function add(type,label,key,time='00:00',id='',repeat='none'){const when=new Date(key+'T'+(time||'00:00')).getTime();if(when>now||all&&key===today)result.push({type,label,when,key,id,repeat})}
 const seas=seasonFor(today);add('season',seas.next,seas.nextStart);for(const e of state.events){if((state.hiddenFeeds||[]).includes(e.feedId))continue;let k=nextOccurrence(e);const push=()=>add(e.type==='leave'?'leave':'event',e.title,k,e.time,e.id,e.repeat);
 if(k===today&&new Date(k+'T'+(e.time||'00:00')).getTime()<=now&&e.repeat&&e.repeat!=='none'){if(all)push();k=nextOccurrence(e,moveDays(k,1))}if(k)push();
 if(expand&&k&&e.repeat&&e.repeat!=='none'){
 const until=monthStart(today,12);
 while(k<until){const next=nextOccurrence(e,moveDays(k,1));if(!next||next<=k||next>=until)break;k=next;push()}
 }}
 for(let i=0;i<(expand?12:3);i++){for(const e of publicEvents(monthStart(today,i),publicSettings()))add('public',e.title,e.start,'00:00',e.id);try{for(const e of $('fin').contentWindow.fetched(monthStart(today,i).slice(0,7)))if(['راتب','إيراد','قسط بنكي','فاتورة'].includes(e.kind))add(e.kind==='راتب'?'salary':e.kind==='إيراد'?'income':'loan',e.title,e.date,'00:00',e.id)}catch{}}
 if(state.shift){for(const target of ['work','rest']){for(let i=0;i<=366;i++){const k=moveDays(today,i),a=workAssignment(k);if((target==='work'?isDuty(a):a.kind==='rest')&&new Date(k+'T'+(a.from||'00:00')).getTime()>now){add(target,counts[target],k,a.from);break}}}}
 for(const c of prefs().counters||[])add('custom',c.title,c.date,c.time,c.id);
 const seen=new Set(),order=prefs().countOrder||Object.keys(counts);return result.sort((a,b)=>a.when-b.when).filter(r=>{if((prefs().hiddenCounters||[]).includes(r.type)||!all&&seen.has(r.type)&&r.type!=='custom')return false;seen.add(r.type);return true}).sort((a,b)=>order.indexOf(a.type)-order.indexOf(b.type))};
const countList=node('div','','detail-grid'),counterForm=node('form','','settings-actions');counterForm.innerHTML='<label>اسم العداد<input name="title" required maxlength="80"></label><label>التاريخ<input type="date" name="date" required></label><label>الوقت<input type="time" name="time" value="00:00" required></label><button>إضافة عداد</button>';counterForm.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(counterForm));if(new Date(v.date+'T'+v.time)<=new Date())return toast('اختر موعدًا مستقبليًا.');if(setPref('counters',[...(prefs().counters||[]),{...v,id:crypto.randomUUID()}]))counterForm.reset()};
const countPanel=panel('العد التنازلي',[countList,counterForm]);countPanel.id='countPanel';countPanel.open=false;$('eventsSpace').append(countPanel);
function drawCounters(){const rows=counterRows();countList.replaceChildren(...rows.map(r=>{const t=Math.floor((r.when-Date.now())/60000),tile=section(r.label,[num.format(Math.floor(t/1440))+' يوم · '+num.format(Math.floor(t/60)%24)+' س · '+num.format(t%60)+' د',r.key]);if(r.type==='custom')tile.append(btn('إزالة',()=>{if(confirm('إزالة هذا العداد؟'))setPref('counters',(prefs().counters||[]).filter(c=>!(c.title===r.label&&c.date===r.key&&new Date(c.date+'T'+c.time).getTime()===r.when)))}));return tile}));}

countPanel.addEventListener('toggle',()=>{if(countPanel.open)drawCounters()});
function refreshCountdown(){if(primarySpace==='events'&&countPanel.open&&!document.hidden)drawCounters()}
document.addEventListener('jadwali-render',refreshCountdown);
setInterval(refreshCountdown,60000);
function tabOrder(){const keys=Object.keys(tabs),order=(prefs().tabOrder||keys).filter(k=>keys.includes(k));if(!order.includes('events'))order.splice(order.indexOf('calendar')+1,0,'events');if(!order.includes('weather'))order.splice(order.indexOf('climate')+1,0,'weather');return [...new Set([...order,...keys])]}
function refreshNav(){for(const k of tabOrder()){const b=nav.querySelector('[data-space="'+k+'"]');if(b)nav.append(b)}nav.querySelector('[data-space="climate"]').hidden=prefs().climateVisible===false;document.documentElement.style.setProperty('--day-number',(prefs().digits||20)+'px');document.documentElement.style.fontSize=(prefs().font||16)+'px';}
function reorder(pref,map){
 const area=node('div','','order-list');
 function redraw(){
   area.replaceChildren();
   const order=pref==='tabOrder'?tabOrder():prefs()[pref]||Object.keys(map);
   order.forEach((key,i)=>{
     const row=node('div','','order-item');
     row.append(node('span',map[key]));
     for(const [label,step] of [['تقديم',-1],['تأخير',1]]){
       const j=i+step;
       const b=btn(label,()=>{
         const v=[...order];
         [v[i],v[j]]=[v[j],v[i]];
         setPref(pref,v);
         redraw();
         const target=area.children[j];
         (target.querySelector('button[data-step="'+step+'"]:enabled')||target.querySelector('button:enabled'))?.focus({preventScroll:true});
       });
       b.dataset.step=step;
       b.setAttribute('aria-label',label+' '+map[key]);
       b.disabled=j<0||j>=order.length;
       row.append(b);
     }
     area.append(row);
   });
 }
 redraw();return area
}
function scheduleManager(){const box=$('schedules');box.replaceChildren();box.append(node('p',state.shift?'الجدول النشط · '+(state.shift.name||'جدول العمل'):'لا يوجد جدول نشط.','muted'));for(const q of additionalSchedules()){const row=node('div','','season-row');row.append(node('span',q.shift.name||'جدول عمل'),btn('تفعيل',()=>{const others=additionalSchedules().filter(o=>o.id!==q.id);if(state.shift)others.push({id:crypto.randomUUID(),shift:state.shift,overrides:state.workOverrides,visible:true});save({...state,shift:q.shift,workOverrides:q.overrides||{},otherSchedules:others})}),btn(q.visible===false?'إظهار':'إخفاء',()=>save({...state,otherSchedules:additionalSchedules().map(o=>o.id===q.id?{...o,visible:o.visible===false}:o)})));box.append(row)}
 box.append(btn('إضافة جدول عمل',openNewSchedule))};
function openNewSchedule(){
 const prior=state;
 try {state={...prior,shift:null};$('configure').click()}
 finally {state=prior}
 shiftForm.dataset.newSchedule='true';
}
const managerHolder=node('div');managerHolder.id='schedules';$('workSpace').prepend(panel('جداول العمل',[managerHolder]));
const shiftOpen=$('configure').onclick;$('configure').onclick=()=>{delete shiftForm.dataset.newSchedule;shiftOpen();shiftField('end').value=state.shift?.end||'';shiftField('workColor').value=state.shift?.workColor||state.appearance?.work||tones.work[1];shiftField('restColor').value=state.shift?.restColor||state.appearance?.rest||tones.rest[1];$('shiftPreview').textContent=''};
const publicMeta=node('p','','muted');function syncMeta(){const snap=JDHolidayFeed.read();publicMeta.textContent=JDHolidayFeed.sourceLabel+' · '+(snap.updatedAt?'آخر تحديث '+new Date(snap.updatedAt).toLocaleString('ar-SA'):'لم يُحدّث المصدر على هذا الجهاز بعد.')}
const syncPublic=btn('تحديث المناسبات السعودية',async()=>{syncPublic.disabled=true;try{const status=await JDHolidayFeed.refresh();syncMeta();render();toast(status.ok?'تحدّث تقويم المناسبات.':status.error)}finally{syncPublic.disabled=false}});
function settings(){const box=$('settingGroups'),actions=items=>{const d=node('div','','settings-actions');for(const [k,t] of items)d.append(actionButton(k,t));return d};box.replaceChildren(
 panel('المظهر والتخصيص',[actions([['appearance','السمات وألوان الأيام']]),ctl('حجم الخط','number',prefs().font||16,v=>setPref('font',Math.min(22,Math.max(13,+v)))),ctl('حجم أرقام التقويم','number',prefs().digits||20,v=>setPref('digits',Math.min(32,Math.max(15,+v)))),ctl('لون المناسبات','color',prefs().eventColor||'#c7b8df',v=>setPref('eventColor',v)),btn('استعادة الألوان الافتراضية',()=>{if(confirm('استعادة ألوان الأيام الافتراضية؟')){const a={...state.appearance};for(const k of Object.keys(tones))delete a[k];const shift=state.shift?{...state.shift,workColor:'',restColor:''}:null;save({...state,shift,appearance:a,preferences:{...prefs(),eventColor:'#c7b8df'}})}}),panel('ترتيب التبويبات',[reorder('tabOrder',tabs)]),panel('أقسام بطاقة اليوم',Object.entries({work:'العمل والإجازات',events:'اليوم',finance:'المالية',climate:'المناخ',next:'أقرب موعد'}).map(([k,t])=>ctl(t,'checkbox',!(prefs().hideTiles||[]).includes(k),v=>toggleList('hideTiles',k,v))))]),
 panel('العمل والمناوبات',[actions([['work','إعداد جدول أو مناوَبة'],['override','إضافة حالة يوم'],['leave','إضافة إجازة']]),btn('إدارة جداول العمل',()=>{displaySpace('work');managerHolder.parentElement.open=true})]),
 panel('الراتب والبدلات',[actions([['salary','إعداد الراتب والعلاوة'],['allowance','إضافة بدل أو مكافأة'],['deduction','إضافة حسم'],['income','إضافة دعم أو إيراد'],['claim','إضافة مستحق مالي'],['financeEdit','إدارة البيانات المالية']])]),
 panel('التمويل والالتزامات',[actions([['loan','إضافة تمويل أو التزام'],['pay','تسجيل سداد'],['limits','حدود مؤشر الالتزامات']]),btn('إدارة التمويلات ومراحلها',()=>displaySpace('finance'))]),
 panel('التقويم والمناسبات',[actions([['event','إضافة مناسبة أو موعد'],['feed','إدارة التقاويم'],['official','اختيار العطلات والمناسبات']]),ctl('بداية الأسبوع','',prefs().weekStart||0,v=>setPref('weekStart',+v),weekLabels.map((v,i)=>[i,v])),syncPublic,publicMeta,linkTo('مصدر بيانات المناسبات',JDHolidayFeed.sourceUrl)]),
 panel('التقويم المناخي',[ctl('إظهار التبويب','checkbox',prefs().climateVisible!==false,v=>setPref('climateVisible',v)),ctl('عرض المناخ في بطاقة اليوم','checkbox',prefs().climateDay!==false,v=>setPref('climateDay',v)),ctl('عرض رقم اليوم','checkbox',prefs().seasonNumber!==false,v=>setPref('seasonNumber',v)),ctl('عرض الموسم القادم في البطاقة','checkbox',prefs().showNext!==false,v=>setPref('showNext',v)),...JDClimate.sources.map(q=>linkTo(q.title,q.url))]),
 panel('التنبيهات',[actions([['sound','تفعيل وتجربة صوت التنبيه']]),ctl('وقت التنبيه في يوم الاستحقاق','time',prefs().dailyTime||'08:00',v=>setPref('dailyTime',v)),ctl('نغمة التنبيه','',prefs().tone||'classic',v=>setPref('tone',v),[['classic','رنين ثلاثي'],['soft','رنين هادئ'],['single','نغمة مفردة']]),panel('أنواع التنبيهات',Object.entries(counts).map(([k,t])=>ctl(t,'checkbox',(prefs().alertTypes||[]).includes(k),v=>{const x=new Set(prefs().alertTypes||[]);if(v)x.add(k);else x.delete(k);setPref('alertTypes',[...x])}))),...Object.entries(counts).map(([k,t])=>ctl('عرض '+t,'checkbox',!(prefs().hiddenCounters||[]).includes(k),v=>toggleList('hiddenCounters',k,v))),node('p','تعمل التنبيهات الصوتية أثناء فتح التطبيق وبعد السماح بتشغيل الصوت.','muted')]),
 panel('البيانات والخصوصية',[actions([['backup','تصدير نسخة كاملة'],['financeExport','تصدير المالية'],['financeImport','استيراد المالية'],['financeClear','مسح بيانات المالية'],['reset','مسح بيانات التقويم']]),btn('استعادة نسخة كاملة',()=>restore.click()),btn('إعادة ضبط التطبيق',()=>{if(confirm('مسح بيانات جدولي وإعداداته من هذا الجهاز؟')){for(const k of [...keys,'jd-last-copy','jd-local-auto','jd-screen-lock','jd-hide-money'])localStorage.removeItem(k);location.reload()}}),node('p','يحفظ جدولي ما تدخله في متصفحك على هذا الجهاز. تُطلب بيانات المناسبات عبر الإنترنت عند التحديث.')]),
 panel('معلومات التطبيق',[node('p','جدولي · 3.0.21'),actions([['install','تثبيت التطبيق']]),btn('دليل الاستخدام',()=>displaySpace('ask')),btn('مشاركة رابط جدولي',async()=>{try{if(navigator.share)await navigator.share({title:'جدولي',url:location.origin});else{await navigator.clipboard.writeText(location.origin);toast('نُسخ رابط التطبيق.')}}catch{}})]));syncMeta()}
const showOld=showFeeds;showFeeds=()=>{showOld();for(const [i,f] of (state.feeds||[]).entries())$('feedList').children[i]?.append(btn((state.hiddenFeeds||[]).includes(f.id)?'إظهار':'إخفاء',()=>{const a=new Set(state.hiddenFeeds||[]);if(a.has(f.id))a.delete(f.id);else a.add(f.id);save({...state,hiddenFeeds:[...a]});showFeeds()}))};
document.addEventListener('jadwali-render',()=>{refreshNav();scheduleManager();document.documentElement.style.setProperty('--event-tint',prefs().eventColor||'#c7b8df');if(primarySpace==='calendar'){$('monthJump').value=month.slice(0,7)}});
$('monthJump').onchange=e=>{if(e.target.value)selectDay(e.target.value+'-01')};$('fin').addEventListener('load',()=>render());
field('title').setAttribute('list','leaveNames');$('leaveEndDate').onchange=e=>{const v=e.target.value;if(v>=field('start').value){field('leaveDays').value=dayDiff(field('start').value,v)+1;adjustFields()}};const adjustOld=adjustFields;adjustFields=()=>{adjustOld();$('leaveEndChoice').hidden=field('type').value!=='leave';$('leaveEndDate').value=field('type').value==='leave'?calculateLeaveEnd(field('start').value,field('leaveDays').value)||'':''};field('type').onchange=field('start').onchange=field('start').oninput=field('leaveDays').oninput=adjustFields;
function categoryAlert(){const p=prefs(),enabled=p.alertTypes||[];if(!enabled.length||audioContext?.state!=='running')return;const now=new Date(),day=todayKey(),clock=localClock(now),target=p.dailyTime||'08:00';if(clock<target||Math.abs(now-new Date(day+'T'+target))>5*60000)return;const a=workAssignment(day),list=[];if(isDuty(a))list.push('work');if(a.kind==='rest')list.push('rest');if(a.kind==='leave')list.push('leave');if(officialOn(day).length)list.push('public');if(eventsOn(day).some(e=>e.type!=='leave'))list.push('event');if(seasonFor(day).day===1)list.push('season');if((p.counters||[]).some(c=>c.date===day))list.push('custom');for(const e of accountEvents(day)){const t={'راتب':'salary','إيراد':'income','قسط بنكي':'loan','فاتورة':'loan'}[e.kind];if(t)list.push(t)}const hit=[...new Set(list)].filter(t=>enabled.includes(t));if(!hit.length||p.alertedOn===day)return;if(setPref('alertedOn',day)){chime();toast('تنبيه اليوم · '+hit.map(k=>counts[k]).join('، '))}}
setInterval(categoryAlert,30000);
resizeFin=()=>{};settings();render();
