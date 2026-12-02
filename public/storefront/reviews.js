const reviews = document.querySelector('[data-reviews]');

if (reviews) {
  const track = reviews.querySelector('.sim-reviews-track');
  const allCards = Array.from(track.children);
  let cards = allCards;
  const controls = reviews.querySelector('[data-review-controls]');
  const progress = reviews.querySelector('[data-review-progress]');
  const status = reviews.querySelector('[data-review-status]');
  const toggle = reviews.querySelector('[data-review-toggle]');
  const dialog = reviews.querySelector('[data-review-dialog]');
  const dialogAuthor = dialog.querySelector('h3');
  const dialogRating = dialog.querySelector('[data-review-dialog-rating]');
  const dialogQuote = dialog.querySelector('[data-review-dialog-quote]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedMotion.matches;
  let visible = false;
  let current = 0;
  let visibleCards = 1;


  function prepareExcerpts() {
    return allCards.map(card => {
      const quote = card.querySelector('blockquote p');
      const author = card.querySelector('strong').textContent;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sim-review-read';
      button.textContent = 'Read more';
      button.setAttribute('aria-label', `Read full review by ${author}`);
      button.hidden = true;
      button.addEventListener('click', () => {
        setPaused(true);
        dialogAuthor.textContent = author;
        dialogRating.textContent = card.querySelector('.sim-review-stars').getAttribute('aria-label');
        dialogQuote.textContent = quote.textContent;
        dialog.showModal();
      });
      card.append(button);
      return { quote, button };
    });
  }
  let excerpts = prepareExcerpts();

  function updateProgress() {
    controls.querySelector('.mobile-review-count').textContent = visibleCards === 1
      ? `Review ${current + 1} of ${cards.length}`
      : `Reviews ${current + 1}–${current + visibleCards} of ${cards.length}`;
    progress.style.width = `${100 * (current + visibleCards) / cards.length}%`;
  }

  function setPaused(value) {
    paused = value;
    toggle.textContent = paused ? 'Play' : 'Pause';
    toggle.setAttribute('aria-label', paused ? 'Play review slideshow' : 'Pause review slideshow');
  }

  function move(direction, manual = false) {
    const positions = cards.length - visibleCards + 1;
    current = (current + direction + positions) % positions;
    const left = cards[current].offsetLeft - cards[0].offsetLeft;
    track.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    updateProgress();
    if (manual) {
      setPaused(true);
      status.textContent = visibleCards === 1
        ? `Review ${current + 1} of ${cards.length}`
        : `Reviews ${current + 1} through ${current + visibleCards} of ${cards.length}`;
    }
  }

  track.addEventListener('scrollend', () => {
    const start = cards[0].offsetLeft;
    const nearest = cards.reduce((closest, card, index) => {
      const distance = Math.abs(card.offsetLeft - start - track.scrollLeft);
      return distance < closest.distance ? { index, distance } : closest;
    }, { index: current, distance: Infinity });
    current = Math.min(nearest.index, cards.length - visibleCards);
    updateProgress();
  });

  function updateLayout() {
    cards = allCards.filter(card => card.offsetWidth > 0);
    visibleCards = Math.min(cards.length, Number(getComputedStyle(track).getPropertyValue('--review-columns')) || 1);
    current = Math.min(current, cards.length - visibleCards);
    controls.querySelector('[data-review-prev]').disabled = cards.length <= visibleCards;
    controls.querySelector('[data-review-next]').disabled = cards.length <= visibleCards;
    for (const { quote, button } of excerpts) {
      button.hidden = quote.scrollHeight <= quote.clientHeight + 1;
    }
    updateProgress();
  }
  track.addEventListener('pointerdown', () => setPaused(true));
  track.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1, true);
  });

  reviews.querySelector('[data-review-prev]').addEventListener('click', () => move(-1, true));
  reviews.querySelector('[data-review-next]').addEventListener('click', () => move(1, true));
  toggle.addEventListener('click', () => setPaused(!paused));
  reducedMotion.addEventListener('change', event => setPaused(event.matches));
  setPaused(paused);
  controls.hidden = false;
  reviews.dataset.enhanced = '';
  updateLayout();
  new ResizeObserver(updateLayout).observe(track);
  document.fonts.ready.then(updateLayout);

  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: .25 });
  observer.observe(reviews);
  window.setInterval(() => {
    if (visibleCards > 1 && !paused && visible && !document.hidden && !track.matches(':hover, :focus-within')) move(1);
  }, 9000);
}
