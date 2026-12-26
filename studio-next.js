'use strict';
(()=>{
const root=document.documentElement,key='jd-studio-next',defaults={shape:'pure',tint:7,mode:'tinted',dock:'elevated',font:'Tajawal',heading:'Tajawal',numbers:'Tajawal',weight:400,scale:100,reflection:53,depth:35,blur:12,motion:true,weatherTab:true};let s={...defaults},vault={};try{s={...s,...JSON.parse(localStorage.getItem(key)||'{}')};vault=JSON.parse(localStorage.getItem(key+'-vault')||'{}')}catch{}
const shapes=['pure','soft','rounded','crystal','floating','capsule','connected','orbit','minimal','adaptive'],modes=['tinted','edge','dot','line','reflection','pure','adaptive'],docks=['floating','elevated','island','modules','adaptive','morph','minimal'];const fonts=['IBM Plex Sans Arabic','Alexandria','Tajawal','Cairo','Readex Pro','Noto Sans Arabic','Almarai','Noto Kufi Arabic','Changa','Reem Kufi','Amiri','Aref Ruqaa','El Messiri','Mada','Baloo Bhaijaan 2','Noto Naskh Arabic','Markazi Text','Lemonada','Rakkas','Lalezar','Rubik','Vazirmatn','system-ui'];
const titles=['افتراضي','ناعم','مستدير','كريستال','عائم','كبسولة','متصل','مداري','بسيط','متكيّف'];
const workStyles=node('details','','work-styles');
const heading=node('summary','أشكال خلايا العمل'), current=node('span');
const choices=node('div','','work-shapes');
heading.append(current);
const follow=btn('اتّباع شكل التقويم',()=>{delete s.workShape;apply()});
workStyles.append(heading,choices,follow);
workStyles.classList.add('setting-section','panel');$('settingsSpace').prepend(workStyles);
shapes.forEach((shape,i)=>{
 const choice=btn('',()=>{s.workShape=shape;apply()});
 choice.dataset.shape=shape;
 const sample=node('i');sample.setAttribute('aria-hidden','true');
 choice.append(sample,node('span',titles[i]));
 choices.append(choice);
});
function syncFonts(doc){
 if(!doc)return;
 for(const name of ['font','heading','numbers','weight']){
  doc.documentElement.style.setProperty('--next-'+name,root.style.getPropertyValue('--next-'+name));
 }
}
$('fin')?.addEventListener('load',()=>syncFonts($('fin').contentDocument));
function apply(){
 const custom=shapes.includes(s.workShape);
 const active=custom?s.workShape:shapes.includes(s.shape)?s.shape:'pure';
 root.dataset.workShape=active;
 current.textContent=titles[shapes.indexOf(active)];
 follow.setAttribute('aria-pressed',String(!custom));
 for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.shape===active));
 for(const k of ['shape','mode','dock','motion'])root.dataset['next'+k]=s[k];for(const k of ['tint','reflection','depth'])root.style.setProperty('--next-'+k,s[k]/100);root.style.setProperty('--next-blur',s.blur+'px');root.style.setProperty('--next-font',JSON.stringify(s.font)+',system-ui,sans-serif');root.style.setProperty('--next-heading',JSON.stringify(s.heading)+',system-ui,sans-serif');root.style.setProperty('--next-numbers',JSON.stringify(s.numbers)+',system-ui,sans-serif');root.style.setProperty('--next-weight',s.weight);root.style.setProperty('--next-scale',s.scale/100);const nav=$('dock');for(const k of tabOrder()){const b=nav.querySelector(`[data-space="${k}"]`);if(b)nav.append(b)}nav.querySelector('[data-space="settings"]').hidden=false;nav.querySelector('[data-space="weather"]').hidden=false;try{localStorage.setItem(key,JSON.stringify(s))}catch{}try{const d=$('fin').contentDocument;syncFonts(d)}catch{}}
const studio=panel('Control Studio · الهوية والخطوط',[]);studio.open=true;const preview=node('div','','next-preview');preview.append(node('h2','جدولي'),node('p','التقويم · العمل · راتبي'),node('strong','12,850.00 · 08:42:16','next-number'));studio.append(preview);const controls=[];function select(k,label,values){const l=ctl(label,'select',s[k],v=>{s[k]=v;apply()},values.map((v,i)=>[v,k==='shape'?titles[i]:v]));controls.push([k,l.querySelector('select')]);studio.append(l)}function range(k,label,min,max){const l=node('label',label),i=node('input');i.type='range';i.min=min;i.max=max;i.value=s[k];i.oninput=()=>{s[k]=+i.value;apply()};l.append(i);controls.push([k,i]);studio.append(l)}
select('shape','شكل خلايا التقويم',shapes);const calendarShape=studio.lastElementChild;select('mode','طريقة تلوين الزجاج',modes);select('dock','تصميم شريط التنقل',docks);select('font','خط الواجهة',fonts);select('heading','خط العناوين',fonts);select('numbers','خط الأرقام',['IBM Plex Sans Arabic','Tajawal','Cairo','Inter','Manrope','Space Grotesk','IBM Plex Mono','Roboto Mono','JetBrains Mono','system-ui']);for(const x of [['tint','التلوين',0,25],['reflection','الانعكاس',0,100],['depth','العمق',0,100],['blur','التمويه',0,30],['weight','وزن الخط',300,700],['scale','حجم النص',85,125]])range(...x);for(const [k,label] of [['motion','المؤثرات']]){const l=ctl(label,'checkbox',s[k],v=>{s[k]=v;apply()});controls.push([k,l.querySelector('input')]);studio.append(l)}
workStyles.prepend(heading);$('settingsSpace').prepend(panel('أشكال خلايا التقويم',[calendarShape]));window.studioFonts=fonts;const name=node('input');name.placeholder='اسم التصميم';const list=node('select');window.jdFontPreset=font=>{if(fonts.includes(font)){s.font=s.heading=s.numbers=font;sync()}};function sync(){for(const [k,i] of controls)if(i.type==='checkbox')i.checked=s[k];else i.value=s[k];apply()}function redraw(){list.replaceChildren(...Object.keys(vault).map(n=>{const o=node('option',n);o.value=n;return o}))}studio.id='identity';studio.append(name,btn('حفظ التصميم',()=>{const n=name.value.trim();if(!n)return;vault[n]=window.themePack?.()||{...s};localStorage.setItem(key+'-vault',JSON.stringify(vault));redraw();list.value=n}),list,btn('استعادة التصميم',()=>{if(vault[list.value]){if(vault[list.value].format)return window.importTheme(vault[list.value]);s={...defaults,...vault[list.value]};sync()}}),btn('الافتراضي',()=>{s={...defaults};sync()}));redraw();$('settingsSpace').prepend(studio);
const weather=btn('الطقس والتوقعات',()=>displaySpace('weather'));$('climateSpace').prepend(weather);
let last='';document.addEventListener('jadwali-render',()=>{apply();if(last!==primarySpace){const p=$(primarySpace+'Space');if(root.dataset.eco!=='true'&&s.motion&&p?.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)p.animate([{opacity:.65,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:230});last=primarySpace}});document.addEventListener('pointermove',e=>{const c=e.target.closest('.schedule-day,.wm-cell,#dock button');if(!c||!s.motion)return;const r=c.getBoundingClientRect();c.style.setProperty('--px',(e.clientX-r.left)/r.width*100+'%');c.style.setProperty('--py',(e.clientY-r.top)/r.height*100+'%')});apply();
})();
