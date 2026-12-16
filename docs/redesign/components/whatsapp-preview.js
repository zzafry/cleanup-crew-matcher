(function (CCM) {
  'use strict';

  CCM.components = CCM.components || {};

  function render() {
    const el = document.getElementById('briefings-container');
    if (!el) return;
    const esc = CCM.esc;
    const p = CCM.COPY[CCM.state.lang].plan;
    const b = CCM.COPY[CCM.state.lang].brief;
    const approved = p.crews.filter((c) => c.canApprove && CCM.state.approved.has(c.key));

    if (!approved.length) {
      el.innerHTML = '<div class="op-sheet" style="border-top-color: var(--line);"><p class="muted small">' + esc(b.none) + '</p></div>';
      return;
    }

    el.innerHTML = approved.map((c) => {
      const waHref = 'https://wa.me/?text=' + encodeURIComponent(c.wa);
      return (
        '<div class="wa-phone">' +
          '<div class="wa-phone-head">' +
            '<div><strong>' + esc(c.id + ' · ' + c.area) + '</strong><span>' + esc(b.waSub) + '</span></div>' +
            '<span style="font-size: 0.74rem; opacity: 0.9;">WhatsApp</span>' +
          '</div>' +
          '<div class="wa-chat-body">' +
            '<div class="wa-bubble">' + CCM.formatWaHtml(c.wa) + '<div class="wa-bubble-foot">11:42 ✓✓</div></div>' +
          '</div>' +
          '<div class="wa-actions">' +
            '<a class="btn btn-wa" style="flex: 1;" href="' + waHref + '" target="_blank" rel="noopener">' + esc(b.wa) + '</a>' +
            '<button type="button" class="btn btn-secondary" data-copy="' + esc(c.key) + '">' + esc(b.copy) + '</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  CCM.components.whatsappPreview = { render };
})(window.CCM = window.CCM || {});
