(()=>{
const states=Object.freeze({
 work:['عمل','work'],rest:['راحة','rest'],handoff:['تعدية','work'],permit:['مرخّص','rest'],
 sick:['إجازة مرضية','leave'],mission:['مهمة','work'],delay:['تأخير','work'],training:['تدريب','work'],
 remote:['عمل عن بُعد','work'],extra:['عمل إضافي','work'],exception:['حالة أخرى','work']
});
function planned(w,d,key,elapsed){
 if(!w||!w.start||key<w.start)return '';
 const weekend=d.getDay()>=5;
 switch(w.mode){
  case 'official':return weekend?'rest':'work';
  case 'custom':return w.days?.includes(d.getDay())?'work':'rest';
  case 'monthly':return w.monthDays?.includes(d.getDate())?'work':'rest';
  case 'flexible':return '';
  case 'fortnight':return elapsed%28<14&&!weekend?'work':'rest';
  case 'weekly':{
   const on=+w.onWeeks, off=+w.offWeeks;
   if(!Number.isInteger(on)||!Number.isInteger(off)||on<1||off<1)return '';
   const active=Math.floor(elapsed/7)%(on+off)<on;
   return active&&w.days?.includes(d.getDay())?'work':'rest';
  }
  default:{
   const on=+w.on,off=+w.off;
   if(!Number.isInteger(on)||!Number.isInteger(off)||on<1||off<1)return '';
   return elapsed%(on+off)<on?'work':'rest';
  }
 }
}
function hours(from,to){
 const fmt=x=>typeof x==='string'&&/^\d\d:\d\d$/.test(x)?x:'';
 from=fmt(from);to=fmt(to);
 if(!from&&!to)return '';
 if(!from)return 'إلى '+to;
 if(!to)return 'من '+from;
 return from+' إلى '+to+(to<from?' (اليوم التالي)':'');
}
const seasons=[
 [1016,1206,'الوسم','١٦ أكتوبر إلى ٦ ديسمبر'],
 [1207,114,'المربعانية','٧ ديسمبر إلى ١٤ يناير'],
 [115,209,'الشبط (شباط)','١٥ يناير إلى ٩ فبراير'],
 [210,320,'العقارب','١٠ فبراير إلى ٢٠ مارس'],
 [321,415,'الحميمين','٢١ مارس إلى ١٥ أبريل'],
 [416,511,'الأذرعة','١٦ أبريل إلى ١١ مايو'],
 [512,619,'الثريا','١٢ مايو إلى ١٩ يونيو'],
 [620,702,'التوبيع','٢٠ يونيو إلى ٢ يوليو'],
 [703,728,'الجوزاء','٣ إلى ٢٨ يوليو'],
 [729,810,'المرزم','٢٩ يوليو إلى ١٠ أغسطس'],
 [811,823,'الكليبين','١١ إلى ٢٣ أغسطس'],
 [824,1015,'سهيل','٢٤ أغسطس إلى ١٥ أكتوبر']
];
function climate(d){
 const key=(d.getMonth()+1)*100+d.getDate();
 const phase=seasons.find(([a,b])=>a<=b?key>=a&&key<=b:key>=a||key<=b);
 if(!phase)return null;
 const [start,end,name,label]=phase;
 const startYear=d.getFullYear()-(start>end&&key<start?1:0);
 const endYear=startYear+(start>end?1:0);
 const utc=(year,mmdd)=>Date.UTC(year,Math.floor(mmdd/100)-1,mmdd%100);
 const today=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
 const first=utc(startYear,start);
 return [name,label,(today-first)/86400000+1,(utc(endYear,end)-first)/86400000+1];
}
window.workRules={states,planned,hours,climate};
})();
