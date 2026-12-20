/* ===== ACTIVE NAV BY URL ===== */

function markActiveNavByPath() {
    const path = location.pathname.split("/").pop() || "index.html";
  
    document.querySelectorAll(".nav a").forEach(link => {
      const href = link.getAttribute("href");
      if (!href) return;
      link.classList.toggle("active", href.endsWith(path));
    });
  }
  
  
  /* ===== DESKTOP MEGA ===== */
  
  function openMega(id, e) {
    e?.stopPropagation();
  
    document.querySelectorAll(".mega-panel").forEach(p => {
      if (p.id !== id) p.classList.remove("show");
    });
  
    const panel = document.getElementById(id);
    panel?.classList.toggle("show");
  }
  
  document.addEventListener("click", e => {
    if (!e.target.closest(".nav-link") && !e.target.closest(".mega-panel")) {
      document.querySelectorAll(".mega-panel").forEach(p => p.classList.remove("show"));
    }
  });
  
  
  /* ===== MOBILE NAV ===== */
  
  function toggleMobileNav() {
    const nav = document.getElementById("mobileNav");
    if (!nav) return;
  
    const isOpen = nav.classList.toggle("show");
    document.body.classList.toggle("nav-lock", isOpen);
  }
  
  function toggleMobileDD(btn) {
    const panel = btn.nextElementSibling;
    panel?.classList.toggle("open");
  }
  
  document.addEventListener("click", e => {
    const nav = document.getElementById("mobileNav");
    const toggle = document.querySelector(".menu-toggle");
  
    if (!nav || !toggle) return;
  
    if (!nav.contains(e.target) && !toggle.contains(e.target)) {
      nav.classList.remove("show");
      document.body.classList.remove("nav-lock");
    }
  }, true);
  
  document.addEventListener("click", e => {
    if (e.target.closest(".mobile-nav a")) {
      document.getElementById("mobileNav")?.classList.remove("show");
      document.body.classList.remove("nav-lock");
    }
  });
  