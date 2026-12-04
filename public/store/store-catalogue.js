import { languages, translations } from './translations.js?v=contact47';

const currencies = ['NGN', 'USD', 'EUR', 'JPY', 'CNY', 'GBP', 'ZAR'];
const storageKey = 'sim-one-store-v1';
const ratesKey = 'sim-one-rates-v2';
const countryKey = 'sim-one-country-v1';
const euroCountries = new Set('AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES'.split(' '));
const spanishCountries = new Set('AR BO CL CO CR CU DO EC SV GQ GT HN MX NI PA PY PE PR ES UY VE'.split(' '));
const frenchCountries = new Set('FR BJ BF BI CM CF TD CG CD CI DJ GA GN LU MC NE SN TG'.split(' '));
const germanCountries = new Set(['DE', 'AT', 'LI']);
const chineseCountries = new Set(['CN', 'HK', 'MO', 'TW']);
const russianCountries = new Set(['RU', 'BY']);
const phrases = new WeakMap();

function readState() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { return {}; }
}
function safeCart(items) {
  return Array.isArray(items) ? items.filter(item =>
    item && /^[a-z0-9-]{1,100}$/.test(item.slug) && typeof item.name === 'string'
    && Number.isSafeInteger(item.price) && item.price > 0 && Number.isInteger(item.quantity)
    && item.quantity > 0 && item.quantity <= 20).slice(0, 20) : [];
}

let saved = readState();
let items = safeCart(saved.items).filter(item => !item.sample);
let locale = Object.hasOwn(languages, saved.locale) ? saved.locale : 'en';
let currency = currencies.includes(saved.currency) ? saved.currency : 'NGN';
function supportedRates(table) {
  return currencies.every(code => Number.isFinite(table?.[code]) && table[code] > 0);
}
function savedRates() {
  try {
    const data = JSON.parse(sessionStorage.getItem(ratesKey));
    if (data && Date.now() - data.savedAt < 3600000 && supportedRates(data.rates)) return data.rates;
  } catch { /* The page fetches a fresh rate table below. */ }
  return { NGN: 1 };
}
function cacheRates(table) {
  if (!supportedRates(table)) return;
  rates = table;
  try { sessionStorage.setItem(ratesKey, JSON.stringify({ rates, savedAt: Date.now() })); }
  catch { /* Keep the rates available on this page. */ }
}
let rates = savedRates();
let waitingForRates = true;
let review;
let message = '';
let loadingCheckout = false;
let revision = 0;
const tools = document.querySelector('[data-store-tools]');
let orderWhatsapp = tools?.dataset.storeWhatsapp ?? '2348034150577';
if (tools) initialize();

const mobileMenu = document.querySelector('.sim-mobile-menu');
if (mobileMenu) {
  document.addEventListener('pointerdown', event => {
    if (mobileMenu.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || !mobileMenu.open) return;
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  });
}

function translate(text) {
  const localized = translations[locale]?.[text];
  if (localized) return localized;
  const suffix = text.match(/^(.*?)( [↗→])$/);
  return suffix && translations[locale]?.[suffix[1]] ? translations[locale][suffix[1]] + suffix[2] : text;
}
function formatPrice(kobo, code = currency) {
  const effective = rates[code] ? code : 'NGN';
  const localeTag = locale === 'en' ? 'en-NG' : locale;
  return new Intl.NumberFormat(localeTag, { style: 'currency', currency: effective })
    .format(kobo / 100 * rates[effective]);
}
function make(tag, text = '', className = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, handler) {
  const control = make('button', text);
  control.type = 'button';
  control.addEventListener('click', handler);
  return control;
}
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify({ ...saved, items })); }
  catch { /* The current page still works with storage disabled. */ }
}
function selector(options, onChange) {
  const label = make('label', '', 'store-picker');
  const caption = make('span', '', 'store-picker-code');
  caption.setAttribute('aria-hidden', 'true');
  const select = make('select');
  for (const [value, name] of options) {
    const option = make('option', name);
    option.value = value;
    select.append(option);
  }
  select.addEventListener('change', () => onChange(select.value));
  label.append(caption, select);
  return { label, caption, select };
}

