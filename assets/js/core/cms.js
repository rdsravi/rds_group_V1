(()=>{'use strict';
const safeURL=v=>{const x=String(v??'').trim();return /^(https?:\/\/|\/|\.\.\/|#|mailto:|tel:)/i.test(x)&&!/^\s*javascript:/i.test(x)?x:'#';};const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function applyRdsCMS(){
 try{
  const response=await fetch('/api/cms.php',{headers:{Accept:'application/json'}});if(!response.ok)return;
  const result=await response.json();if(!result.ok)return;
  const data=result.data||{},settings=data.settings||{};window.RDS_CMS=data;
  if(settings.siteName){document.querySelectorAll('.logo-text,.footer-logo span').forEach(el=>el.textContent=settings.siteName);document.title=settings.metaTitle||document.title.replace(/RDS Group/g,settings.siteName);}
  if(settings.metaTitle)document.title=settings.metaTitle;
  if(settings.metaDescription){let meta=document.querySelector('meta[name=description]');if(!meta){meta=document.createElement('meta');meta.name='description';document.head.append(meta);}meta.content=settings.metaDescription;}
  if(settings.ogImage){let og=document.querySelector('meta[property=og:image]');if(!og){og=document.createElement('meta');og.setAttribute('property','og:image');document.head.append(og);}og.content=settings.ogImage;}
  if(settings.logo)document.querySelectorAll('.logo-img,.footer-logo img,.brand-link img').forEach(el=>{el.src=settings.logo;el.alt=settings.siteName||'RDS Group';});
  [['primaryColor','--rds-cyan'],['accentColor','--rds-orange'],['navyColor','--rds-navy']].forEach(([key,token])=>{if(settings[key])document.documentElement.style.setProperty(token,settings[key]);});
  if(settings.themeDefault==='dark'&&!localStorage.getItem('theme'))document.documentElement.dataset.theme='dark';
  applyPageFields(data.pages||[]);applyContactSettings(settings);renderDynamicServices(data.services||[]);renderDynamicClients(data.clients||[]);renderNavigation(data.navigation||[]);renderPortfolio(data.portfolio||[]);renderTestimonials(data.testimonials||[]);
  document.documentElement.dataset.cmsReady='true';
 }catch(error){console.warn('CMS unavailable; using built-in page content.',error);}
}
function applyPageFields(rows){
 const path=location.pathname.replace(/\\/g,'/');
 const pageName=path==='/'?'home':path.split('/').pop().replace(/\.html$/,'')||'home';
 rows.filter(item=>item.active!==false&&item.key&&(!item.page||item.page==='*'||item.page===pageName||item.page===path)).forEach(item=>{
  let element=null;try{element=document.querySelector(item.key);}catch(_error){}
  if(element){if(item.attribute && ['title','aria-label','alt','href'].includes(item.attribute)){element.setAttribute(item.attribute,item.value||'');}else if(item.html===true){const template=document.createElement('template');template.innerHTML=item.value||'';template.content.querySelectorAll('script,iframe,object,embed,form,style').forEach(node=>node.remove());template.content.querySelectorAll('*').forEach(node=>[...node.attributes].forEach(attr=>{if(/^on/i.test(attr.name)||(/^(href|src)$/i.test(attr.name)&&/^\s*javascript:/i.test(attr.value)))node.removeAttribute(attr.name);}));element.replaceChildren(template.content.cloneNode(true));}else element.textContent=item.value||'';}
 });
}
function applyContactSettings(settings){
 const fields={'.contact-info-card:nth-child(1) p':settings.email,'.contact-info-card:nth-child(2) p':settings.phone,'.contact-info-card:nth-child(3) p':settings.address};
 Object.entries(fields).forEach(([selector,value])=>{if(value){const element=document.querySelector(selector);if(element)element.textContent=value;}});
 document.querySelectorAll('.site-footer a[href^="mailto:"]').forEach(link=>{if(settings.email){link.href='mailto:'+settings.email;link.textContent=settings.email;}});
}
function renderDynamicServices(rows){
 if(!rows.length)return;
 const home=document.querySelector('.home-services-grid');
 if(home)home.innerHTML=rows.map(item=>`<article class="home-service-card-pro"><div class="home-service-lottie" aria-hidden="true">${item.image?`<img loading="lazy" src="${safe(safeURL(item.image))}" alt="">`:''}</div><h3>${safe(item.title)}</h3><p class="home-service-desc">${safe(item.description)}</p><a class="home-service-link" href="${safe(safeURL(item.url||'/services.html'))}">Learn more →</a></article>`).join('');
 const container=document.querySelector('.services-section .container');
 if(container){const groups=new Map();rows.forEach(item=>{const key=item.category||'Our Services';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);});container.innerHTML=[...groups.entries()].map(([category,items])=>`<section class="cms-service-category"><h2>${safe(category)}</h2><div class="services-grid cms-services-grid">${items.map(item=>`<article class="service-card"><h3>${safe(item.title)}</h3><p>${safe(item.description)}</p><a href="${safe(safeURL(item.url||'/services.html'))}">Explore service →</a></article>`).join('')}</div></section>`).join('');}
}
function renderDynamicClients(rows){const track=document.querySelector('.home-clients-track');if(!track||!rows.length)return;const logos=rows.filter(x=>x.image).map(item=>`<div class="home-client-logo"><img loading="lazy" src="${safe(safeURL(item.image))}" alt="${safe(item.name||'Client logo')}"></div>`).join('');track.innerHTML=logos+logos;}
function renderNavigation(rows){if(!rows.length)return;const items=rows.filter(x=>x.active!==false).sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));const desktop=document.querySelector('.desktop-nav'),mobile=document.querySelector('#mobileNav');const html=items.map(x=>`<a href="${safe(safeURL(x.url||'#'))}">${safe(x.label||'Menu')}</a>`).join('');if(desktop)desktop.innerHTML=html;if(mobile)mobile.innerHTML=html+`<div class=\"header-actions\"><button class=\"theme-toggle\" onclick=\"toggleTheme()\">🌙</button><a href=\"/admin/login.php\" class=\"admin-link\">Admin</a></div>`;}
function renderPortfolio(rows){if(!rows.length)return;const app=document.querySelector('#app');if(!app||document.querySelector('.cms-portfolio-section'))return;const section=document.createElement('section');section.className='home-section cms-portfolio-section';section.innerHTML=`<div class="home-container"><div class="home-services-head"><h2>Selected Work</h2><p>Some of the solutions and projects delivered by RDS Group.</p></div><div class="home-services-grid">${rows.map(x=>`<article class="home-service-card-pro">${x.image?`<img loading="lazy" src="${safe(safeURL(x.image))}" alt="${safe(x.title)}" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px">`:''}<h3>${safe(x.title)}</h3><p>${safe(x.description)}</p>${x.url?`<a class="home-service-link" href="${safe(safeURL(x.url))}" target="_blank" rel="noopener">View project →</a>`:''}</article>`).join('')}</div></div>`;const blogs=app.querySelector('.home-blogs-preview');if(blogs)blogs.before(section);else app.append(section);}
function renderTestimonials(rows){if(!rows.length)return;const app=document.querySelector('#app');if(!app||document.querySelector('.cms-testimonials-section'))return;const section=document.createElement('section');section.className='home-section cms-testimonials-section';section.innerHTML=`<div class="home-container"><div class="home-services-head"><h2>What Our Clients Say</h2></div><div class="home-services-grid">${rows.map(x=>`<article class="home-service-card-pro"><p class="home-service-desc">“${safe(x.quote)}”</p><h3>${safe(x.name)}</h3><p>${safe([x.designation,x.company].filter(Boolean).join(' · '))}</p></article>`).join('')}</div></div>`;const clients=app.querySelector('.home-clients-pro');if(clients)clients.before(section);else app.append(section);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyRdsCMS,{once:true});else applyRdsCMS();
})();
