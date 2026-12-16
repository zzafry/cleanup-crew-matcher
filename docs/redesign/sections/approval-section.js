(function (CCM) {
  'use strict';

  CCM.sections = CCM.sections || {};

  function template() {
    return (
      '<section id="screen-approval" class="screen" aria-label="Team approval">' +
        '<nav aria-label="Operation steps"><ol class="step-trail" id="step-bar-approval"></ol></nav>' +
        '<div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px;">' +
          '<div>' +
            '<h1 class="h1" data-i18n="plan.heading">Check and approve teams</h1>' +
            '<p class="meta-line" style="margin-top: 5px;" data-i18n="plan.by">Every hard rule checked by code · Updated 16 Dec 2026, 11:42 MYT</p>' +
          '</div>' +
          '<button type="button" class="btn btn-secondary" id="print-btn" data-i18n="plan.print">Print / Save as PDF</button>' +
        '</div>' +
        '<div class="stat-bar" style="grid-template-columns: repeat(4, minmax(0, 1fr));">' +
          '<div><strong>1</strong><span data-i18n="plan.statReady">Ready</span></div>' +
          '<div><strong>1</strong><span data-i18n="plan.statHandoff">Handed off (licensed)</span></div>' +
          '<div><strong>2</strong><span data-i18n="plan.statNotReady">Not ready / blocked</span></div>' +
          '<div><strong id="approval-live-count">1</strong><span data-i18n="plan.approvedN">Approved</span></div>' +
        '</div>' +
        '<div class="usa-alert" style="margin-top: 20px;" role="status">' +
          '<div class="usa-alert-title" data-i18n="plan.dupTitle">Check possible duplicate</div>' +
          '<p data-i18n="plan.duplicates">Possible duplicate volunteers in roster: W04 Nadia / W10 Nadia R. Confirm before assigning both.</p>' +
        '</div>' +
        '<div class="approval-layout">' +
          '<div id="crews-container" style="display: grid; gap: 18px;"></div>' +
          '<aside class="wa-sticky" id="briefings-section" aria-labelledby="h-briefings">' +
            '<h2 class="h3" id="h-briefings" style="margin-bottom: 4px;" data-i18n="brief.title">WhatsApp briefings</h2>' +
            '<p class="meta-line" style="margin-bottom: 14px;" data-i18n="brief.lead">Updates live as you approve teams on the left.</p>' +
            '<div id="briefings-container" style="display: grid; gap: 16px;"></div>' +
          '</aside>' +
        '</div>' +
        '<section class="replan-wrap" style="margin-top: 36px; padding-top: 24px; border-top: 1px solid var(--line);" aria-labelledby="h-replan">' +
          '<h2 class="h2" id="h-replan" data-i18n="plan.replanTitle">Change the plan</h2>' +
          '<p class="meta-line" style="margin-top: 4px;" data-i18n="plan.replanHint">Something wrong or a volunteer can’t come? Say what changed in one sentence — teams update and code re-checks every rule.</p>' +
          '<form class="replan-form" id="replan-form">' +
            '<label for="replan-input" class="sr-only" data-i18n="plan.replanTitle">Change the plan</label>' +
            '<input id="replan-input" type="text" class="text-input" data-i18n-placeholder="plan.replanPlaceholder" placeholder="e.g. W02 Grace can’t come · Move W05 to B3 · Add one more cleaner to R1" />' +
            '<button type="submit" class="btn btn-primary" data-i18n="plan.replanGo">Re-plan</button>' +
          '</form>' +
        '</section>' +
        '<details class="plain-fold" style="margin-top: 24px;">' +
          '<summary data-i18n="plan.volunteersTitle">Volunteer checks (18) — key eligibility rulings</summary>' +
          '<div class="table-wrap" style="margin-top: 10px;">' +
            '<table class="data-table">' +
              '<thead>' +
                '<tr>' +
                  '<th data-i18n="plan.colId">ID</th>' +
                  '<th data-i18n="plan.colName">Name</th>' +
                  '<th data-i18n="plan.colStatus">Status</th>' +
                  '<th data-i18n="plan.colRoles">Counts as</th>' +
                  '<th data-i18n="plan.colWhy">Why</th>' +
                '</tr>' +
              '</thead>' +
              '<tbody id="volunteer-audit-body"></tbody>' +
            '</table>' +
          '</div>' +
        '</details>' +
        CCM.disclaimerHtml('28px') +
      '</section>'
    );
  }

  function render() {
    const p = CCM.COPY[CCM.state.lang].plan;
    const esc = CCM.esc;
    CCM.components.stepTrail.render('step-bar-approval', 2);

    document.getElementById('crews-container').innerHTML = p.crews.map((c) =>
      CCM.components.crewSheet.renderCrew(c, p, CCM.state.approved.has(c.key))
    ).join('');

    document.getElementById('volunteer-audit-body').innerHTML = p.volunteers.map((v) =>
      '<tr>' +
        '<td class="num"><strong>' + esc(v.id) + '</strong></td>' +
        '<td><strong>' + esc(v.name) + '</strong></td>' +
        '<td>' + CCM.statusHtml(v.kind, v.status) + '</td>' +
        '<td>' + esc(v.roles) + '</td>' +
        '<td>' + esc(v.why) + '</td>' +
      '</tr>'
    ).join('');

    CCM.components.whatsappPreview.render();
    document.getElementById('approval-live-count').textContent = String(CCM.state.approved.size);
    const dashApproved = document.getElementById('dash-total-approved');
    if (dashApproved) dashApproved.textContent = String(5 + CCM.state.approved.size);
  }

  function bind() {
    const printBtn = document.getElementById('print-btn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());

    const form = document.getElementById('replan-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('replan-input');
        if (!input || !input.value.trim()) return;
        CCM.showToast(CCM.COPY[CCM.state.lang].plan.replanToast);
        input.value = '';
      });
    }
  }

  CCM.sections.approval = { template, render, bind };
})(window.CCM = window.CCM || {});
