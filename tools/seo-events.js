(() => {
  // The site's consent-managed analytics container can consume these events when installed.
  function track(event, placement) {
    if (!Array.isArray(window.dataLayer)) return;
    window.dataLayer.push({event, ...(placement ? {placement} : {})});
  }

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-seo-cta]');
    if (link) track('wedditors_cta_click', link.dataset.seoCta);
  });

  const enquiry = document.querySelector('#enquiry-form');
  enquiry?.addEventListener('wedditors:enquiry-saved', () => track('wedditors_enquiry_saved'));
})();
