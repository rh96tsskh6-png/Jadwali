'use strict';
(()=>{
 const fmt=k=>gregorian.format(date(k)),days=['الاحد','الاثنين','الثلاثاء','الاربعاء','الخميس','الجمعه','السبت'];
 const group=(...items)=>{const p=node('div','','jd-row');p.append(...items);return p};
 const control=(label,type,value,opts)=>ctl(label,type,value,()=>{},opts);
 const read=l=>l.lastElementChild.value;
 const valid=(n,max)=>Number.isInteger(n)&&n>0&&n<=max;
 const deal=(msg,fn)=>btn(msg,fn);
 function wizard(mode='shift',w=2,r=2,start=today){
  const d=node('dialog','','jd-dialog'),body=node('div','','jd-stack');
  const name=control('اسم الجدول','text',''),cycle=control('كيف يتكرر الدوام؟','',mode,[['shift','أيام عمل ثم راحة'],['fixed','الأحد إلى الخميس'],['fortnight','أسبوعان رسميان ثم أسبوعان راحة']]);
  const from=control('بداية الدوام','time',''),to=control('نهاية الدوام','time',''),begin=control('أول يوم عمل','date',start);
  const on=control('أيام العمل','number',w),off=control('أيام الراحة','number',r),pair=group(on,off);
  cycle.lastChild.onchange=()=>pair.hidden=read(cycle)!=='shift';cycle.lastChild.onchange();
  const step1=()=>body.replaceChildren(node('h2','١ من ٣ · ما نظام عملك؟'),name,cycle,pair,deal('التالي',()=>{
    if(read(cycle)==='shift'&&(!valid(+read(on),365)||!valid(+read(off),365)))return toast('أدخل من يوم إلى ٣٦٥ يومًا لكل فترة.');
    step2()
  }));
  const step2=()=>body.replaceChildren(node('h2','٢ من ٣ · متى تبدأ؟'),begin,group(from,to),node('small','الأوقات اختيارية. إذا كانت النهاية أبكر، ينتهي الدوام في اليوم التالي.'),group(deal('السابق',step1),deal('معاينة',preview)));
  function preview(){
    if(!read(begin)||!!read(from)!==!!read(to))return toast('حدّد تاريخ البداية وأكمل الوقتين أو اتركهما فارغين.');
    const s={mode:read(cycle),name:read(name).trim().slice(0,60)||'جدول العمل',start:read(begin),work:+read(on),rest:+read(off),first:'work',days:[0,1,2,3,4],from:read(from),to:read(to),shiftName:''};
    const grid=node('div','','jd-pattern');
    for(let i=0;i<(s.mode==='fortnight'?28:14);i++){
      const k=moveDays(s.start,i),a=standardAssignment(k,s),cell=node('span',num.format(date(k).getUTCDate())+' '+(a.kind==='rest'?'راحة':'عمل'),a.kind);grid.append(cell)
    }
    body.replaceChildren(node('h2','٣ من ٣ · '+s.name),node('p',fmt(s.start)+' · '+workHours(s)),grid,node('small',state.shift?'سيبقى جدولك السابق في قائمة الجداول، وستبقى إجازاتك مسجلة.':'تتكرر الدورة تلقائيًا من تاريخ البداية.'),group(deal('السابق',step2),deal('حفظ وتفعيل',()=>{
      const others=[...state.otherSchedules||[]];
      if(state.shift)others.push({id:crypto.randomUUID(),shift:state.shift,overrides:state.workOverrides,visible:false});
      if(save({...state,shift:s,workOverrides:{},otherSchedules:others})){d.close();displaySpace('work');toast('تم تفعيل الجدول.')}
    })))
  }
  d.append(deal('إغلاق',()=>d.close()),body);document.body.append(d);d.onclose=()=>d.remove();step1();d.showModal()
 }
 const first=control('اليوم الأول','date',today),second=control('اليوم الثاني','date',moveDays(today,1)),swapOut=node('div');
 function swap(){
  const a=read(first),b=read(second);swapOut.replaceChildren();
  if(!a||!b||a===b)return swapOut.textContent='اختر تاريخين مختلفين.';
  const x=workAssignment(a),y=workAssignment(b);
  if(![x,y].every(t=>['work','rest'].includes(t.kind)))return swapOut.textContent='اختر يومين ضمن الجدول دون إجازة أو حالة خاصة.';
  const old=state;
  swapOut.append(node('p',fmt(a)+' ← '+assignmentTitle(y)+' '+workHours(y)),node('p',fmt(b)+' ← '+assignmentTitle(x)+' '+workHours(x)),deal('تأكيد التبديل',()=>{
    if(old!==state||read(first)!==a||read(second)!==b)return swap();
    if(save({...state,workOverrides:{...state.workOverrides,[a]:y,[b]:x}}))swapOut.textContent='تم التبديل مع استمرار الدورة.'
  }))
 }
 const quota=control('رصيد السنة بالأيام','number',prefs().quota??''),balance=node('p'),duration=control('مدة الإجازة بالأيام','number',1),ideas=node('div');
 function used(){
   const year=today.slice(0,4);let n=0;
   for(let k=year+'-01-01';k.startsWith(year);k=moveDays(k,1))if(eventsOn(k).some(e=>e.type==='leave'))n++;
   if($('vacLeft'))$('vacLeft').textContent=prefs().quota==null?'تحديد الرصيد':num.format(prefs().quota-n)+' يومًا';
   balance.textContent='الإجازات المسجلة في '+year+' · '+num.format(n)+' يومًا'+(prefs().quota!=null?' · الرصيد بعد الحجز '+num.format(prefs().quota-n):'')+' · تُحسب الأيام التقويمية مرة واحدة لجميع الإجازات الظاهرة.'
 }
 function suggest(out,near=false){
   out.replaceChildren();
   if(!state.shift)return out.append(node('p','أضف جدول عمل لحساب فترات الراحة.'),deal('إعداد جدول',()=>wizard()));
   const len=near?1:+read(duration);
   if(!valid(len,60))return out.textContent='اختر مدة من ١ إلى ٦٠ يومًا.';
   const candidates=[],cache=new Map(),kind=k=>{if(!cache.has(k))cache.set(k,workAssignment(k).kind);return cache.get(k)};
   for(let i=1;i<=180;i++){
     const k=moveDays(today,i),end=moveDays(k,len-1);
     if(kind(k)!=='work'||kind(end)!=='work'||Array.from({length:len},(_,j)=>kind(moveDays(k,j))).some(x=>!['work','rest'].includes(x)))continue;
     let a=0,b=0;
     while(a<366&&moveDays(k,-a-1)>=today&&kind(moveDays(k,-a-1))==='rest')a++;
     while(b<366&&kind(moveDays(end,b+1))==='rest')b++;
     if(!near||a+b>=2)candidates.push({k,end,a,b,total:a+b+len})
   }
   if(!near)candidates.sort((x,y)=>y.total-x.total);
   if(!candidates.length)return out.textContent='لم أجد فترة مناسبة في الـ ١٨٠ يومًا القادمة. جرّب مدة أخرى.';
   for(const {k,a,b,total} of candidates.slice(0,near?1:3)){
     out.append(section(fmt(k),['إجازة '+num.format(len)+' · راحة قبلها '+num.format(a)+' وبعدها '+num.format(b)+' · المجموع '+num.format(total)+' أيام متصلة',deal('مراجعة الإجازة',()=>{openEvent(null,'leave');field('start').value=k;field('leaveDays').value=len;adjustFields()})]))
   }
 }
 const chosen=control('شهر التصدير','month',today.slice(0,7));chosen.lastChild.id='wmExport';
 function download(blob,name){const a=node('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
 function exportMonth(){
   const m=read(chosen);if(!m||!state.shift)return toast('حدّد الشهر وأضف جدول عمل أولًا.');
   const c=node('canvas');c.width=1000;c.height=2150;const ctx=c.getContext('2d');ctx.direction='rtl';ctx.textAlign='right';ctx.fillStyle='#0c1014';ctx.fillRect(0,0,1000,2150);
   ctx.fillStyle='#f6d393';ctx.font='bold 44px sans-serif';ctx.fillText('جدولي  /  '+(state.shift.name||'العمل')+'  ·  '+m,945,90,890);
   ctx.font='28px sans-serif';let y=170;
   for(let k=m+'-01';k.startsWith(m);k=moveDays(k,1),y+=62){
     const t=workAssignment(k);ctx.fillStyle=y%124===46?'#20252b':'#161c21';ctx.fillRect(35,y-40,930,58);ctx.fillStyle='#e1e6ed';ctx.fillText(fmt(k),940,y,402);
     ctx.fillStyle=t.kind==='rest'?'#90e6bc':t.kind==='leave'?'#c4c9d3':'#f7d088';ctx.fillText(assignmentTitle(t)||'—',510,y,170);ctx.fillText(workHours(t),310,y,260)
   }
   c.toBlob(blob=>blob?download(blob,'Jadwali-'+m+'.png'):toast('تعذر إنشاء الصورة.'))
 }
 const toolbox=node('div','','jd-stack jd-tools');
 toolbox.append(deal('إعداد جدول خطوة بخطوة',()=>wizard()),panel('تبديل يومين',[group(first,second),deal('معاينة التبديل',swap),swapOut]),panel('رصيد الإجازات واقتراح التواريخ',[group(quota,deal('تحديث الرصيد',()=>{if(read(quota)===''||!valid(+read(quota)+1,367))return toast('أدخل رقمًا من ٠ إلى ٣٦٦.');setPref('quota',+read(quota));used()})),balance,group(duration,deal('أفضل التواريخ',()=>suggest(ideas))),ideas]),panel('تصدير جدول العمل صورة',[chosen,deal('تنزيل التقويم الشهري',()=>window.JDMonth.exportGrid(read(chosen))),deal('تنزيل قائمة الأيام',exportMonth)]));
 $('workSpace').prepend(toolbox);
 document.addEventListener('jadwali-render',()=>{if(primarySpace==='work'){used();ideas.replaceChildren();swapOut.replaceChildren()}});
 const input=node('input'),reply=node('div'),guide=node('div','','panel jd-stack');input.placeholder='اكتب سؤالك أو طلبك';input.setAttribute('aria-label','اسأل جدولي');reply.setAttribute('aria-live','polite');
 const examples=['أضف لي يومين عمل ويومين راحة من الأحد','كم يتبقى من راتبي بعد انتهاء التمويل؟','متى أقرب إجازة طويلة؟','أضف موعدًا الخميس الساعة الثامنة'];
 const normalize=t=>t.replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[٠-٩]/g,n=>'٠١٢٣٤٥٦٧٨٩'.indexOf(n));
 function answer(){
   const q=normalize(input.value.trim()),weekday=days.findIndex(d=>q.includes(d)),k=weekday<0?(q.includes('غد')||q.includes('بكر')?moveDays(today,1):today):moveDays(today,(weekday-date(today).getUTCDay()+7)%7||7);
   reply.replaceChildren();
   if(/ميزاني|ادخار|مصاريف|مصروف|صافي|محفظ|التزاماتي/.test(q)){
    if(localStorage.getItem('jd-hide-money')==='yes')return reply.textContent='أظهر المبالغ من راتبي أولًا.';
    const f=$('fin').contentWindow,d=f.getData?.();if(!d||!f.JDPlan)return reply.textContent='انتظر تحميل راتبي ثم أعد المحاولة.';
    const m=k.slice(0,7),prev=JDMoney.plus(m,-1),s=JDMoney.month(d,m),p=JDMoney.month(d,prev),v=f.JDPlan.project(d,m,[]);
    const sum=(m,kind)=>(d.budget?.[m]||[]).reduce((t,a)=>t+(a.kind===kind?a.amount:0),0);
    const money=n=>num.format(Math.round(n*100)/100)+' ر.س';
    const lines=['صافي الراتب '+money(s.net)+' · التغيّر '+money(s.net-p.net),'تغيّر الإجمالي '+money(s.gross-p.gross)+' · تغيّر الحسميات '+money(s.gross-s.net-p.gross+p.net),'التزامات بعد الصافي '+money(s.additional),'المصروف '+money(sum(m,'مصروف'))+' · الفرق عن الشهر السابق '+money(sum(m,'مصروف')-sum(prev,'مصروف')),'الادخار '+money(sum(m,'ادخار'))+' · المتاح '+money(v.left)];
    if(sum(m,'ميزانية'))lines.push((v.limit<0?'تجاوزت السقف بمقدار ':'المتبقي ضمن السقف ')+money(Math.abs(v.limit)));
    for(const g of d.goals||[])lines.push(g.label+' · المتبقي '+money(f.JDPlan.vault(d,g,m).left));
    reply.append(section('ملخص '+m,lines),deal('عرض المحافظ',()=>displaySpace('finance')));return
   }
   if(/الشروق|الغروب|القمر|منزله|الزراع/.test(q)){
    const season=seasonFor(k),at=new Date(k+'T12:00:00+03:00'),times=SunCalc.getTimes(at,24.71,46.68),fmtTime=t=>t.toLocaleTimeString('ar-SA',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Riyadh'});
    return reply.append(section(season.name,[season.mansion.name,season.agriculture,'الرياض · الشروق '+fmtTime(times.sunrise)+' · الغروب '+fmtTime(times.sunset),'إضاءة القمر '+Math.round(SunCalc.getMoonIllumination(at).fraction*100)+'٪']),deal('الأطلس',()=>displaySpace('climate')))
   }
   if(/مناسباتي|مواعيدي|عداداتي/.test(q)){
    const events=counterRows(true).filter(r=>r.when>Date.now()).sort((a,b)=>a.when-b.when).slice(0,6);
    if(!events.length)reply.textContent='لا توجد مناسبات قادمة';for(const r of events)reply.append(deal(r.label+' · '+fmt(r.key),()=>{displaySpace('calendar');selectDay(r.key,true)}));return
   }
   if(/مناوباتي|ساعات عملي|ايام عملي/.test(q)){
    const r=JDShiftLab.stats(monthStart(k),monthStart(k,1),workAssignment);return reply.textContent=r.work+' أيام عمل · '+r.rest+' راحة · '+r.leave+' إجازة · '+num.format(r.minutes/60)+' ساعة محددة'
   }
   if(/حرار|طقس/.test(q))return reply.append(node('p',$('weatherSpace').querySelector('.wx-hero')?.textContent||'حدّث حالة مدينتك أولًا'),deal('الطقس',()=>displaySpace('weather')));
   if(/موسم|مناخ/.test(q))return reply.textContent=fmt(k)+' · '+seasonFor(k).name+' · المتبقي '+seasonFor(k).remaining+' يوم';
   if(/راتب/.test(q)&&!/تمويل|قسط/.test(q)){
    if(localStorage.getItem('jd-hide-money')==='yes')return reply.textContent='أظهر المبالغ من راتبي أولًا.';
    const r=counterRows(true).find(r=>r.type==='salary'),d=$('fin').contentWindow.getData?.();
    if(!d?.salaries?.length)return reply.textContent='أضف بيانات راتبك أولًا';
    const m=k.slice(0,7),balance=JDMoney.month(d,m).remainingIncome-(d.budget?.[m]||[]).reduce((a,x)=>a+(x.kind==='ميزانية'?0:x.amount),0);
    return reply.textContent=(r?'الصرف القادم '+fmt(r.key)+' · '+countdown(r.key)+' · ':'')+'المتاح هذا الشهر بعد التوزيع '+num.format(balance)+' ر.س';
   }
   if(q.includes('تمويل')||q.includes('راتب')){
      if(localStorage.getItem('jd-hide-money')==='yes')return reply.textContent='أظهر المبالغ من راتبي أولًا.';
      const f=$('fin').contentWindow,d=f.getData?.();
      if(!d?.salaries?.length)return reply.append(node('p','أضف بيانات الراتب لحساب المتبقي.'),deal('راتبي',()=>displaySpace('finance')));
      const ends=d.loans.map(l=>[l,f.loanEnd(l)]).filter(([l,m])=>m>=today.slice(0,7)&&!l.prepaid);
      if(!ends.length)return reply.textContent='لا يوجد تمويل له تاريخ انتهاء قادم. حدّد مدة التمويل في راتبي.';
      for(const [loan,end] of ends){
       const m=JDMoney.plus(end,1),s=JDMoney.month(d,m);
       reply.append(node('p',(loan.name||'التمويل')+' · '+m+' · المتبقي المتوقع من الراتب '+num.format(s.remainingSalary)+' ر.س بعد الالتزامات المجدولة.'))
      }
   }else if(q.includes('اجاز'))suggest(reply,true);
   else if(q.includes('موعد')||q.includes('مناسبه')){
     const hours=['','الاولي','الثانيه','الثالثه','الرابعه','الخامسه','السادسه','السابعه','الثامنه','التاسعه','العاشره','الحاديه عشره','الثانيه عشره'];
     const match=q.match(/(?:الساعه\s*|عند\s*)(\d{1,2})(?::(\d{2}))?/);
     let h=match?+match[1]:hours.findLastIndex(v=>v&&q.replace(/ى/g,'ي').includes(v)),minute=match?+(match[2]||0):0;
     if(h>=1&&h<=12&&q.includes('مساء'))h=h%12+12;
     if(h===12&&q.includes('صباح'))h=0;
     const time=h>=0&&h<=23&&minute<60?[h,minute].map(x=>String(x).padStart(2,'0')).join(':'):'';
     reply.append(node('p','موعد · '+fmt(k)+' '+time+' · راجع الاسم والوقت قبل الحفظ.'),deal('مراجعة الموعد',()=>{openEvent();field('title').value='موعد';field('start').value=k;field('time').value=time;adjustFields()}))
   }else if(/عمل|دوام|مناوب/.test(q)){
     const nums=q.replace(/اسبوعين/g,'14').replace(/اسبوع/g,'7').replace(/يومين/g,'2').replace(/اربعه/g,'4').replace(/(?<![0-9] )يوم(?!ا)/g,'1').match(/\d+/g)||[];
     const fixed=q.includes('رسمي'),w=+nums[0]||2,r=+nums[1]||w;
     reply.append(node('p',fmt(k)+' · '+(fixed?'دوام رسمي':num.format(w)+' عمل و'+num.format(r)+' راحة')),deal('مراجعة الجدول',()=>wizard(fixed?'fixed':'shift',w,r,k)))
   }else reply.textContent='اختر مثالًا من الأسئلة أو ابحث في الدليل أدناه.'
 }
 const examplesBox=panel('أمثلة للطلبات',examples.map(t=>deal(t,()=>{input.value=t;answer()})));
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();answer()}};input.oninput=()=>reply.replaceChildren();
 guide.append(node('h2','اسأل جدولي'),node('small','مساعد محلي للمناوبات والإجازات والمواعيد والتمويل. راجع أي إضافة قبل حفظها.'),group(input,deal('اسأل',answer)),reply,examplesBox);
 $('askSpace').prepend(guide);
 document.addEventListener('jadwali-render',()=>{if(primarySpace!=='ask')reply.replaceChildren()});
 window.JDDownload=download;
})();
