function ContactPage() {
  return `
    <!-- HERO -->
    <section class="contact-hero-pro">
      <div class="contact-hero-overlay"></div>
      <div class="contact-hero-inner">
        <span class="contact-hero-path">Home › Contact</span>
        <h1 class="contact-hero-title">Let’s Talk</h1>
        <p class="contact-hero-sub">
          Tell us about your idea — we’ll help you shape it into a real product.
        </p>
      </div>
    </section>

    <!-- INFO STRIP -->
    <section class="contact-info-strip">
      <div class="contact-info-inner">
        <div class="contact-info-card">
          <span class="contact-info-icon">📧</span>
          <h4>Email Us</h4>
          <p>contact@rdsgrouporg.com</p>
        </div>
        <div class="contact-info-card">
          <span class="contact-info-icon">📞</span>
          <h4>Call Us</h4>
          <p>+91 7376200473</p>
        </div>
        <div class="contact-info-card">
          <span class="contact-info-icon">📍</span>
          <h4>Location</h4>
          <p>India</p>
        </div>
      </div>
    </section>

    <!-- FORM + LOTTIE -->
    <section class="contact-form-pro">
      <div class="contact-form-inner">

        <div class="contact-form-text">
          <h2>Start a Conversation</h2>
          <p class="lead">
            Whether you’re planning a new product, redesigning an existing one,
            or just exploring ideas — we’d love to hear from you.
          </p>

          <ul class="contact-points">
            <li>✔ Free initial consultation</li>
            <li>✔ Transparent communication</li>
            <li>✔ Response within 24 hours</li>
            <li>✔ NDA-friendly discussions</li>
          </ul>
        </div>

        <div class="contact-form-box-pro">
          <lottie-player
            src="assets/images/animations/Live chatbot.json"
            background="transparent"
            speed="1"
            loop
            autoplay
            class="contact-lottie">
          </lottie-player>

          <form class="contact-form" onsubmit="sendContact(event)">
            <input id="cname" placeholder="Your Name" required />
            <input id="cemail" type="email" placeholder="Email Address" required />
            <textarea id="cmsg" placeholder="Your Message" required></textarea>
            <button class="contact-btn-primary" id="sendBtn">Send Message</button>
            <p id="formStatus" class="contact-form-status"></p>
          </form>
        </div>

      </div>
    </section>

    <!-- TRUST STRIP -->
    <section class="contact-trust">
      <div class="contact-trust-inner">
        <div class="contact-trust-item">
          <strong>24h</strong>
          <span>Avg. Response</span>
        </div>
        <div class="contact-trust-item">
          <strong>100%</strong>
          <span>Confidential</span>
        </div>
        <div class="contact-trust-item">
          <strong>50+</strong>
          <span>Projects</span>
        </div>
      </div>
    </section>
  `;
}

  
  function sendContact(e) {
    e.preventDefault();
  
    const btn = document.getElementById("sendBtn");
    const status = document.getElementById("formStatus");
  
    btn.disabled = true;
    btn.textContent = "Sending...";
    status.textContent = "";
  
    fetch("/api/submit.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "contact",
          name: document.getElementById("cname").value,
          email: document.getElementById("cemail").value,
          message: document.getElementById("cmsg").value
        })
      })
        .then(r => r.json())
        .then(res => {
          if (res.ok) {
            status.textContent = "Message sent successfully!";
            document.getElementById("cname").value = "";
            document.getElementById("cemail").value = "";
            document.getElementById("cmsg").value = "";
          } else {
            status.textContent = res.message || "Failed to send.";
          }
        })
        .catch(() => {
          status.textContent = "Something went wrong. Please try again.";
        })
        .finally(() => {
          btn.disabled = false;
          btn.textContent = "Send Message";
        });
      
  }  
  