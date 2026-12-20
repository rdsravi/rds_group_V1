function HomePage() {
    const heroSlides = [
      { title: "RDS Group", tag: "IT & Digital Services Company" },
      { title: "Build Smarter", tag: "Custom Software for Growing Brands" },
      { title: "Go Digital", tag: "Web, App & Marketing Solutions" }
    ];
  
    const services = [
        {
          lottie: "assets/images/animations/mobile_dev.json",
          title: "Custom Software",
          desc: "Tailor-made systems built for performance, security, and scale.",
          points: ["ERP & CRM", "Business Automation", "Cloud Systems"]
        },
        {
          lottie: "assets/images/animations/app_dev.json",
          title: "Mobile Apps",
          desc: "High-performance Android & iOS applications for modern users.",
          points: ["Flutter & Native", "UI/UX Focused", "Store Deployment"]
        },
        {
          lottie: "assets/images/animations/website_dev.json",
          title: "Web Development",
          desc: "Modern, scalable, and SEO-friendly web platforms.",
          points: ["Admin Panels", "E-Commerce", "Landing Pages"]
        },
        {
          lottie: "assets/images/animations/web_dev1.json",
          title: "UI/UX Design",
          desc: "User-first experiences that convert visitors into customers.",
          points: ["Wireframes", "Design Systems", "Prototypes"]
        },
        {
          lottie: "assets/images/animations/management.json",
          title: "Digital Marketing",
          desc: "Data-driven growth strategies for your brand.",
          points: ["Social Media", "Ads & Funnels", "Branding"]
        },
        {
          lottie: "assets/images/animations/marketing.json",
          title: "SEO Optimization",
          desc: "Rank higher, get discovered, and grow organically.",
          points: ["On-Page SEO", "Technical SEO", "Analytics"]
        }
      ];

  
    return `
    <!-- HERO -->
<section class="home-hero-world" id="homeHeroWorld">
  <div class="home-world-layer home-world-back"></div>

  <div class="home-hero-wrap home-world-layer home-world-mid">
    <div class="home-hero-content">
    <div class="home-hero-textbox">
      <h1 id="homeHeroTitle" class="home-hero-animate">
        ${heroSlides[0].title}
      </h1>
      <p id="homeHeroTag" class="home-hero-sub">
        ${heroSlides[0].tag}
      </p>
      </div>

      <div class="home-hero-actions">
        <button class="btn-primary home-hero-btn">Start Your Project</button>
        <a href="contact.html" data-page="contact" class="btn-outline home-hero-btn">Talk to Us</a>
      </div>
    </div>

    <div class="home-hero-visual">
      <lottie-player
        src="assets/images/animations/dev.json"
        class="home-hero-lottie"
        background="transparent"
        speed="1"
        loop
        autoplay>
      </lottie-player>
    </div>
  </div>
</section>

  
<!-- WHO WE ARE -->
<section class="home-section home-about-pro">
  <div class="home-container home-about-grid">
    
    <!-- Content -->
    <div class="home-about-content">
      <h2>Who We Are</h2>

      <p class="home-about-lead">
        We are a technology-driven company building digital products that help
        startups and enterprises grow smarter and faster.
      </p>

      <p class="home-about-desc">
        At RDS Group, we blend strategy, design, and engineering to create
        scalable digital experiences. From idea to launch, we partner with
        businesses to solve real problems using modern technology.
      </p>

      <div class="home-about-points">
        <div><span>⚡</span> Agile & fast delivery</div>
        <div><span>🧠</span> Product-first mindset</div>
        <div><span>🔐</span> Secure & scalable systems</div>
        <div><span>🌍</span> Global-ready solutions</div>
      </div>
    </div>

    <!-- Visual -->
    <div class="home-about-visual">
      <lottie-player
        src="assets/images/animations/advisor.json"
        background="transparent"
        speed="1"
        loop
        autoplay>
      </lottie-player>
    </div>
  </div>

  <!-- Stats -->
  <div class="home-container home-about-stats">
    <div class="home-stat-card">
      <span>🚀</span>
      <h3>50+</h3>
      <p>Projects Delivered</p>
    </div>
    <div class="home-stat-card">
      <span>🤝</span>
      <h3>20+</h3>
      <p>Happy Clients</p>
    </div>
    <div class="home-stat-card">
      <span>🏆</span>
      <h3>5+</h3>
      <p>Years Experience</p>
    </div>
    <div class="home-stat-card">
      <span>🌐</span>
      <h3>10+</h3>
      <p>Industries Served</p>
    </div>
  </div>
</section>

<!-- SERVICES -->
<section class="home-section home-services-pro">
  <div class="home-container">
    <div class="home-services-head">
      <h2>Our Services</h2>
      <p>
        We provide end-to-end digital solutions that help businesses innovate,
        scale, and lead in a competitive market.
      </p>
    </div>

    <div class="home-services-grid">
      ${services.map(s => `
        <div class="home-service-card-pro">
          <div class="home-service-lottie">
            <lottie-player
              src="${s.lottie}"
              background="transparent"
              speed="1"
              loop
              autoplay>
            </lottie-player>
          </div>

          <h3>${s.title}</h3>
          <p class="home-service-desc">${s.desc}</p>

          <ul class="home-service-points">
            ${s.points.map(p => `<li>• ${p}</li>`).join("")}
          </ul>

          <a class="home-service-link" href="services.html">Learn more →</a>
        </div>
      `).join("")}
    </div>
  </div>
</section>


  
<!-- HOME BLOGS -->
<section class="home-section home-blogs-preview">
  <div class="home-container">
    <div class="home-blogs-head">
      <h2>Latest Blogs</h2>
      <p>Insights, trends, and ideas from the world of technology & business.</p>
    </div>

    <div id="homeBlogs" class="home-blogs-grid">
      <p>Loading blogs...</p>
    </div>

    <div class="home-blogs-action">
      <a href="blogs.html" class="btn-outline">View All Blogs →</a>
    </div>
  </div>
</section>


<!-- CLIENTS -->
<section class="home-section home-clients-pro">
  <div class="home-container">
    <div class="home-clients-head">
      <h2>Trusted by Teams Worldwide</h2>
      <p>We partner with startups, brands, and enterprises across industries.</p>
    </div>

    <div class="home-clients-marquee">
      <div class="home-clients-track">
        <!-- repeat logos twice for seamless loop -->
        ${[
          "hgf.jpeg","c2.png","c3.png","c4.png","c5.png",
          "newway.png","aarambh.jpeg","c1.jpg","c11.png","c12.png",
          "c6.png","c7.png","c8.png","c9.png","enterprise.png","c10.png"
        ].concat([
            "hgf.jpeg","c2.png","c3.png","c4.png","c5.png",
            "newway.png","aarambh.jpeg","c1.jpg","c11.png","c12.png",
            "c6.png","c7.png","c8.png","c9.png","enterprise.png","c10.png"
          ]).map(l => `
          <div class="home-client-logo">
            <img src="assets/images/clients/${l}" alt="Client logo" />
          </div>
        `).join("")}
      </div>
    </div>
  </div>
</section>


    `;
  }


  setTimeout(loadHomeBlogs, 150);

