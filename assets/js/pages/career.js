function CareerPage() {
  const jobId = new URLSearchParams(location.search).get("id");
  setTimeout(() => jobId ? renderJob(jobId) : loadJobs(), 120);

  return `
    <section class="career-hero-pro">
      <div class="career-hero-overlay"></div>
      <div class="career-hero-inner">
        <span class="career-hero-path">Home › Careers</span>
        <h1 class="career-hero-title">Careers</h1>
        <p class="career-hero-sub">Join our team and build the future with us.</p>
      </div>
    </section>

    <section class="career-list-pro">
      <div class="career-list-inner">
        <div id="jobs" class="career-grid-pro">
          <p>Loading openings...</p>
        </div>
      </div>
    </section>
  `;
}

function loadJobs() {
  const box = document.getElementById("jobs");
  if (!box) return setTimeout(loadJobs, 100);

  fetch("/api/cms.php?collection=careers").then(r => r.json()).then(j => j.data)
    .then(data => {
      if (!Array.isArray(data) || !data.length) {
        box.innerHTML = "<p>No openings right now.</p>";
        return;
      }

      box.innerHTML = data.map(j => `
        <article class="career-card-pro" data-id="${escapeHTML(j.id)}">
          <h3>${escapeHTML(j.role)}</h3>
          <p class="career-card-location">${escapeHTML(j.location)}</p>
          <span class="career-card-type">${escapeHTML(j.type)}</span>
          <span class="career-card-cta">View Details →</span>
        </article>
      `).join("");

      box.querySelectorAll(".career-card-pro").forEach(card => {
        card.addEventListener("click", () => {
          const id = card.getAttribute("data-id");
          openJob(id);
        });
      });
    })
    .catch(() => {
      box.innerHTML = "<p>Failed to load openings.</p>";
    });
}

function openJob(id) {
  history.pushState({}, "", `/career.html?id=${encodeURIComponent(id)}`);
  renderJob(id);
}

function renderJob(id) {
  fetch("/api/cms.php?collection=careers").then(r => r.json()).then(j => j.data)
    .then(data => {
      const job = data.find(j => String(j.id) === String(id));
      if (!job) return;

      document.getElementById("app").innerHTML = `
        <main class="career-view-pro">

          <section class="career-view-hero-pro">
            <div class="career-view-inner-pro">
              <button class="career-back-btn" onclick="history.back()">← Back to Careers</button>
              <h1>${job.role}</h1>
              <p class="career-meta-pro">
                ${job.location} · ${job.type} · ${job.experience || ""}
              </p>
            </div>
          </section>

          <section class="career-view-body-pro">
            <div class="career-view-content-pro">
              <h2>Job Description</h2>
              <div class="career-desc-pro">
                ${job.description || "Details coming soon."}
              </div>

              ${job.requirements ? `
                <h3>Requirements</h3>
                <ul class="career-req-pro">
                  ${(Array.isArray(job.requirements)?job.requirements:String(job.requirements).split("\n")).map(r => `<li>${escapeHTML(r)}</li>`).join("")}
                </ul>
              ` : ""}
            </div>

            <aside class="career-apply-pro">
              <h3>Apply Now</h3>
              <form class="career-apply-form" onsubmit="submitJobApplication(event, '${String(job.role||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'")}')">
                <input type="text" name="name" placeholder="Full Name" required />
                <input type="email" name="email" placeholder="Email Address" required />
                <input type="tel" name="phone" placeholder="Phone Number" required />
                
                <textarea name="message" rows="4" placeholder="Why should we hire you?"></textarea>
                <button type="submit">Submit Application</button><p class="application-status" role="status"></p>
              </form>
            </aside>

          </section>
        </main>
      `;
    });
}

async function submitJobApplication(e, role) {
  e.preventDefault(); const form=e.currentTarget; const fd=new FormData(form); const payload={type:"career",name:fd.get("name"),email:fd.get("email"),phone:fd.get("phone"),role,message:fd.get("message")||""}; const status=form.querySelector(".application-status"); if(status)status.textContent="Submitting..."; try{const r=await fetch("/api/submit.php",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const j=await r.json();if(!r.ok||!j.ok)throw new Error(j.message||"Submission failed");if(status)status.textContent=j.message;form.reset();}catch(err){if(status)status.textContent=err.message;}}

function getCurrentPage() {
  const path = location.pathname;

  if (path.startsWith("/career/")) {
    return "career-detail";
  }

  const name = path.replace("/", "").replace(".html", "");
  return name || "home";
}
