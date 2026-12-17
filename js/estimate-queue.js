/* ============================================================
   BMB estimator delivery with a device-side safety net (2026-12-16).
   1. Every estimate is saved on the device first (localStorage queue).
   2. Sent straight to the GHL webhook with keepalive, so it finishes even if
      the page moves on to /design-meeting/.
   3. If the send fails outright (offline, blocked), the copy stays queued and is
      re-sent on the next page view that loads this file (pricing + design meeting).
      Sends still in flight when the page moves on are never re-sent (no duplicates).
   Workflow-side failures are caught by the lead-leak watchdog (texts Spencer).
   ============================================================ */
(function () {
  'use strict';
  var HOOK = 'https://services.leadconnectorhq.com/hooks/zPo4vLlEjjXCflgDSXlI/webhook-trigger/008d0857-3a29-435c-9f1d-09abac2ca68a';
  var QK = 'bmb_estimate_queue_v1';
  function q() { try { return JSON.parse(localStorage.getItem(QK) || '[]'); } catch (e) { return []; } }
  function save(a) {
    var day = Date.now() - 864e5;   // forget anything older than a day
    try { localStorage.setItem(QK, JSON.stringify(a.filter(function (x) { return (x._t || 0) > day; }).slice(-10))); } catch (e) {}
  }
  function put(p) { save(q().filter(function (x) { return x._sid !== p._sid; }).concat([p])); }
  function drop(sid) { save(q().filter(function (x) { return x._sid !== sid; })); }
  function post(p) {
    var b = new URLSearchParams();
    for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k) && k.charAt(0) !== '_') b.append(k, p[k]);
    return fetch(window.__BMB_TEST_HOOK || HOOK, { method: 'POST', mode: 'no-cors', keepalive: true,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: b.toString() })
      .then(function () { drop(p._sid); return true; },
            function () { p._state = 'failed'; put(p); return false; });
  }
  // Resolves within ms either way. A request still in flight when the page moves on is
  // finished by the browser (keepalive) and is NOT re-sent later, so no duplicate cards.
  window.bmbSendEstimate = function (p, ms) {
    p._sid = p._sid || (Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
    p._t = Date.now(); p._state = 'sending'; put(p);
    var t = new Promise(function (ok) { setTimeout(function () { ok('slow'); }, ms || 4000); });
    return Promise.race([post(p), t]);
  };
  // Only submissions whose send outright failed (offline, blocked) are re-sent.
  function flush() { q().forEach(function (p) { if (p._state === 'failed') { p._state = 'sending'; put(p); post(p); } }); }
  window.bmbFlushEstimates = flush;
  setTimeout(flush, 1500);
})();
