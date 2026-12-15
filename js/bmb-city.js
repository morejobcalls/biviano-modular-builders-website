/* ═══════════════════════════════════════════════════════════════════════════
   BMB ad message match: town in the headline                    (2026-12-15)
   Google Ads sends ?loc=<location id> (final URL suffix loc={loc_physical_ms}).
   - [data-bmb-ad-h1]: for a paid visitor, the element's HTML is replaced with
     the attribute's value, so the headline repeats the ad group's promise.
     Organic visitors keep the page's own headline.
   - [data-bmb-city]: text becomes the visitor's town when it is one Mike builds
     in (modular + ADU: six towns plus Hull). Anything else keeps the fallback
     written in the HTML (Marshfield).
   ═══════════════════════════════════════════════════════════════════════════ */
(function (w, d) {
  'use strict';
  var MAP = {"1018185": "Duxbury", "1018230": "Hanover", "1018252": "Hull", "1018289": "Marshfield", "1018341": "Scituate", "1018348": "Norwell", "1018360": "Pembroke", "1018395": "Scituate", "9001955": "Hull", "9001956": "Scituate", "9001958": "Marshfield", "9001959": "Marshfield", "9001964": "Norwell", "9001966": "Scituate", "9002035": "Duxbury", "9002036": "Duxbury", "9002039": "Hanover", "9002047": "Pembroke", "9051854": "Duxbury", "9052396": "Marshfield", "9189276": "Pembroke", "9194589": "Marshfield", "9207617": "Marshfield"};
  var qs;
  try { qs = new URLSearchParams(w.location.search); } catch (e) { return; }
  var city = MAP[qs.get('loc') || ''] || '';
  var paid = qs.get('gclid') || qs.get('gbraid') || qs.get('wbraid') || qs.get('loc') ||
             /^(cpc|ppc|paid|paidsearch)$/i.test(qs.get('utm_medium') || '');
  function run() {
    var i, els;
    if (paid) {
      els = d.querySelectorAll('[data-bmb-ad-h1]');
      for (i = 0; i < els.length; i++) els[i].innerHTML = els[i].getAttribute('data-bmb-ad-h1');
    }
    if (city) {
      els = d.querySelectorAll('[data-bmb-city]');
      for (i = 0; i < els.length; i++) els[i].textContent = city;
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', run); else run();
})(window, document);
