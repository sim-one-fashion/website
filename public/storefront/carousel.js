const gallery = document.querySelector('.sim-store-hero-images');
const photos = gallery ? [...gallery.querySelectorAll('img')] : [];

if (photos.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let current = 0;
  setInterval(() => {
    if (document.hidden || gallery.matches(':hover')) return;
    photos[current].hidden = true;
    current = (current + 1) % photos.length;
    photos[current].hidden = false;
  }, 5500);
}
