(function () {
  'use strict';

  var currentAdmin = null;
  var cache = { leads: [], subs: [], blogs: [], services: [], careers: [], cases: [], settings: null };
  var modalSaveHandler = null;

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  function toast(msg, isErr) {
    var el = $('globalToast');
    if (!el) return;
    el.textContent = msg;
    el.style.background = isErr ? '#b91c1c' : '#0f172a';
    el.style.color = '#ffffff';
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.add('hidden'); }, 3500);
  }

  async function api(url, opts) {
    var res = await fetch(url, Object.assign({ credentials: 'same-origin' }, opts || {}));
    var text = await res.text();
    var data = {};
    try { data = JSON.parse(text); } catch { throw new Error('API unavailable'); }
    if (!res.ok) throw Object.assign(new Error(data.message || 'Request failed'), { status: res.status, data: data });
    return data;
  }

  function csvDownload(filename, rows) {
    if (!rows.length) return toast('No rows to export.', true);
    var keys = Object.keys(rows[0]);
    var csv = [keys.join(',')].concat(rows.map(function (r) {
      return keys.map(function (k) { return '"' + String(r[k] == null ? '' : r[k]).replace(/"/g, '""') + '"'; }).join(',');
    })).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = filename;
    a.click();
  }

  /* ===== MODAL ===== */
  function openModal(title, html, onSave) {
    $('editorTitle').textContent = title;
    $('editorBody').innerHTML = html;
    modalSaveHandler = onSave;
    $('editorModal').classList.remove('hidden');
  }
  function closeModal() {
    $('editorModal').classList.add('hidden');
    $('editorBody').innerHTML = '';
    modalSaveHandler = null;
  }
  $('editorClose').addEventListener('click', closeModal);
  $('editorCancel').addEventListener('click', closeModal);
  $('editorSave').addEventListener('click', function () {
    if (modalSaveHandler) modalSaveHandler();
  });

  function field(label, id, value, type, extra) {
    return '<div><label for="' + id + '" class="block text-xs font-semibold mb-1">' + esc(label) + '</label>' +
      '<input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(value || '') + '" class="input-rds !py-2 text-sm" ' + (extra || '') + ' /></div>';
  }
  function textarea(label, id, value, rows) {
    return '<div><label for="' + id + '" class="block text-xs font-semibold mb-1">' + esc(label) + '</label>' +
      '<textarea id="' + id + '" rows="' + (rows || 4) + '" class="input-rds !py-2 text-sm font-mono">' + esc(value || '') + '</textarea></div>';
  }
  function imgField(label, id, value) {
    return '<div><label for="' + id + '" class="block text-xs font-semibold mb-1">' + esc(label) + '</label>' +
      '<div class="flex gap-2"><input id="' + id + '" type="text" value="' + esc(value || '') + '" class="input-rds !py-2 text-sm flex-1" placeholder="/images/... or /api/media/..." />' +
      '<label class="btn-outline-rds !py-2 !px-3 text-xs cursor-pointer whitespace-nowrap">Upload<input type="file" accept="image/*" class="hidden" data-upload-target="' + id + '" /></label></div></div>';
  }

  // Delegate image upload directly inside modal
  $('editorBody').addEventListener('change', async function (e) {
    var input = e.target;
    if (!input.matches('[data-upload-target]') || !input.files || !input.files[0]) return;
    var targetId = input.getAttribute('data-upload-target');
    var fd = new FormData();
    fd.append('file', input.files[0]);
    try {
      toast('Uploading to R2...');
      var res = await api('/api/admin/media', { method: 'POST', body: fd });
      $(targetId).value = res.url;
      toast('Uploaded successfully!');
    } catch (err) {
      toast(err.message, true);
    }
  });

  /* ===== AUTH BOOTSTRAP ===== */
  async function initAuth() {
    try {
      var res = await api('/api/auth/me');
      currentAdmin = res.admin;
      showApp();
    } catch (err) {
      if (err.status === 401 && err.data && err.data.needsSetup) {
        $('authTitle').textContent = 'First-Time Admin Setup';
        $('authSubtitle').textContent = 'Create the owner account to lock down your dashboard.';
        $('setupForm').classList.remove('hidden');
      } else if (err.status === 401) {
        $('authTitle').textContent = 'Admin Sign In';
        $('authSubtitle').textContent = 'Enter your owner or editor credentials.';
        $('loginForm').classList.remove('hidden');
      } else {
        $('authTitle').textContent = 'Admin Login';
        $('authSubtitle').textContent = 'Backend API offline on static preview.';
        $('offlineHint').classList.remove('hidden');
      }
    }
  }

  $('togglePwBtn').addEventListener('click', function () {
    var pw = $('loginPassword');
    var show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    this.textContent = show ? 'Hide' : 'Show';
  });

  $('setupForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    $('setupError').textContent = '';
    try {
      var res = await api('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: $('setupName').value.trim(),
          email: $('setupEmail').value.trim(),
          password: $('setupPassword').value,
        }),
      });
      currentAdmin = res.admin;
      toast('Owner account created!');
      showApp();
    } catch (err) {
      $('setupError').textContent = err.message;
    }
  });

  $('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    $('loginError').textContent = '';
    $('loginBtn').disabled = true;
    try {
      var res = await api('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: $('loginEmail').value.trim(),
          password: $('loginPassword').value,
        }),
      });
      currentAdmin = res.admin;
      toast('Welcome back, ' + currentAdmin.name + '!');
      showApp();
    } catch (err) {
      $('loginError').textContent = err.message;
    } finally {
      $('loginBtn').disabled = false;
    }
  });

  $('logoutBtn').addEventListener('click', async function () {
    await api('/api/auth/logout', { method: 'POST' }).catch(function () {});
    location.reload();
  });

  $('deployBtn').addEventListener('click', async function () {
    try {
      var r = await api('/api/admin/deploy', { method: 'POST' });
      toast(r.message);
    } catch (err) {
      toast(err.message, true);
    }
  });

  function showApp() {
    $('authGate').classList.add('hidden');
    $('adminApp').classList.remove('hidden');
    $('adminWho').textContent = currentAdmin.name + ' (' + currentAdmin.email + ' · ' + currentAdmin.role + ')';
    loadTab('dashboard');
  }

  /* ===== NAVIGATION ===== */
  document.querySelectorAll('.admin-nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tab = btn.getAttribute('data-tab');
      document.querySelectorAll('.admin-nav-btn').forEach(function (b) {
        var on = b === btn;
        b.style.background = on ? 'var(--accent)' : 'transparent';
        b.style.color = on ? 'var(--accent-contrast)' : 'var(--text)';
      });
      document.querySelectorAll('.admin-tab-panel').forEach(function (p) { p.classList.add('hidden'); });
      $('tab-' + tab).classList.remove('hidden');
      loadTab(tab);
    });
  });

  function loadTab(tab) {
    if (tab === 'dashboard') loadDashboard();
    if (tab === 'settings') loadSettings();
    if (tab === 'blogs') loadBlogs();
    if (tab === 'services') loadServices();
    if (tab === 'careers') loadCareers();
    if (tab === 'cases') loadCases();
    if (tab === 'media') loadMedia();
    if (tab === 'leads') loadLeads();
    if (tab === 'applications') loadApps();
    if (tab === 'subscribers') loadSubs();
    if (tab === 'security') loadUsers();
  }

  /* ===== 1. DASHBOARD ===== */
  async function loadDashboard() {
    var d = await api('/api/admin/summary');
    var kpis = [
      ['Live / Total Blogs', (d.blogs.live || 0) + ' / ' + (d.blogs.total || 0), 'var(--accent)'],
      ['Active Services', d.services.active || 0, 'var(--text)'],
      ['Open Jobs', d.careers.active || 0, 'var(--text)'],
      ['Case Studies', d.caseStudies.total || 0, 'var(--text)'],
      ['Unread Leads', d.contacts.unread || 0, 'var(--accent)'],
      ['Total Leads', d.contacts.total || 0, 'var(--text)'],
      ['New Applications', d.applications.unread || 0, 'var(--accent)'],
      ['Subscribers', d.subscribers.total || 0, 'var(--text)'],
    ];
    $('kpiGrid').innerHTML = kpis.map(function (k) {
      return '<div class="card-rds p-4"><div class="text-2xl font-extrabold" style="color:' + k[2] + ';">' + esc(k[1]) + '</div>' +
        '<div class="text-xs font-semibold mt-1" style="color:var(--muted);">' + esc(k[0]) + '</div></div>';
    }).join('');
    $('auditList').innerHTML = (d.audit || []).length
      ? d.audit.map(function (a) {
          return '<div class="flex flex-wrap justify-between gap-2 py-2 border-b" style="border-color:var(--border-subtle);">' +
            '<span><strong>' + esc(a.admin_email) + '</strong> · <span class="badge-rds">' + esc(a.action) + '</span> ' + esc(a.target) + '</span>' +
            '<span class="text-xs" style="color:var(--muted);">' + esc(a.created_at) + '</span></div>';
        }).join('')
      : '<p style="color:var(--muted);">No activity logged yet.</p>';
  }

  /* ===== 2. SITE SETTINGS ===== */
  async function loadSettings() {
    var d = await api('/api/admin/settings');
    var s = d.settings || {};
    cache.settings = s;
    var addr = s.address || {};
    var soc = s.socials || {};
    $('settingsForm').innerHTML =
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">' +
        field('Company Name', 'stName', s.name) +
        field('Tagline', 'stTag', s.tagline) +
        field('Domain URL', 'stDomain', s.domain) +
        field('Email', 'stEmail', s.email, 'email') +
        field('Phone (Display)', 'stPhone', s.phone) +
        field('WhatsApp Digits', 'stWa', s.whatsapp) +
        field('Street / Area', 'stStreet', addr.street) +
        field('City', 'stCity', addr.city) +
        field('State', 'stState', addr.state) +
        field('Postal Code', 'stZip', addr.postalCode) +
        field('LinkedIn URL', 'stLi', soc.linkedin) +
        field('X / Twitter URL', 'stTw', soc.twitter) +
        field('Facebook URL', 'stFb', soc.facebook) +
        field('Instagram URL', 'stIg', soc.instagram) +
      '</div>' +
      textarea('Global Meta Description', 'stDesc', s.description, 2) +
      textarea('Hero Slides (JSON array)', 'stSlides', JSON.stringify(s.heroSlides || [], null, 2), 5) +
      textarea('Trust Stats (JSON array)', 'stStats', JSON.stringify(s.stats || [], null, 2), 4) +
      textarea('Testimonials (JSON array)', 'stTestimonials', JSON.stringify(s.testimonials || [], null, 2), 5);
  }
  $('saveSettingsBtn').addEventListener('click', async function () {
    try {
      var s = Object.assign({}, cache.settings || {}, {
        name: $('stName').value.trim(),
        tagline: $('stTag').value.trim(),
        domain: $('stDomain').value.trim(),
        email: $('stEmail').value.trim(),
        phone: $('stPhone').value.trim(),
        phoneHref: $('stPhone').value.replace(/[^+\d]/g, ''),
        whatsapp: $('stWa').value.trim(),
        description: $('stDesc').value.trim(),
        address: { street: $('stStreet').value.trim(), city: $('stCity').value.trim(), state: $('stState').value.trim(), country: 'India', countryCode: 'IN', postalCode: $('stZip').value.trim() },
        socials: { linkedin: $('stLi').value.trim(), twitter: $('stTw').value.trim(), facebook: $('stFb').value.trim(), instagram: $('stIg').value.trim() },
        heroSlides: JSON.parse($('stSlides').value || '[]'),
        stats: JSON.parse($('stStats').value || '[]'),
        testimonials: JSON.parse($('stTestimonials').value || '[]'),
      });
      await api('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) });
      toast('Site settings saved!');
    } catch (err) { toast('Invalid JSON or save error: ' + err.message, true); }
  });

  /* ===== 3. BLOGS (100+ FULL CRUD) ===== */
  async function loadBlogs() {
    var params = new URLSearchParams();
    var q = $('blogFilterQ').value.trim();
    var pillar = $('blogFilterPillar').value;
    var status = $('blogFilterStatus').value;
    if (q) params.set('q', q);
    if (pillar !== 'All') params.set('pillar', pillar);
    if (status) params.set('status', status);
    var d = await api('/api/admin/blogs?' + params.toString());
    cache.blogs = d.items || [];
    $('blogsList').innerHTML = cache.blogs.length
      ? '<table class="w-full text-left border-collapse"><thead><tr style="border-bottom:2px solid var(--border);"><th class="p-2">Title</th><th class="p-2">Pillar</th><th class="p-2">Date</th><th class="p-2">Status</th><th class="p-2 text-right">Actions</th></tr></thead><tbody>' +
        cache.blogs.map(function (b) {
          return '<tr style="border-bottom:1px solid var(--border-subtle);">' +
            '<td class="p-2 font-semibold">' + esc(b.title) + '<br/><span class="text-xs font-normal" style="color:var(--muted);">/' + esc(b.slug) + '/</span></td>' +
            '<td class="p-2 text-xs">' + esc(b.pillar) + '</td>' +
            '<td class="p-2 text-xs whitespace-nowrap">' + esc(b.publish_date) + '</td>' +
            '<td class="p-2"><span class="badge-rds">' + (b.draft ? 'Draft' : 'Live') + '</span></td>' +
            '<td class="p-2 text-right whitespace-nowrap space-x-1">' +
              '<button type="button" class="btn-outline-rds !py-1 !px-2.5 text-xs" data-edit-blog="' + esc(b.slug) + '">Edit</button>' +
              '<button type="button" class="btn-outline-rds !py-1 !px-2.5 text-xs" style="color:var(--danger);" data-del-blog="' + esc(b.slug) + '">Delete</button>' +
            '</td></tr>';
        }).join('') + '</tbody></table>'
      : '<p style="color:var(--muted);">No blogs match this filter.</p>';
  }
  ['blogFilterQ', 'blogFilterPillar', 'blogFilterStatus'].forEach(function (id) {
    $(id).addEventListener(id === 'blogFilterQ' ? 'input' : 'change', loadBlogs);
  });

  function openBlogEditor(b) {
    b = b || { pillar: 'Web Development & E-Commerce', publish_date: new Date().toISOString().split('T')[0], read_time: '6 min read', draft: 1, featured: 0, author: 'RDS Group Editorial Team', cta_service: 'web-development', tags_json: '[]', faqs_json: '[]' };
    openModal(b.slug ? 'Edit Blog: ' + b.title : 'Create New Blog Post',
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
        field('SEO Title *', 'ebTitle', b.title) +
        field('URL Slug', 'ebSlug', b.slug) +
        '<div><label class="block text-xs font-semibold mb-1">Pillar</label><select id="ebPillar" class="input-rds !py-2 text-sm">' +
          ['Web Development & E-Commerce', 'Mobile App Development', 'Custom Software & Automation', 'AI, Cloud & Security', 'UI/UX, SEO & Marketing']
            .map(function (p) { return '<option ' + (b.pillar === p ? 'selected' : '') + '>' + esc(p) + '</option>'; }).join('') +
        '</select></div>' +
        field('Publish Date', 'ebDate', b.publish_date, 'date') +
        field('Read Time', 'ebRead', b.read_time) +
        field('Target Service Slug', 'ebSvc', b.cta_service) +
        field('Author', 'ebAuthor', b.author) +
        '<div class="flex items-center gap-5 pt-5 text-sm font-semibold">' +
          '<label class="flex items-center gap-2"><input id="ebDraft" type="checkbox" ' + (b.draft ? 'checked' : '') + ' /> Draft / Scheduled</label>' +
          '<label class="flex items-center gap-2"><input id="ebFeat" type="checkbox" ' + (b.featured ? 'checked' : '') + ' /> Featured</label>' +
        '</div>' +
      '</div>' +
      textarea('Meta Description (145-160 chars)', 'ebDesc', b.description, 2) +
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
        imgField('Hero Banner (1600x900)', 'ebHero', b.hero_image) +
        imgField('Card Thumbnail (800x450)', 'ebThumb', b.thumbnail) +
        imgField('Mid-Article Banner', 'ebMid', b.banner_mid) +
        imgField('Bottom CTA Banner', 'ebCta', b.banner_cta) +
      '</div>' +
      textarea('Article Content (Markdown)', 'ebBody', b.body_md, 10) +
      textarea('FAQs (JSON array)', 'ebFaqs', b.faqs_json || '[]', 4),
      async function () {
        try {
          await api('/api/admin/blogs', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: $('ebTitle').value.trim(), slug: $('ebSlug').value.trim(), description: $('ebDesc').value.trim(),
              pillar: $('ebPillar').value, publish_date: $('ebDate').value, read_time: $('ebRead').value.trim(),
              cta_service: $('ebSvc').value.trim(), author: $('ebAuthor').value.trim(),
              draft: $('ebDraft').checked, featured: $('ebFeat').checked,
              hero_image: $('ebHero').value.trim(), thumbnail: $('ebThumb').value.trim(),
              banner_mid: $('ebMid').value.trim(), banner_cta: $('ebCta').value.trim(),
              body_md: $('ebBody').value, faqs_json: $('ebFaqs').value,
            }),
          });
          toast('Blog saved!'); closeModal(); loadBlogs();
        } catch (err) { toast(err.message, true); }
      }
    );
  }
  $('newBlogBtn').addEventListener('click', function () { openBlogEditor(null); });
  $('blogsList').addEventListener('click', async function (e) {
    var editBtn = e.target.closest('[data-edit-blog]');
    var delBtn = e.target.closest('[data-del-blog]');
    if (editBtn) {
      var res = await api('/api/admin/blogs/' + encodeURIComponent(editBtn.getAttribute('data-edit-blog')));
      openBlogEditor(res.item);
    } else if (delBtn && confirm('Delete this blog post permanently?')) {
      await api('/api/admin/blogs/' + encodeURIComponent(delBtn.getAttribute('data-del-blog')), { method: 'DELETE' });
      toast('Blog deleted.'); loadBlogs();
    }
  });

  /* ===== 4. SERVICES ===== */
  async function loadServices() {
    var d = await api('/api/admin/services');
    cache.services = d.items || [];
    $('servicesList').innerHTML = cache.services.map(function (s) {
      return '<div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border" style="background:var(--surface); border-color:var(--border-subtle);">' +
        '<div><strong>' + esc(s.icon) + ' ' + esc(s.title) + '</strong> <span class="badge-rds ml-2">' + (s.active ? 'Active' : 'Hidden') + '</span>' +
        '<div class="text-xs mt-1" style="color:var(--muted);">' + esc(s.category) + ' · /services/' + esc(s.slug) + '/</div></div>' +
        '<div class="space-x-2"><button type="button" class="btn-outline-rds !py-1 !px-3 text-xs" data-edit-svc="' + esc(s.slug) + '">Edit</button>' +
        '<button type="button" class="btn-outline-rds !py-1 !px-3 text-xs" style="color:var(--danger);" data-del-svc="' + esc(s.slug) + '">Delete</button></div></div>';
    }).join('');
  }
  function openSvcEditor(s) {
    s = s || { category: 'Tech Services', active: 1, sort_order: 12, icon: '⚙️', lottie: '/animations/dev.json', highlights_json: '[]', deliverables_json: '[]', process_json: '[]', faqs_json: '[]' };
    openModal(s.slug ? 'Edit Service: ' + s.title : 'Create Service',
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
        field('Title *', 'esTitle', s.title) + field('Slug', 'esSlug', s.slug) +
        field('SEO Title', 'esSeo', s.seo_title) + field('Icon', 'esIcon', s.icon) +
        field('Category', 'esCat', s.category) + field('Order #', 'esOrder', s.sort_order, 'number') +
        field('Hero Heading', 'esHeroH', s.hero_heading) + field('Lottie Path', 'esLottie', s.lottie) +
      '</div>' +
      '<label class="flex items-center gap-2 text-sm font-semibold"><input id="esActive" type="checkbox" ' + (s.active ? 'checked' : '') + ' /> Active (visible on site)</label>' +
      textarea('Meta Description', 'esDesc', s.description, 2) +
      textarea('Hero Subheading', 'esSub', s.hero_subheading, 2) +
      textarea('Overview (Markdown)', 'esBody', s.body_md, 4) +
      textarea('Highlights JSON', 'esHigh', s.highlights_json, 3) +
      textarea('Deliverables JSON', 'esDeliv', s.deliverables_json, 3) +
      textarea('FAQs JSON', 'esFaqs', s.faqs_json, 3),
      async function () {
        try {
          await api('/api/admin/services', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: $('esTitle').value.trim(), slug: $('esSlug').value.trim(), seo_title: $('esSeo').value.trim(),
              icon: $('esIcon').value.trim(), category: $('esCat').value.trim(), sort_order: Number($('esOrder').value || 1),
              hero_heading: $('esHeroH').value.trim(), lottie: $('esLottie').value.trim(), active: $('esActive').checked,
              description: $('esDesc').value.trim(), hero_subheading: $('esSub').value.trim(), body_md: $('esBody').value,
              highlights_json: $('esHigh').value, deliverables_json: $('esDeliv').value, faqs_json: $('esFaqs').value,
              process_json: s.process_json || '[]', related_pillar: s.related_pillar || '', badge: s.badge || '', hero_highlight: s.hero_highlight || '',
            }),
          });
          toast('Service saved!'); closeModal(); loadServices();
        } catch (err) { toast(err.message, true); }
      }
    );
  }
  $('newServiceBtn').addEventListener('click', function () { openSvcEditor(null); });
  $('servicesList').addEventListener('click', async function (e) {
    var eb = e.target.closest('[data-edit-svc]');
    var db = e.target.closest('[data-del-svc]');
    if (eb) openSvcEditor(cache.services.find(function (x) { return x.slug === eb.getAttribute('data-edit-svc'); }));
    if (db && confirm('Delete this service?')) {
      await api('/api/admin/services/' + encodeURIComponent(db.getAttribute('data-del-svc')), { method: 'DELETE' });
      toast('Service deleted.'); loadServices();
    }
  });

  /* ===== 5. CAREERS ===== */
  async function loadCareers() {
    var d = await api('/api/admin/careers');
    cache.careers = d.items || [];
    $('careersList').innerHTML = cache.careers.map(function (c) {
      return '<div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border" style="background:var(--surface); border-color:var(--border-subtle);">' +
        '<div><strong>' + esc(c.role) + '</strong> <span class="badge-rds ml-2">' + (c.active ? 'Open' : 'Closed') + '</span>' +
        '<div class="text-xs mt-1" style="color:var(--muted);">' + esc(c.location) + ' · ' + esc(c.type) + ' · ' + esc(c.experience) + '</div></div>' +
        '<div class="space-x-2"><button type="button" class="btn-outline-rds !py-1 !px-3 text-xs" data-edit-job="' + esc(c.slug) + '">Edit</button>' +
        '<button type="button" class="btn-outline-rds !py-1 !px-3 text-xs" style="color:var(--danger);" data-del-job="' + esc(c.slug) + '">Delete</button></div></div>';
    }).join('');
  }
  function openCareerEditor(c) {
    c = c || { type: 'Full-Time', location: 'Lucknow / Remote', department: 'Engineering', active: 1, posted_date: new Date().toISOString().split('T')[0], requirements_json: '[]' };
    var reqs = '';
    try { reqs = JSON.parse(c.requirements_json || '[]').join('\n'); } catch {}
    openModal(c.slug ? 'Edit Role: ' + c.role : 'Add Job Opening',
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
        field('Role Title *', 'ecRole', c.role) + field('Slug', 'ecSlug', c.slug) +
        field('Location', 'ecLoc', c.location) + field('Type', 'ecType', c.type) +
        field('Experience', 'ecExp', c.experience) + field('Department', 'ecDept', c.department) +
      '</div>' +
      '<label class="flex items-center gap-2 text-sm font-semibold"><input id="ecActive" type="checkbox" ' + (c.active ? 'checked' : '') + ' /> Active Opening</label>' +
      textarea('Short Summary', 'ecSum', c.summary, 2) +
      textarea('Requirements (one per line)', 'ecReq', reqs, 5) +
      textarea('Full Description (Markdown)', 'ecBody', c.body_md, 5),
      async function () {
        try {
          await api('/api/admin/careers', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role: $('ecRole').value.trim(), slug: $('ecSlug').value.trim(), location: $('ecLoc').value.trim(),
              type: $('ecType').value.trim(), experience: $('ecExp').value.trim(), department: $('ecDept').value.trim(),
              active: $('ecActive').checked, summary: $('ecSum').value.trim(),
              requirements: $('ecReq').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean),
              body_md: $('ecBody').value, posted_date: c.posted_date,
            }),
          });
          toast('Job saved!'); closeModal(); loadCareers();
        } catch (err) { toast(err.message, true); }
      }
    );
  }
  $('newCareerBtn').addEventListener('click', function () { openCareerEditor(null); });
  $('careersList').addEventListener('click', async function (e) {
    var eb = e.target.closest('[data-edit-job]');
    var db = e.target.closest('[data-del-job]');
    if (eb) openCareerEditor(cache.careers.find(function (x) { return x.slug === eb.getAttribute('data-edit-job'); }));
    if (db && confirm('Delete this job opening?')) {
      await api('/api/admin/careers/' + encodeURIComponent(db.getAttribute('data-del-job')), { method: 'DELETE' });
      toast('Job deleted.'); loadCareers();
    }
  });

  /* ===== 6. CASE STUDIES ===== */
  async function loadCases() {
    var d = await api('/api/admin/case-studies');
    cache.cases = d.items || [];
    $('casesList').innerHTML = cache.cases.map(function (cs) {
      return '<div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border" style="background:var(--surface); border-color:var(--border-subtle);">' +
        '<div><strong>' + esc(cs.client) + '</strong> — ' + esc(cs.title) +
        '<div class="text-xs mt-1" style="color:var(--muted);">' + esc(cs.industry) + ' · ' + esc(cs.service) + '</div></div>' +
        '<div class="space-x-2"><button type="button" class="btn-outline-rds !py-1 !px-3 text-xs" data-edit-cs="' + esc(cs.slug) + '">Edit</button>' +
        '<button type="button" class="btn-outline-rds !py-1 !px-3 text-xs" style="color:var(--danger);" data-del-cs="' + esc(cs.slug) + '">Delete</button></div></div>';
    }).join('');
  }
  function openCaseEditor(cs) {
    cs = cs || { sort_order: cache.cases.length + 1, lottie: '/animations/dev.json', metrics_json: '[]', stack_json: '[]' };
    openModal(cs.slug ? 'Edit Case Study' : 'New Case Study',
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
        field('Client *', 'ecsClient', cs.client) + field('Project Title *', 'ecsTitle', cs.title) +
        field('Slug', 'ecsSlug', cs.slug) + field('Industry', 'ecsInd', cs.industry) +
        field('Service Delivered', 'ecsSvc', cs.service) + field('Order #', 'ecsOrd', cs.sort_order, 'number') +
      '</div>' +
      textarea('Summary', 'ecsSum', cs.summary, 2) +
      textarea('Metrics JSON array', 'ecsMetrics', cs.metrics_json, 3) +
      textarea('Tech Stack JSON array', 'ecsStack', cs.stack_json, 2) +
      textarea('Full Story (Markdown)', 'ecsBody', cs.body_md, 5),
      async function () {
        try {
          await api('/api/admin/case-studies', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              client: $('ecsClient').value.trim(), title: $('ecsTitle').value.trim(), slug: $('ecsSlug').value.trim(),
              industry: $('ecsInd').value.trim(), service: $('ecsSvc').value.trim(), sort_order: Number($('ecsOrd').value || 1),
              summary: $('ecsSum').value.trim(), metrics_json: $('ecsMetrics').value, stack_json: $('ecsStack').value,
              body_md: $('ecsBody').value, lottie: cs.lottie || '/animations/dev.json',
            }),
          });
          toast('Case study saved!'); closeModal(); loadCases();
        } catch (err) { toast(err.message, true); }
      }
    );
  }
  $('newCaseBtn').addEventListener('click', function () { openCaseEditor(null); });
  $('casesList').addEventListener('click', async function (e) {
    var eb = e.target.closest('[data-edit-cs]');
    var db = e.target.closest('[data-del-cs]');
    if (eb) openCaseEditor(cache.cases.find(function (x) { return x.slug === eb.getAttribute('data-edit-cs'); }));
    if (db && confirm('Delete this case study?')) {
      await api('/api/admin/case-studies/' + encodeURIComponent(db.getAttribute('data-del-cs')), { method: 'DELETE' });
      toast('Deleted.'); loadCases();
    }
  });

  /* ===== 7. MEDIA LIBRARY ===== */
  async function loadMedia() {
    var d = await api('/api/admin/media');
    var items = d.items || [];
    $('mediaGrid').innerHTML = items.length
      ? items.map(function (m) {
          var url = '/api/media/' + encodeURIComponent(m.key);
          return '<div class="rounded-xl border overflow-hidden flex flex-col" style="background:var(--surface); border-color:var(--border-subtle);">' +
            '<img src="' + esc(url) + '" alt="' + esc(m.filename) + '" class="w-full h-28 object-cover bg-white" loading="lazy" />' +
            '<div class="p-2.5 text-xs space-y-2"><div class="truncate font-semibold">' + esc(m.filename) + '</div>' +
            '<div class="flex gap-1.5"><button type="button" class="btn-outline-rds !py-1 !px-2 text-[11px] flex-1" data-copy="' + esc(url) + '">Copy URL</button>' +
            '<button type="button" class="btn-outline-rds !py-1 !px-2 text-[11px]" style="color:var(--danger);" data-del-media="' + esc(m.key) + '">✕</button></div></div></div>';
        }).join('')
      : '<p class="col-span-full text-sm" style="color:var(--muted);">No custom images uploaded yet. Upload banners or thumbnails above (stored privately in Cloudflare R2).</p>';
  }
  $('mediaUploadInput').addEventListener('change', async function () {
    if (!this.files || !this.files[0]) return;
    var fd = new FormData(); fd.append('file', this.files[0]);
    try {
      await api('/api/admin/media', { method: 'POST', body: fd });
      toast('Image uploaded to R2!'); this.value = ''; loadMedia();
    } catch (err) { toast(err.message, true); }
  });
  $('mediaGrid').addEventListener('click', async function (e) {
    var cp = e.target.closest('[data-copy]');
    var dl = e.target.closest('[data-del-media]');
    if (cp) { navigator.clipboard.writeText(cp.getAttribute('data-copy')); toast('Image URL copied!'); }
    if (dl && confirm('Delete image from R2?')) {
      await api('/api/admin/media?key=' + encodeURIComponent(dl.getAttribute('data-del-media')), { method: 'DELETE' });
      toast('Image deleted.'); loadMedia();
    }
  });

  /* ===== 8. CONTACT LEADS CRM ===== */
  async function loadLeads() {
    var d = await api('/api/admin/contacts');
    cache.leads = d.items || [];
    $('leadsList').innerHTML = cache.leads.length
      ? '<table class="w-full text-left border-collapse"><thead><tr style="border-bottom:2px solid var(--border);"><th class="p-2">Lead</th><th class="p-2">Service</th><th class="p-2">Message</th><th class="p-2">Status</th><th class="p-2">Action</th></tr></thead><tbody>' +
        cache.leads.map(function (c) {
          return '<tr style="border-bottom:1px solid var(--border-subtle);">' +
            '<td class="p-2"><strong>' + esc(c.name) + '</strong><br/><span class="text-xs" style="color:var(--muted);">' + esc(c.email) + ' · ' + esc(c.phone) + '</span></td>' +
            '<td class="p-2 text-xs">' + esc(c.service || 'General') + '</td>' +
            '<td class="p-2 text-xs max-w-xs">' + esc(c.message) + '</td>' +
            '<td class="p-2"><select data-lead-status="' + c.id + '" class="input-rds !py-1 !px-2 text-xs">' +
              ['new', 'contacted', 'qualified', 'won', 'closed'].map(function (st) {
                return '<option value="' + st + '" ' + (c.status === st ? 'selected' : '') + '>' + st + '</option>';
              }).join('') + '</select></td>' +
            '<td class="p-2"><button type="button" class="btn-outline-rds !py-1 !px-2 text-xs" style="color:var(--danger);" data-del-lead="' + c.id + '">Delete</button></td></tr>';
        }).join('') + '</tbody></table>'
      : '<p style="color:var(--muted);">No contact leads yet.</p>';
  }
  $('exportLeadsBtn').addEventListener('click', function () { csvDownload('rds-leads.csv', cache.leads); });
  $('leadsList').addEventListener('change', async function (e) {
    if (!e.target.matches('[data-lead-status]')) return;
    await api('/api/admin/contacts/status', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: Number(e.target.getAttribute('data-lead-status')), status: e.target.value }),
    });
    toast('Lead status updated!');
  });
  $('leadsList').addEventListener('click', async function (e) {
    var b = e.target.closest('[data-del-lead]');
    if (b && confirm('Delete this lead?')) {
      await api('/api/admin/contacts/' + b.getAttribute('data-del-lead'), { method: 'DELETE' });
      toast('Lead deleted.'); loadLeads();
    }
  });

  /* ===== 9. JOB APPLICATIONS ===== */
  async function loadApps() {
    var d = await api('/api/admin/applications');
    var rows = d.items || [];
    $('appsList').innerHTML = rows.length
      ? '<table class="w-full text-left border-collapse"><thead><tr style="border-bottom:2px solid var(--border);"><th class="p-2">Applicant</th><th class="p-2">Role</th><th class="p-2">Resume</th><th class="p-2">Status</th></tr></thead><tbody>' +
        rows.map(function (a) {
          return '<tr style="border-bottom:1px solid var(--border-subtle);">' +
            '<td class="p-2"><strong>' + esc(a.name) + '</strong><br/><span class="text-xs" style="color:var(--muted);">' + esc(a.email) + ' · ' + esc(a.phone) + '</span></td>' +
            '<td class="p-2 text-xs">' + esc(a.job_role) + '</td>' +
            '<td class="p-2"><a href="/api/admin/resume?key=' + encodeURIComponent(a.resume_key) + '" class="font-semibold text-xs">Download PDF</a></td>' +
            '<td class="p-2"><select data-app-status="' + a.id + '" class="input-rds !py-1 !px-2 text-xs">' +
              ['new', 'reviewing', 'shortlisted', 'interview', 'rejected', 'hired'].map(function (st) {
                return '<option value="' + st + '" ' + (a.status === st ? 'selected' : '') + '>' + st + '</option>';
              }).join('') + '</select></td></tr>';
        }).join('') + '</tbody></table>'
      : '<p style="color:var(--muted);">No job applications yet.</p>';
  }
  $('appsList').addEventListener('change', async function (e) {
    if (!e.target.matches('[data-app-status]')) return;
    await api('/api/admin/applications/status', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: Number(e.target.getAttribute('data-app-status')), status: e.target.value }),
    });
    toast('Application status updated!');
  });

  /* ===== 10. SUBSCRIBERS ===== */
  async function loadSubs() {
    var d = await api('/api/admin/subscribers');
    cache.subs = d.items || [];
    $('subsList').innerHTML = cache.subs.length
      ? '<table class="w-full text-left border-collapse"><thead><tr style="border-bottom:2px solid var(--border);"><th class="p-2">Email</th><th class="p-2">Source</th><th class="p-2">Joined</th><th class="p-2"></th></tr></thead><tbody>' +
        cache.subs.map(function (s) {
          return '<tr style="border-bottom:1px solid var(--border-subtle);"><td class="p-2 font-medium">' + esc(s.email) + '</td><td class="p-2 text-xs">' + esc(s.source_page) + '</td><td class="p-2 text-xs">' + esc(s.created_at) + '</td>' +
            '<td class="p-2 text-right"><button type="button" class="btn-outline-rds !py-1 !px-2 text-xs" style="color:var(--danger);" data-del-sub="' + s.id + '">Remove</button></td></tr>';
        }).join('') + '</tbody></table>'
      : '<p style="color:var(--muted);">No newsletter subscribers yet.</p>';
  }
  $('exportSubsBtn').addEventListener('click', function () { csvDownload('rds-subscribers.csv', cache.subs); });
  $('subsList').addEventListener('click', async function (e) {
    var b = e.target.closest('[data-del-sub]');
    if (b && confirm('Remove subscriber?')) {
      await api('/api/admin/subscribers/' + b.getAttribute('data-del-sub'), { method: 'DELETE' });
      toast('Subscriber removed.'); loadSubs();
    }
  });

  /* ===== 11. SECURITY & USERS ===== */
  async function loadUsers() {
    var d = await api('/api/admin/users');
    $('usersList').innerHTML = '<table class="w-full text-left border-collapse"><thead><tr style="border-bottom:2px solid var(--border);"><th class="p-2">Name</th><th class="p-2">Email</th><th class="p-2">Role</th><th class="p-2">Last Login</th><th class="p-2"></th></tr></thead><tbody>' +
      (d.items || []).map(function (u) {
        return '<tr style="border-bottom:1px solid var(--border-subtle);"><td class="p-2 font-semibold">' + esc(u.name) + '</td><td class="p-2">' + esc(u.email) + '</td>' +
          '<td class="p-2"><span class="badge-rds">' + esc(u.role) + '</span></td><td class="p-2 text-xs">' + esc(u.last_login_at || 'Never') + '</td>' +
          '<td class="p-2 text-right">' + (u.id === currentAdmin.id ? '<span class="text-xs" style="color:var(--muted);">(You)</span>' : '<button type="button" class="btn-outline-rds !py-1 !px-2 text-xs" style="color:var(--danger);" data-del-user="' + u.id + '">Remove</button>') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  $('passwordForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      var res = await api('/api/admin/password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: this.currentPassword.value, newPassword: this.newPassword.value }),
      });
      toast(res.message); this.reset();
    } catch (err) { toast(err.message, true); }
  });
  $('newUserForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      await api('/api/admin/users', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: this.name.value.trim(), email: this.email.value.trim(), password: this.password.value, role: this.role.value }),
      });
      toast('Admin user added!'); this.reset(); loadUsers();
    } catch (err) { toast(err.message, true); }
  });
  $('usersList').addEventListener('click', async function (e) {
    var b = e.target.closest('[data-del-user]');
    if (b && confirm('Remove this admin user?')) {
      try {
        await api('/api/admin/users/' + b.getAttribute('data-del-user'), { method: 'DELETE' });
        toast('User removed.'); loadUsers();
      } catch (err) { toast(err.message, true); }
    }
  });

  initAuth();
})();
