'use strict';
(()=>{
const types=['زيادة الأساسي','خفض الأساسي','بدل إضافي','إنهاء بدل','حسم جديد','تمويل جديد','إنهاء تمويل','زيادة المصروف','سقف الميزانية','ادخار إضافي','التزام مستقبلي'];
const shapes=['خزان','أسطوانة','سبائك','مكعبات','محفظة','حلقة','مجسّم'];
let scenarios=[];
function allocated(d,m,kind){return (d.budget?.[m]||[]).reduce((a,r)=>a+(r.kind===kind?Math.round(r.amount*100):0),0)/100}
function project(original,m,specs){
 const copy=structuredClone(original);
 let spend=allocated(copy,m,'مصروف'),saved=allocated(copy,m,'ادخار'),limit=allocated(copy,m,'ميزانية');
 for(const [i,x] of specs.entries()){
 if(x.start>m||Money.idx(m)-Money.idx(x.start)>=x.term)continue;
 const amount=x.amount,group=x.kind<2?'salaries':x.kind===3?'allowances':'loans',record=copy[group].find(y=>y.id===x.ref);
 if([0,1,3,6].includes(x.kind)&&!record)throw Error('اختر بندًا موجودًا');
 const v={id:'trial:'+i,amount,start:x.start+'-01',mode:'fixed'};
 switch(x.kind){
 case 0:case 1:record.raises=[...(record.raises||[]),{date:v.start,amount:amount*(x.kind===0?1:-1)}];break;
 case 2:copy.allowances.push(v);break;
 case 3:record.status='paused';break;
 case 4:copy.deductions.push(v);break;
 case 5:case 10:copy.loans.push({...v,bankRatio:x.kind===5,count:x.term,day:1});break;
 case 6:record.status='paused';for(const q of copy.deductions)if(q.loanId===record.id)q.status='paused';break;
 case 7:spend+=amount;break;
 case 8:limit=amount;break;
 case 9:saved+=amount;break
 }
 }
 const r=Money.month(copy,m);
 if(r.salaries.some(x=>x.value<0))throw Error('الخفض يتجاوز الراتب');
 return {left:r.remainingIncome-spend-saved,limit:limit-spend,net:r.net}
}
function vault(d,g,m){
 const sum=Object.keys(d.budget||{}).filter(x=>x<=m).reduce((n,x)=>n+(d.budget[x]||[]).filter(b=>b.kind==='ادخار'&&b.label===g.label).reduce((a,b)=>a+Math.round(b.amount*100),0),0)/100;
 const left=Math.max(0,Math.round((g.target-sum)*100)/100);
 return {sum,left,percent:Math.min(100,sum*100/g.target),end:left===0?'مكتمل':g.plan?arMonth(Money.plus(m,Math.ceil(left/g.plan))):'لم تحدد خطة'}
}
window.JDPlan={project,vault};
function draw(){
 if(hiddenMoney()){scenarios=[];return}
 const lab=document.createElement('section');lab.className='money-card lab';lab.id='financeLab';$('budget').after(lab);
 lab.innerHTML='<details><summary>أهداف الادخار</summary><p>يجمع كل هدف حركات الادخار المسجلة باسم محفظته حتى الشهر المختار. الخطة توقع فقط.</p><div id="reserves"></div><form id="goalForm"><label>اسم محفظة الادخار<input required maxlength="60" name="label" list="walletNames"></label><label>الهدف بالريال<input type="number" required min=".01" max="999999999" step=".01" name="target"></label><label>خطة شهرية<input type="number" min="0" max="999999999" step=".01" name="plan" value="0"></label><input name="shape" type="hidden" value="'+(Number(localStorage.getItem('jd-default-goal-shape'))||0)+'"><button>حفظ الهدف</button></form></details><details><summary>مقارنة السيناريوهات</summary><p>يمكن تجربة تغييرات منفصلة أو مجتمعة. لا تُسجل أي حركة أو دفعة.</p><form id="scenarioPlan"><label>التغيير<select name="kind">'+types.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')+'</select></label><label>البند<select name="ref"></select></label><label>المبلغ<input name="amount" type="number" min=".01" step=".01" max="999999999" required></label><label>البداية<input type="month" name="start" min="'+current+'" value="'+current+'" required></label><label>مدة الأثر بالأشهر<input type="number" name="term" value="12" min="1" max="600" required></label><button>إضافة للمقارنة</button></form><div id="cases"></div><label>مدة العرض<select id="spanMonths"><option>1</option><option>3</option><option>6</option><option selected>12</option><option>24</option><option>60</option></select></label><div id="resultTable"></div><p>الأرقام هي المتاح بعد التوزيع. تغيير السقف يغيّر هامش الميزانية فقط. إنهاء التمويل يوقف حسمياته المرتبطة في التجربة.</p></details><details><summary>حركة السنة</summary><div id="yearMoney"></div></details>';
 const goals=data.goals||[],form=$('goalForm');
 for(const [i,g] of goals.entries()){
 const v=vault(data,g,current),card=document.createElement('article');card.className='fund';card.dataset.shape=g.shape;card.style.setProperty('--pct',v.percent+'%');
 card.innerHTML='<i></i><strong>'+esc(g.label)+' · '+v.percent.toFixed(1)+'٪</strong><p>'+currency(v.sum)+' من '+currency(g.target)+'</p><small>المتبقي '+currency(v.left)+' · '+esc(v.end)+'</small><button>تعديل</button><button>حذف الهدف</button>';
 card.querySelector('button').onclick=()=>{for(const k of ['label','target','plan','shape'])form.elements[k].value=g[k];form.dataset.edit=i;form.elements.label.focus()};
 card.lastChild.onclick=()=>{if(confirm('حذف الهدف مع الاحتفاظ بحركات الادخار؟'))save({...data,goals:goals.filter((_,j)=>j!==i)})};
 $('reserves').append(card)
 }
 form.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(form)),label=v.label.trim(),i=+(form.dataset.edit??goals.length);
 if(!label||goals.some((x,j)=>j!==i&&x.label===label))return alert('استخدم اسم محفظة غير مكرر');
 const next=[...goals];next[i]={label,target:+v.target,plan:+v.plan,shape:+v.shape};if(save({...data,goals:next}))$('reserves').parentElement.open=true};
 const scenario=$('scenarioPlan'),f=scenario.elements;
 f.kind.onchange=()=>{const i=+f.kind.value,options=i<2?data.salaries:i===3?data.allowances:i===6?data.loans:null;f.ref.parentNode.hidden=f.ref.disabled=!options;f.ref.required=!!options;f.amount.parentNode.hidden=f.amount.disabled=i===3||i===6;
 f.ref.replaceChildren(...(options||[]).map(x=>new Option(x.name||x.type||'بند',x.id)))};
 function refresh(){
 const n=+$('spanMonths').value;const box=$('resultTable');$('cases').replaceChildren();
 for(const [i,x] of scenarios.entries()){const b=document.createElement('button');b.textContent='× '+types[x.kind]+' · '+x.start+' · '+x.term+' شهر '+(x.amount?currency(x.amount):'');b.onclick=()=>{scenarios.splice(i,1);refresh()};$('cases').append(b)}
 if(!scenarios.length){box.textContent='أضف تغييرًا لرؤية أثره';return}
 try{
 const series=[[],...scenarios.map(x=>[x]),scenarios];
 const table=document.createElement('table');table.innerHTML='<thead><tr><th>الشهر</th><th>الأصل</th>'+scenarios.map(x=>'<th>'+types[x.kind]+'</th>').join('')+'<th>معًا</th><th>هامش الميزانية</th></tr></thead>';
 for(let j=0;j<n;j++){const m=Money.plus(current,j),out=series.map(set=>project(data,m,set)),row=table.insertRow();row.insertCell().textContent=m;for(const x of [...out.map(r=>r.left),out.at(-1).limit]){const c=row.insertCell();c.textContent=currency(x);c.dataset.loss=x<0}}
 box.replaceChildren(table)
 }catch(e){box.textContent=e.message}resize()
 }
 f.kind.onchange();scenario.onsubmit=e=>{e.preventDefault();if(scenarios.length===6)return alert('احذف تغييرًا لمقارنة غيره');scenarios.push({kind:+f.kind.value,ref:f.ref.value,start:f.start.value,amount:f.amount.disabled?0:+f.amount.value,term:+f.term.value});refresh()};
 $('spanMonths').onchange=refresh;refresh();
 lab.lastChild.ontoggle=()=>{if(!lab.lastChild.open)return;const host=$('yearMoney');host.replaceChildren();for(let i=0;i<12;i++){const m=current.slice(0,5)+String(i+1).padStart(2,'0'),r=project(data,m,[]),b=document.createElement('button');b.textContent=arMonth(m)+' · الصافي '+currency(r.net)+' · المصروف '+currency(allocated(data,m,'مصروف'))+' · المتاح '+currency(r.left);b.onclick=()=>{current=m;render()};host.append(b)}resize()};
 lab.addEventListener('toggle',resize,true)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)scenarios=[]});
const old=window.showBudget;window.showBudget=s=>{old(s);draw()};draw();resize()
})();
