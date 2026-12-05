import { languages, translations } from './translations.js?v=contact47';
import { canTranslate, dynamicTranslation, translateNewText } from './translation-cache.js';

const currencies = ['NGN', 'USD', 'EUR', 'JPY', 'CNY', 'GBP', 'ZAR'];
const storageKey = 'sim-one-store-v1';
const ratesKey = 'sim-one-rates-v3';
const countryKey = 'sim-one-country-v1';
const euroCountries = new Set('AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES'.split(' '));
const spanishCountries = new Set('AR BO CL CO CR CU DO EC SV GQ GT HN MX NI PA PY PE PR ES UY VE'.split(' '));
const frenchCountries = new Set('FR BJ BF BI CM CF TD CG CD CI DJ GA GN LU MC NE SN TG'.split(' '));
const germanCountries = new Set(['DE', 'AT', 'LI']);
const chineseCountries = new Set(['CN', 'HK', 'MO', 'TW']);
const russianCountries = new Set(['RU', 'BY']);
const phrases = new WeakMap();
const attributes = new WeakMap();

function readState() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { return {}; }
}
function cartKey(item) {
  return item.slug + ':' + (item.variant || '');
}
function itemName(item) {
  return item.fabric ? item.name + ' — ' + item.fabric : item.name;
}
function safeCart(items) {
  return Array.isArray(items) ? items.filter(item =>
    item && /^[a-z0-9-]{1,100}$/.test(item.slug) && typeof item.name === 'string'
    && (!item.variant || (/^[a-z0-9-]{1,100}$/.test(item.variant) && typeof item.fabric === 'string'))
    && Number.isSafeInteger(item.price) && item.price > 0 && Number.isInteger(item.quantity)
    && item.quantity > 0 && item.quantity <= 20).slice(0, 20) : [];
}

let saved = readState();
let items = safeCart(saved.items).filter(item => !item.sample);
let locale = 'en';
let currency = 'NGN';
function supportedRates(table) {
  return currencies.every(code => Number.isFinite(table?.[code]) && table[code] > 0);
}
function savedRates() {
  try {
    const data = JSON.parse(localStorage.getItem(ratesKey)) || JSON.parse(sessionStorage.getItem('sim-one-rates-v2'));
    if (data && Date.now() - data.savedAt < 7 * 86400000 && supportedRates(data.rates)) return data;
  } catch { /* The page fetches a fresh rate table below. */ }
  return { rates: { NGN: 1 }, savedAt: 0 };
}
function cacheRates(table) {
  if (!supportedRates(table)) return;
  rates = table;
  ratesSavedAt = Date.now();
  try { localStorage.setItem(ratesKey, JSON.stringify({ rates, savedAt: ratesSavedAt })); }
  catch { /* Keep the rates available on this page. */ }
}
const storedRates = savedRates();
let rates = storedRates.rates;
let ratesSavedAt = storedRates.savedAt;
let waitingForRates = false;
let review;
let message = '';
let loadingCheckout = false;
let revision = 0;
let tools;
let orderWhatsapp;
let locationPreference;
try { locationPreference = JSON.parse(sessionStorage.getItem(countryKey)); }
catch { /* Country detection can still run without storage. */ }
const recentlyLocated = Date.now() - locationPreference?.savedAt < 15 * 60 * 1000;
function fetchPreferences() {
  return fetch('/api/store/preferences', { signal: AbortSignal.timeout(5000) })
    .then(response => response.ok ? response.json() : {}).catch(() => ({}));
}
let warmPreferences = !recentlyLocated || Date.now() - ratesSavedAt > 15 * 60 * 1000
  ? fetchPreferences() : undefined;
