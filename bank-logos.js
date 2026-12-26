(() => {
  'use strict';
  function badge(bankName) {
    const letters = String(bankName || '').match(/[\p{L}\p{N}]/gu);
    if (!letters) return '';
    return '<span class="jd-bank-initial" aria-hidden="true" style="display:inline-grid;place-items:center;vertical-align:middle;border:1px solid currentColor;border-radius:10px;width:38px;height:38px;margin-inline-end:8px">' + letters[0].toUpperCase() + '</span>';
  }
  globalThis.JDBanks = Object.freeze({badge});
})();
