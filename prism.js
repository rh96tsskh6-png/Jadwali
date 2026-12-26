'use strict';
(()=>{
 const root=document.documentElement,storage='jd-iphone-view-20';
 const defaults={palette:'tide',weeks:5,glass:18,hijri:true,shine:true};
 const palettes=[['tide','بحري'],['iris','بنفسجي'],['amber','رملي'],['original','الأصلي']];
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(storage))||{}}catch{}
 const v=window.JDView={...defaults,...saved};
 if(!Number.isFinite(v.glass)||v.glass<0||v.glass>30)v.glass=defaults.glass;
 for(const k of ['shine','hijri'])if(typeof v[k]!=='boolean')v[k]=true;
 if(![4,5,6].includes(v.weeks))v.weeks=5;
 if(!palettes.some(([k])=>k===v.palette))v.palette='tide';
 const grid=$('wmDays'),frame=$('wmFrame'),svg=$('wmLines');
 const card=panel('تخصيص الواجهة',[]);card.id='jdLook';
 const palettesBox=node('div','','jd-palettes');
 const preview=node('div','','jd-look-preview');
 preview.append(node('strong','جدول العمل'),node('span','اليوم · ٠٨:٣٠'));
 const weeks=ctl('مدة جدول العمل','select',v.weeks,value=>{v.weeks=Number(value);apply();render()},[[4,'٤ أسابيع'],[5,'٥ أسابيع'],[6,'٦ أسابيع']]);
 const lunar=ctl('التاريخ الهجري في العمل','checkbox',v.hijri,on=>{v.hijri=on;apply()});
 const shine=ctl('انعكاس الزجاج مع اللمس','checkbox',v.shine,on=>{v.shine=on;apply()});
 const blur=ctl('تمويه الزجاج','range',v.glass,()=>{});
 const level=blur.querySelector('input');level.min=0;level.max=30;level.value=v.glass;
 level.oninput=()=>{v.glass=+level.value;apply()};
 const font=ctl('توحيد الخط','select','',name=>{if(name)window.jdFontPreset(name);font.querySelector('select').value=''},[['','اختر الخط'],['IBM Plex Sans Arabic','آي بي إم عربي'],['Tajawal','تجوّل'],['Cairo','القاهرة']]);
 const preset=node('div','','jd-presets');
 const quickShapes=[['soft','ناعم'],['crystal','حواف'],['capsule','كبسولة'],['adaptive','مائل']];
 for(const [id,title] of quickShapes){
  const b=btn(title,()=>{document.querySelector('.work-shapes [data-shape="'+id+'"]')?.click();updateShape()});
  b.dataset.form=id;b.prepend(node('i'));preset.append(b)
 }
 function updateShape(){
  for(const b of preset.children)b.setAttribute('aria-pressed',String(b.dataset.form===root.dataset.workShape))
 }
 new MutationObserver(updateShape).observe(root,{attributes:true,attributeFilter:['data-work-shape']});
 updateShape();
 for(const [id,title] of palettes){
   const b=btn(title,()=>{v.palette=id;apply()});b.dataset.palette=id;b.prepend(node('i'));palettesBox.append(b)
 }
 const back=btn('عرض جدول العمل',()=>{displaySpace('work');window.scrollTo(0,0)});
 back.className='primary';
 card.append(weeks,lunar);weeks.id='silkWeeks';lunar.id='silkLunar';
 $('settingsSpace').prepend(card);
 function apply(){
  root.dataset.palette=v.palette;root.dataset.lunar=String(v.hijri);root.dataset.shine=String(v.shine);
  root.style.setProperty('--jd-frost',v.glass+'px');
  for(const el of palettesBox.children)el.setAttribute('aria-pressed',String(el.dataset.palette===v.palette));
  try{localStorage.setItem(storage,JSON.stringify(v))}catch{}
  try{const child=$('fin').contentDocument?.documentElement;if(child){child.dataset.palette=v.palette;child.style.setProperty('--jd-frost',v.glass+'px')}}catch{}

 }
 const edit=btn('تخصيص',()=>{
  displaySpace('settings');
  const tab=document.querySelectorAll('.settings-categories button')[2];
  tab?.click();card.open=true;
  requestAnimationFrame(()=>card.scrollIntoView({block:'start'}))
 });
 edit.className='jd-edit';edit.insertAdjacentHTML('afterbegin',JDIcons.color||'');
 $('workMonth').querySelector('.rangeTools').prepend(edit);
 $('fin').addEventListener('load',apply);
 apply();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let active;
 function clear(){if(active)active.classList.remove('jd-lit');active=null}
 function light(e){
  if(!v.shine||reduce.matches||root.dataset.eco==='true'||root.dataset.v3motion==='false'||root.dataset.nextmotion==='false')return;
  const target=e.target.closest('.wm-cell,.schedule-day,#dock button,.jd-look-preview,.settings-categories button,.jd-palettes button,.jd-presets button');
  if(active!==target)clear();if(!target)return;
  const r=target.getBoundingClientRect();
  target.style.setProperty('--jx',e.clientX-r.left+'px');target.style.setProperty('--jy',e.clientY-r.top+'px');
  target.classList.add('jd-lit');active=target
 }
 document.addEventListener('pointerdown',light,{passive:true});
 document.addEventListener('pointermove',light,{passive:true});
 for(const name of ['pointerup','pointercancel','pointerleave','scroll'])document.addEventListener(name,clear,{passive:true});
})();
if (location.protocol==='http:' && location.search==='?preview=work') {
 document.addEventListener('DOMContentLoaded',()=>displaySpace('work'),{once:true})
}
