/* Hata takibi (Sentry). Sadece canlı sitede çalışır; test ve geliştirmede hiçbir şey gönderilmez.
   Müşteri adı, telefon, e-posta ve giriş anahtarları gönderilmeden önce silinir. */
(function () {
  if (!window.Sentry || location.hostname !== 'bikoltuk.github.io') return;
  var TEL = /(\+?90[\s-]?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/g;
  var MAIL = /[^\s@"'<>]+@[^\s@"'<>]+\.[a-z]{2,}/gi;
  var TOKEN = /(access_token|refresh_token|token|apikey|t)=[^&#\s"]+/gi;
  var JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/g;
  function clean(s) {
    return typeof s === 'string' ? s.replace(JWT, '[anahtar]').replace(TOKEN, '$1=[gizli]').replace(MAIL, '[e-posta]').replace(TEL, '[telefon]') : s;
  }
  function deep(o, d) {
    if (d > 6 || o == null) return o;
    if (typeof o === 'string') return clean(o);
    if (Array.isArray(o)) return o.map(function (x) { return deep(x, d + 1); });
    if (typeof o === 'object') { Object.keys(o).forEach(function (k) { o[k] = /name|phone|telefon|email|note|customer/i.test(k) && typeof o[k] === 'string' ? '[gizli]' : deep(o[k], d + 1); }); }
    return o;
  }
  var app = document.documentElement.dataset.app === 'isletme' ? 'isletme' : 'musteri';
  var ver = (document.getElementById('ver') || {}).textContent || '';
  var m = ver.match(/sürüm (\d+)/);
  Sentry.init({
    dsn: 'https://7bdefd1b7a2bd1ff3ee273067331b774@o4512544583385088.ingest.de.sentry.io/4512544717930576',
    release: 'bikoltuk@' + (m ? m[1] : 'bilinmiyor'),
    environment: 'canli',
    sendDefaultPii: false,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 0.2,
    tracePropagationTargets: [],
    enableLogs: true,
    ignoreErrors: ['ResizeObserver loop', 'Failed to fetch', 'NetworkError', 'Load failed', 'AbortError'],
    beforeSend: function (e) { return deep(e, 0); },
    beforeSendTransaction: function (e) { return deep(e, 0); },
    beforeBreadcrumb: function (b) { if (b.category === 'ui.input') return null; return deep(b, 0); },
    beforeSendLog: function (l) { return deep(l, 0); }
  });
  Sentry.setTag('uygulama', app);
})();

/* Kullanım ölçümü (PostHog, AB sunucusu). Sadece canlı sitede çalışır.
   Çerez ve telefon hafızası kullanılmaz, ekran kaydı yok, ekrandaki yazılar (isimler, telefonlar) gönderilmez. */
(function () {
  if (location.hostname !== 'bikoltuk.github.io' || navigator.doNotTrack === '1') return;
  var s = document.createElement('script');
  s.src = 'https://eu-assets.i.posthog.com/static/array.js';
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.onload = function () {
    if (!window.posthog || !posthog.init) return;
    var safeUrl = function (u) { return typeof u === 'string' ? u.replace(/([#&?](access_token|refresh_token|token|t|apikey|code)=)[^&#]*/gi, '$1x').replace(/#(access_token|error)=.*$/i, '#giris') : u; };
    posthog.init('phc_BMRjfN8663DM4kjRDGiB9MkPSCMkGW5tzNMgxeePdVaP', {
      api_host: 'https://eu.i.posthog.com',
      cookieless_mode: 'always',
      person_profiles: 'identified_only',
      capture_pageview: false,
      capture_pageleave: true,
      autocapture: { dom_event_allowlist: ['click', 'submit'], element_allowlist: ['a', 'button', 'form', 'select'] },
      mask_all_text: true,
      mask_all_element_attributes: true,
      disable_session_recording: true,
      disable_surveys: true,
      capture_dead_clicks: false,
      before_send: function (ev) {
        if (!ev || !ev.properties) return ev;
        ['$current_url', '$referrer', '$initial_current_url', '$pathname'].forEach(function (k) { if (ev.properties[k]) ev.properties[k] = safeUrl(ev.properties[k]); });
        ev.properties.uygulama = document.documentElement.dataset.app === 'isletme' ? 'isletme' : 'musteri';
        return ev;
      }
    });
    window.dispatchEvent(new Event('olcum-hazir'));
  };
  document.head.appendChild(s);
})();
