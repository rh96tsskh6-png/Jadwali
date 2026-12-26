'use strict';
(()=>{
const find=node('input');find.type='search';find.placeholder='بحث في الإعدادات';find.setAttribute('aria-label',find.placeholder);
const container=$('settingsSpace'),bar=node('div','','widgetRow'),status=node('small');
const initial=themePack();
const undoDesign=btn('تراجع عن تغييرات التصميم',()=>importTheme(initial));
bar.append(find,status);
container.prepend(bar);
function organizeSettings(){
 const groups=$('settingGroups'),head=container.querySelector('.extra-head');
 const menu=node('div','','settings-categories');
 menu.setAttribute('role','group');menu.setAttribute('aria-label','أقسام الإعدادات');
 const sections=[
  ['الجدول','calendar',['التقويم والمناسبات','العمل والمناوبات','التنبيهات','أوقات الهدوء والتنبيهات']],
  ['المالية','finance',['الراتب والبدلات','التمويل والالتزامات']],
  ['الخصوصية','settings',['قفل الشاشة والنسخ الاحتياطي','البيانات والخصوصية','معلومات التطبيق']]
 ];
 const labels={
  'Control Studio · الهوية والخطوط':'الزجاج وشريط التنقل والخطوط',
  'Jadwali Studio · تخصيص الإصدار الثالث':'خامة الخلايا ودورات العمل',
  'مركز التحكم · الحركة والخلفيات':'الحركة والخلفيات',
  'Atmosphere · الخامات والويدجت':'الخامات والبطاقات',
  'هوية جدولي · خيارات التصميم':'هوية جدولي',
  'استوديو الطباعة وإمكانية الوصول':'الطباعة وإمكانية الوصول'
 };
 const panels=[...container.querySelectorAll(':scope > details,#settingGroups > details,#settingGroups > details > details')].filter(el=>el.parentElement===container||el.parentElement===groups||['ترتيب التبويبات','أقسام بطاقة اليوم'].includes(el.querySelector('summary').textContent));
 const entries=panels.map(el=>{
   const title=el.querySelector('summary');
   const name=el.classList.contains('work-styles')?'أشكال خلايا العمل':labels[title.textContent]||title.textContent;
   if(!el.classList.contains('work-styles'))title.textContent=name;
   const replaceAction=(label,id)=>{
     const proxy=[...el.querySelectorAll('button')].find(b=>b.textContent===label);
     if(proxy){const real=$(id);real.textContent=label;proxy.replaceWith(real)}
   };
   if(name==='المظهر والتخصيص'){
     replaceAction('السمات وألوان الأيام','appearance');
     const shiftColors=node('div','','shift-colors');
     function showColors(){
       shiftColors.replaceChildren();
       if(!state.shift)return;
       for(const [id,label] of [['work','لون العمل'],['rest','لون الراحة']]){
         const key=id+'Color';
         shiftColors.append(ctl(label,'color',state.shift[key]||state.appearance?.[id]||tones[id][1],v=>{
           if(state.shift)save({...state,shift:{...state.shift,[key]:v}});
         }));
       }
       shiftColors.append(btn('اتّباع ألوان الأيام',()=>{if(state.shift)save({...state,shift:{...state.shift,workColor:'',restColor:''}})}));
     }
     el.append(shiftColors);el.addEventListener('toggle',showColors);
     document.addEventListener('jadwali-render',()=>{if(primarySpace==='settings'&&el.open)showColors()});
   }
   if(name==='التقويم والمناسبات')replaceAction('اختيار العطلات والمناسبات','officialSettings');
   if(name==='معلومات التطبيق')replaceAction('تثبيت التطبيق','install');
   if(name==='التنبيهات')replaceAction('تفعيل وتجربة صوت التنبيه','soundStatus');
   let group=sections.findIndex(x=>x[2].includes(name));
   if(group<0){el.hidden=true;el.classList.add('retiredStyle');return null}
   if(el.id==='identity')el.append(undoDesign);
   el.open=false;
   return {el,name,group,pos:sections[group][2].indexOf(name)};
 }).filter(Boolean).sort((a,b)=>a.group-b.group||a.pos-b.pos);
 groups.append(...entries.map(x=>x.el));
 container.prepend(head,menu);bar.hidden=true;
 const header=document.querySelector('.top-inner>.actions');
 header.append(document.querySelector('.quickOrb'));

 status.setAttribute('role','status');
 const saved=new Map();
 const norm=t=>t.replace(/[أإآ]/g,'ا').replace(/[ً-ْـ]/g,'').trim();
 let active=0;
 function show(){
   const q=norm(find.value);
   let count=0;
   for(const [i,b] of [...menu.children].entries())b.setAttribute('aria-pressed',String(!q&&active===i));
   for(const {el,group} of entries){
     if(q){
       const match=norm(el.textContent).includes(q);
       el.hidden=!match;
       if(match)count++;
       for(const item of [el,...el.querySelectorAll('details')]){
         if(!saved.has(item))saved.set(item,item.open);
         item.open=match&&norm(item.textContent).includes(q);
       }
     }else el.hidden=active!==group;
   }
   if(!q){for(const [el,open] of saved)el.open=open;saved.clear()}
   status.textContent=q?(count?'الأقسام المطابقة · '+num.format(count):'لا توجد نتائج'):'';
 }
 sections.forEach(([title,icon],i)=>{
   const b=btn(title,()=>{active=i;find.value='';show()});
   menu.append(b);
 });
 find.oninput=show;
 show();
}
document.addEventListener('DOMContentLoaded',organizeSettings,{once:true});
const fonts=panel('الخطوط حسب القسم',[]);bar.after(fonts);
const targets=['events','calendar','work','finance','weather','climate','ask'];
function load(){try{return JSON.parse(localStorage.getItem('jd-type'))||{}}catch{return {}}}
let choices=load();const custom='خط شخصي';
function apply(){
 for(const id of targets){
 const face=choices[id],value=face&&[...studioFonts,custom].includes(face)?JSON.stringify(face)+',system-ui':'var(--next-font)';
 $(id+'Space').style.setProperty('--section-face',value);
 if(id==='finance')try{$('fin').contentDocument.documentElement.style.setProperty('--section-face',value)}catch{}
 }
}
$('fin').addEventListener('load',apply);
const upload=node('input'),info=node('small');upload.type='file';upload.accept='.woff2,.woff,.otf,.ttf';
async function install(bytes){
 const f=await new FontFace(custom,bytes).load();for(const old of document.fonts)if(old.family===custom)document.fonts.delete(old);document.fonts.add(f);
 try{const d=$('fin').contentDocument;d.fonts.add(await new FontFace(custom,bytes).load())}catch{}
 info.textContent='الخط الشخصي متاح على هذا الجهاز';apply()
}
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('JadwaliFonts',1);r.onupgradeneeded=()=>r.result.createObjectStore('fonts');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
upload.onchange=async()=>{try{const f=upload.files[0];if(!f||f.size>5000000)throw Error();const b=await f.arrayBuffer();await install(b);const store=await db();store.transaction('fonts','readwrite').objectStore('fonts').put(b,'user')}catch{info.textContent='تعذر تحميل الخط. اختر ملفًا صالحًا حتى ٥ م.ب.'}};
if(window.indexedDB&&window.FontFace)db().then(d=>{const r=d.transaction('fonts').objectStore('fonts').get('user');r.onsuccess=()=>{if(r.result)install(r.result).catch(()=>{})}}).catch(()=>{});
fonts.append(node('small','استورد خطًا مرخصًا لك. يبقى ملفه على هذا الجهاز ولا يدخل في تصدير التصميم.'),upload,info);
for(const id of targets)fonts.append(ctl(tabs[id],'select',choices[id]||'',v=>{choices[id]=v;localStorage.setItem('jd-type',JSON.stringify(choices));apply()},[['','خط الواجهة'],...[...studioFonts,custom].map(x=>[x,x])]));
apply();
const menu=node('dialog','','quickMenu'),trigger=btn('＋',()=>menu.showModal());
trigger.className='quickOrb';trigger.setAttribute('aria-label','أوامر سريعة');
for(const [i,[label,fn]] of [['مناسبة',()=>openEvent()],['إجازة',()=>openEvent(null,'leave')],['مناوبة',()=>openOverride()],['راتبي',()=>displaySpace('finance')],['اسألني',()=>displaySpace('ask')],['اليوم',()=>{displaySpace('calendar');selectDay(today,true)}]].entries()){
 const b=btn(label,()=>{menu.close();fn()});b.style.left=50+35*Math.sin(i*Math.PI/3)+'%';b.style.top=50-35*Math.cos(i*Math.PI/3)+'%';menu.append(b)
}
menu.append(btn('إغلاق',()=>menu.close()));document.body.append(menu);
document.querySelector('.brand')?.append(trigger);
for(const button of [$('appearance'),$('install')]){
 const label=button.textContent.trim();
 button.title=label;
 button.setAttribute('aria-label',label);
 for(const t of [...button.childNodes])if(t.nodeType===3)t.replaceWith(node('span',t.textContent));
 button.lastElementChild.classList.add('action-label');
}
const banner=node('button','','islandNow');banner.type='button';banner.onclick=()=>{displaySpace('calendar');selectDay(today,true)};
document.querySelector('.brand')?.after(banner);
function island(){
 const a=workAssignment(today);banner.textContent=weekDate(today)+(a.kind?' · '+assignmentTitle(a):'');banner.title='تفاصيل اليوم';
 banner.hidden=primarySpace==='settings';
 const pending=counterRows().filter(r=>r.when>Date.now()).sort((a,b)=>a.when-b.when);

 banner.onclick=()=>{const k=today;displaySpace('calendar');selectDay(k,true)};
 for(const [tab,types] of Object.entries({work:['work','rest'],events:['event','public','custom','leave'],finance:['salary','income','loan'],climate:['season']})){
 const el=$('dock').querySelector('[data-space="'+tab+'"]'),item=pending.find(r=>types.includes(r.type));if(!el)continue;
 el.classList.toggle('jdDue',!!item&&item.when-Date.now()<86400000);
 el.title=item?counts[item.type]+' · '+item.key:''
 }
}
island();document.addEventListener('jadwali-render',island);
})();
