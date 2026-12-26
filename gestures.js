'use strict';
(()=>{
const root=document.documentElement,selector='.schedule-day[data-key],.wm-cell[data-key]',eco=()=>root.dataset.eco==='true'||document.hidden;
let anchor='',end='',held,press,drag=false,ignore=0,pressed,origin;
const popup=node('dialog','','jd-dialog actionSheet');document.body.append(popup);
function showActions(k){if(window.ShiftDemo?.active&&primarySpace==="work")return;
 popup.replaceChildren(node('h2',gregorian.format(date(k))));
 for(const [label,fn] of [['تفاصيل اليوم',()=>selectDay(k,true)],['إضافة مناسبة',()=>{selectDay(k);openEvent()}],['تخصيص المناوبة',()=>{selectDay(k);openOverride()}],['إجازة',()=>{selectDay(k);openEvent(null,'leave')}],['إغلاق',()=>{}]])popup.append(btn(label,()=>{popup.close();fn()}));
 popup.showModal()
}
const controls=[];
function range(enabled){
 root.dataset.range=enabled?'yes':'no';anchor=end='';drag=false;
 for(const {button,result} of controls){button.setAttribute('aria-pressed',enabled);button.textContent=enabled?'إلغاء التحديد':'تحديد فترة';result.replaceChildren()}
 document.querySelectorAll('.markedDay').forEach(x=>x.classList.remove('markedDay'))
}
for(const grid of [$('calendar'),$('wmDays')]){
 const bar=node('div','','rangeTools'),result=node('div'),button=btn('تحديد فترة',()=>range(root.dataset.range!=='yes'));
 bar.append(button,result);if(grid.id==='calendar' && document.querySelector('.calendar-toolbar')){
   document.querySelector('.calendar-toolbar').append(bar);
 }else (grid.id==='wmDays'?$('wmFrame'):grid).before(bar);
 controls.push({button,result,grid});
 let pinch;
 const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 grid.addEventListener('touchstart',e=>{if(e.touches.length===2){clearTimeout(held);pinch=distance(e.touches)}},{passive:true});
 grid.addEventListener('touchmove',e=>{if(!pinch||e.touches.length!==2)return;
 const delta=distance(e.touches)/pinch;if(delta<.78||delta>1.26){
 const values=['compact','balanced','rich'],target=values[Math.max(0,Math.min(2,values.indexOf(root.dataset.v3density)+(delta>1?1:-1)))];
 const select=[...$('v3Studio').querySelectorAll('select')].find(s=>[...s.options].some(o=>o.value==='compact'));
 if(select){select.value=target;select.dispatchEvent(new Event('change'));toast('كثافة الخلايا · '+select.selectedOptions[0].textContent)}pinch=null
 }},{passive:true});
 grid.addEventListener('touchend',()=>pinch=null);
}
function paint(k){
 end=k;const [a,z]=[anchor,end].sort();
 for(const el of document.querySelectorAll(selector))el.classList.toggle('markedDay',el.dataset.key>=a&&el.dataset.key<=z);
 for(const {grid,result} of controls){if(grid.closest('[hidden]'))continue;
 const data=JDShiftLab.stats(a,moveDays(z,1),workAssignment);
 result.replaceChildren(node('small',a+' — '+z+' · '+data.work+' عمل · '+data.rest+' راحة · '+data.leave+' إجازة'),btn('طلب إجازة للفترة',()=>{range(false);selectDay(a);openEvent(null,'leave');field('leaveDays').value=dayDiff(a,z)+1;adjustFields()}))}
}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 const c=e.target.closest(selector),el=e.target.closest(selector+',#dock button,.mom33-card,.v3-dashboard button,.jdCycle button');
 if(el&&!eco()){const r=el.getBoundingClientRect(),wave=node('i','','jdWave');wave.style.left=e.clientX-r.left+'px';wave.style.top=e.clientY-r.top+'px';el.append(wave);setTimeout(()=>wave.remove(),680)}
 if(!c)return;
 clearTimeout(held);press=[e.clientX,e.clientY];pressed=c;origin=c.getBoundingClientRect();
 if(root.dataset.range==='yes'){e.preventDefault();drag=true;if(!anchor||end&&anchor!==end)anchor=c.dataset.key;paint(c.dataset.key);return}
 held=setTimeout(()=>{if(!c.isConnected)return;ignore=Date.now()+1000;showActions(c.dataset.key)},580)
});
document.addEventListener('pointermove',e=>{
 if(press&&Math.hypot(e.clientX-press[0],e.clientY-press[1])>9)clearTimeout(held);
 if(drag){const c=document.elementFromPoint(e.clientX,e.clientY)?.closest(selector);if(c&&c.dataset.key!==end)paint(c.dataset.key);return}
 const el=e.target.closest(selector+',#dock button,.mom33-card');if(!el||e.pointerType!=='mouse'||eco())return;
 const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 el.style.setProperty('--hoverX',x*5+'px');el.style.setProperty('--hoverY',y*5+'px');el.style.setProperty('--rotX',-y*9+'deg');el.style.setProperty('--rotY',x*9+'deg');
});
for(const n of ['pointerup','pointercancel','scroll'])document.addEventListener(n,()=>{press=null;clearTimeout(held);drag=false},true);
document.addEventListener('contextmenu',e=>{const c=e.target.closest(selector);if(c){e.preventDefault();clearTimeout(held);if(!popup.open)showActions(c.dataset.key)}});
document.addEventListener('click',e=>{
 const c=e.target.closest(selector);if(!c)return;
 if(Date.now()<ignore||root.dataset.range==='yes'){
 e.preventDefault();e.stopImmediatePropagation();if(!e.detail&&root.dataset.range==='yes'){if(!anchor||end!==anchor)anchor=c.dataset.key;paint(c.dataset.key)}return}
 if(c!==pressed)origin=c.getBoundingClientRect();
 const r=origin;requestAnimationFrame(()=>{const sheet=$('daySheet');if(!sheet.open||eco())return;
 const d=sheet.getBoundingClientRect();sheet.animate?.([{transform:'translate('+(r.left+r.width/2-d.left-d.width/2)+'px,'+(r.top+r.height/2-d.top-d.height/2)+'px) scale(.23)',opacity:.25,borderRadius:'40px'},{transform:'none',opacity:1}],{duration:310,easing:'cubic-bezier(.17,.85,.24,1)'})})
},true);
let lastMonth=month,lastSpace=primarySpace;
document.addEventListener('jadwali-render',()=>{
 if(lastMonth!==month||lastSpace!==primarySpace)range(false);
 if(lastMonth!==month&&!eco())for(const el of [$('wmDays'),$('calendar')])el.animate?.([{opacity:.3,transform:'translateX('+(lastMonth<month?-15:15)+'px)'},{opacity:1,transform:'none'}],{duration:280});
 lastMonth=month;lastSpace=primarySpace;
 const n=JDShiftLab.period(state.shift);
 if(n&&selected>=state.shift.start){const k=moveDays(selected,-dayDiff(state.shift.start,selected)%n),limit=moveDays(k,n);for(const b of document.querySelectorAll('#wmDays .wm-cell'))b.classList.toggle('inCycle',b.dataset.key>=k&&b.dataset.key<limit)}
 if(anchor)paint(end)
});
const guide=$('askSpace').firstElementChild,orb=btn('',()=>{if(!guide.isConnected)return;guide.hidden=!guide.hidden;orb.setAttribute('aria-expanded',!guide.hidden);if(!guide.hidden){if(!eco())guide.animate?.([{opacity:0,transform:'scale(.3) translateY(-30%)'},{opacity:1,transform:'none'}],{duration:370});guide.querySelector('input')?.focus()}});
orb.className='assistantOrb';orb.setAttribute('aria-label','فتح وإغلاق مساعد جدولي');orb.setAttribute('aria-expanded','true');guide.before(orb);
})();
