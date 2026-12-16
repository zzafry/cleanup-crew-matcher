(function (CCM) {
  'use strict';

  CCM.sections = CCM.sections || {};

  function template() {
    return (
      '<section id="screen-jobs" class="screen" aria-label="Job cards">' +
        '<nav aria-label="Operation steps"><ol class="step-trail" id="step-bar-jobs"></ol></nav>' +
        '<div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 14px;">' +
          '<div>' +
            '<h1 class="h1" data-i18n="jobs.heading">Kg Contoh Baru · Sunday clean-up</h1>' +
            '<p class="meta-line" style="margin-top: 4px;" data-i18n="jobs.sub">Sun, 20 Dec 2026 · 08:00–12:00 · 4 of 4 houses assessed · Contoh Relief Safety SOP (13 sections) active</p>' +
          '</div>' +
          '<button type="button" class="btn btn-primary" data-go="approval" data-i18n="assess.build">Build team plan</button>' +
        '</div>' +
        '<p style="margin-top: 10px; color: var(--ink-2);" data-i18n="stepHint2">Review the findings for each house, especially the hazards, before building the team plan.</p>' +
        '<div class="dossier-list" id="job-cards-container"></div>' +
        '<div style="margin-top: 28px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;">' +
          '<span class="meta-line" data-i18n="jobs.footerHint">Every hazard cites your SOP word-for-word. Review before building teams.</span>' +
          '<button type="button" class="btn btn-primary" data-go="approval" data-i18n="assess.build">Build team plan</button>' +
        '</div>' +
        '<details class="plain-fold" style="margin-top: 22px;">' +
          '<summary data-i18n="landing.credits">Photo credits</summary>' +
          '<div class="fold-body">' +
            '<p><strong>R1.jpg:</strong> Kondisi Rumah di Paninggahan Pasca Banjir Sumatera 2025 — Abdul Hanif Arromy, Wikimedia Commons, CC BY-SA 4.0.</p>' +
            '<p><strong>R2.jpg:</strong> Kampung Labohan Dagang after December 2021 Malaysian floods — Ceball1923, Wikimedia Commons, CC BY-SA 4.0.</p>' +
            '<p><strong>R3.jpg:</strong> KPG Tian banjir (Kampung Tian, Sarawak) — Ab Rahman, Wikimedia Commons, CC BY-SA 3.0.</p>' +
            '<p><strong>B3.jpg:</strong> Illustrative demo kitchen photo (<code>web/public/demo/ai/B3.jpg</code>). House notes and volunteer names are made up.</p>' +
          '</div>' +
        '</details>' +
        CCM.disclaimerHtml('24px') +
      '</section>'
    );
  }

  function render() {
    const j = CCM.COPY[CCM.state.lang].jobs;
    CCM.components.stepTrail.render('step-bar-jobs', 1);
    document.getElementById('job-cards-container').innerHTML = j.cards.map((c, idx) =>
      CCM.components.jobDossier.renderCard(c, j, idx)
    ).join('');
  }

  CCM.sections.jobs = { template, render };
})(window.CCM = window.CCM || {});
