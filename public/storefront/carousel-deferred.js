const gallery = document.querySelector('.sim-store-hero-images');
const photos = gallery ? [...gallery.querySelectorAll('img')] : [];

if (photos.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let current = 0;
  let switching = false;

  setInterval(async () => {
    if (switching || document.hidden || gallery.matches(':hover')) return;

    const next = (current + 1) % photos.length;
    const photo = photos[next];
    switching = true;
    try {
      if (!photo.getAttribute('src')) photo.src = photo.dataset.heroSrc;
      await photo.decode();
      if (document.hidden || gallery.matches(':hover')) return;
      photos[current].hidden = true;
      photo.hidden = false;
      current = next;
    } catch {
      // Keep the current image visible while the next image is unavailable.
    } finally {
      switching = false;
    }
  }, 5500);
}
