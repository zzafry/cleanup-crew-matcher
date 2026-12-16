(function (CCM) {
  'use strict';

  CCM.sections = CCM.sections || {};

  let carouselTimer = null;

  function template() {
    return (
      '<div class="hero" id="hero-carousel">' +
        '<div class="hero-bg" id="hero-bg" aria-hidden="true"></div>' +
        '<div class="hero-scrim" aria-hidden="true"></div>' +
        '<div class="hero-inner">' +
          '<div class="hero-header">' +
            '<h1 class="hero-title hero-anim" style="--d: 0ms;" id="hero-title">' +
              'Assign the right volunteers to every <span class="hl">flood-damaged</span> house.' +
            '</h1>' +
            '<p class="hero-lead hero-anim" style="--d: 110ms;" id="hero-lead">' +
              'Turn house photos, your volunteer list, and safety rules into checked teams and WhatsApp briefings.' +
            '</p>' +
            '<div class="hero-cta-row hero-anim" style="--d: 210ms;">' +
              '<button type="button" class="btn btn-hero-main" data-go="jobs" data-i18n="tryDemo">Try the demo</button>' +
              '<a class="btn btn-hero-ghost" href="#walkthrough-section" data-i18n="landing.watchDemo">Watch 27s demo</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-foot">' +
          '<span id="carousel-credit"></span>' +
          '<div class="hero-foot-ctrl">' +
            '<div id="carousel-dots" style="display: inline-flex; align-items: center;" role="tablist" aria-label="Background photo"></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function updateView() {
    const slides = CCM.COPY[CCM.state.lang].landing.slides;
    const idx = ((CCM.state.slide % slides.length) + slides.length) % slides.length;
    CCM.state.slide = idx;
    document.querySelectorAll('.hero-bg-slide').forEach((el, i) => {
      el.classList.toggle('is-active', i === idx);
    });
    const credit = document.getElementById('carousel-credit');
    if (credit) credit.textContent = slides[idx].credit;
    document.querySelectorAll('.carousel-dot').forEach((d, i) => {
      d.setAttribute('aria-current', i === idx ? 'true' : 'false');
    });
  }

  function startAuto() {
    clearInterval(carouselTimer);
    if (CCM.state.carouselPaused) return;
    carouselTimer = setInterval(() => {
      if (CCM.state.screen === 'landing' && !document.hidden) {
        CCM.state.slide = (CCM.state.slide + 1) % CCM.COPY[CCM.state.lang].landing.slides.length;
        updateView();
      }
    }, 4800);
  }

  function goSlide(n, userInitiated) {
    const len = CCM.COPY[CCM.state.lang].landing.slides.length;
    CCM.state.slide = ((n % len) + len) % len;
    updateView();
    if (userInitiated) startAuto();
  }

  function render() {
    const l = CCM.COPY[CCM.state.lang].landing;
    const esc = CCM.esc;
    document.getElementById('hero-title').innerHTML = l.heroHtml;
    document.getElementById('hero-lead').innerHTML = l.leadHtml;
    document.getElementById('hero-bg').innerHTML = l.slides.map((s, idx) =>
      '<div class="hero-bg-slide' + (idx === CCM.state.slide ? ' is-active' : '') + '">' +
        '<img src="' + esc(CCM.ASSETS.photos[s.id] || '') + '" alt="" />' +
      '</div>'
    ).join('');
    document.getElementById('carousel-dots').innerHTML = l.slides.map((s, idx) =>
      '<button type="button" class="carousel-dot" data-slide="' + idx + '" aria-label="' + esc((idx + 1) + ' / ' + l.slides.length) + '" aria-current="' + (idx === CCM.state.slide ? 'true' : 'false') + '"></button>'
    ).join('');
    updateView();
  }

  function bind() {}

  CCM.sections.landingHero = { template, render, bind, startAuto, goSlide };
})(window.CCM = window.CCM || {});
