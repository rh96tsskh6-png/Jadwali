'use strict';
(()=>{
const styles=['ring','flip','hourglass','liquid','journey','cards','orbit','cubes','calendar','wave','minimal','drum','capsule'];
const labels=['حلقة زمنية','تقليب','ساعة رملية','زمن سائل','رحلة زمنية','بطاقات','مدار','مكعبات','تقويم','موجة','بسيط','أسطوانة','كبسولة'];
let cfg={style:'ring',filter:'all',query:''};try{Object.assign(cfg,JSON.parse(localStorage.getItem('jd-moments-v33')||'{}'))}catch{};if(!styles.includes(cfg.style))cfg.style='ring';
const section=node('section','','panel moments33');$('eventsSpace').append(section);const title=node('h2','المناسبات والعدادات');const controls=node('div','','mom33-controls');const search=node('input');search.type='search';search.placeholder='بحث في المناسبات';search.value=cfg.query;const filter=node('select');const style=node('select');const list=node('div','','mom33-list');const detail=node('div','','mom33-detail');detail.hidden=true;section.append(title,controls,list,detail);controls.append(search,filter);function option(el,k,v){const o=node('option',v);o.value=k;el.append(o)}styles.forEach((k,i)=>option(style,k,labels[i]));style.value=cfg.style;let active=null;
function persist(){try{localStorage.setItem('jd-moments-v33',JSON.stringify(cfg))}catch{}}
function format(when){const t=Math.floor(Math.abs(when-Date.now())/1000);return [Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60]}
function clock(r){const wrap=node('div','','mom33-clock');wrap.dataset.when=r.when;wrap.dataset.style=cfg.style;for(const label of ['يوم','ساعة','دقيقة','ثانية']){const unit=node('div','','mom33-unit');unit.append(node('strong','00'),node('small',label));wrap.append(unit)}return wrap}
const modes=['بطاقات','قائمة','مسار رأسي','مسار أفقي','شبكة','شهري','سنوي','مدار','الأقرب','المفضلة','حسب التصنيف','الأرشيف'];
const filters=['الكل','اليوم','الأسبوع القادم','هذا الشهر','المتكررة','الدينية','الوطنية','المالية','العمل'];
const keys='jd-moments-v33',quiet=panel('أوقات الهدوء والتنبيهات',[]),rowsById=new Map();
Object.assign(cfg,{stars:Array.isArray(cfg.stars)?cfg.stars:[],order:Array.isArray(cfg.order)?cfg.order:[],starts:cfg.starts||{},alerts:cfg.alerts||{}});
const choose=(key,name,values)=>ctl(name,'select',cfg[key]||0,v=>{cfg[key]=+v;active=null;persist();draw()},values.map((v,i)=>[i,v]));
const viewPick=choose('mode','عرض المناسبات',modes),period=choose('period','الفترة والفئة',filters),sort=choose('sort','الترتيب',['الأقرب','الأبعد','أبجدي','يدوي']);
viewPick.lastChild.setAttribute('aria-label','عرض المناسبات');
const tools=node('div','','mom33-controls');tools.append(period,sort);
const clockLabel=node('label','شكل العد التنازلي');clockLabel.append(style);
$('todayOptions').append(viewPick,clockLabel);
const displayOptions=node('details','','event-options');
displayOptions.append(node('summary','الفترة والترتيب'),tools);controls.after(displayOptions);
filter.setAttribute('aria-label','تصنيف المناسبة');style.setAttribute('aria-label','شكل العد التنازلي');
const stamp=k=>new Date(k+'T00:00').getTime();
for(const [k,l] of [['from','بداية الهدوء'],['to','نهاية الهدوء']])quiet.append(ctl(l,'time',cfg[k]||'',v=>{cfg[k]=v;persist()}));
quiet.append(ctl('صوت','checkbox',!!cfg.sound,async v=>{cfg.sound=v&&await enableAudio();persist()}),ctl('اهتزاز عند الدعم','checkbox',!!cfg.vibrate,v=>{cfg.vibrate=v;persist()}),node('small','تعمل التذكيرات هنا عند فتح التطبيق. يُؤجل التنبيه أثناء الهدوء.'));$('settingsSpace').prepend(quiet);
const id=r=>JSON.stringify([r.type,r.id||r.label,r.when]);
const tr=fn=>{fn();if(document.documentElement.dataset.eco!=='true')(detail.hidden?list:detail).animate?.([{opacity:.5,transform:'translateY(8px) scale(.98)'},{opacity:1,transform:'none'}],{duration:230})};
function archive(){
 const a=[];
 for(const e of [...state.events,...(prefs().counters||[]).map(x=>({...x,start:x.date,type:'custom'}))]){
 if((state.hiddenFeeds||[]).includes(e.feedId))continue;
 const push=k=>{const when=new Date(k+'T'+(e.time||'00:00')).getTime();if(when<Date.now())a.push({key:k,when,id:e.id,type:e.type==='custom'?'custom':e.type==='leave'?'leave':'event',label:e.title,repeat:e.repeat})};
 if(!e.repeat||e.repeat==='none')push(e.start);
 else for(let i=0;i<366;i++){const k=moveDays(today,-i);if(k<e.start)break;if(happens(e,k))push(k)}
 }
 for(let n=0;n<12;n++){const m=monthStart(today,-n);const past=[...publicEvents(m,publicSettings())];try{past.push(...$('fin').contentWindow.fetched(m.slice(0,7)))}catch{}
 for(const e of past){const k=e.start||e.date;if(k<today)a.push({key:k,when:stamp(k),id:e.id,type:e.finance?'income':'public',label:e.title})}}
 return a
}
function tick(){
 const now=Date.now();
 for(const el of section.querySelectorAll('[data-when]')){
 const when=+el.dataset.when,v=format(when);
 el.querySelectorAll('strong').forEach((n,i)=>{
 const next=window.jdDigits?.(String(v[i]).padStart(2,'0'),document.documentElement.dataset.digits)||String(v[i]).padStart(2,'0');if(n.textContent===next)return;
 n.dataset.length=String(next.length);n.textContent=next;if(document.documentElement.dataset.eco!=='true'&&['flip','drum','wave','cards'].includes(cfg.style))n.animate?.([{transform:cfg.style==='flip'?'rotateX(-90deg)':'translateY(35%)',opacity:.35},{transform:'none',opacity:1}],{duration:290})});
 const begin=Number(el.dataset.start);if(begin&&begin<when){const p=Math.min(100,Math.max(0,(now-begin)*100/(when-begin)));el.style.setProperty('--remaining',p+'%');el.title=p.toFixed(1)+'٪';el.dataset.progress='yes'}
 }
}
function timeCard(r){const el=clock(r),start=cfg.starts[id(r)];if(start)el.dataset.start=stamp(start);return el}
function change(fn){fn();persist();tr(draw)}
function open(r){
 const k=id(r);active=r;detail.hidden=false;
 const start=ctl('بداية الانتظار','date',cfg.starts[k]||'',v=>{if(v&&stamp(v)>=r.when)return toast('اختر يومًا يسبق المناسبة');if(v)cfg.starts[k]=v;else delete cfg.starts[k];persist();draw()});
 start.lastChild.max=moveDays(r.key,-1);
 const star=btn(cfg.stars.includes(k)?'إلغاء التفضيل':'إضافة للمفضلة',()=>change(()=>cfg.stars=cfg.stars.includes(k)?cfg.stars.filter(x=>x!==k):[...cfg.stars,k]));
 const pin=btn(cfg.pin===k?'إلغاء التثبيت':'تثبيت',()=>change(()=>cfg.pin=cfg.pin===k?'':k));
 const item=state.events.find(x=>x.id===r.id);
 detail.replaceChildren(node('h3',r.label),node('p',gregorian.format(date(r.key))+' · '+hijri.format(date(r.key))),node('p',r.when<=Date.now()?'الوقت المنقضي':'الوقت المتبقي'),timeCard(r),star,pin,btn('فتح اليوم',()=>selectDay(r.key,true)));
 if(item)detail.append(btn('تحرير الموعد',()=>openEvent(item)));
 if(r.when>Date.now()){
 detail.append(start);
 if(state.shift&&dayDiff(today,r.key)<3661){let work=0,rest=0;for(let d=today;d<r.key;d=moveDays(d,1)){const a=workAssignment(d);if(isDuty(a))work++;if(a.kind==='rest')rest++}detail.append(node('p',work+' عمل · '+rest+' راحة حتى المناسبة'))}
 const alarm=panel('تذكيرات متعددة',[]);
 for(const [minutes,label] of [[525600,'سنة'],[43200,'شهر'],[20160,'أسبوعان'],[10080,'أسبوع'],[4320,'٣ أيام'],[1440,'يوم'],[60,'ساعة'],[10,'١٠ دقائق'],[0,'عند الموعد']]){
 const z=new Date(r.when);if(minutes>=43200){const day=z.getDate();z.setDate(1);z.setMonth(z.getMonth()-(minutes===43200?1:12));z.setDate(Math.min(day,new Date(z.getFullYear(),z.getMonth()+1,0).getDate()))}else z.setMinutes(z.getMinutes()-minutes);
 if(+z<=Date.now())continue;
 const key=k+'-'+minutes;alarm.append(ctl(label,'checkbox',!!cfg.alerts[key],v=>{if(v)cfg.alerts[key]={at:+z,label:r.label,ref:r.id,type:r.type,day:r.key,when:r.when};else delete cfg.alerts[key];persist()}))
 }
 detail.append(alarm)
 }
 detail.append(btn('إغلاق',()=>{active=null;detail.hidden=true}));tick()
}
function alertTick(){
 if(document.hidden||document.documentElement.hasAttribute('data-locked'))return;
 const d=new Date(),t=[d.getHours(),d.getMinutes()].map(x=>String(x).padStart(2,'0')).join(':');
 if(cfg.from&&cfg.to&&(cfg.from<cfg.to?t>=cfg.from&&t<cfg.to:t>=cfg.from||t<cfg.to))return;
 for(const [k,a] of Object.entries(cfg.alerts)){
 if(!a||!Number.isFinite(a.at)||a.at>Date.now())continue;
 delete cfg.alerts[k];persist();
 if(['event','leave'].includes(a.type)&&!state.events.some(x=>x.id===a.ref&&happens(x,a.day)&&x.title===a.label&&+new Date(a.day+'T'+(x.time||'00:00'))===a.when&&!(state.hiddenFeeds||[]).includes(x.feedId)))continue;
 if(a.type==='custom'&&!(prefs().counters||[]).some(x=>x.id===a.ref))continue;
 if(Date.now()-a.at>86400000)continue;
 const box=node('div','','jdNotice');box.setAttribute('role','alert');box.append(node('strong',a.label),btn('تأجيل ١٠ دقائق',()=>{cfg.alerts[k]={...a,at:Date.now()+600000};persist();box.remove()}),btn('إغلاق',()=>box.remove()));document.body.append(box);
 if(cfg.sound&&audioContext?.state==='running')chime();if(cfg.vibrate)navigator.vibrate?.(150);break
 }
}
function draw(){
 const mode=cfg.mode||0,now=Date.now();let rows=mode===11?archive():counterRows(true,[5,6,9].includes(mode)||[2,3].includes(cfg.period));
 const types=[...new Set(rows.map(r=>r.type))];filter.replaceChildren();option(filter,'all','كل المناسبات');types.forEach(t=>option(filter,t,counts[t]||t));if(!types.includes(cfg.filter))cfg.filter='all';filter.value=cfg.filter;
 rows=rows.filter(r=>(cfg.filter==='all'||r.type===cfg.filter)&&r.label.includes(cfg.query||'')&&[true,r.key===today,r.key>=today&&r.key<moveDays(today,7),r.key.slice(0,7)===today.slice(0,7),!!r.repeat&&r.repeat!=='none',/رمضان|عيد|الحج|عرفة|محرم/.test(r.label),/التأسيس|الوطني|العلم/.test(r.label),['income','loan','salary'].includes(r.type),['work','rest','leave'].includes(r.type)][cfg.period||0]);
 const rank=x=>cfg.order.includes(id(x))?cfg.order.indexOf(id(x)):99999;
 rows.sort((a,b)=>cfg.sort===3?rank(a)-rank(b):cfg.sort===2?a.label.localeCompare(b.label,'ar'):cfg.sort===1||mode===11?b.when-a.when:a.when-b.when);
 if(mode===8)rows=rows.filter(x=>x.when>=now).sort((a,b)=>a.when-b.when).slice(0,1);
 if(mode===9)rows=rows.filter(x=>cfg.stars.includes(id(x)));
 if(mode===10)rows.sort((a,b)=>a.type.localeCompare(b.type));if(mode===5||mode===6)rows.sort((a,b)=>a.when-b.when);
 if(![5,6,10].includes(mode))rows.sort((a,b)=>Number(id(b)===cfg.pin)-Number(id(a)===cfg.pin));
 if(detail.previousSibling!==list)list.after(detail);list.replaceChildren();list.dataset.layout=mode;rowsById.clear();let last='',group=list;
 function move(src,to){const a=rows.map(id),pos=a.indexOf(src);if(pos<0)return;a.splice(pos,1);a.splice(to,0,src);cfg.order=a;sort.lastChild.value=cfg.sort=3;change(()=>{})}
 rows.forEach((r,i)=>{
 const k=id(r);if(rowsById.has(k))return;rowsById.set(k,r);
 const head=mode===10?counts[r.type]:mode===5?r.key.slice(0,7):mode===6?r.key.slice(0,4):'';
 if(head&&last!==head){last=head;group=node('div','','momentGroup');list.append(node('h3',head),group)}
 if(mode===7&&i%8===0){group=node('div','','momentCircle');list.append(group)}
 const b=btn('',()=>{tr(()=>{open(r);list.before(detail);detail.scrollIntoView({block:'nearest'})})});b.className='mom33-card';b.draggable=true;
 const days=dayDiff(today,r.key);b.dataset.stage=r.when<=now?'done':days<=1?'soon':days<=7?'week':days<=30?'month':'far';
 b.append(node('span',(cfg.pin===k?'◆ ':'')+(cfg.stars.includes(k)?'★ ':'')+r.label),node('small',gregorian.format(date(r.key))+(r.when<=now?' · مضى':'')));
 if(mode===7){const t=2*Math.PI*(i%8)/Math.min(8,rows.length-i+i%8);b.style.left=50+36*Math.sin(t)+'%';b.style.top=50-36*Math.cos(t)+'%';b.title=r.label}
 if(![1,5,6,7].includes(mode))b.append(timeCard(r));
 b.ondragstart=e=>e.dataTransfer.setData('text/plain',k);b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();move(e.dataTransfer.getData('text/plain'),i)};
 b.onkeydown=e=>{if(e.altKey&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();move(k,Math.max(0,i+(e.key==='ArrowDown'?1:-1)))}};
 group.append(b)
 });
 if(!list.children.length)list.append(node('p','لا توجد مناسبات مطابقة'));
 if(active&&rowsById.has(id(active))){open(active);list.before(detail)}else{active=null;detail.hidden=true}tick()
}
search.oninput=()=>{cfg.query=search.value;persist();draw()};filter.onchange=()=>{cfg.filter=filter.value;persist();draw()};style.onchange=()=>{cfg.style=style.value;persist();draw()};
document.addEventListener('jadwali-render',()=>{if(primarySpace==='events')draw()});let last=Date.now();setInterval(()=>{if(document.hidden)return;alertTick();const now=Date.now();if(primarySpace==='events'){if([...rowsById.values()].some(r=>r.when>last&&r.when<=now))draw();else tick();last=now}},1000);draw();
})();
