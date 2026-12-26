'use strict';
(()=>{
 let rule=null,manual={},creating=false;
 const modeName=mode=>Array.from(shiftField('mode').options).find(x=>x.value===mode)?.textContent||'العمل';
 function status(){
   $('tryBar').hidden=!rule;
   $('workMonth').classList.toggle('trying',!!rule);
   if(rule){
     $('trialLabel').textContent='محاكاة · '+modeName(rule.mode);
     $('workCycle').textContent='اضغط أي يوم لتبديل العمل والراحة';
     $('workHeading').textContent=rule.name||'جدول العمل';
     $('configure').textContent='تعديل المحاكاة'
   }
 }
 function reset(){rule=null;manual={};creating=false;render()}
 window.ShiftDemo={
  get active(){return !!rule},
  color(k){return rule?.[k+'Color']},
  setColor(k,c){rule[k+'Color']=c;const input=shiftField(k+'Color');if(input)input.value=c},
  start(r){
   if(!rule||JSON.stringify(r)!==JSON.stringify(rule))manual={};
   rule=r;creating=shiftForm.dataset.newSchedule==='true';
   $('shiftDialog').close();
   displaySpace('work');$('workNow').click();status()
  },
  assignment(k){return manual[k]||standardAssignment(k,rule)},
  toggle(k){
   if(k<rule.start||rule.end&&k>rule.end){toast('اليوم خارج مدة الجدول');return}
   if(manual[k])delete manual[k];
   else manual[k]=this.assignment(k).kind==='work'?{kind:'rest',label:'راحة',manual:true}:{kind:'work',label:'عمل',from:rule.from||'',to:rule.to||'',manual:true};
   render()
  },reset
 };
 window.jdWeek=i=>rule?ShiftDemo.assignment(moveDays(today,i)).kind==='work':state.shift?workAssignment(moveDays(today,i)).kind==='work':null;
 function reopen(){
   if(!rule)return;
   shiftForm.dataset.newSchedule=String(creating);
   $('shiftPreview').replaceChildren();$('workError').hidden=true;
   $('shiftDialog').showModal()
 }
 $('configure').addEventListener('click',e=>{if(rule){e.stopImmediatePropagation();reopen()}},true);
 $('trialEdit').onclick=reopen;
 $('trialCancel').onclick=reset;
 $('trialSave').onclick=()=>{
  if(!rule)return;
  const extras=[...(state.otherSchedules||[])];
  if(creating&&state.shift)extras.push({id:crypto.randomUUID(),shift:state.shift,overrides:state.workOverrides,visible:true});
  const changes=Object.fromEntries(Object.entries(manual).map(([key,{manual,...a}])=>[key,a]));
  if(save({...state,shift:rule,otherSchedules:extras,workOverrides:{...(creating?{}:state.workOverrides),...changes}})){
    reset();toast('تم حفظ الجدول على هذا الجهاز')
  }
 };
 const views={};
 for(const id of ['events','finance']){
  const host=$(id+'Space');
  const simple=node('div','','jd-compact'),frame=node('iframe');
  frame.title=id==='events'?'بطاقة اليوم':'ملخص الراتب';
  frame.src='cards.html'+(id==='finance'?'#pay':'');
  const expand=btn(id==='events'?'المناسبات والتفاصيل':'إدارة الراتب والالتزامات',()=>{
    host.classList.toggle('expanded');const full=host.classList.contains('expanded');
    expand.textContent=full?'العودة للملخص':id==='events'?'المناسبات والتفاصيل':'إدارة الراتب والالتزامات';
    if(full&&id==='finance')resizeFin();window.scrollTo(0,0)
  });
  function size(){try{const h=frame.contentDocument.querySelector('#phone').offsetHeight;if(h)frame.style.height=Math.max(id==='events'?590:440,h+8)+'px'}catch{}}
  frame.onload=()=>{size();const el=frame.contentDocument?.querySelector('#phone');if(el)new ResizeObserver(size).observe(el)};
  simple.append(frame,expand);host.prepend(simple);views[id]={frame,size}
 }
 document.addEventListener('jadwali-render',()=>{
   status();
   const p=views[primarySpace];
   if(p){if(primarySpace==='events')p.frame.contentWindow?.render?.();requestAnimationFrame(p.size)}
 });
 document.addEventListener('DOMContentLoaded',()=>{status();if(!location.search)displaySpace('work')});
})();
(()=>{
 const grid=$('wmDays'), swatches=[];
 function paint(k,c){
  const rgb=c.match(/[a-f0-9]{2}/ig).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  const ink=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.18?'#090a0b':'#ffffff';
  grid.style.setProperty('--wm-'+k,c);
  grid.style.setProperty('--'+k+'-ink',ink);
  for(const [kind,label,input] of swatches)if(k===kind){
   label.style.setProperty('background',c,'important');label.style.setProperty('color',ink,'important');
   if(input.value!==c)input.value=c;
  }
 }
 function sync(){
  for(const k of ['work','rest','leave','special'])paint(k,(ShiftDemo.active?ShiftDemo.color(k):state.shift?.[k+'Color'])||state.appearance?.[k]||tones[k]?.[1]||'#948baa');
 }
 function picker(){
  const row=node('div','','jd-colors');
  for(const k of ['work','rest','leave','special']){
   const label=node('label','لون '+({work:'العمل',rest:'الراحة',leave:'الإجازة',special:'المهام'}[k])),input=document.createElement('input');
   input.type='color';label.append(input);row.append(label);swatches.push([k,label,input]);
   input.oninput=()=>paint(k,input.value);
   input.onchange=()=>{
    const c=input.value;
    if(ShiftDemo.active){ShiftDemo.setColor(k,c);sync();return}
    if(!save(state.shift?{...state,shift:{...state.shift,[k+'Color']:c}}:{...state,appearance:{...state.appearance,[k]:c}}))sync()
   };
   input.addEventListener('cancel',sync)
  }
  return row;
 }
 const work=$('workSpace'),hero=work.querySelector('.work-hero'),month=$('workMonth');
 const panelStyle=node('div','','lookBox'),openStyle=btn('الشكل والألوان',()=>{
  panelStyle.hidden=!panelStyle.hidden;openStyle.setAttribute('aria-expanded',String(!panelStyle.hidden))
 });
 panelStyle.hidden=true;openStyle.setAttribute('aria-expanded','false');
 hero.querySelector('.wm-actions').append(openStyle);
 hero.after(panelStyle);
 const shapes=node('div','','jd-presets');
 for(const old of document.querySelectorAll('.work-shapes [data-shape]')){
  const b=btn(old.textContent.trim(),()=>{old.click();update()});
  b.dataset.form=old.dataset.shape;shapes.append(b)
 }
 function update(){for(const b of shapes.children)b.setAttribute('aria-pressed',String(b.dataset.form===document.documentElement.dataset.workShape))}
 update();
 panelStyle.append(picker(),shapes,$('silkWeeks'),$('silkLunar'));
 const bar=month.querySelector('.rangeTools');
 bar.querySelector('.jd-edit').hidden=true;
 const extras=node('details','','workMore');
 extras.append(node('summary','أدوات وملخص العمل'),bar);
 for(const el of month.querySelectorAll('.jd-summary,#wmStats,#wmNote,#wmWeeks'))extras.append(el);
 const trial=month.nextElementSibling;
 const leaveBox=node('section','','vacBox'),left=btn('تحديد الرصيد',()=>{quota.open=!quota.open});
 left.id='vacLeft';
 const quota=[...work.querySelectorAll('.jd-tools details')].find(e=>e.querySelector('summary')?.textContent.includes('رصيد'));
 const section=node('div','','vacHead'),title=node('div');
 title.append(node('strong','رصيد الإجازات'),left);
 section.append(title,btn('إضافة إجازة',()=>{openEvent(null,'leave');field('start').value=todayKey();adjustFields()}));
 leaveBox.append(section,quota);
 if(trial&&!trial.classList.contains('wm-side'))extras.append(trial);
 extras.append(work.querySelector('.wm-side'));
 work.querySelector('.wm-layout').append(leaveBox,extras);
 const initial=$('configure');
 const openBalance=quota.querySelector('summary');
 openBalance.textContent='تفاصيل الرصيد واقتراح التواريخ';
 left.onclick=()=>{quota.open=!quota.open;if(quota.open)quota.scrollIntoView({block:'center'})};

 function refresh(){
  sync();update();
  initial.textContent=ShiftDemo.active?'تعديل المحاكاة':'إعداد العمل';
  if(primarySpace==='climate')document.querySelector('#dock [data-space=weather]').setAttribute('aria-current','page');
 }
 document.addEventListener('jadwali-render',refresh);refresh();
 for(const id of ['weather','climate']){
  const space=$(id+'Space'),isWx=id==='weather',name=isWx?'الطقس':'المناخ';
  const top=node('div','','skyHead'),pair=node('div','','skyTabs');
  for(const [key,label] of [['weather','الطقس'],['climate','المناخ']]){
   const b=btn(label,()=>displaySpace(key));b.setAttribute('aria-pressed',String(key===id));pair.append(b)
  }
  const settings=node('details','','skyPrefs'),options=node('div','','skyBody');
  settings.append(node('summary','إعدادات '+name),options);
  function option(key,label,items){
   const storage='jd-'+id+'-'+key;
   function apply(v){space.dataset[key]=v;localStorage.setItem(storage,v)}
   const val=localStorage.getItem(storage)||items[0][0];apply(val);
   options.append(ctl(label,'select',val,apply,items))
  }
  space.dataset.finish='glass';
  option('density','حجم العرض',[['regular','عادي'],['small','مختصر'],['big','كبير']]);
  if(isWx){
   const city=space.querySelector('select[aria-label*="مدينة"]');

   option('mapview','خريطة الطقس',[['yes','إظهار'],['no','إخفاء']]);
   space.querySelector('.wxMap')?.closest('details')?.classList.add('skyMap');
  }else{
   const dateInput=space.querySelector('.extra-date');if(dateInput)options.append(dateInput);

   for(const b of space.querySelectorAll('button'))if(b.textContent.trim()==='الطقس والتوقعات')b.hidden=true;
  }
  top.append(pair,settings);space.prepend(top)
 }
})();
(()=>{
 const host=$('calendarSpace').querySelector('.calendar');
 const card=node('section');card.id='focusDate';card.setAttribute('aria-live','polite');
 host.prepend(card,$('topActions'));
 function paint(){
   if(primarySpace!=='calendar')return;
   const k=selected,d=date(k),info=labelsFor(k),a=info.assignment;
   const row=node('div','','focusRow'),when=node('div'),wx=btn('',()=>displaySpace('weather'));
   const name=d.toLocaleDateString('ar-SA-u-ca-gregory',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
   when.append(node('strong',(k===today?'اليوم · ':'')+name),node('small',hijri.format(d)));
   wx.className='focusTemp';
   let cache;try{cache=JSON.parse(localStorage.getItem('jd-weather-cache'))}catch{}
   const data=cache?.data,day=data?.daily,i=day?.time?.indexOf(k)??-1;
   const current=k===today&&data?.current?.time?.slice(0,10)===k&&Date.now()-cache.at<3600000;
   const t=current?data.current.temperature_2m:i>=0&&k>=today&&Date.now()-cache.at<86400000?day.temperature_2m_max[i]:null;
   const available=Number.isFinite(t);
   wx.append(node('b',available?num.format(Math.round(t))+'°م':'—°م'),node('small',available?cache.name+(current?'':' · العظمى'):k<today?'غير متاحة':k===today?'تحديث الطقس':'لا توقع متاح'));
   row.append(when,wx);
   const lines=node('div','','focusLines');
   const list=[...info.events,...info.official];
   const pieces=[a.kind?assignmentTitle(a):'',workHours(a),leaveCycleLabel(a)].filter(Boolean);
   for(const q of state.otherSchedules||[])if(q.visible!==false&&standardAssignment(k,q.shift).kind==='work')pieces.push(q.shift.name||'جدول إضافي');
   if(pieces.length)lines.append(node('span',pieces.join(' · ')));
   const records=list.filter(e=>!(e.type==='leave'&&e.title==='إجازة'));
   for(const e of records.slice(0,2))lines.append(node('span',[e.time,e.title].filter(Boolean).join(' · ')));
   if(!lines.children.length)lines.append(node('span','لا توجد مواعيد أو مناوبات'));
   const full=btn(records.length>2?'تفاصيل اليوم (+'+num.format(records.length-2)+')':'تفاصيل اليوم',()=>showDaySheetOnly(k));
   const footer=node('div','','focusFoot');footer.append(lines,full);
   card.replaceChildren(row,footer);
 }
 document.addEventListener('jadwali-render',paint);
 document.addEventListener('jd-forecast',()=>queueMicrotask(paint));paint()
})();
// A single fabric texture, animated by the compositor without a canvas render loop.
(()=>{
 const silk=node('canvas');silk.id='jadwaliSilk';silk.setAttribute('aria-hidden','true');
 const w=silk.width=420,h=silk.height=810,ctx=silk.getContext('2d',{alpha:false});
 if(!ctx)return;
 const img=ctx.createImageData(w,h),pixels=img.data;
 let seed=17;
 for(let j=0,i=0;j<h;j++){
  const y=j/h;
  for(let k=0;k<w;k++,i+=4){
   const x=k/w;
   const u=x*.94+y*1.34+.16*Math.sin(4.9*y+2.8*x)+.095*Math.sin(7.7*y-1.9*x);
   const a=6.5*u+.58*Math.sin(5.4*x-4*y);
   const b=13.8*u+1.05*Math.sin(6*y+3*x);
   const low=.5+.5*Math.sin(a);
   const crest=.5+.5*Math.cos(b+.9*Math.sin(a));
   const fold=low**2*(.42+.58*crest)+.35*crest**5*(1-low);
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const v=5+34*fold+4*Math.sin(9*x+4*y)**2+3*(seed/4294967296-.5);
   pixels[i]=v;pixels[i+1]=v+.35;pixels[i+2]=v+1.6;pixels[i+3]=255;
  }
 }
 ctx.putImageData(img,0,0);document.body.prepend(silk);
 const pause=()=>silk.style.animationPlayState=document.hidden?'paused':'running';
 document.addEventListener('visibilitychange',pause);pause()
})();
