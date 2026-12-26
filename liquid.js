'use strict';
(() => {
  const {days,palette}=JDLiquid;
  const icon=(key)=>{
    const wrap=node('span','','jd-icon');
    wrap.innerHTML=JDIcons[key];
    return wrap;
  };
  const action=(text,key,fn)=>{
    const b=btn(text,fn);
    b.prepend(icon(key));
    return b;
  };
  for(const b of document.querySelectorAll('#dock button')){
    const key=b.dataset.space;
    if(!JDIcons[key])continue;
    b.replaceChildren(icon(key),node('span',({calendar:'التقويم',climate:'المناخ'})[key]||tabs[key]));
    b.setAttribute('aria-label',tabs[key]);
  }
  for(const [id,key] of Object.entries({appearance:'color',install:'install',add:'add',feedTop:'date'})){
    const b=$(id);
    b.textContent=b.textContent.replace(/^＋\s*/,'');
    b.prepend(icon(key));
  }
  const glow=node('i','','jd-glider');
  glow.setAttribute('aria-hidden','true');
  nav.prepend(glow);
  const position=()=>{
    const current=nav.querySelector('[aria-current=page]:not([hidden])');
    glow.hidden=!current;
    if(!current)return;
    glow.style.width=current.offsetWidth+'px';
    glow.style.height=current.offsetHeight+'px';
    glow.style.transform='translate('+current.offsetLeft+'px,'+current.offsetTop+'px)';
  };
  if(window.ResizeObserver)new ResizeObserver(position).observe(nav);
  addEventListener('resize',position);
  document.addEventListener('jadwali-render',()=>requestAnimationFrame(position));
  requestAnimationFrame(position);

  const form=$('shiftForm'),preview=$('shiftPreview');
  function showPreview(){
    if(!form.reportValidity())return;
    const v=Object.fromEntries(new FormData(form));
    const rule={...v,work:+v.work,rest:+v.rest,onWeeks:+v.onWeeks,offWeeks:+v.offWeeks,
      phases:readPhases(),days:workDays.flatMap((el,i)=>el.checked?[i]:[])};
    if(rule.mode==='manual'){preview.textContent='تُحدّد أيام الدوام يدويًا بعد الحفظ.';return}
    if(rule.mode==='monthly'&&!monthNumbers(rule.monthdays).length){preview.textContent='أدخل أرقام أيام الشهر أولًا.';return}
    if(rule.end&&rule.end<rule.start){preview.textContent='نهاية الجدول تسبق البداية.';return}
    if(rule.mode==='custom'&&validatePhases(rule.phases)){preview.textContent=validatePhases(rule.phases);return}
    const grid=node('span','','jd-mini-grid');
    for(const a of days(rule,0,rule.mode==='fortnight'?28:14)){
      const cell=node('span',num.format(date(a.key).getUTCDate()),a.kind);
      const label=a.kind==='work'?(a.label||'عمل').replace(/^شفت /,''):a.kind==='rest'?'راحة':'—';
      cell.append(node('small',label));cell.title=weekDate(a.key)+' '+workHours(a);grid.append(cell);
    }
    preview.replaceChildren(grid);
  }
  $('previewRule').onclick=showPreview;
  $('previewRule').textContent='معاينة الدورة';
  form.addEventListener('input',()=>preview.replaceChildren());
  form.addEventListener('click',e=>{

    if(e.target.closest('#customCycle button'))preview.replaceChildren();
  });
  for(const name of ['work','rest','onWeeks','offWeeks']){
    const field=shiftField(name),box=node('span','','jd-step');
    field.before(box);
    const step=dir=>{dir>0?field.stepUp():field.stepDown();field.dispatchEvent(new Event('input',{bubbles:true}))};
    const plus=btn('＋',()=>step(1)),minus=btn('−',()=>step(-1));
    const label=field.parentElement.firstChild.textContent.trim();
    plus.setAttribute('aria-label','زيادة '+label);minus.setAttribute('aria-label','إنقاص '+label);
    box.append(minus,field,plus);
  }
  const importBox=node('details','','jd-import'),file=node('input'),msg=node('small');
  file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','ملف ألوان Huemint');
  msg.setAttribute('role','status');
  file.onchange=async()=>{
    const f=file.files[0];if(!f)return;
    try{
      if(f.size>100000)throw Error();
      const colors=palette(JSON.parse(await f.text()));
      Object.keys(tones).forEach((key,i)=>appearanceForm.elements.namedItem(key).value=colors[i]);
      msg.textContent='راجِع الألوان ثم اختر حفظ المظهر.';
    }catch{msg.textContent='يلزم ملف JSON فيه خمسة ألوان HEX صحيحة.'}
    file.value='';
  };
  importBox.append(node('summary','استيراد ألوان Huemint'),node('p','ترتيب الألوان في الملف هو العمل، الراحة، الإجازة، العطلة الرسمية، نهاية الأسبوع.'),file,msg);
  appearanceForm.querySelector('fieldset').after(importBox);
  $('appearanceDialog').addEventListener('close',()=>{msg.textContent='';importBox.open=false});
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('pointermove',e=>{
    if(motion.matches||e.pointerType!=='mouse')return;
    const target=e.target.closest('.quick-glance button,#dock button,.work-hero button');
    if(!target)return;
    const rect=target.getBoundingClientRect();
    target.style.setProperty('--shine-x',Math.round(e.clientX-rect.left)+'px');
    target.style.setProperty('--shine-y',Math.round(e.clientY-rect.top)+'px');
  },{passive:true});
})();
