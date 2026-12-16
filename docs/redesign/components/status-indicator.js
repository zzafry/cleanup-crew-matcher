(function (CCM) {
  'use strict';

  CCM.components = CCM.components || {};

  const SHAPES = {
    ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M5 8.2 7.1 10.3 11.2 5.8" fill="none" stroke="var(--paper)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    handoff: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 15 14H1L8 1.5Z" fill="currentColor"/><path d="M8 6v4m0 2h.01" stroke="var(--paper)" stroke-width="1.7" stroke-linecap="round"/></svg>',
    warn: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.2 14.8 8 8 14.8 1.2 8 8 1.2Z" fill="currentColor"/><path d="M8 5v3.5m0 2.3h.01" stroke="var(--paper)" stroke-width="1.7" stroke-linecap="round"/></svg>',
    bad: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" rx="2" fill="currentColor"/><path d="M5.3 5.3 10.7 10.7M10.7 5.3 5.3 10.7" stroke="var(--paper)" stroke-width="1.8" stroke-linecap="round"/></svg>',
    muted: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
  };

  CCM.statusHtml = function statusHtml(kind, label) {
    return '<span class="status status-' + kind + '">' +
      (SHAPES[kind] || SHAPES.muted) +
      '<span>' + CCM.esc(label) + '</span></span>';
  };

  CCM.disclaimerHtml = function disclaimerHtml(marginTop, headingId) {
    const idAttr = headingId ? ' id="' + headingId + '"' : '';
    const ariaAttr = headingId ? ' aria-labelledby="' + headingId + '"' : '';
    return '<aside class="usa-alert" style="margin-top: ' + (marginTop || '28px') + ';"' + ariaAttr + '>' +
      '<div class="usa-alert-title"' + idAttr + ' data-i18n="landing.disclaimerTitle">Disclaimer</div>' +
      '<p data-i18n="landing.disclaimer"></p>' +
    '</aside>';
  };
})(window.CCM = window.CCM || {});
