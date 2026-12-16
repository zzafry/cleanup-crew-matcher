(function (CCM) {
  'use strict';

  CCM.components = CCM.components || {};

  function renderCard(card, labels, idx) {
    const esc = CCM.esc;
    const warnCls = card.hazardKind === 'critical' ? 'gov-warning gov-warning--critical' : 'gov-warning';
    const photoSrc = CCM.ASSETS.photos[card.id] || '';
    const delay = Math.min(idx, 2) * 55;

    return (
      '<article class="dossier reveal" style="--d: ' + delay + 'ms;">' +
        '<figure class="dossier-media">' +
          '<img src="' + esc(photoSrc) + '" alt="' + esc(card.id + ' — ' + card.area) + '" />' +
          '<figcaption>' + esc(card.credit) + '</figcaption>' +
        '</figure>' +
        '<div class="dossier-body">' +
          '<div>' +
            '<div class="dossier-head">' +
              '<h2 class="h3"><span class="house-code">' + esc(card.id) + '</span>' + esc(card.area) + '</h2>' +
              CCM.statusHtml(card.prioKind, card.priority) +
            '</div>' +
            '<p class="meta-line" style="margin-top: 2px;">' + esc(card.residents) + '</p>' +
          '</div>' +
          '<div>' +
            '<div class="' + warnCls + '">' +
              '<span class="gov-warning-icon" aria-hidden="true">!</span>' +
              '<div>' +
                '<div class="gov-warning-text">' + esc(card.hazardTitle) + '</div>' +
                '<div class="gov-warning-sub"><strong>' + esc(labels.handOff) + '</strong> ' + esc(card.hazardHandOff) + '</div>' +
              '</div>' +
            '</div>' +
            '<blockquote class="sop-citation">' +
              '<div class="sop-citation-meta"><span class="sop-citation-code">' + esc(card.sopId) + '</span><span>' + esc(card.sopTitle) + '</span><span>· ' + esc(labels.sopVerified) + '</span></div>' +
              '<p>“' + esc(card.sopQuote) + '”</p>' +
            '</blockquote>' +
          '</div>' +
          (card.noBlockerNote ? '<p class="small muted">' + esc(labels.noBlocker) + '</p>' : '') +
          '<div>' +
            '<h3 class="h3" style="font-size: 0.9rem; margin-bottom: 6px;">' + esc(labels.tasks) + '</h3>' +
            '<ol style="padding-left: 18px; display: grid; gap: 4px; font-size: 0.9rem; color: var(--ink-2);">' +
              card.tasks.map((t) => '<li>' + esc(t) + '</li>').join('') +
            '</ol>' +
          '</div>' +
          '<dl class="kv-list">' +
            '<div class="kv-row"><dt>' + esc(labels.tools) + '</dt><dd>' + esc(card.tools) + '</dd></div>' +
            '<div class="kv-row"><dt>' + esc(labels.crewSize) + '</dt><dd>' + esc(card.estimate) + '</dd></div>' +
            '<div class="kv-row"><dt>' + esc(labels.bulky) + '</dt><dd>' + esc(card.bulky) + '</dd></div>' +
          '</dl>' +
          '<details class="plain-fold">' +
            '<summary>' + esc(labels.details) + '</summary>' +
            '<div class="fold-body">' +
              '<div><strong>' + esc(labels.seen) + ':</strong> ' + esc(card.seen) + '</div>' +
              '<div><strong>' + esc(labels.fromNotes) + ':</strong> ' + esc(card.fromNotes) + '</div>' +
              '<div><strong>' + esc(labels.why) + ':</strong> ' + esc(card.why) + '</div>' +
            '</div>' +
          '</details>' +
        '</div>' +
      '</article>'
    );
  }

  CCM.components.jobDossier = { renderCard };
})(window.CCM = window.CCM || {});
