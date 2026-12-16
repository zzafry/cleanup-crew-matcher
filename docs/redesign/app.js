(function (CCM) {
  'use strict';

  function mountShell() {
    const root = document.getElementById('app');
    if (!root) return;
    root.innerHTML =
      '<a class="skip-link" href="#main-content" data-i18n="skip">Skip to main content</a>' +
      CCM.components.splash.template() +
      CCM.components.topbar.template() +
      '<main id="main-content">' +
        '<section id="screen-landing" class="screen is-active" aria-label="Landing">' +
          CCM.sections.landingHero.template() +
          CCM.sections.landingDemo.template() +
          CCM.sections.landingOverview.template() +
        '</section>' +
        '<div id="workspace-shell" class="workspace-outer" style="display: none;">' +
          '<div class="workspace-grid">' +
            CCM.components.sideNav.template() +
            '<div style="min-width: 0;">' +
              CCM.sections.dashboard.template() +
              CCM.sections.jobs.template() +
              CCM.sections.approval.template() +
            '</div>' +
          '</div>' +
        '</div>' +
      '</main>' +
      '<div class="toast" id="toast" role="status" aria-live="polite"></div>';
  }

  function applyStaticI18n() {
    const c = CCM.COPY[CCM.state.lang];
    document.documentElement.lang = CCM.state.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const val = CCM.getPath(c, el.getAttribute('data-i18n'));
      if (typeof val === 'string') el.textContent = val;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const val = CCM.getPath(c, el.getAttribute('data-i18n-placeholder'));
      if (typeof val === 'string') el.setAttribute('placeholder', val);
    });
    document.getElementById('lang-en').setAttribute('aria-pressed', String(CCM.state.lang === 'en'));
    document.getElementById('lang-ms').setAttribute('aria-pressed', String(CCM.state.lang === 'ms'));
    CCM.components.topbar.applyThemeUi();
  }

  function animateStat(el) {
    if (CCM.reducedMotion || el.dataset.counted) return;
    const raw = el.dataset.stat || '';
    const match = raw.match(/^(\d+)(%?)$/);
    if (!match) return;
    const target = Number(match[1]);
    const suffix = match[2];
    if (target <= 0) return;
    el.dataset.counted = '1';
    const start = performance.now();
    const duration = 720;
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  let revealObserver = null;
  function observeReveals() {
    const els = document.querySelectorAll('.reveal:not(.is-visible)');
    if (CCM.reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const node = entry.target;
        node.classList.add('is-visible');
        const stat = node.querySelector('[data-stat]');
        if (stat) animateStat(stat);
        revealObserver.unobserve(node);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });
    els.forEach((el) => revealObserver.observe(el));
  }

  function renderAll() {
    applyStaticI18n();
    CCM.components.splash.render();
    CCM.sections.landingHero.render();
    CCM.sections.landingDemo.render();
    CCM.sections.landingOverview.render();
    CCM.sections.dashboard.render();
    CCM.sections.jobs.render();
    CCM.sections.approval.render();
    CCM.components.sideNav.render();
    observeReveals();
    CCM.components.topbar.syncHeight();
  }

  function setScreen(sc) {
    CCM.state.screen = sc;
    document.body.setAttribute('data-screen', sc);
    const isLanding = sc === 'landing';
    document.getElementById('screen-landing').classList.toggle('is-active', isLanding);
    document.getElementById('workspace-shell').style.display = isLanding ? 'none' : 'block';
    ['dashboard', 'jobs', 'approval'].forEach((id) => {
      document.getElementById('screen-' + id).classList.toggle('is-active', sc === id);
    });
    CCM.components.sideNav.render();
    window.scrollTo(0, 0);
    observeReveals();
    CCM.components.topbar.updateScrollProgress();
  }

  function bindGlobalDelegates() {
    document.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-slide]');
      if (dot) {
        CCM.sections.landingHero.goSlide(Number(dot.getAttribute('data-slide')) || 0, true);
        return;
      }
      const go = e.target.closest('[data-go]');
      if (go) {
        e.preventDefault();
        setScreen(go.getAttribute('data-go'));
        return;
      }
      const copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        const k = copyBtn.getAttribute('data-copy');
        const crew = CCM.COPY[CCM.state.lang].plan.crews.find((x) => x.key === k);
        if (crew) {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(crew.wa).catch(() => {});
          }
          copyBtn.textContent = CCM.COPY[CCM.state.lang].brief.copied;
          CCM.showToast(CCM.COPY[CCM.state.lang].brief.copied + ' · ' + crew.id);
          setTimeout(() => {
            copyBtn.textContent = CCM.COPY[CCM.state.lang].brief.copy;
          }, 1600);
        }
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target.matches('[data-approve]')) {
        const k = e.target.getAttribute('data-approve');
        if (e.target.checked) CCM.state.approved.add(k);
        else CCM.state.approved.delete(k);
        CCM.sections.approval.render();
        CCM.sections.dashboard.render();
      }
    });
  }

  function init() {
    mountShell();
    CCM.components.splash.bind();
    CCM.components.topbar.bind({
      onScreen: setScreen,
      onLang: (lang) => {
        CCM.state.lang = lang;
        renderAll();
      }
    });
    CCM.sections.landingHero.bind();
    CCM.sections.landingDemo.bind();
    CCM.sections.dashboard.bind();
    CCM.sections.approval.bind();
    bindGlobalDelegates();

    renderAll();
    setScreen('landing');
    CCM.components.topbar.syncHeight();
    CCM.components.splash.play();
    CCM.sections.landingHero.startAuto();
  }

  init();
})(window.CCM = window.CCM || {});
