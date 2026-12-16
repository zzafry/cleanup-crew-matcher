(function (CCM) {
  'use strict';

  CCM.COPY = CCM.COPY || {};

  CCM.ASSETS = {
    photos: {
      R1: './assets/R1.jpg',
      R2: './assets/R2.jpg',
      R3: './assets/R3.jpg',
      B3: './assets/B3.jpg'
    },
    videoPoster: './assets/demo-poster.jpg',
    videoSrc: './assets/demo-720p.mp4'
  };

  CCM.reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  CCM.state = {
    screen: 'landing',
    lang: 'en',
    theme: 'light',
    approved: new Set(['R1']),
    slide: 0,
    carouselPaused: CCM.reducedMotion
  };

  CCM.esc = function esc(str) {
    return String(str).replace(/[&<>"\']/g, (m) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "\'": '&#39;' }[m]
    ));
  };

  CCM.getPath = function getPath(obj, path) {
    return path.split('.').reduce((a, k) => (a ? a[k] : undefined), obj);
  };

  CCM.formatWaHtml = function formatWaHtml(text) {
    return text.split('\n\n').map((para) => {
      const html = CCM.esc(para)
        .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br />');
      return '<p>' + html + '</p>';
    }).join('');
  };

  let toastTimer = null;
  CCM.showToast = function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-shown'), 2600);
  };
})(window.CCM = window.CCM || {});
