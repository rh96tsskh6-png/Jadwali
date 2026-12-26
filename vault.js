'use strict';
(()=>{
 const local=localStorage,lockKey='jd-screen-lock',autoKey='jd-local-auto',snapKey='jd-last-copy';
 const random=n=>crypto.getRandomValues(new Uint8Array(n)),encode=a=>{
  const bytes=new Uint8Array(a);let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)
 },decode=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0)),utf=new TextEncoder();
 async function keyFor(secret,salt,usage){
  const raw=await crypto.subtle.importKey('raw',utf.encode(secret),'PBKDF2',false,['deriveBits','deriveKey']);
  const params={name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'};
  return usage?crypto.subtle.deriveKey(params,raw,{name:'AES-GCM',length:256},false,[usage]):encode(await crypto.subtle.deriveBits(params,raw,256))
 }
 function password(label){
   const l=ctl(label,'password','',()=>{});l.lastChild.autocomplete='off';return l
 }
 const pin=password('الرمز الشخصي · ٦ إلى ١٢ رقمًا'),rep=password('أعد الرمز عند التفعيل'),pass=password('عبارة تشفير خاصة · ١٢ حرفًا على الأقل'),status=node('p'),info=node('p');
 const unlock=node('dialog','','jd-dialog'),box=node('form','','jd-stack'),code=password('رمز الدخول'),message=node('p');
 for(const x of [pin,rep,code]){x.lastChild.inputMode='numeric';x.lastChild.maxLength=12}
 const readLock=()=>JSON.parse(local.getItem(lockKey)||'null');
 const match=async(value,c)=>!!c&&await keyFor(value,decode(c.salt))===c.proof;
 const bio=btn('فتح بقفل الجهاز',async()=>{
    const c=readLock();if(!c?.credential)return;
    try{
      const challenge=random(32),answer=await navigator.credentials.get({publicKey:{challenge,allowCredentials:[{type:'public-key',id:decode(c.credential)}],userVerification:'required',timeout:60000}});
      const client=JSON.parse(new TextDecoder().decode(answer.response.clientDataJSON));
      if(encode(answer.rawId)===c.credential&&client.origin===location.origin&&client.challenge===encode(challenge).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')&&(new Uint8Array(answer.response.authenticatorData)[32]&4))release();
      else message.textContent='استخدم رمز الدخول.';
    }catch{message.textContent='تعذّر التحقق بالجهاز. أدخل الرمز.'}
 });
 function release(){document.documentElement.removeAttribute('data-locked');code.lastChild.value='';message.textContent='';unlock.close()}
 function lock(){
  pin.lastChild.value=rep.lastChild.value=pass.lastChild.value=code.lastChild.value='';
  const c=readLock();if(!c)return release();
  document.documentElement.dataset.locked='';bio.hidden=!c.credential;
  if(!unlock.open)unlock.showModal();
 }
 const submit=node('button','دخول');submit.type='submit';box.append(node('h2','جدولي'),code,submit,bio,message);unlock.append(box);unlock.id='jd-lock';document.body.append(unlock);
 unlock.oncancel=e=>e.preventDefault();
 box.onsubmit=async e=>{
   e.preventDefault();submit.disabled=true;
   try{if(await match(code.lastChild.value,readLock()))release();else{message.textContent='رمز غير صحيح.';code.lastChild.value=''}}finally{submit.disabled=false}
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&readLock())lock()});
 window.addEventListener('storage',e=>{if(e.key===lockKey)lock()});window.addEventListener('pagehide',()=>{if(readLock())lock()});
 if(readLock())lock();
 const configure=btn('',async()=>{
   try{
    const c=readLock(),value=pin.lastChild.value;
    if(c){
      if(!await match(value,c))return info.textContent='أدخل رمزك الحالي لإيقاف القفل.';
      if(!confirm('إيقاف قفل الشاشة على هذا الجهاز؟'))return;
      local.removeItem(lockKey)
    }else{
      if(!/^[0-9٠-٩]{6,12}$/.test(value)||rep.lastChild.value!==value)return info.textContent='تحقق من طول الرمز وتطابقه.';
      const salt=random(16);local.setItem(lockKey,JSON.stringify({salt:encode(salt),proof:await keyFor(value,salt)}));
    }
    pin.lastChild.value=rep.lastChild.value='';refresh()
   }catch{info.textContent='تعذر تغيير القفل في هذا المتصفح.'}
 });
 const enroll=btn('ربط قفل الجهاز أو البصمة',async()=>{
   const c=readLock();if(!await match(pin.lastChild.value,c))return info.textContent='أدخل الرمز الحالي لربط الجهاز.';
   pin.lastChild.value='';
   try{
    const cred=await navigator.credentials.create({publicKey:{rp:{name:'جدولي'},user:{id:random(24),name:'Jadwali',displayName:'جدولي'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},challenge:random(32),timeout:60000}});
    local.setItem(lockKey,JSON.stringify({...c,credential:encode(cred.rawId)}));refresh()
   }catch{info.textContent='لم يتم ربط الجهاز. ما زال الرمز متاحًا.'}
 });
 const now=btn('قفل الآن',lock);
 function refresh(){
  const c=readLock();configure.textContent=c?'إيقاف القفل بالرمز الحالي':'تفعيل الرمز';rep.hidden=!!c;now.hidden=!c;enroll.hidden=!c||!window.PublicKeyCredential;info.textContent=c?(c.credential?'الرمز وقفل الجهاز مفعّلان.':'الرمز مفعّل.'):'القفل اختياري. احتفظ بالرمز، فلا يمكن استعادته.'
 }
 refresh();
 const snapshot=()=>({app:'جدولي',version:1,values:Object.fromEntries(keys.map(k=>[k,local.getItem(k)]))});
 const notice=node('p');
 function automatic(){
  if(local.getItem(autoKey)!=='on')return;
  try{
   const x=snapshot(),old=JSON.parse(local.getItem(snapKey)||'null');
   if(JSON.stringify(x.values)!==JSON.stringify(old?.current?.values))local.setItem(snapKey,JSON.stringify({at:Date.now(),current:x,previous:old?.current}));
   notice.textContent='آخر نسخة محلية · '+new Date(JSON.parse(local.getItem(snapKey)).at).toLocaleString('ar-SA');
  }catch{notice.textContent='تعذّر إنشاء نسخة محلية. صدّر نسخة ملف.'}
 }
 const auto=ctl('نسخ محلي تلقائي عند التعديل', 'checkbox',local.getItem(autoKey)==='on',v=>{
  if(v){local.setItem(autoKey,'on');automatic()}else{local.removeItem(autoKey);notice.textContent='توقف النسخ التلقائي. تبقى النسخ المحلية حتى حذفها.'}
 });
 let timer;document.addEventListener('jadwali-render',()=>{clearTimeout(timer);timer=setTimeout(automatic,500)});window.addEventListener('pagehide',automatic);automatic();
 const localRestore=id=>{try{const x=JSON.parse(local.getItem(snapKey)||'{}')[id];if(!x)return notice.textContent='لا توجد نسخة بهذه الصفة.';restoreBackup(x)}catch(e){notice.textContent=e.message}};
 async function unseal(blob,secret){
   const key=await keyFor(secret,decode(blob.salt),'decrypt');
   const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(blob.iv)},key,decode(blob.cipher));
   return JSON.parse(new TextDecoder().decode(data))
 }
 async function sync(write){
   if(['localhost','127.0.0.1'].includes(location.hostname))return status.textContent='النسخ السحابي متاح على الموقع المستضاف. استخدم النسخة الاحتياطية المحلية هنا.';
   const secret=pass.lastChild.value;
   if(secret.length<12)return status.textContent='أدخل عبارة من ١٢ حرفًا على الأقل.';
   const headers={'X-Jadwali':'backup'};
   pass.lastChild.value='';status.textContent='جارٍ التحقق…';
   try{
    const r=await fetch('/api/backup',{cache:'no-store',headers});
    if(r.status===401){
      const link=document.createElement('a');
      link.href='/signin-with-chatgpt?return_to=/';link.target='_top';
      link.textContent='تسجيل الدخول بحساب ChatGPT';link.style.color='inherit';
      status.replaceChildren('النسخ السحابي يتطلب تسجيل الدخول. بعد العودة افتح الإعدادات وأعد المحاولة. ',link);
      return;
    }
    if(!r.ok&&r.status!==404)throw Error('تعذّر الوصول. تحقق من الاتصال وتسجيل الدخول.');
    const blob=r.ok?await r.json():null;
    if(blob){
      const x=await unseal(blob,secret);
      if(!write){status.textContent='تم التحقق من النسخة.';return restoreBackup(x)}
      if(!confirm('استبدال النسخة السحابية المحفوظة بتاريخ '+new Date(blob.at).toLocaleString('ar-SA')+' ببيانات هذا الجهاز؟'))return status.textContent='أُلغي الرفع.'
    }else if(!write)return status.textContent='لا توجد نسخة سحابية لهذا الحساب.';
    else if(!confirm('حفظ نسخة مشفّرة من التقويم والمالية والإعدادات في حسابك؟ احتفظ بالعبارة، فلا توجد وسيلة لاسترجاعها.'))return status.textContent='أُلغي الرفع.';
    const iv=random(12),salt=random(16),key=await keyFor(secret,salt,'encrypt');
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,utf.encode(JSON.stringify(snapshot())));
    const saved=await fetch('/api/backup',{method:'PUT',headers:{...headers,'Content-Type':'application/json','X-Jadwali-Version':r.headers.get('etag')||'*'},body:JSON.stringify({salt:encode(salt),iv:encode(iv),cipher:encode(cipher)})});
    if(!saved.ok)throw Error(saved.status===409?'تغيّرت النسخة من جهاز آخر. أعد المحاولة.':'تعذر حفظ النسخة السحابية.');
    status.textContent='حُفظت نسخة مشفّرة. يمكنك استعادتها بنفس الحساب والعبارة على جهاز آخر.'
   }catch(e){status.textContent=e.name==='OperationError'?'عبارة التشفير غير صحيحة أو النسخة تالفة.':e.message}
 }
 const settingsBox=$('settingGroups');
 const security=panel('قفل الشاشة والنسخ الاحتياطي',[node('p','قفل واجهة محلي عند مغادرة التطبيق. تبقى البيانات المحلية وملفات التصدير دون تشفير.'),pin,rep,configure,enroll,now,info,auto,notice,btn('استعادة آخر نسخة محلية',()=>localRestore('current')),btn('استعادة النسخة السابقة',()=>localRestore('previous')),btn('حذف النسخ المحلية التلقائية',()=>{if(confirm('حذف النسختين وتعطيل النسخ التلقائي؟')){local.removeItem(autoKey);local.removeItem(snapKey);auto.lastChild.checked=false;notice.textContent='حُذفت النسخ التلقائية.'}}),node('h3','نقل مشفّر بين أجهزتك'),node('p','يتم الرفع والاستعادة يدويًا بالحساب نفسه. لا تُحفظ عبارة التشفير. لا تشمل النسخة قفل الجهاز.'),pass,btn('رفع نسخة مشفّرة',()=>sync(true)),btn('استعادة من السحابة',()=>sync(false)),status]);
 settingsBox.prepend(security);
 function exportAlerts(){
   const p=prefs(),enabled=p.alertTypes||[],clock=p.dailyTime||'08:00';
   if(!enabled.length)return toast('اختر أنواع التنبيهات أولًا.');
   const out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Jadwali//AR'],stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
   const fin=new Map();
   for(let i=0;i<3;i++){const m=monthStart(today,i);for(const v of $('fin').contentWindow.fetched(m.slice(0,7)))fin.set(v.date,[...fin.get(v.date)||[],v])}
   let total=0;
   for(let i=0;i<60;i++){
    const k=moveDays(today,i),a=workAssignment(k),items=[];
    const mark=(id,time)=>{if(enabled.includes(id))items.push([id,time||clock])};
    if(isDuty(a))mark('work',a.from);else if(a.kind==='rest')mark('rest');
    for(const e of eventsOn(k))mark(e.type==='leave'?'leave':'event',e.time);
    if(publicEvents(monthStart(k),publicSettings()).some(e=>e.start===k))mark('public');
    if(seasonFor(k)?.day===1)mark('season');
    for(const e of fin.get(k)||[]){const id=({'راتب':'salary','إيراد':'income','قسط بنكي':'loan','فاتورة':'loan'})[e.kind];if(id)mark(id)}
    for(const e of p.counters||[])if(e.date===k)mark('custom',e.time);
    for(const value of new Set(items.map(t=>t.join('|')))){
      const [id,time]=value.split('|'),start=k.replaceAll('-','')+'T'+time.replace(':','')+'00';
      if(+new Date(k+'T'+time)<=Date.now())continue;
      out.push('BEGIN:VEVENT','UID:'+id+'-'+start+'@jadwali','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT10M','SUMMARY:جدولي · '+counts[id],'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:جدولي · '+counts[id],'END:VALARM','END:VEVENT');total++
    }
   }
   if(!total)return toast('لا توجد تنبيهات قادمة للاختيارات الحالية.');
   window.JDDownload(new Blob([[...out,'END:VCALENDAR',''].join('\r\n')],{type:'text/calendar'}),'Jadwali-alerts.ics')
 }
 const alarms=[...settingsBox.children].find(d=>d.firstChild.textContent==='التنبيهات');
 alarms?.append(node('p','لتلقي تنبيه والتطبيق مغلق، اختر الأنواع واستورد الملف في تقويم جهازك مع السماح بالتنبيهات. يشمل ٦٠ يومًا بعناوين عامة وتوقيت الجهاز. أعد التصدير عند تغيير المواعيد.'),btn('تصدير تنبيهات تقويم الجهاز',exportAlerts))
})();
