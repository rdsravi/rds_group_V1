function BlogsPage() {
  setTimeout(loadBlogs, 150);

  return `
    <section class="blogs-page-hero">
      <div class="blogs-page-hero-inner">
        <h1 class="blogs-page-title">Our Blogs</h1>
        <p class="blogs-page-subtitle">
          Insights, trends, and ideas from the world of technology & business.
        </p>
      </div>
    </section>

    <section class="blogs-page-section">
      <div class="blogs-page-container">
        <div id="blogs" class="blogs-page-grid">
          <p class="blogs-page-loading">Loading blogs...</p>
        </div>
      </div>
    </section>
  `;
}

function loadBlogs() {
  const box = document.getElementById("blogs");
  if (!box) return setTimeout(loadBlogs, 100);

  fetch("assets/data/blogs.json")
    .then(res => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(data => {
      if (!Array.isArray(data) || !data.length) {
        box.innerHTML = `<p class="blogs-page-empty">No blogs yet.</p>`;
        return;
      }

      data.sort((a, b) => b.id - a.id);

      box.innerHTML = data.map(b => `
        <article class="blogs-page-card" onclick="openBlog(${b.id})">
          <h3 class="blogs-page-card-title">${b.title}</h3>
          <small class="blogs-page-card-date">${b.date}</small>
          <p class="blogs-page-card-excerpt">
            ${b.content.slice(0, 180)}...
          </p>
          <span class="blogs-page-card-cta">Read More →</span>
        </article>
      `).join("");
    })
    .catch(err => {
      console.error("Blog load error:", err);
      box.innerHTML = `<p class="blogs-page-error">Failed to load blogs.</p>`;
    });
}

function openBlog(id) {
  history.pushState({}, "", `/blog.html?id=${id}`);
  renderSingleBlog(id);
}





function renderSingleBlog(id) {
  const app = document.getElementById("app");

  app.innerHTML = `
    ${Header()}
    <main class="blog-view">
      <section class="blog-view-hero">
        <div class="blog-view-inner">
          <span class="blog-view-back" onclick="history.back()">← Back to Blogs</span>
          <h1 id="blogTitle">Loading...</h1>
          <small id="blogDate"></small>
        </div>
      </section>

      <section class="blog-view-content" id="blogContent"></section>
    </main>
    ${Footer()}
  `;

  fetch("assets/data/blogs.json")
    .then(r => r.json())
    .then(data => {
      const blog = data.find(b => b.id == id);
      if (!blog) return;

      document.getElementById("blogTitle").textContent = blog.title;
      document.getElementById("blogDate").textContent = blog.date;
      document.getElementById("blogContent").innerHTML = `
        <div class="blog-view-body">
          ${blog.content}
        </div>
      `;
    });
}
