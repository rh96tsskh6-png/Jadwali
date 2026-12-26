// National calendar supplement. Sector-specific leave continues to use Jadwali's sector calendar.
(() => {
  'use strict';

  const sourceUrl = 'https://holiday.omikuji.dev/api/v1/country/sa.json';
  const sourceLabel = 'World Holidays · تقويم السعودية العام';
  const storageKey = 'jadwali-holiday-feed-sa-v1';
  const knownNames = new Map([
    ['Founding Day Holiday', 'يوم التأسيس'],
    ['National Day Holiday', 'اليوم الوطني السعودي'],
    ['Day of Arafah', 'يوم عرفة'],
    ['Eid al-Fitr Holiday', 'عطلة عيد الفطر'],
    ['Eid al-Adha Holiday', 'عطلة عيد الأضحى']
  ]);

  function validDate(key) {
    if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const timestamp = Date.parse(key + 'T00:00:00Z');
    return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === key;
  }

  function snapshot(payload, updatedAt) {
    if (payload?.country !== 'SA' || !Array.isArray(payload.years) || !Array.isArray(payload.holidays) ||
        !payload.holidays.length || payload.holidays.length > 3000) throw Error('تعذّر التحقق من بيانات السعودية.');
    const years = payload.years.filter(year => Number.isInteger(year) && year >= 1900 && year <= 2200);
    const events = new Map();
    const provider = String(payload.source || 'World Holidays').slice(0, 100);
    for (const row of payload.holidays) {
      if (!row || row.regions?.length || row.scope) continue;
      if (!validDate(row.date) || !years.includes(Number(row.date.slice(0, 4)))) throw Error('تاريخ غير صالح في التقويم المنشور.');
      const normalized = knownNames.get(row.name?.en);
      const sourceName = row.name?.ar || row.local;
      if (!normalized && (typeof sourceName !== 'string' || !/[\u0600-\u06ff]/.test(sourceName))) continue;
      const title = normalized
        ? normalized + (row.observed ? ' (يوم تعويضي)' : '')
        : sourceName.trim().slice(0, 100);
      const lunar = /عيد|عرفة/.test(title);
      const tentative = row.status === 'estimated' || (lunar && row.status !== 'official');
      const status = tentative ? 'تقديري' : row.status === 'official' ? 'متحقّق لدى المصدر' : 'محسوب لدى المصدر';
      const id = 'holiday-feed-sa|' + row.date + '|' + title;
      events.set(id, Object.freeze({
        id, type: 'holiday', official: true, feed: 'sa-national', start: row.date, end: row.date,
        title, icon: '🇸🇦', source: sourceUrl, sourceLabel, status, tentative,
        note: 'تقويم وطني عام من ' + sourceLabel + ' (' + provider + '). ' +
          (tentative ? 'التاريخ قابل للتغيير عند الإعلان الرسمي. ' : '') +
          'تُراجع جهة العمل لمعرفة الإجازة المطبقة على قطاعها.'
      }));
    }
    if (!events.size) throw Error('لم يتضمن المصدر مناسبات عامة قابلة للقراءة.');
    return Object.freeze({
      updatedAt, sourceUrl, sourceLabel, years: Object.freeze([...new Set(years)].sort()),
      events: Object.freeze([...events.values()].sort((a,b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title)))
    });
  }

  const empty = Object.freeze({ updatedAt: null, years: Object.freeze([]), events: Object.freeze([]), sourceUrl, sourceLabel });
  let current;
  function read() {
    if (current) return current;
    try {
      const cached = JSON.parse(globalThis.localStorage.getItem(storageKey));
      if (cached?.version === 1 && Number.isFinite(Date.parse(cached.updatedAt))) {
        current = snapshot(cached.payload, cached.updatedAt);
        return current;
      }
    } catch { /* Missing or obsolete cache; the built-in calendar remains available. */ }
    return (current = empty);
  }

  let pending;
  async function update() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(sourceUrl, {
        signal: controller.signal, mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache'
      });
      if (!response.ok) throw Error('تعذّر تحميل تقويم السعودية من المصدر.');
      const payload = await response.json();
      const updatedAt = new Date().toISOString();
      const next = snapshot(payload, updatedAt);
      let persisted = true;
      try {
        globalThis.localStorage.setItem(storageKey, JSON.stringify({version: 1, updatedAt, payload}));
      } catch { persisted = false; }
      current = next;
      return {...next, ok: true, persisted, error: null};
    } catch {
      return {...read(), ok: false, persisted: null,
        error: 'تعذّر تحديث المناسبات من الإنترنت. آخر تحديث ناجح، إن وُجد، ما زال مستخدمًا.'};
    } finally { clearTimeout(timeout); }
  }
  function refresh() {
    if (!pending) pending = update().finally(() => { pending = null; });
    return pending;
  }

  function merge(monthKey, settings, builtInEvents) {
    if (!settings?.holiday || (settings.sector && settings.sector !== 'general')) return builtInEvents;
    const month = String(monthKey).slice(0, 7);
    const fetched = read().events.filter(event => event.start.startsWith(month + '-'));
    if (!fetched.length) return builtInEvents;
    // Preserve the civil/religious occasion and the originally selected reminder IDs.
    // The additional dates in the national feed are distinct holiday days and substitute days.
    const matched = new Set();
    const merged = builtInEvents.map(event => {
      if (event.type !== 'holiday') return event;
      const found = fetched.find(item => item.start === event.start && item.end === event.end && item.title === event.title);
      if (!found) return event;
      matched.add(found.id);
      return {...event, onlineSource: sourceUrl, onlineUpdatedAt: read().updatedAt};
    });
    return merged.concat(fetched.filter(item => !matched.has(item.id)));
  }

  globalThis.addEventListener?.('storage', event => {
    if (event.key === storageKey || event.key === null) current = undefined;
  });
  globalThis.JDHolidayFeed = Object.freeze({sourceUrl, sourceLabel, storageKey, read, refresh, merge});
})();
