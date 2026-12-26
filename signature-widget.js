'use strict';
(function(root){
 const cycle=29.530588853, epoch=Date.UTC(2000,0,6,18,14), names=['محاق','هلال متزايد','تربيع أول','أحدب متزايد','بدر','أحدب متناقص','تربيع أخير','هلال متناقص'];
 function moon(ms){const age=(( (ms-epoch)/86400000 %cycle)+cycle)%cycle;return {age,phase:Math.floor(age/cycle*8+.5)%8,light:(1-Math.cos(age/cycle*2*Math.PI))/2};}
 if(typeof module!=='undefined')module.exports={moon};
 if(typeof document==='undefined')return;
 const panel=node('section','','panel signature-widget'); panel.setAttribute('aria-label','الويدجت الذكي');
 const head=node('div','','signature-widget-head'), body=node('div','','signature-widget-body');
 const size=node('select');size.setAttribute('aria-label','حجم الويدجت');
 for(const [v,t] of [['small','صغير'],['medium','متوسط'],['large','كبير']]){const o=node('option',t);o.value=v;size.append(o)}
 try{size.value=localStorage.getItem('jd-signature-widget-size')||'medium'}catch{} if(!size.value)size.value='medium';
 head.append(node('h2','لمحة اليوم'));panel.append(head,body);
 $('eventsSpace').querySelector('.events-title').after(panel);
 const sizeLabel=node('label','حجم لمحة اليوم');sizeLabel.append(size);
 const todayOptions=node('details','','panel setting-section');todayOptions.id='todayOptions';$('settingsSpace').prepend(todayOptions);
 todayOptions.className='panel setting-section';todayOptions.append(node('summary','عرض التقويم واليوم'),sizeLabel);
 const fmt=new Intl.NumberFormat('ar-SA',{maximumFractionDigits:0});
 let weather=null;document.addEventListener('jd-weather',e=>{weather=e.detail;draw()});
 function draw(){panel.dataset.size=size.value;const key=todayKey(), m=moon(Date.now());const lunar=node('div','','signature-lunar');const disc=node('span',['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'][m.phase],'signature-moon');disc.setAttribute('aria-hidden','true');const info=node('div');info.append(node('strong',names[m.phase]),node('small','إضاءة تقريبية '+fmt.format(m.light*100)+'٪'));info.append(node('small','البدر بعد '+fmt.format((cycle/2-m.age+cycle)%cycle)+' يوم · المحاق بعد '+fmt.format((cycle-m.age)%cycle)+' يوم (تقريبي)'));lunar.append(disc,info);
 const day=node('button','','signature-widget-day');day.type='button';day.append(node('strong',weekDate(key)),node('small','عرض تفاصيل اليوم'));day.onclick=()=>selectDay(key,true);
 const details=node('div','','sig-widget-info');details.append(node('p',hijri.format(date(key))),node('p','العمل: '+(assignmentTitle(workAssignment(key))||'غير محدد'),'sig-work'));const sal=counterRows().find(x=>x.type==='salary');details.append(node('p',sal?'الراتب القادم: '+weekDate(sal.key):'الراتب: لم يحدد موعد','sig-salary'));const season=seasonFor(key);details.append(node('p',season.name+' · اليوم '+fmt.format(season.day),'sig-season'));const wx=node('button',weather?'الطقس: '+fmt.format(weather.temperature)+'° · '+weather.condition:'فتح الطقس','sig-weather');wx.type='button';wx.onclick=()=>displaySpace('weather');details.append(wx);const mini=node('div','','sig-mini');const first=monthStart(key);for(let j=0;j<(date(first).getDay()+1)%7;j++)mini.append(node('span'));for(let j=0;j<31;j++){const k=moveDays(first,j);if(k.slice(0,7)!==first.slice(0,7))break;const b=node('button',fmt.format(j+1));b.type='button';b.setAttribute('aria-label',weekDate(k));if(k===key)b.setAttribute('aria-current','date');b.onclick=()=>selectDay(k,true);mini.append(b)}body.replaceChildren(day,lunar,details,mini);}
 size.onchange=()=>{try{localStorage.setItem('jd-signature-widget-size',size.value)}catch{}draw()};document.addEventListener('jadwali-render',draw);draw();
})(typeof globalThis!=='undefined'?globalThis:this);
