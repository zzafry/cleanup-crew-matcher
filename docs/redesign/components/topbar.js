(function (CCM) {
  'use strict';

  CCM.components = CCM.components || {};

  function template() {
    return (
      '<header class="topbar">' +
        '<div class="topbar-inner">' +
          '<a href="#landing" class="brand" data-go="landing">' +
            '<svg viewBox="0 0 200 200" aria-hidden="true">' +
              '<path d="M167.5 61 A78 78 0 1 1 139 32.5" fill="none" stroke="#0F766E" stroke-width="14" stroke-linecap="round" />' +
              '<circle cx="167.5" cy="61" r="9" fill="#F97316" />' +
              '<path d="M66 104 L100 72 L134 104" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />' +
              '<path d="M76 96 V132 H124 V96" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />' +
              '<path d="M88 114 L98 124 L114 106" fill="none" stroke="#F97316" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />' +
              '<path d="M42 150 Q56 138 70 150 T98 150 T126 150 T158 150" fill="none" stroke="#38BDF8" stroke-width="7" stroke-linecap="round" />' +
            '</svg>' +
            '<span>Cleanup Crew Matcher</span>' +
          '</a>' +
          '<div class="util-controls">' +
            '<button type="button" class="util-btn" id="lang-en" aria-pressed="true">EN</button>' +
            '<span class="util-sep" aria-hidden="true">|</span>' +
            '<button type="button" class="util-btn" id="lang-ms" aria-pressed="false">BM</button>' +
            '<span class="util-sep" aria-hidden="true">·</span>' +
            '<button type="button" class="util-btn util-btn--icon" id="theme-toggle" aria-pressed="false" aria-label="Dark" title="Dark">' +
              '<svg id="theme-icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>' +
              '<svg id="theme-icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: none;"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>' +
              '<span class="sr-only" id="theme-label">Dark</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="scroll-progress" id="scroll-progress" aria-hidden="true"></div>' +
      '</header>'
    );
  }

  function applyThemeUi() {
    const c = CCM.COPY[CCM.state.lang];
    const isDark = CCM.state.theme === 'dark';
    const nextLabel = isDark ? c.themeLight : c.themeDark;
    document.documentElement.setAttribute('data-theme', CCM.state.theme);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', nextLabel);
      btn.setAttribute('title', nextLabel);
    }
    const lbl = document.getElementById('theme-label');
    if (lbl) lbl.textContent = nextLabel;
    const sun = document.getElementById('theme-icon-sun');
    const moon = document.getElementById('theme-icon-moon');
    if (sun) sun.style.display = isDark ? 'block' : 'none';
    if (moon) moon.style.display = isDark ? 'none' : 'block';
  }

  function syncHeight() {
    const tb = document.querySelector('.topbar');
    if (tb) document.documentElement.style.setProperty('--topbar-h', tb.offsetHeight + 'px');
  }

  let progressRaf = 0;
  function updateScrollProgress() {
    progressRaf = 0;
    const progressEl = document.getElementById('scroll-progress');
    if (!progressEl || CCM.reducedMotion || CCM.state.screen !== 'landing') {
      if (progressEl) {
        progressEl.classList.remove('is-active');
        progressEl.style.transform = 'scaleX(0)';
      }
      return;
    }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressEl.classList.toggle('is-active', window.scrollY > 40);
    progressEl.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
  }

  function bind(handlers) {
    document.getElementById('lang-en').addEventListener('click', () => handlers.onLang('en'));
    document.getElementById('lang-ms').addEventListener('click', () => handlers.onLang('ms'));
    document.getElementById('theme-toggle').addEventListener('click', () => {
      CCM.state.theme = CCM.state.theme === 'dark' ? 'light' : 'dark';
      applyThemeUi();
    });
    window.addEventListener('resize', syncHeight);
    window.addEventListener('scroll', () => {
      if (!progressRaf) progressRaf = requestAnimationFrame(updateScrollProgress);
    }, { passive: true });
  }

  CCM.components.topbar = { template, applyThemeUi, syncHeight, updateScrollProgress, bind };
})(window.CCM = window.CCM || {});
