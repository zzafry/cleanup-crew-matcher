(function (CCM) {
  'use strict';

  CCM.components = CCM.components || {};

  let splashTimer = null;

  function template() {
    return (
      '<div class="splash" id="splash" role="dialog" aria-label="Cleanup Crew Matcher intro">' +
        '<div class="splash-inner">' +
          '<svg class="splash-logo" viewBox="0 0 200 200" aria-hidden="true">' +
            '<path class="draw-arc" d="M167.5 61 A78 78 0 1 1 139 32.5" fill="none" stroke="#14B8A6" stroke-width="14" stroke-linecap="round" />' +
            '<circle class="pop-dot" cx="167.5" cy="61" r="9" fill="#F97316" />' +
            '<path class="draw-house" d="M66 104 L100 72 L134 104" fill="none" stroke="#F8FAFC" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />' +
            '<path class="draw-house" d="M76 96 V132 H124 V96" fill="none" stroke="#F8FAFC" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />' +
            '<path class="draw-house" d="M88 114 L98 124 L114 106" fill="none" stroke="#F97316" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />' +
            '<path class="draw-wave" d="M42 150 Q56 138 70 150 T98 150 T126 150 T158 150" fill="none" stroke="#38BDF8" stroke-width="7" stroke-linecap="round" />' +
          '</svg>' +
          '<p class="splash-brand">Cleanup Crew Matcher</p>' +
          '<h1 class="splash-headline" id="splash-headline">After the <span class="hl">banjir</span>, who goes where?</h1>' +
        '</div>' +
        '<div class="splash-foot" data-i18n="splash.foot">Team Z++, IIUM · AWS CendekiAwan 2026</div>' +
      '</div>'
    );
  }

  function hide() {
    clearTimeout(splashTimer);
    const splashEl = document.getElementById('splash');
    if (splashEl) splashEl.classList.add('is-hidden');
    setTimeout(() => {
      const heroEl = document.getElementById('hero-carousel');
      if (heroEl) heroEl.classList.add('is-entered');
    }, 40);
  }

  function play() {
    if (CCM.reducedMotion) { hide(); return; }
    const splashEl = document.getElementById('splash');
    const heroEl = document.getElementById('hero-carousel');
    if (!splashEl) return;
    if (heroEl) heroEl.classList.remove('is-entered');
    splashEl.classList.remove('is-hidden');
    splashEl.querySelectorAll('.draw-arc, .draw-house, .draw-wave, .pop-dot, .splash-brand, .splash-headline').forEach((el) => {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });
    clearTimeout(splashTimer);
    splashTimer = setTimeout(hide, 2150);
  }

  function render() {
    const h = document.getElementById('splash-headline');
    if (h) h.innerHTML = CCM.COPY[CCM.state.lang].splash.headlineHtml;
  }

  function bind() {
    const splashEl = document.getElementById('splash');
    if (splashEl) splashEl.addEventListener('click', hide);
  }

  CCM.components.splash = { template, hide, play, render, bind };
})(window.CCM = window.CCM || {});
