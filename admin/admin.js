const BLOG_API = "../assets/api/blog.php";
const CAREER_API = "../assets/api/career.php";

let editingBlogId = null;
let editingCareerId = null;

document.addEventListener("DOMContentLoaded", () => {
  loadBlogs();
  loadCareers();
  loadDashboard();
});

/* ================= BLOG FORM ================= */

function submitBlog() {
  const title = bt.value.trim();
  const content = bc.value.trim();

  if (!title || !content) {
    alert("All blog fields required");
    return;
  }

  const payload = {
    action: editingBlogId ? "update" : "add",
    id: editingBlogId,
    title,
    content
  };

  fetch(BLOG_API, {
    method:"POST",
    headers:{ "Content-Type":"application/json"},
    body: JSON.stringify(payload)
  }).then(() => {
    resetBlogForm();
    loadBlogs();
    loadDashboard();
  });
}

function editBlog(b) {
  showView("blogs");
  showBlogForm(true);

  editingBlogId = b.id;
  bt.value = b.title;
  bc.value = b.content;

  blogFormCard.scrollIntoView({behavior:"smooth"});
}

function resetBlogForm() {
  editingBlogId = null;
  bt.value = "";
  bc.value = "";
  blogFormBody.classList.add("hidden");
}

/* ================= BLOG LIST ================= */

async function loadBlogs() {
  const r = await fetch("../assets/data/blogs.json");
  const data = await r.json();

  blogList.innerHTML = data.map(b => {
    const active = b.active !== false;
    return `
    <div class="row">
      <div>
        <b>${escapeHtml(b.title)}</b>
        <small>${active ? "" : "(inactive)"}</small>
      </div>
      <button class="btn-warn" onclick="toggleBlog(${b.id})">
        ${active ? "Deactivate" : "Activate"}
      </button>
      <button onclick='editBlog(${JSON.stringify(b)})'>Edit</button>
      <button class="btn-danger" onclick="deleteBlog(${b.id})">Delete</button>
    </div>`;
  }).join("");
}

function deleteBlog(id) {
  if (!confirm("Delete blog?")) return;
  fetch(BLOG_API,{
    method:"POST",
    headers:{ "Content-Type":"application/json"},
    body: JSON.stringify({ action:"delete", id })
  }).then(loadBlogs);
}

function toggleBlog(id) {
  fetch(BLOG_API,{
    method:"POST",
    headers:{ "Content-Type":"application/json"},
    body: JSON.stringify({ action:"toggle", id })
  }).then(loadBlogs);
}

/* ================= CAREER FORM ================= */

function submitCareer() {
  const role = cr.value.trim();
  const location = cl.value.trim();
  const type = ct.value.trim();
  const experience = ce.value.trim();
  const description = cd.value.trim();
  const requirements = cReq.value.trim();

  if (!role || !location || !type || !experience || !description || !requirements) {
    alert("All career fields required");
    return;
  }

  const payload = {
    action: editingCareerId ? "update" : "add",
    id: editingCareerId,
    role,
    location,
    type,
    experience,
    description,
    requirements: requirements.split("\n").filter(Boolean)
  };

  fetch(CAREER_API,{
    method:"POST",
    headers:{ "Content-Type":"application/json"},
    body: JSON.stringify(payload)
  }).then(() => {
    resetCareerForm();
    loadCareers();
    loadDashboard();
  });
}

function editCareer(c) {
  showView("careers");
  showCareerForm(true);

  editingCareerId = c.id;

  cr.value = c.role;
  cl.value = c.location;
  ct.value = c.type;
  ce.value = c.experience || "";
  cd.value = c.description || "";
  cReq.value = (c.requirements || []).join("\n");

  careerFormCard.scrollIntoView({behavior:"smooth"});
}

function resetCareerForm() {
  editingCareerId = null;
  cr.value = cl.value = ct.value = ce.value = cd.value = cReq.value = "";
  careerFormBody.classList.add("hidden");
}

/* ================= CAREER LIST ================= */

