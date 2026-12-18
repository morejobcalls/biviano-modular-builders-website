/* ═══════════════════════════════════════════════════════════════════════════
   BMB Meta pixel                                                 (2026-12-18)
   Standard Meta base code (init + PageView) for pixel 30278971688371510,
   loaded from <head> on every public page of bivianomodularbuilders.com.

   Idempotent: if fbq already exists (inline snippet, GTM, this file twice)
   fbevents.js is not injected again, and init + PageView fire once per view.

   No Lead event here on purpose: the BMB forms call their conversion hooks
   (bmbFireLead / fireLeadConversion) BEFORE the webhook POST resolves, so
   there is no clean success-only hook to mirror. Track leads in Events
   Manager with a URL custom conversion on /thank-you/ or /design-meeting/.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (w, d) {
  'use strict';
  var PIXEL_ID = '30278971688371510';
  if (w.__bmbFbInit) { return; }
  w.__bmbFbInit = true;
  try {
    if (typeof w.fbq !== 'function') {
      var n = w.fbq = function () {
        if (n.callMethod) { n.callMethod.apply(n, arguments); } else { n.queue.push(arguments); }
      };
      if (!w._fbq) { w._fbq = n; }
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      var t = d.createElement('script');
      t.async = true;
      t.src = 'https://connect.facebook.net/en_US/fbevents.js';
      var first = d.getElementsByTagName('script')[0];
      if (first && first.parentNode) { first.parentNode.insertBefore(t, first); }
      else { (d.head || d.documentElement).appendChild(t); }
    }
    w.fbq('init', PIXEL_ID);
    w.fbq('track', 'PageView');
  } catch (e) { /* ad blocker — nothing on the page depends on this */ }
})(window, document);
