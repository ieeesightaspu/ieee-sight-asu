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
    slides[currentSlide].classList.remove('active');
    dots[currentSlide].classList.remove('active');
    currentSlide = (index + slides.length) % slides.length;
    slides[currentSlide].classList.add('active');
    dots[currentSlide].classList.add('active');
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
      <article class="news-card">
        <div class="news-img-wrap">
          <img src="${item.image}" alt="${item.title}" loading="lazy" />
          <span class="news-badge" style="background: ${item.accent || '#199AD6'};">${item.category}</span>
        </div>
        <div class="news-body">
          <div class="news-meta">${item.date} • ${item.location}</div>
          <h3>${item.title}</h3>
          <p>${item.summary}</p>
          ${item.highlights?.length ? `
            <ul class="news-highlights">
              ${item.highlights.map((h) => `<li>${h}</li>`).join('')}
            </ul>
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
}

document.querySelectorAll('form[data-google-form-url]').forEach((form) => {
  const submitBtn = form.querySelector('button[type="submit"]');
  const formStatus = form.querySelector('.form-status');
  if (!submitBtn || !formStatus) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const googleFormUrl = form.dataset.googleFormUrl;
    if (!googleFormUrl || googleFormUrl.includes('YOUR_')) {
      formStatus.className = 'form-status error';
      formStatus.textContent = 'This form is not connected yet. Add its Google Forms response URL and field entry IDs before submitting.';
      return;
    }

    submitBtn.disabled = true;
    const originalButtonText = submitBtn.textContent;
    submitBtn.textContent = 'Submitting...';
    formStatus.textContent = '';

    const formData = new FormData(form);

    try {
      await fetch(googleFormUrl, {
        method: 'POST',
        mode: 'no-cors',
        body: formData
      });
      form.reset();
      formStatus.className = 'form-status success';
      formStatus.textContent = form.dataset.successMessage || 'Your response has been sent.';
    } catch (err) {
      formStatus.className = 'form-status error';
      formStatus.textContent = 'Connection issue while submitting. Please check your internet and try again.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalButtonText;
    }
  });
});