async function loadCareers() {
  const r = await fetch("../assets/data/careers.json");
  const data = await r.json();

  careerList.innerHTML = data.map(c => {
    const active = c.active !== false;
    return `
    <div class="row">
      <div>
        <b>${escapeHtml(c.role)}</b> — ${escapeHtml(c.location)}
        <small>${active ? "" : "(inactive)"}</small>
      </div>
      <button class="btn-warn" onclick="toggleCareer(${c.id})">
        ${active ? "Deactivate" : "Activate"}
      </button>
      <button onclick='editCareer(${JSON.stringify(c)})'>Edit</button>
      <button class="btn-danger" onclick="deleteCareer(${c.id})">Delete</button>
    </div>`;
  }).join("");
}

function deleteCareer(id) {
  if (!confirm("Delete career?")) return;
  fetch(CAREER_API,{
    method:"POST",
    headers:{ "Content-Type":"application/json"},
    body: JSON.stringify({ action:"delete", id })
  }).then(loadCareers);
}

function toggleCareer(id) {
  fetch(CAREER_API,{
    method:"POST",
    headers:{ "Content-Type":"application/json"},
    body: JSON.stringify({ action:"toggle", id })
  }).then(loadCareers);
}

/* ================= UTIL ================= */

function logout(){
  location.href="login.html";
}

function escapeHtml(s=""){
  return s.replace(/[&<>"']/g,m=>(
    {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m]
  ));
}

blogFormCard.innerHTML = `
<h2 id="blogFormTitle">Add Blog</h2>

<div id="blogFormBody" class="form-body hidden">
  <input id="bt" placeholder="Title">
  <textarea id="bc" placeholder="Content"></textarea>

  <button class="btn-primary" onclick="submitBlog()">Save Blog</button>
  <button class="btn-ghost" onclick="resetBlogForm()">Cancel</button>
</div>
`;

careerFormCard.innerHTML = `
<h2 id="careerFormTitle">Add Career</h2>

<div id="careerFormBody" class="form-body hidden">

  <input id="cr" placeholder="Role">
  <input id="cl" placeholder="Location">
  <input id="ct" placeholder="Type">
  <input id="ce" placeholder="Experience">

  <textarea id="cd" placeholder="Description"></textarea>
  <textarea id="cReq" placeholder="Requirements (one per line)"></textarea>

  <button class="btn-primary" onclick="submitCareer()">Save Career</button>
  <button class="btn-ghost" onclick="resetCareerForm()">Cancel</button>

</div>
`;


function showBlogForm(edit=false){
  blogFormBody.classList.remove("hidden");
  blogFormTitle.textContent = edit ? "Edit Blog" : "Add Blog";
}

function showCareerForm(edit=false){
  careerFormBody.classList.remove("hidden");
  careerFormTitle.textContent = edit ? "Edit Career" : "Add Career";
}

function showView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.add("hidden"));
  document.getElementById("view-" + name).classList.remove("hidden");

  if (name === "dashboard") loadDashboard();
}

async function loadDashboard() {
  const blogs = await (await fetch("../assets/data/blogs.json")).json();
  const careers = await (await fetch("../assets/data/careers.json")).json();

  blogCount.textContent = blogs.length;
  blogActive.textContent = blogs.filter(b => b.active !== false).length;

  careerCount.textContent = careers.length;
  careerActive.textContent = careers.filter(c => c.active !== false).length;

  latestBlogs.innerHTML = blogs.slice(-3).reverse()
    .map(b => `<div>${escapeHtml(b.title)}</div>`).join("");

  latestCareers.innerHTML = careers.slice(-3).reverse()
    .map(c => `<div>${escapeHtml(c.role)}</div>`).join("");
}

function scrollToBlogForm(){
  showView("blogs");
  showBlogForm(false);
  blogFormCard.scrollIntoView({behavior:"smooth"});
}

function scrollToCareerForm(){
  showView("careers");
  showCareerForm(false);
  careerFormCard.scrollIntoView({behavior:"smooth"});
}