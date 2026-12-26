'use strict';
(()=>{
const root=document.documentElement,store='jd-letters';
const defaults={line:155,word:0,number:100,bold:600,opacity:100,width:100,speed:320,alignment:'start',effect:0,system:'auto',color:'#f6f7fa',customColor:false,ligature:true,contrast:false,auto:false,scene:true,pace:8,illumination:53,hide:false,glow:true};
const get=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
let options={...defaults,...get(store)};
const fonts=panel('استوديو الطباعة وإمكانية الوصول',[]),elements=panel('خطوط العناصر',[]),compare=node('div','','compareType');
$('identity').after(fonts);fonts.append(compare);
const glyphs=['نقي','زجاج','تيتانيوم','شامبانيا','كريستال','محفور','بارز','توهج','سائل','متدرج','مطفي','ثلاثي الأبعاد'];
const matrix=[['civil','الميلادي','.schedule-number,.wm-numbers b'],['hijri','الهجري','.schedule-hijri,.wm-numbers small'],['weekday','أيام الأسبوع','.schedule-weekday,.weekdays'],['month','الشهر والسنة','#month,#wmTitle'],['duty','المناوبات','.wm-kind,.schedule-chip-title,.wm-time'],['event','المناسبات','.mom33-card>span'],['weather','الحرارة','.skyDay,.wx-hero'],['detail','تفاصيل اليوم','#dayDetails,#sheetInfo'],['dock','شريط التنقل','#dock button span'],['pay','الأرقام المالية','.money-value,.bars b,.pay-front strong'],['sky','المواسم','.season-figure,.skyInfo']];
const numberFonts=['Inter','Manrope','Space Grotesk','IBM Plex Mono','Roboto Mono','JetBrains Mono'];
const faces=[...studioFonts,...numberFonts,'خط شخصي'];
function sample(name){
 const d=node('div','','typeSample'),s=ctl('خط المقارنة','select',name,v=>d.style.fontFamily=JSON.stringify(v),faces.map(x=>[x,x]));
 d.style.fontFamily=JSON.stringify(name);d.append(s,node('strong','جدولي · الأحد'),node('span','العمل ٠٨:٣٠ · 12,450'));return d
}
compare.append(sample('Alexandria'),sample('IBM Plex Sans Arabic'));
const controls=new Map(),themeStyle=node('style');document.head.append(themeStyle);
const isSafe=x=>faces.includes(x);
function apply(){
 const o=options;
 const rules=matrix.filter(([k])=>isSafe(o[k])).map(([k,,target])=>target.split(',').map(x=>'html body '+x).join(',')+'{font-family:'+JSON.stringify(o[k])+',system-ui!important}').join('');
 themeStyle.textContent=rules;
 for(const doc of [document,$('fin')?.contentDocument]){
 if(!doc?.documentElement)continue;
 const r=doc.documentElement;
 r.dataset.typefx=+o.effect||0;r.dataset.high=o.contrast;r.dataset.dockHide=o.hide;r.dataset.light=o.glow;r.dataset.digits=o.system;
 for(const [k,v] of Object.entries({lh:o.line/100,word:o.word+'px',ns:o.number/100,nw:o.bold,alpha:o.opacity/100,width:o.width+'%',duration:o.speed+'ms',align:['start','center','end'].includes(o.alignment)?o.alignment:'start',lig:o.ligature?'normal':'none',color:o.customColor&&/^#[0-9a-f]{6}$/i.test(o.color)?o.color:'inherit'}))r.style.setProperty('--ty-'+k,String(v).replace(/,$/,''));
 if(doc!==document){let st=doc.getElementById('letterFace');if(!st){st=doc.createElement('style');st.id='letterFace';doc.head.append(st)}st.textContent=rules;r.dataset.eco=root.dataset.eco}
 }
 if(!o.hide)root.removeAttribute('data-tucked');
 convert()
}
const convertDigits=(str,choice)=>choice==='auto'?str:str.replace(/[0-9٠-٩]/g,c=>{const n=c<='9'?+c:c.charCodeAt(0)-1632;return choice==='ar'?'٠١٢٣٤٥٦٧٨٩'[n]:String(n)});
function convert(){
 for(const doc of [document,$('fin')?.contentDocument]){
 if(!doc)continue;for(const el of doc.querySelectorAll('.schedule-number,.schedule-hijri,.wm-numbers b,.wm-numbers small,.money-value,.bars b,.pay-front strong,.typeSample span,.shiftLive b')){
 for(const n of el.childNodes)if(n.nodeType===3){
 if(n.lastDigits!==n.nodeValue)n.sourceDigits=n.nodeValue;
 const v=convertDigits(n.sourceDigits,options.system);if(n.nodeValue!==v)n.nodeValue=v;n.lastDigits=v
 }}
 }
}
window.jdDigits=convertDigits;
function persist(){localStorage.setItem(store,JSON.stringify(options));apply()}
function control(k,label,a,b){
 const type=Array.isArray(a)?'select':typeof defaults[k]==='boolean'?'checkbox':k==='color'?'color':'range';
 const d=ctl(label,type,options[k]??'',v=>{options[k]=typeof defaults[k]==='number'?+v:v;persist()},Array.isArray(a)?a:null);
 const input=d.lastChild;controls.set(k,input);if(type==='range'){Object.assign(input,{min:a,max:b,value:options[k]});input.oninput=input.onchange}
 return d
}
for(const [key,name] of matrix)elements.append(control(key,name,[['','تلقائي'],...faces.map(f=>[f,f])]));
fonts.append(elements,control('effect','خامة النص',glyphs.map((x,i)=>[i,x])),control('system','عرض الأرقام',[['auto','حسب الواجهة'],['ar','٠١٢٣'],['en','0123']]),control('alignment','محاذاة النص',[['start','البداية'],['center','الوسط'],['end','النهاية']]));
for(const x of [['line','ارتفاع السطر',115,220],['word','تباعد الكلمات',0,8],['number','حجم الأرقام',85,135],['bold','وزن الأرقام',300,700],['width','عرض الخط عند توفره',80,120],['opacity','عتامة العناوين',65,100],['speed','مدة الحركة بالملّي ثانية',100,700],['ligature','الخصائص الطباعية المتصلة'],['customColor','تخصيص لون العناوين'],['color','اللون'],['contrast','تباين عالٍ'],['hide','إخفاء الشريط عند التمرير لأسفل'],['glow','وهج اليوم'],['scene','المشاهد الحية'],['pace','سرعة الخلفية ٪',0,100],['illumination','شدة الإضاءة ٪',0,100]])fonts.append(control(...x));
function preset(v){options={...defaults,...v};for(const [k,i] of controls){if(i.type==='checkbox')i.checked=!!options[k];else i.value=options[k]??''}persist()}
const presets=node('div','','widgetRow');
for(const [name,txt,number,fx] of [['التوقيع','Alexandria','Inter',0],['هادئ','Readex Pro','Manrope',1],['هندسي','Noto Kufi Arabic','Space Grotesk',2],['تراثي','Amiri','Tajawal',3],['مقروء','Noto Sans Arabic','IBM Plex Sans Arabic',0]])presets.append(btn(name,()=>preset({...Object.fromEntries(matrix.map(([k])=>[k,['civil','pay','time'].includes(k)?number:txt])),effect:fx,contrast:name==='مقروء'})));
fonts.prepend(presets);
const layouts=panel('توزيع البطاقات داخل التبويبات',[]);fonts.after(layouts);
for(const [space,items] of Object.entries({events:[['اختصاراتي','.v3-dashboard'],['لمحة اليوم','.signature-widget'],['المناسبة القادمة','#upcoming'],['العد التنازلي','#countPanel'],['المناسبات والعدادات','.moments33']],calendar:[['التقويم','.calendar'],['الملخص','.quick-glance']],climate:[['الموسم','.season-hero'],['الأطلس','.skyInfo'],['التفاصيل','#seasonInfo'],['الذاكرة','.towns']],weather:[['الطقس','.wx-hero'],['المقارنة','.towns'],['الخريطة','.wxMap']]})){
 const parent=$(space+'Space'),resolve=q=>{let el=parent.querySelector(q);while(el&&el.parentElement!==parent)el=el.parentElement;return el};
 const elementMap=items.map(([l,q])=>[l,resolve(q)]).filter(x=>x[1]);
 const k='layout'+space;
 const box=panel(tabs[space],[]);layouts.append(box);
 function order(){
 const ids=[...new Set([...String(options[k]||'').split('').map(Number),...elementMap.map((_,i)=>i)])].filter(i=>elementMap[i]);box.querySelectorAll('.widgetRow').forEach(x=>x.remove());
 const ordered=ids.map(i=>elementMap[i][1]),anchors=Array.from(parent.children).filter(x=>ordered.includes(x)).map(x=>{const a=document.createComment('slot');x.before(a);return a});
 ordered.forEach((el,i)=>{anchors[i]?.replaceWith(el)});
 function move(i,j){ids.splice(j,0,ids.splice(i,1)[0]);options[k]=ids.join('');localStorage.setItem(store,JSON.stringify(options));order()}
 ids.forEach((id,i)=>{const b=node('div','','widgetRow'),[label,el]=elementMap[id],up=btn('تقديم',()=>move(i,i-1)),down=btn('تأخير',()=>move(i,i+1));up.disabled=i===0;down.disabled=i===ids.length-1;
 b.append(node('strong',label),up,down);b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',space+i);b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();const val=e.dataTransfer.getData('text/plain');if(val.startsWith(space)&&ids[+val.slice(space.length)]!=null)move(+val.slice(space.length),i)};
 const key='wide'+space+String.fromCharCode(65+id);if(space==='calendar'){el.classList.toggle('wideWidget',!!options[key]);b.append(ctl('بعرض الصفحة','checkbox',!!options[key],v=>{options[key]=v;el.classList.toggle('wideWidget',v);persist()}))}
 box.append(b)})
 }order()
}
let prev=scrollY;
addEventListener('scroll',()=>{if(!options.hide)return;if(Math.abs(scrollY-prev)>9||scrollY<50){root.dataset.tucked=scrollY>prev&&scrollY>60&&scrollY+innerHeight<document.documentElement.scrollHeight-25;prev=scrollY}},{passive:true});
$('dock').addEventListener('focusin',()=>root.removeAttribute('data-tucked'));
$('fin').addEventListener('load',apply);document.addEventListener('jadwali-render',apply);
$('settingsSpace').addEventListener('change',()=>setTimeout(apply));apply();
})();
