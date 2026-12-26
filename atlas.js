'use strict';
(()=>{
 const atlas=panel('الأطلس الشمسي والقمري',[]),sky=node('div','','skyInfo'),strip=node('div','','strip'),hour=ctl('الساعة المحلية','range',12,draw);
 Object.assign(hour.lastChild,{min:0,max:23,value:12});hour.lastChild.oninput=draw;
 const places=JDLocal.cities||[['الرياض',24.71,46.68],['جدة',21.54,39.17],['مكة',21.42,39.83],['المدينة',24.47,39.61],['الدمام',26.42,50.09],['أبها',18.22,42.51],['تبوك',28.38,36.57]];
 const place=ctl('موقع الرصد','select','0',draw,places.map(([name],i)=>[i,name]));
 const showTime=t=>Number.isFinite(+t)?t.toLocaleTimeString('ar-SA',{timeZone:'Asia/Riyadh',hour:'numeric',minute:'2-digit'}):'—';
 let dispose;
 const kinds=['مدار السنة','المسار الموسمي','بطاقات المواسم','العد التنازلي','الأرض والشمس','أطلس السماء','المدار القمري','شريط المنازل','مشهد الطقس','تقويم الموسم','خريطة الحرارة','ملخص الموسم','الساعة الشمسية','طبقات الموسم','عجلة المواسم','رحلة الموسم'];
 const chart=node('div','','climateChart'),style=ctl('عرض الأطلس','select',localStorage.getItem('jd-atlas')||'5',v=>{localStorage.setItem('jd-atlas',v);draw()},kinds.map((x,i)=>[i,x]));
 function showChart(key,s,dt,lat,lon,sun){
 const i=style.lastChild.selectedIndex,year=+key.slice(0,4),yearRows=JDClimate.forYear(year);
 dispose?.();dispose=null;chart.dataset.mode=i;chart.replaceChildren();
 const pick=k=>{$('seasonDate').value=k;$('seasonDate').dispatchEvent(new Event('change'));draw()};
 const tile=(name,text,k)=>{const b=btn('',()=>pick(k));b.append(node('strong',name),node('small',text));chart.append(b);return b};
 const ring=(b,t)=>{b.style.left=50+37*Math.sin(t*2*Math.PI)+'%';b.style.top=50-37*Math.cos(t*2*Math.PI)+'%'};
 sky.hidden=i!==5;strip.hidden=i!==7;chart.hidden=i===5||i===7;
 if([0,1,2,3,14].includes(i)){
 yearRows.forEach((r,n)=>{
 const now=key>=r.start&&key<=r.end,next=r.start<key?JDClimate.forYear(year+1)[n].start:r.start;
 const b=tile(r.name,i===3?(now?'ينتهي بعد '+s.remaining:'يبدأ بعد '+dayDiff(key,next))+' يوم':i===2?r.description:r.start.slice(5),i===3&&!now?next:r.start);
 b.setAttribute('aria-pressed',now);
 if(i===0||i===14)ring(b,i===0?dayDiff(year+'-01-01',r.start)/dayDiff(year+'-01-01',(year+1)+'-01-01'):n/12)
 });
 if(i===0||i===14)chart.append(node('strong',s.name+' · '+s.day))
 }else if(i===4){
 const globe=node('div','','earth');
 const decl=SunCalc.getPosition(dt,89.999,0).altitude*180/Math.PI;
 const point=node('span','☀');point.style.top=50-decl/1.8+'%';point.style.left=50+(12-dt.getUTCHours())/24*100+'%';globe.append(point);
 const mark=node('span','●');mark.style.top=50-lat/1.8+'%';mark.style.left=50+lon/3.6+'%';globe.append(mark);
 chart.append(globe,node('p','شبكة تقريبية لخطوط الطول والعرض · النقطة لموقع الرصد والشمس لموضع الظهيرة التقريبي. ميل الشمس '+decl.toFixed(1)+'°'))
 if(window.WebGL2RenderingContext&&document.documentElement.dataset.eco!=='true')import('./vendor/orbit.js').then(m=>{if(globe.isConnected)dispose=m.globe(globe,lat,lon,decl,dt.getUTCHours())}).catch(()=>{});
 }else if(i===6){
 for(let n=0;n<8;n++){const k=moveDays(key,n*4),m=SunCalc.getMoonIllumination(date(k));ring(tile(['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'][Math.round(m.phase*8)%8],k.slice(5),k),n/8)}
 chart.append(node('strong','كل ٤ أيام'))
 }else if(i===8||i===10){
 let wx;try{wx=JSON.parse(localStorage.getItem('jd-weather-cache'))}catch{}
 if(!wx?.data?.daily)return chart.append(btn('اختر مدينة وحدّث الطقس',()=>displaySpace('weather')));
 chart.append(node('p',wx.name+' · آخر تحديث '+new Date(wx.at).toLocaleString('ar-SA')));
 const d=wx.data.daily;d.time.forEach((k,n)=>{const t=d.temperature_2m_max[n];const b=tile(k.slice(5),Math.round(t)+'° · '+(i===8?'مطر '+d.precipitation_probability_max[n]+'٪':Math.round(d.temperature_2m_min[n])+'°'),k);b.style.background='hsl('+Math.max(0,Math.min(230,220-t*5))+',45%,26%)';b.style.color='white'})
 }else if(i===9){
 for(let n=0;n<s.duration;n++){const k=moveDays(s.start,n);const b=tile(k.slice(5),assignmentTitle(workAssignment(k)),k);b.setAttribute('aria-pressed',key===k)}
 }else if(i===11){
 for(const [n,v] of [['الموسم',s.name],['المنزلة',s.mansion.name],['المنقضي',s.elapsed+' يوم'],['القادم',s.next]])tile(n,v,n==='القادم'?s.nextStart:s.start)
 }else if(i===12){
 for(const [n,v] of [['الفجر الفلكي',sun.nightEnd],['الشروق',sun.sunrise],['الظهر الشمسي',sun.solarNoon],['الغروب',sun.sunset],['نهاية الشفق',sun.night]])chart.append(section(n,[showTime(v)]))
 }else if(i===13){
 for(const [n,v] of [['المناخ',s.weather],['الزراعة',s.agriculture],['الموسم',s.description]])if(v)chart.append(panel(n,[node('p',v)]))
 }else if(i===15){
 const bar=node('progress');bar.max=s.duration;bar.value=s.day;chart.append(node('h3',s.name+' · '+s.progress+'٪'),bar);
 for(const m of s.mansions)tile(m.name,m.start+' — '+m.end,m.start);
 chart.append(btn('بداية '+s.next,()=>pick(s.nextStart)))
 }
 }
 function draw(){
 const key=$('seasonDate').value||selected,s=seasonFor(key);if(!s)return;
 const dt=new Date(key+'T'+String(hour.lastChild.value).padStart(2,'0')+':00:00+03:00'),[,lat,lon]=places[place.lastChild.selectedIndex];
 const sun=SunCalc.getTimes(new Date(key+'T12:00:00+03:00'),lat,lon),moon=SunCalc.getMoonIllumination(dt),deg=x=>Math.round(x*180/Math.PI);
 const pos=SunCalc.getPosition(dt,lat,lon),mp=SunCalc.getMoonPosition(dt,lat,lon);
 const globe=node('div','','skyDial');
 for(const [x,n] of [[pos,'☀'],[mp,'☾']]){const b=node('span',n);b.style.left=50+40*Math.sin(x.azimuth+Math.PI)*Math.cos(x.altitude)+'%';b.style.top=50-40*Math.cos(x.azimuth+Math.PI)*Math.cos(x.altitude)+'%';b.style.opacity=x.altitude<0?.32:1;globe.append(b)}
 const info=node('div');info.append(node('h3',s.name+' · '+s.mansion.name),node('p',showTime(dt)+' · بتوقيت الرياض'),node('p','الشروق '+showTime(sun.sunrise)+' · الغروب '+showTime(sun.sunset)),node('p','ارتفاع الشمس '+deg(pos.altitude)+'° · القمر '+deg(mp.altitude)+'°'),node('p','إضاءة القمر '+Math.round(moon.fraction*100)+'٪'),node('small','الشمال في الأعلى. الرمز الخافت تحت الأفق. القيم فلكية تقريبية.'));
 sky.replaceChildren(globe,info);showChart(key,s,dt,lat,lon,sun);
 strip.replaceChildren(...JDClimate.forYear(+key.slice(0,4)).flatMap(t=>t.mansions.map(m=>{const b=btn(m.name,()=>{$('seasonDate').value=m.start;$('seasonDate').dispatchEvent(new Event('change'));draw()});b.setAttribute('aria-pressed',m.name===s.mansion.name);b.append(node('small',m.start));return b})))
 }
 style.lastChild.setAttribute('aria-label','عرض الأطلس');$('financeAppearance').append(style);atlas.append(place,hour,sky,strip,chart);$('seasonInfo').before(atlas);atlas.ontoggle=draw;$('seasonDate').addEventListener('change',draw);
 const holder=panel('خريطة الطقس ورادار الهطول',[]),canvas=node('div','','wxMap'),status=node('p'),time=node('small'),slider=node('input'),play=btn('تشغيل',toggle),tools=node('div','','widgetRow');
 let map,radar,frames=[],timer,marker;
 slider.type='range';slider.min=0;slider.setAttribute('aria-label','وقت الرادار');slider.oninput=update;tools.append(slider,time,play);tools.hidden=canvas.hidden=true;
 const compare=panel('مقارنة المدن وطبقات التوقعات',[]),history=panel('ذاكرة المناخ ومقارنة السنوات',[]),towns=JDLocal.cities;
 const station=node('div','','towns'),plot=node('div','','towns'),legend=node('p'),past=node('div','','towns'),msg=node('small');
 let saved=[0,3];try{const a=JSON.parse(localStorage.getItem('jd-towns'));if(Array.isArray(a)&&a.every(i=>towns[i]))saved=a}catch{}
 const metrics=[['temperature_2m','الحرارة','°م'],['relative_humidity_2m','الرطوبة','٪'],['wind_speed_10m','الرياح','كم/س'],['pressure_msl','الضغط','hPa'],['cloud_cover','السحب','٪'],['precipitation','الهطول','مم'],['dust','الغبار','µg/m³'],['us_aqi','جودة الهواء','US AQI']];
 const layer=ctl('المتغيّر','select',0,showValues,metrics.map((r,i)=>[i,r[1]])),future=ctl('وقت التوقع','range',0,showValues),alpha=ctl('شفافية الرادار','range',68,v=>radar?.setOpacity(+v/100)),enabled=ctl('إظهار الرادار','checkbox',true,v=>{if(v)update();else{stop();radar?.remove()}});
 alpha.lastChild.oninput=alpha.lastChild.onchange;future.lastChild.oninput=showValues;future.lastChild.disabled=true;
 let cache=[],markers=[],fetchSeq=0;
 function clearMarkers(){markers.forEach(x=>x.remove());markers=[]}
 for(const [i,[name]] of towns.entries())station.append(ctl(name,'checkbox',saved.includes(i),v=>{
 saved=v?[...saved,i]:saved.filter(x=>x!==i);localStorage.setItem('jd-towns',JSON.stringify(saved));fetchSeq++;cache=[];plot.replaceChildren();clearMarkers();legend.textContent='حدّث المدن المختارة';future.lastChild.disabled=true;refresh.disabled=false
 }));
 async function readWeather(host,cityList,fields){
 const url=host+'?latitude='+cityList.map(x=>x[1]).join(',')+'&longitude='+cityList.map(x=>x[2]).join(',')+'&hourly='+fields+'&timezone=Asia%2FRiyadh&forecast_days=3';
 const r=await fetch(url,{signal:AbortSignal.timeout(15000),credentials:'omit'});if(!r.ok)throw Error();const data=await r.json();return Array.isArray(data)?data:[data]
 }
 const refresh=btn('تحديث المدن المختارة',async()=>{
 if(!saved.length)return legend.textContent='اختر مدينة على الأقل';
 const id=++fetchSeq,places=saved.map(i=>towns[i]);refresh.disabled=true;legend.textContent='جارٍ جلب البيانات…';
 try{
 const [wx,air]=await Promise.allSettled([readWeather('https://api.open-meteo.com/v1/forecast',places,'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,pressure_msl,cloud_cover,precipitation'),readWeather('https://air-quality-api.open-meteo.com/v1/air-quality',places,'dust,us_aqi')]);
 if(id!==fetchSeq)return;
 cache=places.map((place,i)=>({place,weather:wx.value?.[i]?.hourly,air:air.value?.[i]?.hourly}));
 const times=cache[0].weather?.time||cache[0].air?.time;if(!times)throw Error();
 Object.assign(future.lastChild,{min:0,max:times.length-1,disabled:false,value:Math.max(0,times.findLastIndex(t=>new Date(t+':00+03:00')<=new Date()))});showValues()
 }catch{clearMarkers();plot.replaceChildren();cache=[];legend.textContent='تعذر تحديث التوقعات. تحقق من الاتصال.'}finally{refresh.disabled=false}
 });
 function showValues(){
 if(!cache.length)return;clearMarkers();plot.replaceChildren();
 const m=+layer.lastChild.value,[prop,label,unit]=metrics[m],i=+future.lastChild.value,t=(cache[0].weather||cache[0].air).time[i];
 legend.textContent=label+' · '+t.replace('T',' ')+' · بتوقيت الرياض. ألوان النقاط للمقارنة بين المدن المحددة.';
 const values=cache.map(o=>{const a=m<6?o.weather:o.air;return a?.[prop]?.[a.time.indexOf(t)]}),valid=values.filter(Number.isFinite),lo=Math.min(...valid),hi=Math.max(...valid);
 cache.forEach((o,j)=>{
 const [name,lat,lng]=o.place,n=values[j],txt=Number.isFinite(n)?n+' '+unit+(prop==='us_aqi'&&n>500?' · خارج النطاق المعتاد للمؤشر، تحقّق من المصدر':''):'غير متاح';
 const c=Number.isFinite(n)?'hsl('+(197-170*(n-lo)/(hi-lo||1))+',60%,43%)':'gray';
 const b=btn('',()=>{if(map){holder.open=true;requestAnimationFrame(()=>{map.invalidateSize();map.setView([lat,lng],7)});holder.scrollIntoView({block:'start'})}else{holder.open=true;holder.scrollIntoView({block:'start'})}});
 b.append(node('strong',name),node('span',txt));b.style.borderInlineStart='5px solid '+c;plot.append(b);
 if(m===2&&Number.isFinite(o.weather?.wind_direction_10m?.[i])){const arrow=node('b','↑');arrow.style.transform='rotate('+(180+o.weather.wind_direction_10m[i])+'deg)';b.append(arrow)}
 if(map&&Number.isFinite(n))markers.push(L.circleMarker([lat,lng],{radius:12,color:'#fff',weight:1,fillColor:c,fillOpacity:.9}).bindTooltip(name+' · '+txt).addTo(map))
 })
 }
 const city=ctl('المدينة','select',0,()=>{},towns.map(([n],i)=>[i,n])),monthField=ctl('شهر السجل','month',monthStart(today,-2).slice(0,7),()=>{});
 const memory=btn('قارن بالسنة السابقة',async()=>{
 const ym=monthField.lastChild.value;if(!ym||ym>=today.slice(0,7)||ym<'1941-01')return msg.textContent='اختر شهرًا مكتملًا منذ ١٩٤١.';
 const [name,lat,lng]=towns[city.lastChild.value];past.replaceChildren();msg.textContent='جارٍ جلب بيانات الأرشيف…';memory.disabled=true;
 try{
 const cards=await Promise.all([0,-12].map(async off=>{
 const a=monthStart(ym+'-01',off),z=moveDays(monthStart(a,1),-1);
 const response=await fetch('https://archive-api.open-meteo.com/v1/archive?latitude='+lat+'&longitude='+lng+'&start_date='+a+'&end_date='+z+'&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FRiyadh',{signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error();const d=(await response.json()).daily;if(!d||[d.temperature_2m_max,d.temperature_2m_min,d.precipitation_sum].some(x=>!x.length||x.some(n=>!Number.isFinite(n))))throw Error();
 return section(name+' · '+a.slice(0,7),['أعلى حرارة '+Math.max(...d.temperature_2m_max)+'°','أدنى حرارة '+Math.min(...d.temperature_2m_min)+'°','الهطول '+d.precipitation_sum.reduce((sum,v)=>sum+v,0).toFixed(1)+' مم','أيام دون الصفر '+d.temperature_2m_min.filter(x=>x<0).length,'أيام بلغت ٤٠° أو أكثر '+d.temperature_2m_max.filter(x=>x>=40).length])
 }));past.append(...cards);msg.textContent='بيانات إعادة التحليل من Open-Meteo'
 }catch{msg.textContent='تعذّر الحصول على شهرين مكتملين. جرّب شهرًا أقدم.'}finally{memory.disabled=false}
 });
 const choices=panel('تحديد المدن المفضلة',[station]);compare.append(choices,refresh,layer,future,legend,plot,node('small','تظهر نقاط المدن على الخريطة عند فتحها. المصدر '),linkTo('Open-Meteo','https://open-meteo.com/'),linkTo(' · CAMS','https://atmosphere.copernicus.eu/'));
 history.append(city,monthField,memory,msg,past,linkTo('Open-Meteo','https://open-meteo.com/en/docs/historical-weather-api'));
 $('weatherSpace').append(compare);$('climateSpace').append(history);tools.append(enabled,alpha);
 function stop(){clearInterval(timer);timer=null;play.textContent='تشغيل'}
 function toggle(){if(timer)return stop();play.textContent='إيقاف';timer=setInterval(()=>{slider.value=(+slider.value+1)%frames.length;update()},1400)}
 function update(){
 const f=frames[+slider.value];if(!f)return;
 time.textContent=showTime(new Date(f.time*1000))+' · الرياض';
 if(radar)radar.remove();if(!enabled.lastChild.checked)return;
 radar=L.tileLayer('https://tilecache.rainviewer.com'+f.path+'/256/{z}/{x}/{y}/2/1_1.png',{maxNativeZoom:7,opacity:+alpha.lastChild.value/100,attribution:'<a href="https://www.rainviewer.com/">RainViewer</a>'}).addTo(map);
 radar.on('tileerror',()=>status.textContent='تعذّر تحميل بعض صور الرادار. لا تعتمد على خلو الخريطة.')
 }
 async function open(){
 stop();canvas.hidden=false;
 if(!map){
 map=L.map(canvas,{maxZoom:12,minZoom:2}).setView([24.71,46.68],5);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 map.on('click',async e=>{
 const {lat,lng}=e.latlng;if(marker)marker.remove();const pin=marker=L.popup().setLatLng(e.latlng).setContent('جارٍ التحديث…').openOn(map);
 try{const u='https://api.open-meteo.com/v1/forecast?latitude='+lat.toFixed(2)+'&longitude='+lng.toFixed(2)+'&current=temperature_2m,wind_speed_10m,precipitation';
 const x=(await (await fetch(u,{signal:AbortSignal.timeout(12000)})).json()).current;
 pin.setContent(node('span',Number(x.temperature_2m)+'° · رياح '+Number(x.wind_speed_10m)+' كم/س · هطول '+Number(x.precipitation)+' مم · Open-Meteo'))}catch{pin.setContent('تعذّر جلب الطقس')}}
 )}
 map.invalidateSize();showValues();status.textContent='جارٍ تحديث الرادار…';
 try{
 const d=await (await fetch('https://api.rainviewer.com/public/weather-maps.json',{cache:'no-store',signal:AbortSignal.timeout(12000)})).json();
 frames=d.radar.past.filter(x=>/^\/v2\/radar\/[a-zA-Z0-9_-]{1,64}$/.test(x.path));if(!frames.length||!Number.isFinite(frames.at(-1).time))throw Error();
 slider.max=frames.length-1;slider.value=slider.max;tools.hidden=false;status.textContent='رادار سابق · '+new Date(frames.at(-1).time*1000).toLocaleString('ar-SA')+' · التغطية تختلف حسب المنطقة.';update()
 }catch{if(radar)radar.remove();tools.hidden=true;status.textContent='الرادار غير متاح الآن. اضغط أي نقطة للاستعلام عن الطقس.'}
 }
 holder.append(node('p','افتح الخريطة للاتصال بـ OpenStreetMap وRainViewer. عند الضغط على نقطة تُرسل إحداثياتها إلى Open-Meteo.'),btn('فتح الخريطة وتحديثها',open),canvas,status,tools,linkTo('Open-Meteo','https://open-meteo.com/'));$('weatherSpace').append(holder);
 holder.ontoggle=()=>{if(!holder.open)stop();else map?.invalidateSize()};
 document.addEventListener('jadwali-render',()=>{if(primarySpace!=='weather')stop();else map?.invalidateSize();if(primarySpace==='climate'&&atlas.open)draw()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 document.addEventListener('jd-forecast',e=>{const d=e.detail.data;if(map)map.setView([d.latitude,d.longitude],7)});
})();
