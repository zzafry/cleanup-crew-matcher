(function (CCM) {
  'use strict';

  CCM.sections = CCM.sections || {};

  function template() {
    return (
      '<section class="band" aria-labelledby="h-cases">' +
        '<div class="container">' +
          '<div class="section-head reveal">' +
            '<h2 class="h2" id="h-cases" data-i18n="landing.previewHeading">4 houses assessed, every hazard cited</h2>' +
            '<button type="button" class="btn-link" data-go="jobs" data-i18n="landing.openAllJobs">Open all job cards</button>' +
          '</div>' +
          '<div class="field-strip" id="landing-field-strip"></div>' +
        '</div>' +
      '</section>' +
      '<section class="band band-paper" aria-labelledby="h-problem">' +
        '<div class="container split">' +
          '<div class="reveal">' +
            '<h2 class="h1" id="h-problem" style="font-size: clamp(1.6rem, 3vw, 2.2rem);" data-i18n="landing.problemTitle">The day after a banjir</h2>' +
            '<p class="lead" style="margin-top: 12px;" data-i18n="landing.problemLead">One coordinator, many volunteers, damaged houses. Today it is WhatsApp, spreadsheets and memory.</p>' +
          '</div>' +
          '<ol class="editorial-list" id="landing-problems"></ol>' +
        '</div>' +
      '</section>' +
      '<section class="band" id="how-it-works" aria-labelledby="h-how">' +
        '<div class="container">' +
          '<div class="section-head reveal">' +
            '<h2 class="h2" id="h-how" data-i18n="landing.howTitle">How it works</h2>' +
          '</div>' +
          '<ol class="how-rail" id="landing-how"></ol>' +
        '</div>' +
      '</section>' +
      '<section class="band band-paper" aria-labelledby="h-features">' +
        '<div class="container">' +
          '<h2 class="h2 reveal" id="h-features" style="margin-bottom: 24px;" data-i18n="landing.featuresTitle">Everything a coordinator needs on the day</h2>' +
          '<dl class="feature-index" id="landing-features"></dl>' +
        '</div>' +
      '</section>' +
      '<section class="band" style="border-bottom: 0;" aria-labelledby="h-trust">' +
        '<div class="container">' +
          '<div class="split">' +
            '<div class="reveal">' +
              '<h2 class="h2" id="h-trust" data-i18n="landing.trustTitle">Built to be trusted</h2>' +
              '<ul style="margin-top: 14px; padding-left: 20px; display: grid; gap: 10px; color: var(--ink-2);" id="landing-trust"></ul>' +
            '</div>' +
            '<div class="reveal" style="--d: 90ms;">' +
              '<h2 class="h2" data-i18n="landing.awsTitle">Built on AWS</h2>' +
              '<p style="margin-top: 12px; color: var(--ink-2);" data-i18n="landing.awsLead">Serverless in AWS Malaysia: almost free when idle, scales up in a flood. Uploaded photos are automatically deleted after 30 days.</p>' +
              '<div class="btn-row" style="margin-top: 22px;">' +
                '<button type="button" class="btn btn-primary" data-go="jobs" data-i18n="tryDemo">Try the demo</button>' +
                '<button type="button" class="btn btn-secondary" data-go="dashboard" data-i18n="tabs.dashboard">Dashboard</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          CCM.disclaimerHtml('40px', 'h-disc-1') +
          '<footer class="site-footer">' +
            '<span data-i18n="landing.footer">Team Z++, IIUM · AWS CendekiAwan 2026 · GovTech &amp; Social Impact</span>' +
            '<button type="button" class="btn-link" data-go="jobs" data-i18n="landing.credits">Photo credits</button>' +
          '</footer>' +
        '</div>' +
      '</section>'
    );
  }

  const HOW_ICONS = [
    /* 1. Add your inputs — Upload photos, roster & rules */
    '<svg class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M5 21v4a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2v-4" />' +
      '<path class="ico-accent" d="M16 20V6" />' +
      '<path class="ico-accent" d="m10.5 11.5 5.5-5.5 5.5 5.5" />' +
    '</svg>',
    /* 2. Review each house — House inspection & hazard check */
    '<svg class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4 14.5 16 5l12 9.5" />' +
      '<path d="M7 12.5V26a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V12.5" />' +
      '<path class="ico-accent" d="M16 14v5" />' +
      '<circle class="ico-accent" cx="16" cy="22.5" r="0.8" fill="currentColor" />' +
    '</svg>',
    /* 3. Volunteers are matched — Checked crew & roles */
    '<svg class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="11" r="4" />' +
      '<path d="M4.5 26c0-4.2 3.3-7 7.5-7 2.2 0 4.2.8 5.5 2.2" />' +
      '<circle cx="21.5" cy="12" r="3" />' +
      '<path class="ico-accent" d="m19.5 23.5 2.5 2.5 5.5-5.5" />' +
    '</svg>',
    /* 4. You approve and send — Approve & dispatch WhatsApp briefing */
    '<svg class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M27.5 4.5 16 16" />' +
      '<path d="M27.5 4.5 21 24.5l-5-8.5-8.5-5 20-6.5Z" />' +
      '<path class="ico-accent" d="M4.5 23.5l3 3 6-6" />' +
    '</svg>',
    /* 5. Adjust anytime — One-sentence re-plan & rule re-check */
    '<svg class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M25.5 13A10 10 0 0 0 8.2 9.2L5.5 12" />' +
      '<path d="M5.5 7v5h5" />' +
      '<path class="ico-accent" d="M6.5 19a10 10 0 0 0 17.3 3.8l2.7-2.8" />' +
      '<path class="ico-accent" d="M26.5 25v-5h-5" />' +
    '</svg>'
  ];

  function render() {
    const l = CCM.COPY[CCM.state.lang].landing;
    const esc = CCM.esc;

    document.getElementById('landing-field-strip').innerHTML = l.cases.map((cs, idx) =>
      '<button type="button" class="field-case reveal" style="--d: ' + (idx * 65) + 'ms;" data-go="jobs">' +
        '<div class="field-case-img"><img src="' + esc(CCM.ASSETS.photos[cs.id] || '') + '" alt="' + esc(cs.id + ' — ' + cs.title) + '" /></div>' +
        '<div class="field-case-top"><span class="field-case-id">' + esc(cs.id) + '</span>' + CCM.statusHtml(cs.kind, cs.status) + '</div>' +
        '<div class="field-case-title">' + esc(cs.title) + '</div>' +
        '<div class="field-case-desc">' + esc(cs.desc) + '</div>' +
      '</button>'
    ).join('');

    document.getElementById('landing-problems').innerHTML = l.problems.map((p, idx) =>
      '<li class="editorial-row reveal" style="--d: ' + (idx * 70) + 'ms;"><strong>' + esc(p.t) + '</strong><p>' + esc(p.d) + '</p></li>'
    ).join('');

    document.getElementById('landing-how').innerHTML = l.how.map((h, idx) =>
      '<li class="reveal" style="--d: ' + (idx * 60) + 'ms;">' +
        (HOW_ICONS[idx] || '') +
        '<div class="how-step-body"><h3>' + esc(h.t) + '</h3><p>' + esc(h.d) + '</p></div>' +
      '</li>'
    ).join('');

    document.getElementById('landing-features').innerHTML = l.features.map((f, idx) =>
      '<div class="feature-item reveal" style="--d: ' + ((idx % 2) * 70) + 'ms;"><dt>' + esc(f.t) + '</dt><dd>' + esc(f.d) + '</dd></div>'
    ).join('');

    document.getElementById('landing-trust').innerHTML = l.trust.map((t) => '<li>' + esc(t) + '</li>').join('');
  }

  CCM.sections.landingOverview = { template, render };
})(window.CCM = window.CCM || {});