function refreshRateTable() {
  const url = new URL('https://api.frankfurter.dev/v2/rates');
  url.searchParams.set('base', 'NGN');
  url.searchParams.set('quotes', currencies.filter(code => code !== 'NGN').join(','));
  return fetch(url, { signal: AbortSignal.timeout(4500) }).then(async response => {
    if (!response.ok) throw new Error('Reference rates unavailable');
    const rows = await response.json();
    return { NGN: 1, ...Object.fromEntries(rows.map(({ quote, rate }) => [quote, rate])) };
  });
}
const warmRates = !rates.USD ? refreshRateTable().catch(() => null) : undefined;
const homepage = !!document.querySelector('[data-home-heading]');
const homeRequests = homepage ? Object.fromEntries(['content', 'articles'].map(key => [
  key,
  fetch('/api/store/' + key, { signal: AbortSignal.timeout(5000) })
    .then(response => response.ok ? response.json() : null).catch(() => null),
])) : null;
if (Object.hasOwn(languages, saved.locale) && saved.locale !== 'en') {
  const missing = new Set();
  localizePage(missing, saved.locale, false);
  void translateNewText(saved.locale, missing);
}
function startStorefront() {
  tools = document.querySelector('[data-store-tools]');
  if (!tools || tools.dataset.controlsReady === 'true') return;
  tools.dataset.controlsReady = 'true';
  orderWhatsapp = tools.dataset.storeWhatsapp ?? '2348034150577';
  initialize();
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
}

if (homepage) startStorefront();
else if (document.readyState === 'complete') window.setTimeout(startStorefront, 1000);
else window.addEventListener('load', () => window.setTimeout(startStorefront, 1000), { once: true });

function translate(text, missing, target = locale) {
  if (target === 'en' || !text) return text;
  const suffix = text.match(/^(.*?)( [↗→])$/);
  const original = suffix?.[1] ?? text;
  const localized = translations[target]?.[text]
    || translations[target]?.[original] || dynamicTranslation(target, original);
  if (localized) return localized + (suffix && !translations[target]?.[text] ? suffix[2] : '');
  if (missing && canTranslate(original)) missing.add(original);
  return text;
}
function formatPrice(kobo, code = currency) {
  const effective = rates[code] ? code : 'NGN';
  const localeTag = locale === 'en' ? 'en-NG' : locale;
  const value = kobo / 100 * rates[effective];
  const formatter = new Intl.NumberFormat(localeTag, { style: 'currency', currency: effective });
  const { maximumFractionDigits: digits } = formatter.resolvedOptions();
  if (digits === 0 || !Number.isInteger(Number(value.toFixed(digits)))) return formatter.format(value);
  return new Intl.NumberFormat(localeTag, { style: 'currency', currency: effective, minimumFractionDigits: 0 })
    .format(value);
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

function localizePage(missing, target = locale, apply = true) {
  if (apply) document.documentElement.lang = target;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || parent.closest('[translate="no"],[data-store-tools],.store-cart,.store-feedback,[data-collection-status],script,style,textarea,time,code,[data-store-price],a[href^="mailto:"],a[href^="tel:"]')) return NodeFilter.FILTER_REJECT;
      return node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const current = node.textContent;
    const previous = phrases.get(node);
    const original = previous?.rendered === current ? previous.original : current;
    const text = original.trim();
    const rendered = original.replace(text, () => translate(text, missing, target));
    if (apply) {
      phrases.set(node, { original, rendered });
      if (current !== rendered) node.textContent = rendered;
    }
  }
  for (const control of document.querySelectorAll('input[placeholder],input[aria-label],select[aria-label],main img[alt]')) {
    if (control.closest('[translate="no"],[data-store-tools]')) continue;
    const fields = attributes.get(control) ?? {};
    for (const attr of ['placeholder', 'aria-label', 'alt']) {
      const current = control.getAttribute(attr);
      if (!current?.trim()) continue;
      const previous = fields[attr];
      const original = previous?.rendered === current ? previous.original : current;
      const rendered = translate(original, missing, target);
      if (apply) {
        fields[attr] = { original, rendered };
        if (rendered !== current) control.setAttribute(attr, rendered);
      }
    }
    if (apply) attributes.set(control, fields);
  }
}

