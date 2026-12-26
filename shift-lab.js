'use strict';
(()=>{
const min=t=>+t.slice(0,2)*60 + +t.slice(3,5);
function lengths(a){
 if(!isDuty(a)||!a.from||!a.to)return [0,0];
 const start=min(a.from),total=(min(a.to)-start+1440)%1440;
 let night=0;for(const begin of [-120,1320,2760])night+=Math.max(0,Math.min(start+total,begin+480)-Math.max(start,begin));
 return [total,night]
}
function stats(start,end,get){
 const r={work:0,rest:0,leave:0,minutes:0,night:0,unknown:0,days:[]};
 for(let k=start;k<end;k=moveDays(k,1)){
 const a=get(k),[minutes,night]=lengths(a);
 if(isDuty(a)){r.work++;if(!minutes)r.unknown++}else if(a.kind==='rest')r.rest++;else if(a.kind==='leave')r.leave++;
 r.minutes+=minutes;r.night+=night;r.days.push([k,a])
 }return r
}
function currentShift(now,start,get){
 for(let i=-1;i<=366;i++){
 const k=moveDays(start,i),a=get(k);
 if(!isDuty(a)||!a.from||!a.to)continue;
 const begin=new Date(k+'T'+a.from).getTime(),end=begin+lengths(a)[0]*60000;
 if(end>now)return {begin,end,k}
 }return null
}
function period(rule){if(!rule)return 0;
 switch(rule.mode){case 'custom':return rule.phases.reduce((a,b)=>a+b.days,0);case 'weeklyCycle':return 7*(rule.onWeeks+rule.offWeeks);case 'fortnight':return 28;case 'fixed':case 'flex':return 7;case 'shift':return +rule.work + +rule.rest;default:return 0}}
window.JDShiftLab={stats,lengths,currentShift,period};
})();
