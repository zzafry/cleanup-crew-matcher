(function (CCM) {
  'use strict';

  CCM.components = CCM.components || {};

  function renderCrew(crew, labels, isApproved) {
    const esc = CCM.esc;
    const rosterHtml = crew.members.length
      ? '<ul class="roster-grid">' + crew.members.map((m) =>
          '<li class="person">' +
            '<span class="avatar ' + esc(m.cls) + '" aria-hidden="true">' + esc(m.init) + '</span>' +
            '<div>' +
              '<div class="person-name"><span class="num small muted" style="margin-right: 5px; font-weight: 600;">' + esc(m.id) + '</span>' + esc(m.name) + '</div>' +
              '<div class="person-role">' + esc(m.role) + '</div>' +
            '</div>' +
          '</li>'
        ).join('') + '</ul>'
      : '';

    const checksHtml = crew.checksFailed
      ? '<strong style="color: var(--bad-ink);">' + esc(crew.checksFailed) + '</strong>' +
        (crew.checksSummary ? '<br /><span class="muted small">' + esc(crew.checksSummary) + '</span>' : '')
      : esc(crew.checksSummary);

    const actionHtml = crew.canApprove
      ? '<label class="gov-check' + (isApproved ? ' is-checked' : '') + '">' +
          '<input type="checkbox" data-approve="' + esc(crew.key) + '"' + (isApproved ? ' checked' : '') + ' />' +
          '<span>' + esc(labels.approve) + ' (' + esc(crew.id) + ')</span>' +
        '</label>'
      : '<div class="usa-alert usa-alert--error"><div class="usa-alert-title">' + esc(labels.lockedTitle) + '</div><p>' + esc(crew.lockNote) + '</p></div>';

    return (
      '<article class="crew-sheet ' + esc(crew.sheetClass) + (isApproved ? ' is-approved' : '') + '">' +
        '<div style="display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px;">' +
          '<div><h2 class="h3"><span class="house-code">' + esc(crew.id) + '</span>' + esc(crew.area) + '</h2><p class="meta-line">' + esc(crew.day) + '</p></div>' +
          CCM.statusHtml(crew.kind, crew.status) +
        '</div>' +
        '<p style="font-size: 0.92rem; color: var(--ink-2);">' + esc(crew.reason) + '</p>' +
        rosterHtml +
        '<dl class="kv-list">' +
          '<div class="kv-row"><dt>' + esc(labels.lblTransport) + '</dt><dd>' + esc(crew.transport) + '</dd></div>' +
          '<div class="kv-row"><dt>' + esc(labels.lblChecks) + '</dt><dd>' + checksHtml + '</dd></div>' +
        '</dl>' +
        actionHtml +
      '</article>'
    );
  }

  CCM.components.crewSheet = { renderCrew };
})(window.CCM = window.CCM || {});
