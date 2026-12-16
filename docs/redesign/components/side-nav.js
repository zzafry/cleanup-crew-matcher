(function (CCM) {
  'use strict';

  CCM.components = CCM.components || {};

  function template() {
    return (
      '<aside class="side-nav" aria-label="Workspace navigation">' +
        '<div class="side-org">' +
          '<strong>Pasukan Sukarelawan Kg Contoh</strong>' +
          '<span data-i18n="roleCoordinator">Coordinator</span>' +
        '</div>' +
        '<div id="side-nav-body"></div>' +
      '</aside>'
    );
  }

  function render() {
    const el = document.getElementById('side-nav-body');
    if (!el) return;
    const c = CCM.COPY[CCM.state.lang];
    const groups = [
      {
        t: c.navGroups.main,
        links: [
          { k: 'dashboard', l: c.nav.dashboard, go: 'dashboard' },
          { k: 'operations', l: c.nav.operations, go: 'dashboard' },
          { k: 'newOp', l: c.nav.newOp, go: 'jobs' }
        ]
      },
      {
        t: c.navGroups.workspace,
        links: [
          { k: 'rosters', l: c.nav.rosters, go: 'approval' },
          { k: 'rules', l: c.nav.rules, go: 'approval' },
          { k: 'sop', l: c.nav.sop, go: 'jobs' }
        ]
      },
      {
        t: c.navGroups.system,
        links: [{ k: 'settings', l: c.nav.settings, go: 'dashboard' }]
      }
    ];
    const activeKey = CCM.state.screen === 'dashboard'
      ? 'dashboard'
      : CCM.state.screen === 'jobs'
        ? 'newOp'
        : 'operations';

    el.innerHTML = groups.map((g) =>
      '<div class="side-group">' + CCM.esc(g.t) + '</div><ul class="side-list">' +
      g.links.map((l) =>
        '<li><button type="button" class="side-btn' + (l.k === activeKey ? ' is-current' : '') + '" data-go="' + l.go + '">' + CCM.esc(l.l) + '</button></li>'
      ).join('') +
      '</ul>'
    ).join('');
  }

  CCM.components.sideNav = { template, render };
})(window.CCM = window.CCM || {});
