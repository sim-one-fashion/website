(() => {
  const header = document.querySelector('.sim-store-header');
  if (!header) return;

  const announcement = header.querySelector('.sim-header-strip');
  const toggle = announcement?.querySelector('.sim-shipping-toggle');
  if (toggle) {
    announcement.dataset.motion = '';
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      toggle.setAttribute('aria-pressed', String(announcement.toggleAttribute('data-paused')));
    });
  }

  const fragment = document.createElement('p');
  fragment.className = 'sim-page-loading';
  fragment.setAttribute('role', 'status');
  fragment.hidden = true;
  header.after(fragment);

  let delay;
  let recovery;
  function clearLoading() {
    clearTimeout(delay);
    clearTimeout(recovery);
    delete document.documentElement.dataset.pageLoading;
    fragment.hidden = true;
    fragment.textContent = '';
  }
  function showLoading() {
    clearLoading();
    delay = setTimeout(() => {
      document.documentElement.dataset.pageLoading = '';
      fragment.hidden = false;
      fragment.textContent = 'Loading page…';
    }, 90);
    recovery = setTimeout(clearLoading, 12000);
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || link.download || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const next = new URL(link.href);
    if (next.origin !== location.origin || !/^https?:$/.test(next.protocol) ||
        (next.pathname === location.pathname && next.search === location.search)) return;
    showLoading();
  });
  header.addEventListener('submit', event => {
    if (event.target.matches('form[role="search"]') && !event.defaultPrevented) showLoading();
  });
  window.addEventListener('pageshow', clearLoading);

  if (HTMLScriptElement.supports?.('speculationrules')) {
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({ prefetch: [{
      where: { selector_matches: '.sim-store-nav > ul a, .sim-mobile-links a' },
      eagerness: 'moderate',
    }] });
    document.head.append(rules);
  }
})();
