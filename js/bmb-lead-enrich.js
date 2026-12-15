/* ═══════════════════════════════════════════════════════════════════════════
   BMB lead enrichment: service-area check + lead source         (2026-12-11)

   WHY THIS EXISTS
   Mike got a lead from Salem, MA (out of area) and couldn't tell whether it
   came from bivianogc.com or this site. Most leads from this site have been
   out of area (about 40 of 61 to date). This module adds, to every lead this
   site sends to the "BMB Website Lead" workflow (hook 0eba93d2):

     contact.bmb_service_area  "In area" | "Out of area" | "Town not given"
     contact.bmb_lead_label    shown in Mike's "NEW LEAD" text
     contact.bmb_page          the page the form was on, e.g. /marshfield/
     contact.bmb_referrer      where the visitor first came from (google.com, direct, ...)
     gclid / utm_*             ad click data, if the visitor came from an ad

   The workflow sends "Out of area" leads to the "Out of Area - Review" stage
   (no nurture emails). "In area" and "Town not given" leads go through as
   before, so a miss here can never lose a lead.

   HOW: it wraps window.fetch and adds the fields to the JSON body of any POST
   to the BMB webhook. The page's own form code is untouched. Values a page
   already set are never overwritten. Any error falls back to the original
   request.

   SERVICE AREA (modular + ADU) = Mike's six towns plus Hull (Hull added
   2026-12-14; decks stay six towns, no Hull): Marshfield, Duxbury, Pembroke,
   Scituate, Hanover, Norwell, Hull, with their villages and ZIPs. Hingham,
   Kingston, Plymouth and the rest are OUT. To add a town, add it to TOWNS (and its ZIPs).
   ═══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  var TOWNS = {
    marshfield: ['marshfield', 'marshfield hills', 'north marshfield', 'green harbor', 'brant rock',
                 'ocean bluff', 'fieldston', 'rexhame', 'sea view', 'east marshfield'],
    scituate:   ['scituate', 'north scituate', 'scituate harbor', 'humarock', 'greenbush', 'minot', 'egypt'],
    duxbury:    ['duxbury', 'south duxbury', 'island creek', 'ashdod', 'tarkiln'],
    hanover:    ['hanover', 'west hanover', 'hanover center', 'south hanover', 'north hanover'],
    pembroke:   ['pembroke', 'north pembroke', 'east pembroke', 'west pembroke', 'bryantville'],
    norwell:    ['norwell', 'assinippi', 'accord', 'church hill', 'ridge hill', 'norwell center'],
    hull:       ['hull', 'nantasket', 'nantasket beach', 'pemberton', 'kenberma', 'allerton', 'point allerton']
  };
  var ZIPS = ['02018', '02020', '02040', '02041', '02045', '02047', '02050', '02051', '02055', '02059', '02060',
              '02061', '02065', '02066', '02327', '02331', '02332', '02339', '02358', '02359'];
  // Same town names exist in other states (Hanover NH, Pembroke NH, Marshfield VT, Duxbury VT, ...).
  var OTHER_STATE = /\b(nh|vt|me|ri|ct|ny|nj|pa|md|fl|new hampshire|vermont|maine|rhode island|connecticut|new york|new jersey|florida)\b/;
  var FUZZY = ['marshfield', 'scituate', 'duxbury', 'hanover', 'pembroke', 'norwell', 'humarock', 'greenbush',
               'bryantville', 'assinippi'];

  var PHRASES = [];
  Object.keys(TOWNS).forEach(function (t) { TOWNS[t].forEach(function (p) { PHRASES.push(p); }); });

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // Damerau-Levenshtein distance (optimal string alignment), small strings only.
  function dist(a, b) {
    var i, j, d = [];
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) { d[0][j] = j; }
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }

  /* Street-style answers. The Humarock and Pembroke town pages ask for a street or
     neighborhood ("e.g. Humarock Beach Rd, River St"), so on a six-town page an
     answer like "River St" means "in this town", not "out of area". */
  var STREETY = /\b(st|street|rd|road|ave|avenue|ln|lane|dr|drive|way|path|ct|court|cir|circle|blvd|beach|area|pl|place|hill|hills|terrace|ter|pkwy|center|centre|village|harbor|neck|point|pond)\b/;
  var TOWN_PAGE = /^\/(marshfield|scituate|humarock|duxbury|hanover|pembroke|norwell|hull)(\/|$)/;

  /* "In area" | "Out of area" | "Town not given" for whatever the visitor typed.
     pagePath (optional) is the page the form was on. */
  function serviceArea(raw, pagePath) {
    var area = classify(raw);
    if (area === 'Out of area' && pagePath && TOWN_PAGE.test(pagePath) && STREETY.test(norm(raw))) return 'Town not given';
    return area;
  }

  function classify(raw) {
    var s = norm(raw);
    if (!/[a-z0-9]/.test(s)) return 'Town not given';
    var padded = ' ' + s + ' ';
    var zips = s.match(/\b\d{5}\b/g) || [];
    if (OTHER_STATE.test(s.replace(/\bma\b|\bmass\b|\bmassachusetts\b/g, ''))) return 'Out of area';
    for (var z = 0; z < zips.length; z++) { if (ZIPS.indexOf(zips[z]) > -1) return 'In area'; }
    if (zips.length) return 'Out of area';
    for (var i = 0; i < PHRASES.length; i++) {
      if (padded.indexOf(' ' + PHRASES[i] + ' ') > -1) return 'In area';
    }
    var words = s.split(' ');
    for (var w = 0; w < words.length; w++) {
      if (words[w].length < 6) continue;
      for (var f = 0; f < FUZZY.length; f++) { if (dist(words[w], FUZZY[f]) <= 1) return 'In area'; }
    }
    return 'Out of area';
  }

  var LABEL = {
    'In area': 'Modular website',
    'Out of area': 'OUT OF AREA · Modular website',
    'Town not given': 'Modular website · no town given'
  };

  root.bmbServiceArea = serviceArea;
  root.bmbLeadLabel = function (area) { return LABEL[area] || 'Modular website'; };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { serviceArea: serviceArea, label: root.bmbLeadLabel, ZIPS: ZIPS, TOWNS: TOWNS };
  }
  if (typeof document === 'undefined' || !root.fetch || root.__bmbEnrichOn) return;
  root.__bmbEnrichOn = true;

  var HOOK = '/webhook-trigger/0eba93d2-0fb2-4770-9af2-4e912dc84502';
  var KEYS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  var ATTR_KEY = 'bmb_attr', REF_KEY = 'bmb_ref', TTL = 90 * 864e5;

  function read(k) {
    try {
      var o = JSON.parse(root.localStorage.getItem(k) || 'null');
      if (!o || !o.t || Date.now() - o.t > TTL) return null;
      return o.v || null;
    } catch (e) { return null; }
  }
  function write(k, v) { try { root.localStorage.setItem(k, JSON.stringify({ t: Date.now(), v: v })); } catch (e) {} }

  // Ad click data: this URL first, then what /js/bmb-attribution.js or an earlier page stored.
  var qs = {};
  try { new URLSearchParams(root.location.search).forEach(function (v, k) { qs[k.toLowerCase()] = v; }); } catch (e) {}
  var stored = read(ATTR_KEY) || {}, attr = {}, fresh = false;
  KEYS.forEach(function (k) { if (qs[k]) fresh = true; });
  KEYS.forEach(function (k) { attr[k] = fresh ? (qs[k] || '') : (qs[k] || stored[k] || ''); });
  if (fresh) write(ATTR_KEY, attr);

  // First-touch referrer: kept for 90 days, replaced only by a new external referrer on an ad click.
  var host = '';
  try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
  var self = (root.location.hostname || '').replace(/^www\./, '');
  var ref = read(REF_KEY);
  if (!ref || (fresh && host && host !== self)) {
    ref = { host: host && host !== self ? host : 'direct', landing: root.location.pathname };
    write(REF_KEY, ref);
  }

  function enrich(p) {
    p.customField = p.customField || {};
    var cf = p.customField;
    var area = serviceArea(cf['contact.bmb_town'] || p.town || '', root.location.pathname);
    if (!cf['contact.bmb_service_area']) cf['contact.bmb_service_area'] = area;
    if (!cf['contact.bmb_lead_label']) cf['contact.bmb_lead_label'] = LABEL[area];
    if (!cf['contact.bmb_page']) cf['contact.bmb_page'] = root.location.pathname;
    if (!cf['contact.bmb_referrer']) cf['contact.bmb_referrer'] = ref.host + (ref.landing && ref.landing !== root.location.pathname ? ' (landed on ' + ref.landing + ')' : '');
    KEYS.forEach(function (k) { if (!p[k] && attr[k]) p[k] = attr[k]; });
    return p;
  }

  var orig = root.fetch;
  root.fetch = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (url.indexOf(HOOK) > -1 && init && typeof init.body === 'string') {
        var body = JSON.stringify(enrich(JSON.parse(init.body)));
        init = Object.assign({}, init, { body: body });
      }
    } catch (e) {}
    return orig.call(this, input, init);
  };
  root.bmbEnrichDebug = function () { return { attr: attr, ref: ref }; };
})(typeof window !== 'undefined' ? window : globalThis);
