'use strict';
globalThis.JDLiquid = (() => {
  const templates = [
    ['two','يومان عمل / يومان راحة','cycle',2],
    ['three','٣ أيام عمل / ٣ راحة','cycle',3],
    ['four','٤ أيام عمل / ٤ راحة','date',4],
    ['mixed','صباحي / ليلي / راحة','night'],
    ['one','يوم عمل / يوم راحة','cycle',1],
    ['week','أسبوع عمل / أسبوع راحة','date',7],
    ['fortnight','أسبوعان رسميان / أسبوعان راحة','work'],
    ['fixed','الأحد إلى الخميس','morning']
  ];
  function pattern(id,start){
    const item=templates.find(([key])=>key===id);
    if(!item)throw Error('Unknown template');
    const n=item[3];
    const rule={start,days:[0,1,2,3,4],from:'',to:''};
    if(n)return {...rule,mode:'shift',work:n,rest:n,first:'work'};
    if(id==='mixed')return {...rule,mode:'custom',phases:mixedPreset()};
    return {...rule,mode:id};
  }
  function days(rule,offset,count=7){
    return Array.from({length:count},(_,i)=>{
      const key=moveDays(rule.start,i+offset);
      return {key,...standardAssignment(key,rule)};
    });
  }
  function palette(value){
    const raw=value?.results?.[0]?.palette??value?.palette??value;
    if(!Array.isArray(raw)||raw.length!==5||!raw.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))
      throw Error('اختر خمسة ألوان بصيغة HEX من لوحة Huemint.');
    return raw;
  }
  return Object.freeze({templates,pattern,days,palette});
})();