function toolbarIcon(paths) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('fill', 'none');
  icon.setAttribute('stroke', 'currentColor');
  icon.setAttribute('stroke-width', '1.65');
  icon.setAttribute('stroke-linejoin', 'round');
  icon.setAttribute('stroke-linecap', 'round');
  for (const shape of paths) {
    const path = document.createElementNS(icon.namespaceURI, 'path');
    path.setAttribute('d', shape);
    icon.append(path);
  }
  return icon;
}

function localizePage() {
  document.documentElement.lang = locale;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || parent.closest('[data-store-tools],.store-cart,.store-feedback,script,style,[data-store-price]')) return NodeFilter.FILTER_REJECT;
      return node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const original = phrases.get(node) ?? node.textContent;
    phrases.set(node, original);
    const text = original.trim();
    const localized = translate(text);
    if (text !== localized || node.textContent !== original) node.textContent = original.replace(text, localized);
  }
  for (const control of document.querySelectorAll('input[placeholder]')) {
    control.dataset.originalPlaceholder ??= control.placeholder;
    control.placeholder = translate(control.dataset.originalPlaceholder);
  }
  for (const control of document.querySelectorAll('input[aria-label], select[aria-label]')) {
    control.dataset.originalLabel ??= control.getAttribute('aria-label');
    control.setAttribute('aria-label', translate(control.dataset.originalLabel));
  }
}

function detectedLocale(country) {
  if (germanCountries.has(country)) return 'de';
  if (chineseCountries.has(country)) return 'zh';
  if (spanishCountries.has(country)) return 'es';
  if (frenchCountries.has(country)) return 'fr';
  if (russianCountries.has(country)) return 'ru';
  return browserLocale();
}
function browserLocale() {
  return (navigator.languages || [navigator.language]).map(tag => tag?.split('-')[0])
    .find(code => Object.hasOwn(languages, code)) || 'en';
}
function detectedCurrency(country) {
  if (euroCountries.has(country)) return 'EUR';
  if (chineseCountries.has(country)) return country === 'CN' ? 'CNY' : 'USD';
  return ({ US: 'USD', GB: 'GBP', JP: 'JPY', ZA: 'ZAR', NG: 'NGN' })[country] || 'NGN';
}

