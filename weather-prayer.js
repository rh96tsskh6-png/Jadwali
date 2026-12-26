// Local conditions and calculated prayer times. No requests until the user chooses a location.
(() => {
  'use strict';

  const cities = [
    ['الرياض', 24.71, 46.68], ['مكة المكرمة', 21.42, 39.83],
    ['المدينة المنورة', 24.47, 39.61], ['جدة', 21.54, 39.17],
    ['الدمام', 26.42, 50.09], ['الخبر', 26.22, 50.2],
    ['الهفوف', 25.38, 49.59], ['الجبيل', 27, 49.66],
    ['الطائف', 21.27, 40.42], ['بريدة', 26.36, 43.98],
    ['عنيزة', 26.09, 43.99], ['حائل', 27.51, 41.69],
    ['تبوك', 28.38, 36.57], ['سكاكا', 29.97, 40.21],
    ['عرعر', 30.98, 41.04], ['رفحاء', 29.62, 43.49],
    ['طريف', 31.67, 38.66], ['الباحة', 20.01, 41.47],
    ['أبها', 18.22, 42.51], ['جازان', 16.89, 42.55],
    ['نجران', 17.49, 44.13], ['ينبع', 24.09, 38.06]
  ];
  const mounted = new WeakMap();
  const numerals = new Intl.NumberFormat('ar-SA', { maximumFractionDigits: 1 });
  const formatTime = value => {
    const match = /^(?:[01]\d|2[0-3]):[0-5]\d/.exec(value || '');
    return match ? match[0].replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : '—';
  };

  function calendarDate(timeZone) {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit', month: '2-digit', year: 'numeric', timeZone
    });
    return formatter.format(new Date()).replaceAll('/', '-');
  }

  function condition(code) {
    if (code === 0) return 'صحو';
    if (code === 1) return 'صافٍ غالبًا';
    if (code === 2) return 'غائم جزئيًا';
    if (code === 3) return 'غائم';
    if ([45, 48].includes(code)) return 'ضباب';
    if ([51, 53, 55].includes(code)) return 'رذاذ';
    if ([56, 57, 66, 67].includes(code)) return 'هطول متجمّد';
    if ([61, 63, 65].includes(code)) return 'أمطار';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'ثلوج';
    if ([80, 81, 82].includes(code)) return 'زخات مطر';
    if ([95, 96, 99].includes(code)) return 'عواصف رعدية';
    return '';
  }

  async function request(url, fields) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url + '?' + new URLSearchParams(fields), {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer',
        mode: 'cors', cache: 'no-store'
      });
      if (!response.ok) throw Error('تعذّر الاتصال بالمصدر.');
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function prayers(coords, timeZone) {
    // With GPS, the device and the requested location can be on different dates.
    const read = day => request('https://api.aladhan.com/v1/timings/' + day, { ...coords, method: 4 });
    const guess = calendarDate(timeZone);
    let reply = await read(guess);
    const localDate = calendarDate(reply.data?.meta?.timezone || timeZone);
    if (localDate !== guess) reply = await read(localDate);
    const { date, meta, timings } = reply.data || {};
    if (date?.gregorian?.date !== localDate || meta?.method?.id !== 4 || !timings?.Fajr) {
      throw Error('تعذّر التحقق من التاريخ وطريقة الحساب.');
    }
    return { timings, timeZone: meta.timezone };
  }

  function el(tag, text = '', className = '') {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function source(title, url) {
    const anchor = el('a', title);
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    return anchor;
  }

  function skyIcon(code,night=false){
    const img=el('span','','skyIcon');
    img.setAttribute('aria-hidden','true');
    const sun='<circle cx="20" cy="18" r="8"/><path d="M20 4v3m0 22v3M6 18h3m22 0h3M10 8l2 2m16 16 2 2M10 28l2-2M28 10l2-2"/>';
    const moon='<path d="M26 4a14 14 0 1 0 13 18A13 13 0 0 1 26 4Z"/>';
    const cloud='<path fill="currentColor" fill-opacity=".13" d="M13 35a8 8 0 0 1 0-16 12 12 0 0 1 23 3 6.5 6.5 0 1 1 1 13Z"/>';
    const drop=code>=95?'<path d="m25 30-4 8h6l-5 8"/>':code>=71&&code<=77||code===85||code===86?'<path d="M15 41h.1m9 3h.1m9-3h.1"/>':code>=51?'<path d="m17 39-2 5m10-5-2 5m10-5-2 5"/>':code>=45?'<path d="M11 40h26m-20 5h14"/>':'';
    img.innerHTML='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+(code<3?(night?moon:sun):'')+(code>=2?cloud:'')+drop+'</svg>';
    return img
  }
  function renderWeather(panel,data,sample=false){
    const c=data?.current,h=data?.hourly,d=data?.daily;
    if(!Number.isFinite(c?.temperature_2m))throw Error();
    const value=(n,u='°')=>Number.isFinite(n)?numerals.format(Math.round(n))+u:'—';
    const hero=el('div','','skyNow'),row=el('div','','skyRow'),copy=el('div'),facts=el('div','','skyFacts');
    copy.append(el('small',condition(c.weather_code)),el('strong',value(c.temperature_2m)),el('span','المحسوسة '+value(c.apparent_temperature)));
    row.append(copy,skyIcon(c.weather_code,!c.is_day));
    for(const [label,v] of [['العظمى',value(d?.temperature_2m_max?.[0])],['الصغرى',value(d?.temperature_2m_min?.[0])],['فرصة المطر',value(d?.precipitation_probability_max?.[0],'٪')]]){
      const item=el('div');item.append(el('small',label),el('b',v));facts.append(item)
    }
    hero.append(row,facts);panel.replaceChildren(hero);
    const tabs=el('div','','wxSwitch'),strip=el('div','','wxHours'),days=el('div','','wxList'),more=el('div','','wxDetails');
    if(h?.time){
      const start=h.time.findIndex(t=>t>=c.time);
      if(start>=0)for(let i=start;i<Math.min(start+24,h.time.length);i++){
        const item=el('div');item.append(el('small',formatTime(h.time[i].slice(11,16))),skyIcon(h.weather_code[i],+h.time[i].slice(11,13)<6||+h.time[i].slice(11,13)>=18),el('b',value(h.temperature_2m[i])),el('small',value(h.precipitation_probability[i],'٪')));
        item.title=condition(h.weather_code[i]);strip.append(item)
      }
    }
    d?.time?.forEach((t,i)=>{
      const item=el('div');item.append(el('b',i?new Date(t+'T12:00:00').toLocaleDateString('ar-SA',{weekday:'long'}):'اليوم'),skyIcon(d.weather_code[i]),el('span',condition(d.weather_code[i])),el('bdi',value(d.temperature_2m_min[i])+' – '+value(d.temperature_2m_max[i])),el('small',value(d.precipitation_probability_max[i],'٪')));days.append(item)
    });
    const vis=h?.visibility?.[h.time.findIndex(t=>t>=c.time)];
    for(const [label,v,u] of [['الرطوبة',c.relative_humidity_2m,'٪'],['الرياح',c.wind_speed_10m,' كم/س'],['الهبات',c.wind_gusts_10m,' كم/س'],['اتجاه الرياح',c.wind_direction_10m,'°'],['الرؤية',Number.isFinite(vis)?vis/1000:null,' كم'],['الضغط',c.pressure_msl,' هكتوباسكال'],['الغيوم',c.cloud_cover,'٪'],['الأشعة فوق البنفسجية',d?.uv_index_max?.[0],'']]){
      if(!Number.isFinite(v))continue;
      const item=el('div');item.append(el('small',label),el('b',numerals.format(v)+u));more.append(item)
    }
    const views=[strip,days,more];
    const choose=i=>views.forEach((view,j)=>{view.hidden=i!==j;tabs.children[j].setAttribute('aria-pressed',String(i===j))});
    ['بالساعة','١٠ أيام','التفاصيل'].forEach((name,i)=>{
      const button=el('button',name);button.type='button';button.onclick=()=>choose(i);tabs.append(button);
      if(!views[i].childElementCount)views[i].append(el('p','لا تتوفر بيانات لهذا العرض.'));
    });
    panel.append(tabs,...views);choose(0);
    if(!sample)document.dispatchEvent(new CustomEvent('jd-weather',{detail:{temperature:c.temperature_2m,condition:condition(c.weather_code)}}))
  }

  function renderTimes(panel, rows) {
    const grid = el('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(5.5rem,100%),1fr));gap:8px;margin-block:.8rem';
    for (const [label, time] of rows) {
      const tile = el('div', '', 'detail-tile');
      tile.style.textAlign = 'center';
      const clock = el('bdi', formatTime(time));
      clock.dir = 'ltr';
      clock.style.cssText = 'display:block;font-size:1.2rem;font-weight:650;font-variant-numeric:tabular-nums';
      tile.append(el('small', label, 'muted'), clock);
      grid.append(tile);
    }
    panel.append(grid);
  }

  function mount(host) {
    if (mounted.get(host)?.parentElement === host) return mounted.get(host);
    const box = el('section', '', 'panel setting-section jd-local');
    box.dir = 'rtl';
    const controls = el('div', '', 'settings-actions');
    const picker = el('select');
    picker.setAttribute('aria-label', 'اختر مدينة للطقس ومواقيت الصلاة');
    const empty = el('option', 'اختر مدينة سعودية');
    empty.value = '';
    picker.append(empty);
    for (const [name] of cities) {
      const option = el('option', name);
      option.value = name;
      picker.append(option);
    }
    const cityButton = el('button', 'تحديث الطقس', 'wxRefresh');
    const gpsButton = el('button', 'استخدام موقعي');
    cityButton.type = gpsButton.type = 'button';
    const status = el('p', '', 'muted');
    status.setAttribute('role', 'status');
    const weatherBox = el('div');
    const timeBox = el('div');
    const attribution = el('small', '', 'muted');
    attribution.append(
      source('الطقس من Open-Meteo', 'https://open-meteo.com/'), ' · ',
      source('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'), ' · ',
      source('مواقيت أم القرى عبر AlAdhan', 'https://aladhan.com/calculation-methods')
    );
    const times=el('details'),sources=el('details');
    times.append(el('summary','مواقيت الصلاة'),timeBox);times.hidden=true;
    sources.append(el('summary','المصادر والخصوصية'),attribution);
    controls.className='wxPlace';controls.append(picker,cityButton,gpsButton);
    weatherBox.className='wxReport';status.className='wxMessage';
    const emptyView=()=>{
      const blank=el('div','','skyNow wxEmpty'),preview=el('button','تجربة العرض ببيانات توضيحية');
      preview.onclick=()=>{
        const start=new Date('2026-12-20T11:00:00Z'),seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
        const time=seq(24,i=>new Date(+start+i*3600000).toISOString().slice(0,16));
        status.textContent='مثال توضيحي فقط · درجات افتراضية';
        renderWeather(weatherBox,{current:{temperature_2m:21,weather_code:2,apparent_temperature:20,is_day:1,relative_humidity_2m:42,wind_speed_10m:12,wind_gusts_10m:18,pressure_msl:1016,cloud_cover:38,wind_direction_10m:310,time:time[0]},hourly:{time,temperature_2m:seq(24,i=>Math.round(18+5*Math.cos((i-3)*Math.PI/12))),weather_code:seq(24,i=>i<4?2:0),precipitation_probability:seq(24,i=>i<4?10:0),visibility:[12000]},daily:{time:seq(10,i=>new Date(+start+i*86400000).toISOString().slice(0,10)),temperature_2m_min:[13,12,11,12,10,9,10,13,11,14],temperature_2m_max:[23,24,21,20,19,18,21,24,22,25],weather_code:[2,1,3,61,2,3,0,2,0,1],precipitation_probability_max:[10,5,30,70,20,10,0,10,0,0],uv_index_max:[4]}},true)
      };
      blank.append(skyIcon(2),el('h2','طقس مدينتك'),el('p',picker.value?'اضغط تحديث الطقس لعرض التوقعات.':'اختر المدينة ثم اضغط تحديث الطقس.'),preview);
      weatherBox.replaceChildren(blank)
    };
    box.append(controls,status,weatherBox,times,sources);
    sources.append(el('p','عند التحديث تُرسل إحداثيات المدينة أو موقعك التقريبي إلى Open-Meteo وAlAdhan.'));
    mounted.set(host, box);
    host.append(box);
    function pending(active) {
      picker.disabled = gpsButton.disabled = active;
      cityButton.disabled = active || !picker.value;
      box.setAttribute('aria-busy', String(active));
    }
    function reset() {
      pending(false);
      weatherBox.replaceChildren();
      times.hidden=true;timeBox.replaceChildren();
      status.textContent = '';
    }
    reset();
    picker.onchange = ()=>{reset();emptyView()};

    async function show(name, latitude, longitude, zone) {
      pending(true);
      status.textContent = 'جارٍ تحديث بيانات ' + name + '…';
      const coords = { latitude: latitude.toFixed(2), longitude: longitude.toFixed(2) };
      const readings = request('https://api.open-meteo.com/v1/forecast', {
        ...coords, current: 'temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m,apparent_temperature,pressure_msl,wind_gusts_10m,cloud_cover,is_day,wind_direction_10m',
        hourly:'temperature_2m,weather_code,precipitation_probability,visibility',
        daily: 'sunrise,sunset,weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max', timezone: zone || 'auto', forecast_days: 10
      });
      const prayerTimes = prayers(coords, zone);
      const [weather, schedule] = await Promise.allSettled([readings, prayerTimes]);
      const timeZone = schedule.value?.timeZone || weather.value?.timezone || zone;
      const date = new Date().toLocaleDateString('ar-SA', {
        calendar: 'gregory', day: 'numeric', month: 'long', year: 'numeric', timeZone
      });
      status.textContent = [name, date, weather.value?.current?.time?.slice(11,16)].filter(Boolean).join(' · ');
      try {
        renderWeather(weatherBox, weather.value);document.dispatchEvent(new CustomEvent('jd-forecast',{detail:{name,data:weather.value,at:Date.now()}}));
        try {localStorage.setItem('jd-weather-cache',JSON.stringify({name,data:weather.value,at:Date.now()}))}catch{}
      } catch {
        emptyView();status.textContent='تعذّر تحديث طقس '+name+'، حاول مجددًا.';
        try{const saved=JSON.parse(localStorage.getItem('jd-weather-cache'));if(saved?.name===name){renderWeather(weatherBox,saved.data);weatherBox.prepend(el('p','بيانات محفوظة وليست مباشرة · '+new Date(saved.at).toLocaleString('ar-SA'),'muted'));document.dispatchEvent(new CustomEvent('jd-weather',{detail:null}))}}catch{}
      }
      timeBox.replaceChildren();
      times.hidden=false;const t = schedule.value?.timings;
      if (t) {
        renderTimes(timeBox, [
          ['الفجر', t.Fajr], ['الشروق', t.Sunrise], ['الظهر', t.Dhuhr], ['العصر', t.Asr],
          ['الغروب', t.Sunset], ['المغرب', t.Maghrib], ['العشاء', t.Isha]
        ]);
        timeBox.append(el('p', 'المواقيت محسوبة وقد تختلف قليلًا عن تقويم المسجد المحلي.', 'muted'));
      } else {
        const daily = weather.value?.daily;
        if (daily) renderTimes(timeBox, [
          ['الشروق', daily.sunrise?.[0]?.split('T')[1]], ['الغروب', daily.sunset?.[0]?.split('T')[1]]
        ]);
        timeBox.append(el('p', 'تعذّر تحديث مواقيت الصلاة. حاول مرة أخرى.'));
      }
    }

    async function update(withGps) {
      reset();
      pending(true);
      try {
        if (!withGps) {
          const city = cities.find(row => row[0] === picker.value);
          if (city) {try{localStorage.setItem('jd-weather-city',city[0])}catch{} await show(...city, 'Asia/Riyadh');}
          return;
        }
        status.textContent = 'جارٍ تحديد موقعك…';
        if (!navigator.geolocation) throw Error();
        const { coords } = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false, timeout: 10000, maximumAge: 300000
          });
        });
        picker.value = '';
        await show('موقعك التقريبي', coords.latitude, coords.longitude);
      } catch {
        status.textContent = withGps ? 'تعذّر استخدام موقعك. اختر مدينة من القائمة.' : 'تعذّر تحديث البيانات. أعد المحاولة.';
      } finally {
        pending(false);
      }
    }
    cityButton.onclick = () => update(false);
    gpsButton.onclick = () => update(true);
    try{picker.value=localStorage.getItem('jd-weather-city')||'';pending(false)}catch{}
    const map=el('p');map.append(source('خرائط الطقس التفاعلية — Windy','https://www.windy.com/'), ' · ',source('تنبيهات الأرصاد السعودية','https://ncm.gov.sa/'));sources.append(map);emptyView();
    try{
      const last=JSON.parse(localStorage.getItem('jd-weather-cache'));
      if(last?.data?.current&&Date.now()-last.at<3600000&&(!picker.value||last.name===picker.value||last.name==='موقعك التقريبي')){
        if(last.name==='موقعك التقريبي'){picker.value='';pending(false)}
        renderWeather(weatherBox,last.data,true);
        status.textContent=last.name+' · آخر تحديث '+formatTime(last.data.current.time.slice(11,16));
      }
    }catch{}
    return box;
  }
  window.JDLocal = Object.freeze({ mount,cities });
})();
