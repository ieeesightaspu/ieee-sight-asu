const sightBg = document.querySelector('.sight-bg-paths');
if (sightBg) {
  window.addEventListener('scroll', () => {
    sightBg.style.transform = `translateY(${window.scrollY * -0.04}px)`;
  }, { passive: true });
}

document.querySelectorAll('.nav-toggle').forEach((toggle) => {
  const header = toggle.closest('.site-header');
  const nav = header?.querySelector('.nav-links');
  if (!header || !nav) return;

  function setMenuOpen(isOpen) {
    header.classList.toggle('menu-open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  }

  toggle.addEventListener('click', () => {
    setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  nav.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) {
      setMenuOpen(false);
    }
  });

  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      toggle.focus();
    }
  });
});

const scrollRevealElements = document.querySelectorAll([
  'main > section',
  'main .section-header',
  'main .section-header-row',
  'main .hero-content',
  'main .hero-left-slot',
  'main .pillar-card',
  'main .collage-carousel',
  'main .partner-box',
  'main .partner-info',
  'main .partner-cta-card',
  'main .filter-bar',
  'main .news-grid',
  'main .partnership-hero',
  'main .partnership-aside',
  'main .partnership-inquiry',
  'main .join-header',
  'main .form-card',
  'main .status-banner',
  'main .profile-view',
  'main .editor-view',
  'main .badges-grid',
  'main .auth-box',
  'main .dash-top',
  'main .stat-pill',
  'main .dash-card',
  '[data-scroll-reveal]'
].join(', '));

if (
  scrollRevealElements.length &&
  'IntersectionObserver' in window &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches
) {
  const scrollRevealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  document.body.classList.add('scroll-reveal-ready');
  scrollRevealElements.forEach((element) => {
    element.setAttribute('data-scroll-reveal', '');
    scrollRevealObserver.observe(element);
  });
}

const slides = document.querySelectorAll('.collage-slide');
const dotsContainer = document.getElementById('carousel-dots');
const prevBtn = document.getElementById('carousel-prev');
const nextBtn = document.getElementById('carousel-next');

if (slides.length && dotsContainer) {
  let currentSlide = 0;

  slides.forEach((_, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = `carousel-dot${idx === 0 ? ' active' : ''}`;
    dot.ariaLabel = `Go to slide ${idx + 1}`;
    dot.addEventListener('click', () => goToSlide(idx));
    dotsContainer.appendChild(dot);
  });

  const dots = dotsContainer.querySelectorAll('.carousel-dot');

  function goToSlide(index) {
  slides[currentSlide].querySelector('video')?.pause();
  slides[currentSlide].classList.remove('active');
  dots[currentSlide].classList.remove('active');
  currentSlide = (index + slides.length) % slides.length;
  slides[currentSlide].classList.add('active');
  dots[currentSlide].classList.add('active');
  slides[currentSlide].querySelector('video')?.play().catch(() => {});
}

  prevBtn?.addEventListener('click', () => goToSlide(currentSlide - 1));
  nextBtn?.addEventListener('click', () => goToSlide(currentSlide + 1));
}

const newsGrid = document.getElementById('news-grid');
const filterBtns = document.querySelectorAll('.filter-btn');

if (newsGrid) {
  let allNews = [];

  function renderNews(items) {
    newsGrid.innerHTML = items.map((item) => `
      <article class="news-card${item.layout === 'banner' ? ' news-card-banner' : ''}">
        ${item.image ? `
          <div class="news-img-wrap">
            <img src="${item.image}" alt="${item.title}" loading="lazy" />
            <span class="news-badge" style="background: ${item.accent || '#199AD6'};">${item.category}</span>
          </div>
        ` : ''}
        <div class="news-body">
          ${!item.image ? `<span class="news-badge news-badge-inline" style="background: ${item.accent || '#199AD6'};">${item.category}</span>` : ''}
          <div class="news-meta">${item.date} • ${item.location}</div>
          <h3>${item.title}</h3>
          ${item.subtitle ? `<p class="news-subtitle">${item.subtitle}</p>` : ''}
          ${item.speaker ? `
            <p class="news-speaker">
              Speaker: ${item.speaker}${item.speakerTitle ? ` (${item.speakerTitle})` : ''}
              ${item.speakerUrl ? ` — <a href="${item.speakerUrl}" target="_blank" rel="noopener noreferrer">LinkedIn</a>` : ''}
            </p>
          ` : ''}
          <p${item.layout === 'banner' ? ' class="news-description"' : ''}>${item.summary}</p>
          ${item.highlights?.length ? `
            <ul class="news-highlights">
              ${item.highlights.map((h) => `<li>${h}</li>`).join('')}
            </ul>
          ` : ''}
          ${item.registration ? `
            <details class="news-registration">
              <summary class="btn-primary">Register Now</summary>
              <form class="news-registration-form" novalidate>
                <div class="form-group">
                  <label for="workshopFullName">Full Name</label>
                  <input id="workshopFullName" name="entry.1742837733" type="text" autocomplete="name" required />
                </div>
                <div class="form-group">
                  <label for="workshopEmail">Email Address</label>
                  <input id="workshopEmail" name="entry.1052233405" type="email" autocomplete="email" required />
                </div>
                <div class="form-group">
                  <label for="workshopPhone">Phone Number</label>
                  <input id="workshopPhone" name="entry.617368768" type="tel" autocomplete="tel" required />
                </div>
                <div class="form-group">
                  <label for="workshopUniversity">University / Major</label>
                  <input id="workshopUniversity" name="entry.47162079" type="text" required />
                </div>
                <div class="form-group">
                  <label for="workshopIeeeId">IEEE ID (optional)</label>
                  <input id="workshopIeeeId" name="entry.502242801" type="text" />
                </div>
                <button type="submit" class="btn-primary">Submit Registration</button>
                <p class="msg-line" role="status" aria-live="polite"></p>
              </form>
            </details>
          ` : ''}
        </div>
      </article>
    `).join('');
  }

  fetch('./news.json')
    .then((res) => res.json())
    .then((data) => {
      allNews = data;
      renderNews(allNews);
    })
    .catch(() => {
      newsGrid.innerHTML = '<p style="color: var(--text-muted);">Unable to load updates right now.</p>';
    });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      renderNews(filter === 'all' ? allNews : allNews.filter((n) => n.category === filter));
    });
  });

  newsGrid.addEventListener('submit', async (event) => {
    const form = event.target.closest('.news-registration-form');
    if (!form) return;
    event.preventDefault();
    if (!form.reportValidity()) return;

    const submitButton = form.querySelector('button[type="submit"]');
    const message = form.querySelector('[role="status"]');
    const formData = new FormData(form);
    const formResponseUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSewe7-5CjY19abn-RhWVnx93gHh64-UXmsCMGSeF6L9nlt3Gg/formResponse';
    submitButton.disabled = true;
    message.className = 'msg-line';
    message.textContent = 'Sending your registration...';
    try {
      await fetch(formResponseUrl, { method: 'POST', mode: 'no-cors', body: formData });
      form.reset();
      message.className = 'msg-line ok';
      message.textContent = 'Thanks for registering! We look forward to seeing you there.';
    } catch {
      message.className = 'msg-line err';
      message.textContent = 'We could not send your registration. Please try again.';
    } finally {
      submitButton.disabled = false;
    }
  });
}

