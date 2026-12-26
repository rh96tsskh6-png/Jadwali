'use strict';
(()=>{
const root=document.documentElement, read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
const styles=['jd-suite','jd-letters','jd-type','jd-studio-next','jd-flow-next','jadwali-v3-appearance','jd-iphone-view-20'];
const base={savePower:false,accent:'#d6b77c',size:23,opacity:84,icon:'خطّي',motion:'تموّج',card:100,sky:true,frame:1,welcome:false};
const spacesList=['calendar','events','work','climate','finance','weather','ask'];
for(const id of spacesList)base[id]='تلقائية';
const config={...base,...read(styles[0])},dash=document.querySelector('.v3-dashboard');
const center=panel('مركز التحكم · الحركة والخلفيات',[]),widgets=panel('بطاقات نظرة اليوم',[]),settings=$('settingsSpace');
settings.prepend(center,widgets);
const financialStyle=panel('عرض المالية والمناخ',[]);
financialStyle.id='financeAppearance';settings.append(financialStyle);
const layouts=['زجاج','تيتانيوم','تدفق الأموال','مدارات','شلال','بطاقات','خزنة الادخار','مسار الديون','تقويم مالي','خريطة حرارية','سيولة'];
const shapes=['خزان','أسطوانة','سبائك','مكعبات','محفظة','حلقة','مجسّم'];
const goalChoices=shapes.map((x,i)=>[i,x]);
const goalStyles=node('div');
financialStyle.append(
 ctl('قالب المالية','select',localStorage.getItem('jd-fin-layout')||'0',v=>{
   localStorage.setItem('jd-fin-layout',v);$('fin').contentWindow?.refreshBudgetGraph?.();
 },layouts.map((x,i)=>[i,x])),
 ctl('شكل الخزنة للأهداف الجديدة','select',localStorage.getItem('jd-default-goal-shape')||'0',v=>{
   localStorage.setItem('jd-default-goal-shape',v);
   const form=$('fin').contentDocument?.getElementById('goalForm');
   if(form&&form.dataset.edit==null)form.elements.shape.value=v;
 },goalChoices),goalStyles
);
function refreshGoals(){
 goalStyles.replaceChildren();
 if(!financialStyle.open||localStorage.getItem('jd-hide-money')==='yes')return;
 const frame=$('fin').contentWindow;
 for(const goal of frame?.getData?.()?.goals||[]){
   goalStyles.append(ctl('شكل خزنة '+goal.label,'select',goal.shape,v=>{
    const data=frame.getData(),target=data.goals?.find(g=>g.label===goal.label);
    if(target){target.shape=Number(v);frame.save(data)}
   },goalChoices));
 }
}
financialStyle.ontoggle=refreshGoals;
$('fin').addEventListener('load',refreshGoals);
document.addEventListener('jadwali-render',()=>{if(primarySpace==='settings')refreshGoals()});

const motion=['تموّج','ضغط','ميل','تركيز','وهج','ارتفاع','انكسار','نبض','مسح','دوران','ارتداد','تقريب','انزلاق','تلاشي','ثبات'];
function field(k,title,options,min,max){
 const line=ctl(title,options?'select':typeof base[k]==='boolean'?'checkbox':k==='accent'?'color':'range',config[k],v=>{config[k]=typeof base[k]==='number'?Number(v):v;persist()},options?.map(x=>[x,x]));
 if(min!=null)Object.assign(line.lastChild,{min,max,value:config[k]});
 center.append(line)
}
field('savePower','توفير الطاقة');field('welcome','افتتاحية متحركة');field('accent','لون الإضاءة');field('motion','تفاعل اللمس',motion);
field('size','حجم رموز الشريط',null,16,30);field('opacity','عتامة الشريط',null,45,100);field('icon','نمط الأيقونات',['خطّي','عريض','دائري','متوهج','ممتلئ','أحادي']);
field('card','حجم عدادات المناسبات',[70,85,100,115,130,145]);field('sky','القمر والطقس في التقويم');field('frame','سُمك الحدود',null,0,4);
for(const id of spacesList)field(id,'خلفية '+tabs[id],['تلقائية','ليل','فجر','غابة','معدن','ثابتة']);
const allowed=()=>!config.savePower&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&root.dataset.nextmotion!=='false'&&root.dataset.v3motion!=='false';
function persist(){localStorage.setItem(styles[0],JSON.stringify(config));apply()}
function apply(){
 for(const [k,v] of Object.entries({accent:config.accent,icon:config.size+'px',alpha:config.opacity/100,card:config.card/100,frame:config.frame+'px'}))root.style.setProperty('--suite-'+k,v);
 const wx=read('jd-weather-cache'),hour=new Date().getHours();
 root.dataset.scene=config[primarySpace]==='تلقائية'? (Date.now()-wx.at<3600000&&wx.data?.current?.weather_code>=51?'مطر':hour<6||hour>=19?'ليل':isDuty(workAssignment(today))?'فجر':'غابة'):config[primarySpace];
 root.dataset.eco=!allowed();root.dataset.icons=config.icon;
 const type=read('jd-studio-next');root.style.fontSize=(prefs().font||16)*(type.scale||100)/100+'px';
 try{const doc=$('fin').contentDocument.documentElement;for(const k of ['font','heading','numbers','weight'])doc.style.setProperty('--next-'+k,root.style.getPropertyValue('--next-'+k));doc.style.fontSize=root.style.fontSize}catch{}
 for(const b of dash.children){const id=b.dataset.widget;b.hidden=!!config['hide'+id];b.style.order=order().indexOf(id);b.style.gridColumn=config['wide'+id]?'1/-1':''}

}
$('fin').addEventListener('load',apply);
const ids=['work','calendar','climate','weather','finance'];
function order(){return [...new Set([...(Array.isArray(config.order)?config.order:[]),...ids])].filter(x=>ids.includes(x))}
function reorder(from,to){const a=order();a.splice(a.indexOf(from),1);a.splice(to,0,from);config.order=a;persist();drawWidgets()}
function drawWidgets(){
 widgets.querySelectorAll('.widgetRow').forEach(n=>n.remove());
 order().forEach((id,i)=>{const r=node('div','','widgetRow');r.draggable=true;r.ondragstart=e=>e.dataTransfer.setData('text/plain',id);r.ondragover=e=>e.preventDefault();r.ondrop=e=>{e.preventDefault();const x=e.dataTransfer.getData('text/plain');if(ids.includes(x))reorder(x,i)};
 const up=btn('تقديم',()=>reorder(id,i-1)),down=btn('تأخير',()=>reorder(id,i+1));up.disabled=!i;down.disabled=i===ids.length-1;
 r.append(node('strong',tabs[id]),ctl('ظاهر','checkbox',!config['hide'+id],v=>{config['hide'+id]=!v;persist()}),ctl('عريض','checkbox',config['wide'+id],v=>{config['wide'+id]=v;persist()}),up,down);widgets.append(r)})
}
drawWidgets();
window.themePack=()=>({format:'Jadwali.Style.1',values:Object.fromEntries(styles.map(k=>[k,read(k)])),finance:localStorage.getItem('jd-fin-layout'),atlas:localStorage.getItem('jd-atlas'),moment:read('jd-moments-v33').style});
window.importTheme=p=>{
 if(p?.format!=='Jadwali.Style.1'||!p.values)throw Error('ملف تصميم غير صالح');
 const all=[...styles,'jd-fin-layout','jd-atlas','jd-moments-v33'],old=all.map(k=>localStorage.getItem(k)),changes=styles.map(k=>{
 const o=p.values[k]??(k==="jd-letters"||k==="jd-iphone-view-20"?{}:null);if(!o||typeof o!=='object'||Array.isArray(o))throw Error('ملف غير مكتمل');
 for(const [key,v] of Object.entries(o)){
 if(!/^[a-zA-Z]{1,35}$/.test(key)||key==='constructor'||(key==='order'?!Array.isArray(v)||v.length>5||v.some(id=>!ids.includes(id)):typeof v==='string'?!/^[\w# ء-ي-]{1,48}$/.test(v):typeof v!=='boolean'&&!(Number.isFinite(v)&&v>=0&&v<=700)))throw Error('قيمة غير صالحة');
 if(['scale','weight','size','opacity','card','frame','tint','reflection','depth','blur','radius','gap','light','speed'].includes(key)&&(!Number.isFinite(v)||v>({scale:125,weight:700,size:30,opacity:100,card:145,frame:4,tint:25,reflection:100,depth:100,blur:30,radius:24,gap:10,light:100,speed:k==="jd-letters"?700:100}[key])||v<({scale:85,weight:300,size:16,opacity:45,card:70,gap:2}[key]||0)))throw Error('قيمة خارج النطاق');if(k===styles[0]&&Object.hasOwn(base,key)&&typeof base[key]!==typeof v)throw Error('نوع غير صالح')
 }
 return JSON.stringify(o)});
 if(!confirm('تطبيق التصميم وإعادة تحميل جدولي؟'))return;
 try{styles.forEach((k,i)=>localStorage.setItem(k,changes[i]));if(p.finance===null)localStorage.removeItem('jd-fin-layout');if(p.atlas===null)localStorage.removeItem('jd-atlas');if(p.finance!=null&&Number.isInteger(+p.finance)&&+p.finance>=0&&+p.finance<11)localStorage.setItem('jd-fin-layout',String(+p.finance));if(p.atlas!=null&&Number.isInteger(+p.atlas)&&+p.atlas>=0&&+p.atlas<16)localStorage.setItem('jd-atlas',String(+p.atlas));if(typeof p.moment==='string')localStorage.setItem('jd-moments-v33',JSON.stringify({...read('jd-moments-v33'),style:p.moment}))}catch(e){all.forEach((k,i)=>old[i]==null?localStorage.removeItem(k):localStorage.setItem(k,old[i]));throw e}
 location.reload()
};
const file=node('input');file.type='file';file.accept='.json';file.hidden=true;file.onchange=async()=>{try{if(file.files[0].size>32768)throw Error();importTheme(JSON.parse(await file.files[0].text()))}catch{toast('تعذر قراءة ملف التصميم')}file.value=''};
$('identity').append(file,btn('استيراد تصميم',()=>file.click()),btn('تصدير التصميم',()=>{const a=node('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(themePack())],{type:'application/json'}));a.download='Jadwali-style.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}));
const modes=['التقويم الأساسي','يوم','سنة','دائرة','أفقي','حرارة','مسار زمني'];
const extra=node('div','','extraDays'),picker=ctl('عرض التقويم','select',modes[0],()=>paint(),modes.map(x=>[x,x]));
const toolbar=node('div','','calendar-toolbar');
const viewControls=document.querySelector('.calendar .controls');
document.querySelector('.calendar .weekdays').before(toolbar,extra);
toolbar.append(viewControls);
picker.lastChild.setAttribute('aria-label','عرض التقويم');
$('todayOptions').append(picker);
picker.lastChild.value=modes.includes(config.calendarMode)?config.calendarMode:modes[0];
picker.lastChild.addEventListener('change',()=>{config.calendarMode=picker.lastChild.value;persist()});

function paint(){
 const i=picker.lastChild.selectedIndex;extra.replaceChildren();extra.hidden=!i;document.querySelector('.weekdays').hidden=!!i||view!=='month';$('calendar').hidden=!!i;extra.dataset.mode=i;if(!i)return;
 if(i===2){for(let m=1;m<=12;m++){const k=month.slice(0,5)+String(m).padStart(2,'0')+'-01',b=btn(monthFormat.format(date(k)),()=>{picker.lastChild.selectedIndex=0;config.calendarMode=modes[0];persist();selectDay(k)});let n=0;for(let d=k;d<monthStart(k,1);d=moveDays(d,1))if(isDuty(workAssignment(d)))n++;b.append(node('small',n+' يوم عمل'));extra.append(b)}return}
 let k=i===1?selected:month,end=i===1?moveDays(k,1):monthStart(k,1);
 for(;k<end;k=moveDays(k,1)){const day=k,a=workAssignment(k),b=btn(String(+k.slice(-2)),()=>selectDay(day,true));b.dataset.tone=a.kind||'empty';b.title=gregorian.format(date(k))+' '+assignmentTitle(a);b.setAttribute('aria-label',b.title);
 if(i===3){const t=(+k.slice(-2)-1)*Math.PI*2/dayDiff(month,end);b.style.left=50+43*Math.sin(t)+'%';b.style.top=50-43*Math.cos(t)+'%'}
 else if(i!==5)b.append(node('small',[weekDate(k),assignmentTitle(a),workHours(a),...eventsOn(k).map(e=>e.title)].filter(Boolean).join(' · ')));
 extra.append(b)}
}
for(const id of ['weekView','monthView','listView'])$(id).addEventListener('click',()=>{picker.lastChild.selectedIndex=0;config.calendarMode=modes[0];persist();paint()});
const trial=panel('محاكاة الإجازة',[]),from=ctl('من','date',today,run),to=ctl('إلى','date',moveDays(today,6),run),result=node('p');
function run(){
 const a=from.lastChild.value,b=to.lastChild.value;if(!a||!b||b<a||dayDiff(a,b)>365)return result.textContent='اختر فترة صحيحة حتى ٣٦٦ يومًا';
 let duty=0,rest=0,leave=0,mins=0;for(let k=a;k<=b;k=moveDays(k,1)){const x=workAssignment(k);if(isDuty(x)){duty++;if(x.from&&x.to){const minutes=t=>+t.slice(0,2)*60 + +t.slice(3,5);mins+=(minutes(x.to)-minutes(x.from)+1440)%1440}}else if(x.kind==='rest')rest++;else if(x.kind==='leave')leave++}
 result.textContent='تغطي الفترة '+duty+' مناوبات · '+Math.floor(mins/60)+' س '+mins%60+' د محددة · '+rest+' راحة · '+leave+' إجازة مسجلة. لم يتغيّر الجدول.'
}
trial.append(from,to,result);$('workMonth').after(trial);run();
document.addEventListener('click',e=>{
 const b=e.target.closest('#dock button[data-space],.v3-dashboard button[data-widget]');
 if(!b||!allowed()||b.dataset.space===primarySpace)return;
 const target=b.dataset.space||b.dataset.widget;
 if(!spacesList.includes(target))return;
 e.preventDefault();e.stopPropagation();
 const r=b.getBoundingClientRect();
 displaySpace(target);
 if(b.dataset.widget||target==='ask'){
 const el=$(target+'Space');el.animate?.([{opacity:.35,transform:'scale(.87)',transformOrigin:(r.x+r.width/2)+'px '+(r.y+r.height/2)+'px'},{opacity:1,transform:'none'}],{duration:310,easing:'ease-out'})
 }
},true);
const effects=['scale(.95)','scale(.9)','perspective(300px) rotateY(13deg)','scale(1.04)','scale(1.01)','translateY(-6px)','skewX(5deg)','scale(1.06)','translateX(5px)','rotate(5deg)','translateY(4px)','scale(1.12)','translateX(-6px)','scale(.99)','none'];
document.addEventListener('pointerdown',e=>{const el=e.target.closest('.schedule-day,.wm-cell,#dock button,.mom33-card,.v3-dashboard button');if(!el||!allowed())return;const i=motion.indexOf(config.motion);if(i<0||i===14)return;el.animate?.([{transform:effects[i],filter:i===13?'opacity(.4)':'brightness(1.35)'},{transform:'none',filter:'none'}],{duration:parseInt(getComputedStyle(root).getPropertyValue('--ty-duration'))||380,easing:'cubic-bezier(.2,.9,.35,1.3)'})});
function refresh(){apply();if(primarySpace==='calendar')paint();if(primarySpace==='work')run()}
document.addEventListener('jadwali-render',refresh);document.addEventListener('jd-forecast',()=>setTimeout(apply));$('identity').addEventListener('input',()=>setTimeout(apply));refresh();
if(config.welcome&&allowed()){const n=node('div','جدولي','jdWelcome');document.body.append(n);setTimeout(()=>n.remove(),1400)}
})();
