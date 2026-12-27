function Header() {
  const techServices = [
    { key: "web",    icon: "🌐", name: "Web Development", lottie: "assets/images/animations/web_dev1.json" },
    { key: "mobile", icon: "📱", name: "Mobile App Development", lottie: "assets/images/animations/app_dev.json" },
    { key: "custom", icon: "⚙️", name: "Custom Software Solutions", lottie: "assets/images/animations/management.json" },
    { key: "uiux",   icon: "🎨", name: "UI/UX & Product Design", lottie: "assets/images/animations/website_dev.json" },
    { key: "ecom",   icon: "🛒", name: "E-commerce Platforms", lottie: "assets/images/animations/online_order.json" },
    // { key: "qa",     icon: "🧪", name: "QA & Testing", lottie: "assets/images/animations/Technology.json" },
    { key: "maint",  icon: "🛠️", name: "Support & Maintenance", lottie: "assets/images/animations/tech remote.json" }
  ];

  const businessServices = [
    { key: "startup", icon: "🚀", name: "Startup Setup", lottie: "assets/images/animations/business setup.json" },
    { key: "digital", icon: "⚡", name: "Digital Transformation", lottie: "assets/images/animations/advisor.json" },
    { key: "consult", icon: "🧭", name: "Business Consulting", lottie: "assets/images/animations/Business team.json" },
    { key: "brand",   icon: "🏷️", name: "Branding & Identity", lottie: "assets/images/animations/marketing.json" },
    { key: "market",  icon: "📣", name: "Marketing Strategy", lottie: "assets/images/animations/For Business.json" }
  ];

  return `
  <header class="header">
    <div class="header-inner">

      <div class="brand">
        <button class="menu-toggle" onclick="toggleMobileNav()">☰</button>
        <a href="/index.html" class="brand-link">
          <img src="/assets/images/logo.png" class="logo-img" />
        </a>
        <span class="logo-text">RDS Group</span>
      </div>

      <!-- DESKTOP NAV -->
      <nav class="nav desktop-nav">
        <a href="/index.html">Home</a>
        <a href="/about.html">About</a>

        <span class="nav-link" onclick="openMega('tech-mega', event)">
          Tech Services ▾
        </span>

        <span class="nav-link" onclick="openMega('biz-mega', event)">
          Business Services ▾
        </span>

        <a href="/blogs.html">Blogs</a>
        <a href="/career.html">Career</a>
        <a href="/contact.html">Contact</a>
      </nav>

      <div class="header-actions-nav">
        <button class="theme-toggle" onclick="toggleTheme()">🌙</button>
      </div>

    </div>
  </header>


  <!-- MOBILE NAV -->
  <nav class="mobile-nav" id="mobileNav">

    <a href="/index.html">Home</a>
    <a href="/about.html">About</a>

    <div class="mobile-dd">
      <button class="mobile-dd-btn" onclick="toggleMobileDD(this)">
        Tech Services ▾
      </button>
      <div class="mobile-dd-panel">
        ${techServices.map(s => `
          <a href="/services/${s.key}.html" class="mobile-item">
            ${s.icon} ${s.name}
          </a>
        `).join("")}
      </div>
    </div>

    <div class="mobile-dd">
      <button class="mobile-dd-btn" onclick="toggleMobileDD(this)">
        Business Services ▾
      </button>
      <div class="mobile-dd-panel">
        ${businessServices.map(s => `
          <a href="/services/${s.key}.html" class="mobile-item">
            ${s.icon} ${s.name}
          </a>
        `).join("")}
      </div>
    </div>

    <a href="/blogs.html">Blogs</a>
    <a href="/career.html">Career</a>
    <a href="/contact.html">Contact</a>

    <div class="header-actions">
      <button class="theme-toggle" onclick="toggleTheme()">🌙</button>
      <a href="/admin/login.html" class="admin-link">Admin</a>
    </div>

  </nav>


  <!-- ===== TECH MEGA ===== -->
  <div class="mega-panel" id="tech-mega">
    <div class="mega-content">
      <h2>Tech Services</h2>

      <div class="mega-grid">
        ${techServices.map(s => `
          <a href="/services/${s.key}.html" class="mega-item">

            <span class="mega-icon mobile-only">${s.icon}</span>

            <lottie-player
              src="/${s.lottie}"
              background="transparent"
              speed="1"
              loop
              autoplay
              class="mega-lottie desktop-only">
            </lottie-player>

            <span class="mega-text">${s.name}</span>
          </a>
        `).join("")}
      </div>
    </div>
  </div>


  <!-- ===== BUSINESS MEGA ===== -->
  <div class="mega-panel" id="biz-mega">
    <div class="mega-content">
      <h2>Business Services</h2>

      <div class="mega-grid small">
        ${businessServices.map(s => `
          <a href="/services/${s.key}.html" class="mega-item">

            <span class="mega-icon mobile-only">${s.icon}</span>

            <lottie-player
              src="/${s.lottie}"
              background="transparent"
              speed="1"
              loop
              autoplay
              class="mega-lottie desktop-only">
            </lottie-player>

            <span class="mega-text">${s.name}</span>
          </a>
        `).join("")}
      </div>
    </div>
  </div>
  `;
}



