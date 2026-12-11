// SIDE ORBITS: gentle scroll parallax
const sightBg = document.querySelector('.sight-bg-paths');
if (sightBg) {
  window.addEventListener('scroll', () => {
    sightBg.style.transform = `translateY(${window.scrollY * -0.04}px)`;
  }, { passive: true });
}

// 1. COLLAGE CAROUSEL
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

// 2. NEWS & EVENTS FEED (FROM news.json)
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

// 3. CUSTOM WEBSITE FORM -> GOOGLE FORMS BACKGROUND SUBMISSION
const joinForm = document.getElementById('sight-join-form');
const formStatus = document.getElementById('form-status');
const submitBtn = document.getElementById('join-submit-btn');

if (joinForm) {
  joinForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const googleFormUrl = joinForm.dataset.googleFormUrl;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
    formStatus.textContent = '';

    const formData = new FormData(joinForm);

    try {
      if (googleFormUrl && !googleFormUrl.includes('YOUR_GOOGLE_FORM')) {
        await fetch(googleFormUrl, {
          method: 'POST',
          mode: 'no-cors',
          body: formData
        });
      }
      joinForm.reset();
      formStatus.className = 'form-status success';
      formStatus.textContent = 'Application received! Welcome to IEEE SIGHT ASU—we will reach out on WhatsApp soon.';
    } catch (err) {
      formStatus.className = 'form-status error';
      formStatus.textContent = 'Connection issue while submitting. Please check your internet and try again.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Application';
    }
  });
}