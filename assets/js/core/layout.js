function renderLayout(pageFn, options = {}) {
    const { isHome = false } = options;
  
    const headerEl = document.getElementById("header");
    const appEl = document.getElementById("app");
    const footerEl = document.getElementById("footer");
  
    if (headerEl) headerEl.innerHTML = Header();
    if (appEl) appEl.innerHTML = pageFn();
    if (footerEl) footerEl.innerHTML = Footer();
  
    markActiveNavByPath();
  
    // init common UI
    initReveals?.();
  
    if (isHome) {
      setTimeout(() => initHeroSlider?.(), 150);
    }
  }
  