function initialize() {
  const initialLocale = browserLocale();
  if (!Object.hasOwn(languages, saved.locale)) locale = initialLocale;
  const language = selector(Object.entries(languages), value => {
    locale = value;
    saved.locale = value;
    persist();
    render();
  });
  const money = selector(currencies.map(code => [code, code]), value => {
    currency = value;
    saved.currency = value;
    persist();
    render();
  });
  language.label.classList.add('store-language');
  language.label.prepend(toolbarIcon([
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
    'M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z',
  ]));
  const dialog = make('section', '', 'store-cart');
  dialog.id = 'store-cart';
  dialog.hidden = true;
  dialog.setAttribute('aria-labelledby', 'store-cart-heading');
  const feedback = make('div', '', 'store-feedback');
  feedback.setAttribute('role', 'status');
  let feedbackTimer;
  const openCart = button('', () => {
    if (!dialog.hidden) {
      hideCart();
      return;
    }
    dialog.hidden = false;
    document.body.classList.add('store-cart-visible');
    openCart.setAttribute('aria-expanded', 'true');
    floatingCart.setAttribute('aria-expanded', 'true');
    renderCart();
    dialog.querySelector('[data-cart-control="close"]').focus();
  });
  openCart.className = 'store-cart-toggle';
  openCart.setAttribute('aria-controls', dialog.id);
  openCart.setAttribute('aria-expanded', 'false');
  const cartCount = make('span', '', 'store-cart-count');
  const floatingCart = button('', () => openCart.click());
  floatingCart.className = 'store-floating-cart';
  floatingCart.hidden = true;
  floatingCart.setAttribute('aria-controls', dialog.id);
  floatingCart.setAttribute('aria-expanded', 'false');
  const floatingLabel = make('span', '', 'store-floating-label');
  const floatingCount = make('strong', '', 'store-floating-count');
  floatingCart.append(floatingLabel, floatingCount);
  cartCount.setAttribute('aria-hidden', 'true');
  openCart.append(toolbarIcon([
    'M5 7h14l1 13H4L5 7Z',
    'M9 9V6a3 3 0 0 1 6 0v3',
  ]), cartCount);
  tools.classList.add('store-tools');
  const rateStatus = make('span', '', 'store-rate-status');
  rateStatus.setAttribute('role', 'status');
  rateStatus.hidden = true;
  tools.append(language.label, money.label, openCart, rateStatus);
  document.body.append(dialog, floatingCart, feedback);

  function hideCart() {
    dialog.hidden = true;
    document.body.classList.remove('store-cart-visible');
    openCart.setAttribute('aria-expanded', 'false');
    floatingCart.setAttribute('aria-expanded', 'false');
  }
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    hideCart();
    openCart.focus();
  });

  function updateQuantity(slug, quantity) {
    revision++;
    items = items.map(item => item.slug === slug ? { ...item, quantity } : item).filter(item => item.quantity > 0);
    review = undefined;
    message = '';
    persist();
    render();
  }

  function showCartFeedback(text) {
    feedback.textContent = text;
    clearTimeout(feedbackTimer);
    feedback.classList.add('store-feedback-visible');
    feedbackTimer = setTimeout(() => feedback.classList.remove('store-feedback-visible'), 3500);
  }

  function enableBuy(buy) {
    const control = buy.querySelector('button') || make('button', 'Add to cart');
    control.type = 'button';
    if (!control.parentElement) buy.append(control);
    control.addEventListener('click', () => {
      const { slug, name, price } = buy.dataset;
      if (!slug || !name || !Number.isSafeInteger(Number(price)) || Number(price) <= 0) return;
      const existing = items.find(item => item.slug === slug);
      if (existing?.quantity >= 20 || (!existing && items.length >= 20)) {
        showCartFeedback(translate('Cart limit reached'));
        return;
      }
      if (existing) updateQuantity(slug, Math.min(existing.quantity + 1, 20));
      else if (items.length < 20) {
        revision++;
        items.push({ slug, name, price: Number(price), quantity: 1 });
        persist();
        render();
      }
      const count = items.reduce((sum, item) => sum + item.quantity, 0);
      showCartFeedback(translate('Added to cart') + ' · ' + translate(name) + ' · ' + translate('Cart') + ' (' + count + ')');
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        floatingCount.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 300 });
      }
    });
  }
  document.querySelectorAll('[data-store-buy]').forEach(enableBuy);

  async function loadHomepageProducts() {
    const cards = [...document.querySelectorAll('[data-store-product]')];
    if (!cards.length) return;
    try {
      const response = await fetch('/api/store/products', { signal: AbortSignal.timeout(10000) });
      if (!response.ok) return;
      const { products } = await response.json();
      for (const card of cards) {
        const product = products.find(item => item.slug === card.dataset.storeProduct);
        const article = card.closest('article');
        if (!product) {
          article.hidden = true;
          continue;
        }
        const photo = article.querySelector('img');
        if (photo) {
          photo.hidden = !product.image;
          photo.alt = product.name;
          if (product.image && photo.getAttribute('src') !== product.image) photo.src = product.image;
        }
        const title = article.querySelector('h3');
        if (title && title.textContent !== product.name) title.textContent = product.name;
        if (!Number.isSafeInteger(product.price) || product.price <= 0) {
          card.append(make('span', 'Price on enquiry'));
          continue;
        }
        const amount = make('span');
        amount.dataset.storePrice = String(product.price);
        card.append(amount);
        Object.assign(card.dataset, { slug: product.slug, name: product.name, price: product.price });
        enableBuy(card);
      }
      render();
    } catch {
      // Product links remain available while the homepage catalogue is unreachable.
    }
  }

  async function loadSiteContent() {
    const heading = document.querySelector('[data-home-heading]');
    if (!heading) return;
    try {
      const response = await fetch('/api/store/content', { signal: AbortSignal.timeout(6500) });
      if (!response.ok) return;
      const { home, testimonial, settings } = await response.json();
      if (settings) orderWhatsapp = settings.whatsapp;
      if (home?.title) heading.textContent = home.title;
      if (home?.description) document.querySelector('[data-home-description]').textContent = home.description;
      const quote = document.querySelector('[data-home-testimonial]');
      if (testimonial?.title && testimonial?.description) {
        quote.querySelector('blockquote p').textContent = testimonial.description;
        quote.querySelector('cite').textContent = testimonial.title;
        quote.hidden = false;
      }
      if (settings) {
        if (settings.announcement) {
          document.querySelectorAll('.sim-shipping-label, .sim-shipping-track span').forEach(node => {
            node.textContent = settings.announcement;
          });
        }
        const address = document.querySelector('[data-footer-address]');
        address.hidden = !settings.address;
        address.lastElementChild.textContent = settings.address || '';

        const phones = String(settings.phone || '').split(/[,\n]+/).map(phone => phone.trim()).filter(Boolean);
        const phoneRow = document.querySelector('[data-footer-phone]');
        phoneRow.hidden = !phones.length;
        phoneRow.lastElementChild.replaceChildren(...phones.map(phone => {
          const link = make('a', phone);
          link.href = 'tel:' + phone.replace(/[^+0-9]/g, '');
          return link;
        }));

        const email = document.querySelector('[data-footer-email]');
        email.hidden = !settings.email || !/^[^\s@?,]+@[^\s@?,]+\.[^\s@?,]+$/.test(settings.email);
        if (!email.hidden) {
          email.lastElementChild.href = 'mailto:' + settings.email;
          email.lastElementChild.textContent = settings.email;
        }

        const whatsapp = document.querySelector('[data-footer-whatsapp]');
        whatsapp.hidden = !settings.whatsapp;
        if (!whatsapp.hidden) whatsapp.lastElementChild.href = 'https://wa.me/' + settings.whatsapp;
        const socials = new Map(settings.socials.map(profile => [profile.name, profile.href]));
        document.querySelectorAll('.sim-footer .sim-social-links a').forEach(link => {
          const href = socials.get(link.getAttribute('aria-label'));
          if (href) link.href = href;
          link.closest('li').hidden = !href;
        });
      }
      render();
    } catch {
      // Keep the storefront defaults available if the content service is unreachable.
    }
  }

  async function loadHomepageArticles() {
    const listing = document.querySelector('[data-home-articles]');
    if (!listing) return;
    try {
      const response = await fetch('/api/store/articles', { signal: AbortSignal.timeout(7500) });
      if (!response.ok) return;
      const { articles } = await response.json();
      for (const article of articles) {
        const card = make('article');
        const link = make('a');
        link.href = article.href;
        const image = make('img');
        image.src = article.cover || '/studio/workshop.webp';
        image.alt = '';
        image.loading = 'lazy';
        image.width = 320;
        image.height = 180;
        image.addEventListener('error', () => { image.src = '/studio/workshop.webp'; }, { once: true });
        link.append(image);
        const copy = make('div', '', 'sim-home-blog-card-copy');
        const published = new Date(article.publishedAt);
        if (article.publishedAt && Number.isFinite(published.getTime())) {
          const date = make('time', new Intl.DateTimeFormat(document.documentElement.lang, {
            dateStyle: 'medium', timeZone: 'UTC',
          }).format(published));
          date.dateTime = published.toISOString();
          copy.append(date);
        }
        copy.append(make('h3', article.title));
        if (article.excerpt) copy.append(make('p', article.excerpt));
        link.append(copy);
        card.append(link);
        listing.append(card);
      }
      if (articles.length) listing.hidden = false;
    } catch {
      // The link to the full blog remains available.
    }
  }

  async function checkout() {
    if (!items.length || loadingCheckout) return;
    loadingCheckout = true;
    const checkedRevision = revision;
    message = '';
    renderCart();
    try {
      const response = await fetch('/api/store/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: items.map(({ slug, quantity }) => ({ slug, quantity })) }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error('Checkout unavailable');
      const data = await response.json();
      if (checkedRevision !== revision) return;
      review = safeCart(data.items);
      if (!review.length) throw new Error('Empty checkout response');
      items = review;
      persist();
    } catch {
      review = undefined;
      message = 'Please try again in a moment.';
    } finally {
      loadingCheckout = false;
      render();
    }
  }

  function renderCart() {
    const focused = document.activeElement?.dataset?.cartControl;
    const title = make('h2', translate(review ? 'Review your order' : 'Cart'));
    title.id = 'store-cart-heading';
    const close = button('×', () => { hideCart(); openCart.focus(); });
    close.setAttribute('aria-label', translate('Close'));
    close.dataset.cartControl = 'close';
    const top = make('div', '', 'store-cart-top');
    top.append(title, close);
    const list = make('div', '', 'store-cart-items');
    const summary = make('div', '', 'store-cart-summary');
    const keepShopping = button(translate('Continue shopping'), () => { hideCart(); openCart.focus(); });
    keepShopping.className = 'store-continue';
    keepShopping.dataset.cartControl = 'continue';
    const scrollPosition = dialog.querySelector('.store-cart-items')?.scrollTop || 0;
    dialog.replaceChildren(top, list, summary);
    if (!items.length) {
      list.append(make('p', translate('Your cart is empty.')));
      const shop = make('a', translate('Continue shopping'), 'store-send');
      shop.href = '/shop';
      summary.append(shop);
      if (focused) close.focus();
      return;
    }

    let total = 0;
    for (const item of items) {
      const line = make('div', '', 'store-cart-line');
      const detail = make('div');
      const linePrice = item.quantity * item.price;
      total += linePrice;
      detail.append(make('strong', translate(item.name)), make('small', formatPrice(linePrice)));
      const stepper = make('div', '', 'store-cart-stepper');
      if (review) stepper.textContent = '× ' + item.quantity;
      else {
        const decrement = button('−', () => updateQuantity(item.slug, item.quantity - 1));
        const increment = button('+', () => updateQuantity(item.slug, item.quantity + 1));
        decrement.setAttribute('aria-label', translate(item.quantity === 1 ? 'Remove' : 'Quantity') + ' − ' + translate(item.name));
        increment.setAttribute('aria-label', translate('Quantity') + ' + ' + translate(item.name));
        decrement.dataset.cartControl = item.slug + '-';
        increment.dataset.cartControl = item.slug + '+';
        increment.disabled = loadingCheckout || item.quantity >= 20;
        decrement.disabled = loadingCheckout;
        stepper.append(decrement, make('span', String(item.quantity)), increment);
      }
      line.append(detail, stepper);
      list.append(line);
    }
    list.scrollTop = scrollPosition;
    const subtotal = make('div', '', 'store-cart-total');
    subtotal.append(make('span', translate('Subtotal')), make('span', formatPrice(total)));
    summary.append(subtotal);
    if (review) summary.append(make('p', translate('The studio will confirm prices before payment.')));
    if (currency !== 'NGN' && rates[currency]) summary.append(make('p', translate('Estimated conversion') + ' · ' + formatPrice(total, 'NGN')));
    if (currency !== 'NGN' && !rates[currency] && !waitingForRates) summary.append(make('p', translate('Exchange rates unavailable. Showing NGN.')));
    if (message) {
      const alert = make('p', translate(message));
      alert.setAttribute('role', 'alert');
      summary.append(alert);
    }
    summary.append(keepShopping);
    if (review) {
      summary.append(make('p', translate('The studio confirms availability, delivery and payment in WhatsApp.')));
      const send = make('a', translate('Send order request on WhatsApp'), 'store-send');
      const lines = items.map(item => item.quantity + ' × ' + item.name);
      const baseTotal = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(total / 100);
      const note = ['Hello SIM One Fashion, I would like to order:', ...lines, 'Items subtotal: ' + baseTotal, 'Please confirm availability, delivery and payment.'].join('\n');
      send.href = orderWhatsapp ? 'https://wa.me/' + orderWhatsapp + '?text=' + encodeURIComponent(note) : '/contact';
      send.target = '_blank';
      send.rel = 'noopener noreferrer';
      const back = button(translate('Back to cart'), () => { review = undefined; renderCart(); });
      const actions = make('div', '', 'store-cart-actions');
      actions.append(send, back);
      summary.append(actions);
      if (focused) send.focus();
    } else {
      const proceed = button(translate(loadingCheckout ? 'Checking your order…' : 'Checkout'), checkout);
      proceed.disabled = loadingCheckout;
      proceed.dataset.cartControl = 'checkout';
      summary.append(proceed);
      if (focused && !dialog.hidden) {
        const next = [...dialog.querySelectorAll('[data-cart-control]')].find(control => control.dataset.cartControl === focused && !control.disabled);
        (next || close).focus();
      }
    }
  }

  function render() {
    localizePage();
    language.caption.textContent = locale.toUpperCase();
    language.select.setAttribute('aria-label', translate('Language'));
    language.select.value = locale;
    money.caption.textContent = currency;
    money.select.setAttribute('aria-label', translate('Currency'));
    money.select.value = currency;
    money.select.title = currency !== 'NGN' && !rates[currency] && !waitingForRates ? translate('Exchange rates unavailable. Showing NGN.') : '';
    rateStatus.hidden = currency === 'NGN' || Boolean(rates[currency]) || waitingForRates;
    rateStatus.textContent = rateStatus.hidden ? '' : translate('Exchange rates unavailable. Showing NGN.');
    const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
    openCart.setAttribute('aria-label', translate('Cart') + ' (' + quantity + ')');
    cartCount.textContent = quantity > 99 ? '99+' : String(quantity);
    cartCount.hidden = quantity === 0;
    floatingCart.hidden = quantity === 0;
    floatingLabel.textContent = translate('Cart');
    floatingCount.textContent = String(quantity);
    floatingCart.setAttribute('aria-label', translate('Cart') + ' (' + quantity + ')');
    for (const price of document.querySelectorAll('[data-store-price]')) {
      const kobo = Number(price.dataset.storePrice);
      price.textContent = formatPrice(kobo);
      price.title = currency !== 'NGN' && rates[currency]
        ? translate('Estimated conversion') + ' · ' + formatPrice(kobo, 'NGN')
        : currency !== 'NGN' && !waitingForRates ? translate('Exchange rates unavailable. Showing NGN.') : '';
    }
    if (!dialog.hidden) renderCart();
  }

  window.addEventListener('storage', event => {
    if (event.key !== storageKey) return;
    revision++;
    saved = readState();
    items = safeCart(saved.items).filter(item => !item.sample);
    if (Object.hasOwn(languages, saved.locale)) locale = saved.locale;
    if (currencies.includes(saved.currency)) currency = saved.currency;
    if (!loadingCheckout) review = undefined;
    render();
  });
  function applyLocation(country) {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const effectiveCountry = country || ({ 'Europe/Berlin': 'DE', 'Europe/Busingen': 'DE', 'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Europe/London': 'GB', 'Asia/Tokyo': 'JP', 'Asia/Shanghai': 'CN', 'Africa/Johannesburg': 'ZA', 'Africa/Lagos': 'NG' })[timeZone];
    if (!Object.hasOwn(languages, saved.locale)) locale = detectedLocale(effectiveCountry);
    if (!currencies.includes(saved.currency)) currency = detectedCurrency(effectiveCountry);
  }
  async function fetchBackupRates() {
    const url = new URL('https://api.frankfurter.dev/v2/rates');
    url.searchParams.set('base', 'NGN');
    url.searchParams.set('quotes', currencies.filter(code => code !== 'NGN').join(','));
    const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return;
    const rows = await response.json();
    const quotes = Object.fromEntries(rows.map(({ quote, rate }) => [quote, rate]));
    cacheRates({ ...quotes, NGN: 1 });
  }
  async function refreshPreferences() {
    try {
      const response = await fetch('/api/store/preferences', { signal: AbortSignal.timeout(8500) }).catch(() => null);
      const data = response?.ok ? await response.json() : {};
      cacheRates(data.rates);
      applyLocation(data.country);
      if (response?.ok) {
        try { sessionStorage.setItem(countryKey, JSON.stringify({ country: data.country, savedAt: Date.now() })); }
        catch { /* Use the current country when session storage is unavailable. */ }
      }
      if (!rates.USD) await fetchBackupRates();
    } catch {
      // Keep the last valid rates and browser language fallback.
    } finally {
      waitingForRates = false;
      render();
    }
  }
  let locationPreference;
  try { locationPreference = JSON.parse(sessionStorage.getItem(countryKey)); }
  catch { /* Country detection still works without session storage. */ }
  const recentlyLocated = Date.now() - locationPreference?.savedAt < 15 * 60 * 1000;
  applyLocation(recentlyLocated ? locationPreference.country : undefined);
  waitingForRates = !rates.USD;
  render();
  if (!recentlyLocated || waitingForRates) refreshPreferences();
  loadHomepageProducts();
  loadHomepageArticles();
  loadSiteContent();
  window.setInterval(refreshPreferences, 15 * 60 * 1000);
}
