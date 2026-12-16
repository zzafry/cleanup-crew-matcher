(function (CCM) {
  'use strict';

  CCM.sections = CCM.sections || {};

  function template() {
    return (
      '<div class="proof-strip">' +
        '<div class="hero-metrics" id="landing-stats" aria-label="Measured on our safety test suite"></div>' +
      '</div>' +
      '<section class="band band-paper" id="walkthrough-section" aria-labelledby="h-demo">' +
        '<div class="container">' +
          '<div class="demo-section-head reveal">' +
            '<div>' +
              '<h2 class="h2" id="h-demo" data-i18n="landing.demoHeading">See the 27-second demo</h2>' +
              '<p class="lead" style="margin-top: 8px; font-size: 1rem;" data-i18n="landing.demoLead">From flood photos and your safety rules to code-checked teams and WhatsApp briefings.</p>' +
            '</div>' +
            '<button type="button" class="btn-link" data-go="approval" data-i18n="landing.seePlan">See team plan</button>' +
          '</div>' +
          '<div class="cinema-stage reveal" style="--d: 90ms;" id="demo-video-stage">' +
            '<div class="cinema-frame">' +
              '<video id="demo-video" playsinline muted preload="metadata" aria-label="Cleanup Crew Matcher in 27 seconds"></video>' +
              '<button type="button" class="play-overlay" id="video-play-overlay" aria-label="Play 27-second demo video">' +
                '<span class="play-cta">' +
                  '<svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2.5 14 8 3 13.5V2.5Z"/></svg>' +
                  '<span data-i18n="landing.playBtn">Play walkthrough</span>' +
                '</span>' +
                '<span class="play-dur" id="video-time">0:00 / 0:27</span>' +
              '</button>' +
            '</div>' +
            '<div class="cinema-meta">' +
              '<span data-i18n="landing.videoCaption">Walkthrough using sample village data.</span>' +
              '<button type="button" id="replay-splash-btn" data-i18n="splash.replay">Replay splash</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return '0:' + (s < 10 ? '0' : '') + s;
  }

  function render() {
    const l = CCM.COPY[CCM.state.lang].landing;
    const esc = CCM.esc;
    document.getElementById('landing-stats').innerHTML = l.stats.map((s, idx) =>
      '<div class="reveal" style="--d: ' + (idx * 65) + 'ms;"><strong data-stat="' + esc(s.v) + '">' + esc(s.v) + '</strong><span>' + esc(s.l) + '</span></div>'
    ).join('');
  }

  function bind() {
    const videoEl = document.getElementById('demo-video');
    const playOverlay = document.getElementById('video-play-overlay');
    const timeReadout = document.getElementById('video-time');
    if (videoEl) {
      videoEl.setAttribute('poster', CCM.ASSETS.videoPoster);
      videoEl.src = CCM.ASSETS.videoSrc;
      playOverlay.addEventListener('click', () => {
        videoEl.controls = true;
        videoEl.play().catch(() => {});
      });
      videoEl.addEventListener('play', () => {
        videoEl.controls = true;
        playOverlay.classList.add('is-playing');
      });
      videoEl.addEventListener('pause', () => playOverlay.classList.remove('is-playing'));
      videoEl.addEventListener('timeupdate', () => {
        timeReadout.textContent = fmtTime(videoEl.currentTime) + ' / 0:27';
      });
    }
    const replayBtn = document.getElementById('replay-splash-btn');
    if (replayBtn) replayBtn.addEventListener('click', () => CCM.components.splash.play());
  }

  CCM.sections.landingDemo = { template, render, bind };
})(window.CCM = window.CCM || {});
