(function (CCM) {
  'use strict';

  CCM.components = CCM.components || {};

  function render(id, currentIdx) {
    const el = document.getElementById(id);
    if (!el) return;
    const c = CCM.COPY[CCM.state.lang];
    const targets = [null, 'jobs', 'approval', 'approval', null];
    const dashItem =
      '<li><button type="button" data-go="dashboard">' + CCM.esc(c.tabs.dashboard) + '</button>' +
      '<span aria-hidden="true" style="margin-left: 12px; color: var(--line-strong);">/</span></li>';
    el.innerHTML = dashItem + c.steps.map((s, i) =>
      '<li><button type="button" class="' + (i === currentIdx ? 'is-current' : '') + '"' +
        (targets[i] ? ' data-go="' + targets[i] + '"' : '') + '>' + CCM.esc(s) + '</button></li>'
    ).join('');
  }

  CCM.components.stepTrail = { render };
})(window.CCM = window.CCM || {});