function Footer() {
  const year = new Date().getFullYear();

  return `
  <footer class="site-footer">

    <div class="footer-top">

      <div class="footer-brand">
        <div class="footer-logo">
          <img src="/assets/images/logo.png" alt="RDS Group" />
          <span>RDS Group</span>
        </div>

        <p>
          We build reliable digital products for startups and enterprises.
          From strategy to scale — we deliver end-to-end technology solutions.
        </p>
      </div>

      <div class="footer-cols">

        <div class="footer-col">
          <h4>Resources</h4>
          <a href="/blogs.html">Blogs</a>
          <a href="#">Case Studies</a>
          <a href="#">Guides</a>
          <a href="/admin/login.html">Admin</a>
          <a href="/contact.html">Support</a>
        </div>

        <div class="footer-col">
          <h4>Company</h4>
          <a href="/about.html">About Us</a>
          <a href="/career.html">Careers</a>
          <a href="#">Partners</a>
          <a href="#">Press</a>
          <a href="/contact.html">Contact</a>
        </div>

        <div class="footer-col">
          <h4>Services</h4>
          <a href="/services/web.html">Web Development</a>
          <a href="/services/mobile.html">Mobile Apps</a>
          <a href="/services/uiux.html">UI/UX Design</a>
          <a href="/services/market.html">Marketing</a>
        </div>

        <div class="footer-col newsletter">
          <h4>Stay in Touch</h4>
          <p>Get updates, insights & offers.</p>

          <form onsubmit="return false;" class="footer-form">
            <input type="email" placeholder="Enter your email" />
            <button>→</button>
          </form>

          <div class="footer-social">
            <a href="https://www.linkedin.com/company/rdsgroup/">LinkedIn</a>
            <a href="https://x.com/rds_group/">Twitter</a>
            <a href="https://www.facebook.com/rdsgroup.tech/">Facebook</a>
            <a href="https://www.instagram.com/rdsgroup.tech/">Instagram</a>
          </div>
        </div>

      </div>
    </div>

    <div class="footer-bottom">
      <div class="footer-legal">
        <span>© ${year} RDS Group. All rights reserved.</span>
        <div class="footer-links">
          <a href="#">Privacy Policy</a>
          <a href="#">Terms of Use</a>
          <a href="#">Cookie Policy</a>
        </div>
      </div>
    </div>

  </footer>




  <!-- ===== FLOATING BUTTONS ===== -->
<div class="floating-buttons">

  <!-- AI Chatbot -->
  <div class="float-btn ai-btn" onclick="toggleChatbot()">
    <lottie-player 
      src="/assets/images/animations/Live chatbot.json"
      background="transparent"
      speed="1"
      loop
      autoplay>
    </lottie-player>
  </div>

  <!-- WhatsApp -->
  <a href="https://wa.me/917376200473" target="_blank" class="float-btn whatsapp-btn">
    <lottie-player 
      src="/assets/images/animations/whatsapp.json"
      background="transparent"
      speed="1"
      loop
      autoplay>
    </lottie-player>
  </a>

</div>



<!-- ===== CHATBOT UI ===== -->
<div id="chatbotBox" class="chatbot-box hidden">

  <!-- Header -->
  <div class="chatbot-header">
    <span>RDS AI Assistant 🤖</span>
    <button onclick="toggleChatbot()">✕</button>
  </div>

  <!-- Messages -->
  <div id="chatMessages" class="chat-messages"></div>

  <!-- Input -->
  <div class="chat-input">
    <input type="text" id="userInput" placeholder="Type your message..." />
    <button onclick="sendMessage()">Send</button>
  </div>

</div>


  `;
}