function loadHomeBlogs() {
  const box = document.getElementById("homeBlogs");
  if (!box) return setTimeout(loadHomeBlogs, 100);

  fetch("/api/cms.php?collection=blogs").then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(j => j.data)
    .then(data => {
      if (!Array.isArray(data) || !data.length) {
        box.innerHTML = "<p>No blogs yet.</p>";
        return;
      }

      // Latest first
      data.sort((a, b) => b.id - a.id);

      // Take only 3
      const recent = data.slice(0, 3);

      box.innerHTML = recent.map(b => `
        <article class="home-blog-card">
          <h3>${b.title}</h3>
          <small>${b.date}</small>
          <p>${(b.excerpt||b.content||"").replace(/<[^>]*>/g," ").slice(0, 140)}...</p>
          <a href="/blogs.html" class="home-blog-link">Read more →</a>
        </article>
      `).join("");
    })
    .catch(err => {
      console.error("Home blog load error:", err);
      box.innerHTML = "<p>Failed to load blogs.</p>";
    });
}


let heroInterval = null;

function initHeroSlider() {
  const titleEl = document.getElementById("homeHeroTitle");
  const tagEl = document.getElementById("homeHeroTag");
  if (!titleEl || !tagEl) return;

  const slides = [
    { title: "RDS Group", tag: "IT & Digital Services Company" },
    { title: "Build Smarter", tag: "Custom Software for Growing Brands" },
    { title: "Go Digital", tag: "Web, App & Marketing Solutions" }
  ];

  let index = 0;

  // kill any previous instance (SPA safe)
  if (heroInterval) {
    clearInterval(heroInterval);
    heroInterval = null;
  }

  // 🔥 First cinematic entry
  titleEl.classList.remove("hero-fly-in", "hero-fly-out");
  tagEl.classList.remove("hero-fly-in", "hero-fly-out");

  requestAnimationFrame(() => {
    titleEl.classList.add("hero-fly-in");
    tagEl.classList.add("hero-fly-in");

    setTimeout(() => {
      titleEl.classList.remove("hero-fly-in");
      tagEl.classList.remove("hero-fly-in");
    }, 1000);
  });

  heroInterval = setInterval(() => {
    // fly out
    titleEl.classList.add("hero-fly-out");
    tagEl.classList.add("hero-fly-out");

    setTimeout(() => {
      index = (index + 1) % slides.length;

      titleEl.textContent = slides[index].title;
      tagEl.textContent = slides[index].tag;

      // hard reset classes
      titleEl.classList.remove("hero-fly-in", "hero-fly-out");
      tagEl.classList.remove("hero-fly-in", "hero-fly-out");

      // force a layout flush so animation always restarts
      void titleEl.offsetWidth;

      requestAnimationFrame(() => {
        titleEl.classList.add("hero-fly-in");
        tagEl.classList.add("hero-fly-in");

        setTimeout(() => {
          titleEl.classList.remove("hero-fly-in");
          tagEl.classList.remove("hero-fly-in");
        }, 1000);
      });
    }, 450);
  }, 3800);
}