function initializeCollection() {
  const collection = document.querySelector('[data-live-collection]');
  if (!collection) return;
  const form = collection.querySelector('[data-collection-filters]');
  const category = form.elements.namedItem('category');
  const search = form.elements.namedItem('q');
  const products = [...collection.querySelectorAll('[data-collection-product]')];
  const empty = collection.querySelector('[data-collection-empty]');
  const status = collection.querySelector('[data-collection-status]');
  const unavailable = collection.querySelector('[data-collection-unavailable]');
  form.dataset.instant = '';
  form.querySelector('button').hidden = true;

  function update(historyMode) {
    const selected = category.selectedOptions[0]?.dataset.categoryId;
    const rawQuery = search.value.trim();
    const query = rawQuery.toLocaleLowerCase(locale);
    let count = 0;
    for (const product of products) {
      const name = product.dataset.productName;
      const matchesCategory = !category.value || (selected && selected === product.dataset.categoryId);
      const matchesSearch = !query || [name, translate(name)].some(text => text.toLocaleLowerCase(locale).includes(query));
      product.hidden = !(matchesCategory && matchesSearch);
      if (!product.hidden) count++;
    }
    empty.hidden = count > 0 || !products.length && !category.value && !query;
    if (unavailable) unavailable.hidden = Boolean(category.value || query);
    const spoken = translate('Products') + ': ' + count;
    if (status.textContent !== spoken) status.textContent = spoken;
    if (!historyMode) return;
    const url = new URL(location.href);
    if (category.value) url.searchParams.set('category', category.value);
    else url.searchParams.delete('category');
    if (rawQuery) url.searchParams.set('q', rawQuery);
    else url.searchParams.delete('q');
    if (url.href !== location.href) history[historyMode](history.state, '', url);
  }

  category.addEventListener('change', () => update('pushState'));
  search.addEventListener('input', () => update('replaceState'));
  form.addEventListener('submit', event => {
    event.preventDefault();
    update('replaceState');
  });
  window.addEventListener('popstate', () => {
    const params = new URLSearchParams(location.search);
    const selected = params.get('category') || '';
    const option = [...category.options].find(entry => entry.value === selected || entry.dataset.categorySlug === selected);
    category.value = option?.value ?? '';
    search.value = params.get('q') ?? '';
    update();
  });
  return update;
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
  const updateCollection = initializeCollection();
  let desiredLocale = Object.hasOwn(languages, saved.locale) ? saved.locale : browserLocale();
  let desiredCurrency = currencies.includes(saved.currency) ? saved.currency : 'NGN';
  let translationRevision = 0;
  let translating = false;
  let translationFailed = false;
  const language = selector(Object.entries(languages), value => {
    saved.locale = value;
    persist();
    switchLanguage(value);
  });
  const money = selector(currencies.map(code => [code, code]), value => {
    desiredCurrency = value;
    saved.currency = value;
    persist();
    if (rates[value]) {
      currency = value;
    } else {
      waitingForRates = true;
      refreshPreferences();
    }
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
  const languageStatus = make('span', '', 'store-rate-status');
  languageStatus.setAttribute('role', 'status');
  languageStatus.hidden = true;
  tools.append(language.label, money.label, openCart, languageStatus, rateStatus);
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

  function updateQuantity(key, quantity) {
    revision++;
    items = items.map(item => cartKey(item) === key ? { ...item, quantity } : item).filter(item => item.quantity > 0);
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
    const fabrics = [...buy.querySelectorAll('input[data-fabric-price]')];
    const selectedTotal = buy.querySelector('[data-fabric-total]');
    function updateFabric() {
      const selected = fabrics.find(option => option.checked);
      control.disabled = !selected;
      selectedTotal.hidden = !selected;
      if (selected) {
        selectedTotal.querySelector('[data-store-price]').dataset.storePrice = selected.dataset.fabricPrice;
      }
      render();
    }
    for (const fabric of fabrics) fabric.addEventListener('change', updateFabric);
    if (fabrics.some(option => option.checked)) queueMicrotask(updateFabric);

    control.addEventListener('click', () => {
      const { slug, name } = buy.dataset;
      const selected = fabrics.find(option => option.checked);
      if (fabrics.length && !selected) return;
      const price = selected?.dataset.fabricPrice ?? buy.dataset.price;
      if (!slug || !name || !Number.isSafeInteger(Number(price)) || Number(price) <= 0) return;
      const selection = { slug, name, price: Number(price), quantity: 1 };
      if (selected) Object.assign(selection, { variant: selected.value, fabric: selected.dataset.fabricName });
      const key = cartKey(selection);
      const existing = items.find(item => cartKey(item) === key);
      if (existing?.quantity >= 20 || (!existing && items.length >= 20)) {
        showCartFeedback(translate('Cart limit reached'));
        return;
      }
      if (existing) updateQuantity(key, Math.min(existing.quantity + 1, 20));
      else if (items.length < 20) {
        revision++;
        review = undefined;
        message = '';
        items.push(selection);
        persist();
        render();
      }
      const count = items.reduce((sum, item) => sum + item.quantity, 0);
      showCartFeedback(translate('Added to cart') + ' · ' + translate(name) + (selection.fabric ? ' · ' + translate(selection.fabric) : '') + ' · ' + translate('Cart') + ' (' + count + ')');
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        floatingCount.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 300 });
      }
    });
  }
  document.querySelectorAll('[data-store-buy]').forEach(enableBuy);

  function loadSiteContent(data) {
    const heading = document.querySelector('[data-home-heading]');
    if (!heading || !data) return;
    try {
      const { home, testimonial, settings } = data;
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
    } catch {
      // Keep the storefront defaults available if the content service is unreachable.
    }
  }

  function loadHomepageArticles(data) {
    const listing = document.querySelector('[data-home-articles]');
    if (!listing || !data) return;
    try {
      const { articles } = data;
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
        body: JSON.stringify({ items: items.map(({ slug, quantity, variant }) => ({ slug, quantity, variant })) }),
        signal: AbortSignal.timeout(10000),
      });
      if (response.status === 409) {
        if (checkedRevision === revision) {
          review = undefined;
          message = 'An item or fabric is no longer available. Remove it from the cart and choose again from the collection.';
        }
        return;
      }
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
      detail.append(make('strong', translate(item.name)));
      if (item.fabric) detail.append(make('small', translate(item.fabric)));
      detail.append(make('small', formatPrice(linePrice)));
      const stepper = make('div', '', 'store-cart-stepper');
      if (review) stepper.textContent = '× ' + item.quantity;
      else {
        const decrement = button('−', () => updateQuantity(cartKey(item), item.quantity - 1));
        const increment = button('+', () => updateQuantity(cartKey(item), item.quantity + 1));
        decrement.setAttribute('aria-label', translate(item.quantity === 1 ? 'Remove' : 'Quantity') + ' − ' + itemName(item));
        increment.setAttribute('aria-label', translate('Quantity') + ' + ' + itemName(item));
        decrement.dataset.cartControl = cartKey(item) + '-';
        increment.dataset.cartControl = cartKey(item) + '+';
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
      const lines = items.map(item => item.quantity + ' × ' + itemName(item));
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

  function languageSources(target, extra = []) {
    const missing = new Set();
    localizePage(missing, target, false);
    for (const text of [...items.flatMap(item => item.fabric ? [item.name, item.fabric] : [item.name]), ...extra, message, 'Products']) translate(text, missing, target);
    return missing;
  }

  function switchLanguage(target) {
    desiredLocale = target;
    const revision = ++translationRevision;
    const sources = languageSources(target);
    translationFailed = false;
    translating = sources.size > 0;
    if (!translating) locale = target;
    render();
    if (!translating) return;

    void translateNewText(target, sources).then(complete => {
      if (revision !== translationRevision) return;
      translating = false;
      translationFailed = !complete;
      if (complete) locale = target;
      render();
    });
  }

  function render() {
    localizePage();
    language.caption.textContent = desiredLocale.toUpperCase();
    language.select.setAttribute('aria-label', translate('Language'));
    language.select.value = translationFailed ? locale : desiredLocale;
    language.select.setAttribute('aria-busy', String(translating));
    languageStatus.hidden = !translating && !translationFailed;
    languageStatus.textContent = translating ? 'Translating page…'
      : translationFailed ? 'Translation unavailable. Choose a language to try again.' : '';
    money.caption.textContent = desiredCurrency;
    money.select.setAttribute('aria-label', translate('Currency'));
    money.select.value = desiredCurrency;
    const ratePending = desiredCurrency !== currency && waitingForRates;
    const rateUnavailable = desiredCurrency !== currency && !waitingForRates;
    money.select.setAttribute('aria-busy', String(ratePending));
    rateStatus.hidden = !ratePending && !rateUnavailable;
    rateStatus.textContent = ratePending ? 'Updating prices…'
      : rateUnavailable ? 'Exchange rates unavailable. Showing ' + currency + '.' : '';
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
      const maximum = Number(price.dataset.storePriceMax);
      const priceText = code => {
        const minimum = formatPrice(kobo, code);
        return maximum > kobo ? minimum + ' – ' + formatPrice(maximum, code) : minimum;
      };
      price.textContent = priceText();
      price.title = currency !== 'NGN' && rates[currency]
        ? translate('Estimated conversion') + ' · ' + priceText('NGN')
        : '';
    }
    if (!dialog.hidden) renderCart();
    updateCollection?.();
  }

  window.addEventListener('storage', event => {
    if (event.key !== storageKey) return;
    revision++;
    saved = readState();
    items = safeCart(saved.items).filter(item => !item.sample);
    if (currencies.includes(saved.currency)) {
      desiredCurrency = saved.currency;
      if (rates[desiredCurrency]) currency = desiredCurrency;
      else refreshPreferences();
    }
    if (!loadingCheckout) review = undefined;
    switchLanguage(Object.hasOwn(languages, saved.locale) ? saved.locale : desiredLocale);
  });

  function applyLocation(country) {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const effectiveCountry = country || ({ 'Europe/Berlin': 'DE', 'Europe/Busingen': 'DE', 'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Europe/London': 'GB', 'Asia/Tokyo': 'JP', 'Asia/Shanghai': 'CN', 'Africa/Johannesburg': 'ZA', 'Africa/Lagos': 'NG' })[timeZone];
    if (!currencies.includes(saved.currency)) desiredCurrency = detectedCurrency(effectiveCountry);
    return Object.hasOwn(languages, saved.locale) ? saved.locale : detectedLocale(effectiveCountry);
  }

  let preferenceRequest;
  let initialRateRequest = warmRates;
  function refreshPreferences() {
    preferenceRequest ??= loadPreferences().finally(() => { preferenceRequest = undefined; });
    return preferenceRequest;
  }

  async function loadPreferences() {
    const internal = warmPreferences ?? fetchPreferences();
    warmPreferences = undefined;
    const location = internal.then(data => {
      const detected = applyLocation(data.country);
      if (detected !== desiredLocale) switchLanguage(detected);
      try { sessionStorage.setItem(countryKey, JSON.stringify({ country: data.country, savedAt: Date.now() })); }
      catch { /* Use the current country when storage is unavailable. */ }
      if (rates[desiredCurrency] && currency !== desiredCurrency) {
        currency = desiredCurrency;
        render();
      }
      return data.rates;
    });
    const valid = table => {
      if (!supportedRates(table)) throw new Error('Reference rates unavailable');
      return table;
    };
    try {
      const preferredRates = location.then(valid);
      const backup = !rates.USD ? (initialRateRequest ?? refreshRateTable()).then(valid) : null;
      initialRateRequest = undefined;
      cacheRates(await (backup ? Promise.any([preferredRates, backup]) : preferredRates));
      if (rates[desiredCurrency]) currency = desiredCurrency;
    } catch {
      // Retain the previously shown currency if both rate requests fail.
    } finally {
      waitingForRates = false;
      render();
    }
  }

  const detected = applyLocation(recentlyLocated ? locationPreference.country : undefined);
  if (rates[desiredCurrency]) currency = desiredCurrency;
  waitingForRates = currency !== desiredCurrency;
  switchLanguage(detected);
  if (warmPreferences || waitingForRates) refreshPreferences();
  if (homeRequests) loadHomepage();
  window.setInterval(refreshPreferences, 15 * 60 * 1000);

  async function loadHomepage() {
    const [content, articles] = await Promise.all([homeRequests.content, homeRequests.articles]);
    const texts = [
      ...articles?.articles?.flatMap(article => [article.title, article.excerpt]) ?? [],
      content?.home?.title, content?.home?.description, content?.testimonial?.title,
      content?.testimonial?.description, content?.settings?.announcement, content?.settings?.address,
    ].filter(Boolean);
    const target = desiredLocale;
    await translateNewText(target, languageSources(target, texts));
    loadHomepageArticles(articles);
    loadSiteContent(content);
    switchLanguage(desiredLocale);
  }
}
