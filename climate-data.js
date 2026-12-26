// Saudi popular solar calendar. Fixed civil dates deliberately ignore the user's time zone.
(() => {
  "use strict";
  const sources = Object.freeze({
    table: {title:"المنازل الفلكية · قسم الفيزياء بجامعة الملك فهد للبترول والمعادن", url:"https://faculty.kfupm.edu.sa/phys/alshukri/phys215/المنازل_الفلكية.htm"},
    grouping: {title:"تقسيم المواسم واختلاف الحسابات · د. عبدالله المسند", url:"https://www.almisnid.com/almisnid/articles.php?id=68"},
    calendar: {title:"جدول المنازل والسنوات الكبيسة · مزولة", url:"https://mazwlah.com/mansions"},
    summer: {title:"أحوال الصيف والبوارح · د. عبدالله المسند", url:"https://www.almisnid.com/new/articles.php?id=144"},
    harvest: {title:"حصاد الرطب وموسم الكليبين · الملف الصحفي لوزارة البيئة والمياه والزراعة، ٢ أغسطس ٢٠٢٤",url:"https://www.mewa.gov.sa/ar/MediaCenter/PressReleases/PressFiles/2024-08-02.pdf#page=33"},
    pasture: {title:"ظهور البذير في براري القصيم · وكالة الأنباء السعودية",url:"https://www.spa.gov.sa/en/N2740086"},
    spring: {title:"العقارب وتحولات الربيع · الملف الصحفي لوزارة البيئة والمياه والزراعة، ٧ فبراير ٢٠٢١",url:"https://www.mewa.gov.sa/ar/MediaCenter/PressReleases/PressFiles/20210207.pdf#page=18"}
  });
  Object.values(sources).forEach(Object.freeze);
  const definitions = [
    {name:"الشبط",description:"من أواسط الشتاء في الحساب الشعبي.",weather:"يُعرف بشدة البرد، وقد يصل إلى التجمد في بعض المناطق.",stations:[["01-15","النعائم"],["01-28","البلدة"]]},
    {name:"العقارب",description:"تمتد طوالع العقارب من آخر الشتاء إلى مطلع الربيع.",weather:"يتعاقب الدفء وموجات البرد مع الرياح الشمالية، وقد يهطل المطر.",agriculture:"تزداد خضرة المراعي متى توافر المطر.",extra:["spring"],stations:[["02-10","سعد الذابح"],["02-23","سعد بلع"],["03-08","سعد السعود"]]},
    {name:"الحميمين",description:"من مواسم الربيع عقب العقارب.",weather:"يزداد الدفء، وقد تعود البرودة خلال نجم المقدم.",agriculture:"تخضر الأشجار، وقد تتأثر الثمار بالبرد المتأخر.",stations:[["03-21","سعد الأخبية"],["04-03","الفرغ المقدم"]]},
    {name:"الذراعين",description:"تُسمّى هذه الفترة أيضًا الأذرعة.",weather:"قد تهب الرياح وتهطل أمطار ربيعية غزيرة على مواضع محدودة.",agriculture:"تستفيد المراعي من أمطار الربيع حيث تهطل.",stations:[["04-16","الفرغ المؤخر"],["04-29","الرشاء"]]},
    {name:"الثريا",description:"اسم موسم يضم ثلاث منازل؛ آخرها منزلة الثريا.",weather:"يتزايد الحر، وتبدأ مربعانية القيظ عند منزلة البطين في هذا التقسيم.",agriculture:"يميل العشب الربيعي إلى الجفاف مع اشتداد الحر.",stations:[["05-12","الشرطين"],["05-25","البطين"],["06-07","الثريا"]]},
    {name:"التويبع",description:"موسم الدبران الذي يتلو الثريا.",weather:"يتزامن مع طول النهار واقتراب الشمس من أقصى ميلها الشمالي. قد تنشط البوارح في الشرق والشمال الشرقي.",extra:["summer"],stations:[["06-20","الدبران"]]},
    {name:"الجوزاء",description:"يتداول أهل الحساب تسميتي الجوزاء الأولى والثانية لمنزلتي هذا الموسم.",weather:"من فترات شدة القيظ، وقد تنشط الرياح الحارة والمثيرة للغبار.",extra:["summer"],stations:[["07-03","الهقعة"],["07-16","الهنعة"]]},
    {name:"المرزم",description:"من مواسم القيظ المتأخرة، ومنزلته الذراع.",weather:"تشتد الحرارة وقد يرتفع الإحساس بالرطوبة على السواحل، وتختلف الرياح بين المناطق.",agriculture:"يتزامن مع نضج الرطب وجنيه في عدد من واحات النخيل.",extra:["summer","harvest"],stations:[["07-29","الذراع"]]},
    {name:"الكليبين",description:"آخر مواسم السنة السهيلية قبل عودة سهيل.",weather:"تستمر الحرارة، وقد تلطف الأمسيات تدريجيًا بينما تشهد سواحل الخليج رطوبة مع رياح الكوس.",agriculture:"يستمر جني الرطب لبعض أصناف النخيل.",extra:["harvest"],stations:[["08-11","النثرة"]]},
    {name:"سهيل",description:"به يبدأ عدّ السنة السهيلية عند أهل الأنواء.",weather:"يبدأ تراجع حر الليل تدريجيًا مع استمرار حرارة النهار في أوله.",stations:[["08-24","الطرف"],["09-06","الجبهة"],["09-20","الزبرة"],["10-03","الصرفة"]]},
    {name:"الوسم",description:"اسم لفترة زمنية تجمع أربعة طوالع خريفية.",weather:"يميل الليل إلى البرودة، وقد تتهيأ فرص المطر.",agriculture:"يأتي البذير بعد الأمطار حين تساعد رطوبة التربة على الإنبات، وتختلف كثافة المراعي بحسب الموقع والهطول.",extra:["pasture"],stations:[["10-16","العواء"],["10-29","السماك"],["11-11","الغفر"],["11-24","الزبانا"]]},
    {name:"المربعانية",description:"أول مواسم الشتاء في هذا الحساب. تمتد أجزاؤها عبر سنتين ميلاديتين.",weather:"قد يصاحب البرد صقيع أو ضباب، وتميل الرياح إلى زيادة الإحساس بالبرودة.",stations:[["12-07","الإكليل"],["12-20","القلب"],["01-02","الشولة"]]}
  ];
  const dayMs = 86400000;
  function keyOf(t) {
    const d = new Date(t);
    return [String(d.getUTCFullYear()).padStart(4,"0"),String(d.getUTCMonth()+1).padStart(2,"0"),String(d.getUTCDate()).padStart(2,"0")].join("-");
  }
  function stamp(year, md){
    const [month,day]=md.split("-").map(Number), d=new Date(0);
    d.setUTCFullYear(year,month-1,day);
    return d.getTime();
  }
  function interval(def, index, year) {
    const next = definitions[(index + 1) % definitions.length];
    const startMd = def.stations[0][0], nextMd = next.stations[0][0];
    const start = stamp(year,startMd), limit=stamp(year+(nextMd<=startMd?1:0),nextMd);
    const starts=def.stations.map(([md])=>stamp(year+(md<startMd?1:0),md));
    const mansions=def.stations.map(([,name],i)=>{
      const stop=starts[i+1]??limit;
      return {name,start:keyOf(starts[i]),end:keyOf(stop-dayMs),duration:(stop-starts[i])/dayMs};
    });
    return {
      name:def.name,description:def.description,weather:def.weather,agriculture:def.agriculture||"",
      start:keyOf(start),end:keyOf(limit-dayMs),duration:(limit-start)/dayMs,next:next.name,nextStart:keyOf(limit),
      mansions,sources:[sources.table,sources.grouping,sources.calendar,...(def.extra||[]).map(k=>sources[k])]
    };
  }
  function forYear(year) {
    if (!Number.isInteger(year)||year<1||year>9999) return [];
    return definitions.map((d,i)=>interval(d,i,year));
  }
  function forDate(key) {
    if(typeof key!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(key))return null;
    const year=Number(key.slice(0,4)), md=key.slice(5);
    const t=stamp(year,md);
    if(year<1||keyOf(t)!==key)return null;
    let i=definitions.length-1;
    while(i>=0&&md<definitions[i].stations[0][0])i--;
    const seasonYear=i<0?year-1:year;
    if(i<0)i=definitions.length-1;
    const season=interval(definitions[i],i,seasonYear), elapsed=(t-stamp(seasonYear,definitions[i].stations[0][0]))/dayMs;
    let offset=elapsed;
    const m=season.mansions.find(part=>{
      if(offset<part.duration)return true;
      offset-=part.duration;
      return false;
    });
    const mansion={...m,day:offset+1};
    const day=elapsed+1;
    const period=md>="05-25"&&md<"08-24"?"القيظ":"";
    return {...season,day,elapsed,remaining:season.duration-day,untilNext:season.duration-elapsed,
      progress:Math.round(day/season.duration*100),period,mansion};
  }
  globalThis.JDClimate=Object.freeze({
    forDate,forYear,sources:Object.freeze(Object.values(sources)),
    notice:"تقويم شعبي وصفي لشبه الجزيرة. تتفاوت مواعيد الرصد والعادات الزراعية محليًا، ويصدر توقع الطقس اليومي عن الأرصاد.",
    method:"يعتمد جدولي تقسيم المواسم الاثني عشر إلى ٢٨ منزلة وبدايات ميلادية ثابتة. احتُسب يوم ٢٩ فبراير ضمن سعد بلع في السنة الكبيسة، واستُخدم ٣ أكتوبر لبداية الصرفة وفق تسلسل المنازل في دليل مزولة.",
    verified:"2026-12-04"
  });
})();
