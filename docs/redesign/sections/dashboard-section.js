(function (CCM) {
  'use strict';

  CCM.sections = CCM.sections || {};

  function template() {
    return (
      '<section id="screen-dashboard" class="screen" aria-label="Coordinator dashboard">' +
        '<div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px;">' +
          '<div>' +
            '<h1 class="h1" id="dash-greeting">Good morning, Pasukan Sukarelawan Kg Contoh</h1>' +
            '<p class="meta-line" style="margin-top: 4px;" data-i18n="dash.meta">Updated 16 Dec 2026, 11:42 MYT · 3 operations in your organisation</p>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-secondary" id="dash-audit-btn" data-i18n="dash.audit">Audit log</button>' +
            '<button type="button" class="btn btn-primary" data-go="jobs" data-i18n="dash.newOp">New operation</button>' +
          '</div>' +
        '</div>' +
        '<div class="dash-split">' +
          '<section class="op-sheet" aria-labelledby="h-latest">' +
            '<div style="display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px;">' +
              '<h2 class="h2" id="h-latest" data-i18n="jobs.heading">Kg Contoh Baru · Sunday clean-up</h2>' +
              '<span id="dash-latest-status"></span>' +
            '</div>' +
            '<p class="meta-line" style="margin-top: 4px;" data-i18n="dash.latestMeta">Latest operation · Last edited 18 mins ago by you · 4 houses · 2 of 4 teams ready · 1 approved</p>' +
            '<ol class="task-list" id="dash-task-list" style="margin-top: 18px;"></ol>' +
            '<div class="btn-row" style="margin-top: 18px;">' +
              '<button type="button" class="btn btn-primary" data-go="approval" data-i18n="dash.continueTeamPlan">Continue · Team plan</button>' +
              '<button type="button" class="btn-link" data-go="jobs" data-i18n="dash.reviewJobs">Review job cards</button>' +
            '</div>' +
          '</section>' +
          '<section class="op-sheet" style="border-top-color: var(--line-strong);" aria-labelledby="h-sched">' +
            '<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 10px;">' +
              '<h2 class="h3" id="h-sched" data-i18n="dash.upcoming">Upcoming clean-ups</h2>' +
              '<span class="num small muted" style="white-space: nowrap;" data-i18n="dash.monthChip">Dec 2026</span>' +
            '</div>' +
            '<ol class="week-grid" id="dash-week"></ol>' +
            '<ul class="task-list" id="dash-upcoming-list" style="margin-top: 16px;"></ul>' +
          '</section>' +
        '</div>' +
        '<div class="stat-bar" aria-label="Organisation totals">' +
          '<div><strong>3</strong><span data-i18n="dash.tilesOps">operations</span></div>' +
          '<div><strong>11</strong><span data-i18n="dash.tilesHouses">houses planned</span></div>' +
          '<div><strong id="dash-total-approved">6</strong><span data-i18n="dash.tilesApproved">teams approved</span></div>' +
        '</div>' +
        '<section style="margin-top: 32px;" aria-labelledby="h-all-ops">' +
          '<h2 class="h2" id="h-all-ops" data-i18n="dash.allOpsTitle">All operations</h2>' +
          '<div class="table-wrap" style="margin-top: 12px;">' +
            '<table class="data-table">' +
              '<thead>' +
                '<tr>' +
                  '<th data-i18n="col.date">Date</th>' +
                  '<th data-i18n="col.operation">Operation</th>' +
                  '<th data-i18n="col.houses">Houses</th>' +
                  '<th data-i18n="col.status">Status</th>' +
                  '<th data-i18n="col.action">Action</th>' +
                '</tr>' +
              '</thead>' +
              '<tbody id="dash-ops-body"></tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +
        CCM.disclaimerHtml('32px') +
      '</section>'
    );
  }

  function render() {
    const d = CCM.COPY[CCM.state.lang].dash;
    const esc = CCM.esc;
    document.getElementById('dash-greeting').textContent = d.greeting;
    document.getElementById('dash-latest-status').innerHTML = CCM.statusHtml('warn', d.latestStatus);
    document.querySelector('[data-i18n="dash.latestMeta"]').textContent = d.latestMeta.replace('{n}', String(CCM.state.approved.size));

    document.getElementById('dash-task-list').innerHTML = d.tasks.map((t) =>
      '<li class="task-row">' +
        (t.go
          ? '<button type="button" class="task-link" data-go="' + t.go + '">' + esc(t.label) + '</button>'
          : '<span class="task-link is-plain">' + esc(t.label) + '</span>') +
        CCM.statusHtml(t.kind, t.status) +
      '</li>'
    ).join('');

    const days = [16, 17, 18, 19, 20, 21, 22];
    const busy = new Set([20, 22]);
    document.getElementById('dash-week').innerHTML = days.map((n, i) =>
      '<li class="week-cell' + (i === 0 ? ' is-today' : '') + (busy.has(n) ? ' has-op' : '') + '">' +
        '<span>' + esc(d.weekDays[i]) + '</span><strong>' + n + '</strong><span class="week-dot" aria-hidden="true"></span>' +
      '</li>'
    ).join('');

    document.getElementById('dash-upcoming-list').innerHTML = d.upcomingRows.map((r) =>
      '<li class="task-row">' +
        '<div><span class="num small muted">' + esc(r.date) + '</span><br /><button type="button" class="task-link" style="min-height: 36px;" data-go="' + r.go + '">' + esc(r.name) + '</button></div>' +
        CCM.statusHtml(r.kind, r.status) +
      '</li>'
    ).join('');

    document.getElementById('dash-ops-body').innerHTML = d.ops.map((o) =>
      '<tr>' +
        '<td class="num" style="white-space:nowrap;">' + esc(o.date) + '</td>' +
        '<td><strong>' + esc(o.name) + '</strong></td>' +
        '<td class="num">' + esc(o.houses) + '</td>' +
        '<td>' + CCM.statusHtml(o.kind, o.status) + '</td>' +
        '<td><button type="button" class="btn-link" data-go="' + o.go + '">' + esc(d.open) + '</button></td>' +
      '</tr>'
    ).join('');

    document.getElementById('dash-total-approved').textContent = String(5 + CCM.state.approved.size);
  }

  function bind() {
    const btn = document.getElementById('dash-audit-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        CCM.showToast(
          CCM.state.lang === 'en'
            ? 'Audit log records every coordinator approval.'
            : 'Log audit merekodkan setiap kelulusan penyelaras.'
        );
      });
    }
  }

  CCM.sections.dashboard = { template, render, bind };
})(window.CCM = window.CCM || {});
