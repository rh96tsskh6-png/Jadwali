(()=>{
const key='jadwali-day-colors-v1';
const defaults={work:'#806438',rest:'#536e60',leave:'#727480',weekend:'#79a7e8'};
const keys=Object.keys(defaults);
function fromStorage(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
let colors=fromStorage();
const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
function ink(value){
 const channels=value.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
 return .2126*channels[0]+.7152*channels[1]+.0722*channels[2]>.179?'#000000':'#ffffff';
}
function apply(){
 const root=document.documentElement;
 for(const k of keys){
   const value=colors[k], valid=hex(value);
   const input=document.querySelector('[data-day-color="'+k+'"]');
   if(input)input.value=valid?value:defaults[k];
   root.toggleAttribute('data-custom-'+k,valid);
   if(valid){root.style.setProperty('--day-'+k,value);root.style.setProperty('--ink-'+k,ink(value));}
   else {root.style.removeProperty('--day-'+k);root.style.removeProperty('--ink-'+k);}
 }
}
function persist(message){
 const feedback=document.getElementById('colorFeedback');
 try{localStorage.setItem(key,JSON.stringify(colors));if(feedback)feedback.textContent=message;}
 catch{if(feedback)feedback.textContent='تعذر حفظ الألوان في هذا المتصفح.';}
}
for(const input of document.querySelectorAll('[data-day-color]')){
 input.addEventListener('input',()=>{const k=input.dataset.dayColor;if(keys.includes(k)&&hex(input.value)){colors[k]=input.value;apply();}});
 input.addEventListener('change',()=>persist('تم حفظ الألوان على هذا الجهاز.'));
}
document.getElementById('resetDayColors')?.addEventListener('click',()=>{colors={};apply();persist('رجعت ألوان الحالات إلى الوضع الافتراضي.');});
window.addEventListener('storage',event=>{if(event.key===key){colors=fromStorage();apply();}});
apply();
})();
