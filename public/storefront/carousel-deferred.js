const gallery = document.querySelector('.sim-store-hero-images');
const photos = gallery ? [...gallery.querySelectorAll('img')] : [];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
if (photos.length > 1) {
  let current = 0;
  let switching = false;

  setInterval(async () => {
    if (reducedMotion.matches || switching || document.hidden || gallery.matches(':hover')) return;

    const next = (current + 1) % photos.length;
    const photo = photos[next];
    switching = true;
    try {
      if (!photo.getAttribute('src')) photo.src = photo.dataset.heroSrc;
      await photo.decode();
      if (reducedMotion.matches || document.hidden || gallery.matches(':hover')) return;
      photo.hidden = false;
      photo.style.zIndex = '1';
      photo.classList.add('is-entering');
      if (photo.animate) {
        await photo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 550, easing: 'ease-in-out' }).finished;
      }
      photos[current].hidden = true;
      photo.classList.remove('is-entering');
      photo.style.removeProperty('z-index');
      current = next;
    } catch {
      // Keep the current image visible while the next image is unavailable.
    } finally {
      switching = false;
    }
  }, 5500);
}

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!reducedMotion.matches) entry.target.animate?.(
        [{ transform: 'translateY(10px)', opacity: .8 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 360, easing: 'ease-out' }
      );
    }
  });
  document.querySelectorAll('.sim-category-title, .sim-product-heading, .sim-reviews-title, #home-blog-title').forEach(title => observer.observe(title));
}