const teamGrid = document.getElementById('team-grid');

if (teamGrid) {
  fetch('./team.json')
    .then((res) => {
      if (!res.ok) throw new Error('Unable to load team data.');
      return res.json();
    })
    .then((members) => {
      teamGrid.innerHTML = members.map((member) => {
        const initials = member.name
          .trim()
          .split(/\s+/)
          .map((part) => part[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();
        const photo = member.photo
          ? `<img src="${member.photo}" alt="${member.name}" loading="lazy" />`
          : `<div class="team-initials" aria-hidden="true">${initials}</div>`;
        const linkedin = member.linkedin
          ? `<a class="team-link" href="${member.linkedin}" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><path d="M14.4 0H1.6C.7 0 0 .7 0 1.6v12.8c0 .9.7 1.6 1.6 1.6h12.8c.9 0 1.6-.7 1.6-1.6V1.6c0-.9-.7-1.6-1.6-1.6ZM4.8 13.6H2.4V6.4h2.4v7.2ZM3.6 5.4c-.8 0-1.4-.6-1.4-1.4s.6-1.4 1.4-1.4S5 3.2 5 4s-.6 1.4-1.4 1.4ZM13.6 13.6h-2.4V10c0-.9 0-2.1-1.3-2.1S8.4 8.9 8.4 10v3.6H6V6.4h2.3v1h.1c.3-.6 1.1-1.2 2.2-1.2 2.4 0 3 1.6 3 3.6v3.8Z"/></svg>LinkedIn</a>`
          : '';

        return `
          <article class="team-card">
            <div class="team-photo">${photo}</div>
            <div class="team-card-content">
              <h3>${member.name}</h3>
              <p>${member.role}</p>
              ${linkedin}
            </div>
          </article>
        `;
      }).join('');
    })
    .catch(() => {
      teamGrid.innerHTML = '<p class="team-load-error">Unable to load team information right now.</p>';
    });
}

const SIGHT_API_URL = 'https://script.google.com/macros/s/AKfycbwO3xMzW5NF21D8sxuYQn4IVILuORqPB1XtIgRKIIKAF2FoM21PKRYFEr8JPiRuM4HtJQ/exec';

function wireSightForm(formId, buildPayload) {
  const form = document.getElementById(formId);
  if (!form) return;
  const submitBtn = form.querySelector('button[type="submit"]');
  const formStatus = form.querySelector('.form-status');
  if (!submitBtn || !formStatus) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitBtn.disabled = true;
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Submitting...';
    formStatus.className = 'form-status';
    formStatus.textContent = '';

    try {
      const res = await fetch(SIGHT_API_URL, {
        method: 'POST',
        body: JSON.stringify(buildPayload(form))
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Submission failed');
      form.reset();
      formStatus.className = 'form-status success';
      formStatus.textContent = form.dataset.successMessage || 'Your response has been sent.';
    } catch (err) {
      formStatus.className = 'form-status error';
      formStatus.textContent = 'Connection issue while submitting. Please try again.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

wireSightForm('sight-join-form', () => ({
  action: 'join',
  fullName: document.getElementById('fullName')?.value.trim(),
  studentId: document.getElementById('studentId')?.value.trim(),
  phone: document.getElementById('phone')?.value.trim(),
  major: document.getElementById('major')?.value.trim(),
  year: document.getElementById('year')?.value.trim(),
  motivation: document.getElementById('motivation')?.value.trim()
}));

wireSightForm('sight-partnership-form', () => ({
  action: 'partnership',
  organization: document.getElementById('partner-organization')?.value.trim(),
  contact: document.getElementById('partner-contact')?.value.trim(),
  email: document.getElementById('partner-email')?.value.trim(),
  type: document.getElementById('partner-type')?.value.trim(),
  idea: document.getElementById('partner-idea')?.value.trim(),
  details: document.getElementById('partner-details')?.value.trim()
}));