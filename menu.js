(() => {
  const toggle = document.querySelector('.menu-toggle');
  const drawer = document.querySelector('.menu-drawer');
  const closeButton = document.querySelector('.menu-close');
  const backdrop = document.querySelector('.menu-backdrop');

  if (!toggle || !drawer || !closeButton || !backdrop) return;

  const background = [...document.querySelectorAll('.page-shell, .floating-cta, .floating-contact, .skip-link')];
  const previousInert = new Map();

  const closeMenu = (returnFocus = true) => {
    document.body.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Mở danh mục điều hướng');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('inert', '');
    previousInert.forEach((wasInert, element) => {
      if (!wasInert) element.removeAttribute('inert');
    });
    previousInert.clear();
    if (returnFocus) toggle.focus({ preventScroll: true });
  };

  const openMenu = () => {
    background.forEach((element) => {
      previousInert.set(element, element.hasAttribute('inert'));
      element.setAttribute('inert', '');
    });
    document.body.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Đóng danh mục điều hướng');
    drawer.setAttribute('aria-hidden', 'false');
    drawer.removeAttribute('inert');
    closeButton.focus({ preventScroll: true });
  };

  toggle.addEventListener('click', () => {
    if (document.body.classList.contains('menu-open')) closeMenu();
    else openMenu();
  });
  closeButton.addEventListener('click', () => closeMenu());
  backdrop.addEventListener('click', () => closeMenu());
  drawer.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target === '_blank') return;
    const destination = new URL(link.href, window.location.href);
    const current = new URL(window.location.href);
    const onThisPage = destination.origin === current.origin && destination.pathname === current.pathname && destination.search === current.search;
    closeMenu(false);
    if (!onThisPage || !destination.hash) return;
    let target;
    try { target = document.getElementById(decodeURIComponent(destination.hash.slice(1))); } catch { return; }
    if (target) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });
  document.addEventListener('keydown', (event) => {
    if (!document.body.classList.contains('menu-open')) return;
    if (event.key === 'Escape') closeMenu();
    if (event.key !== 'Tab') return;
    const links = [...drawer.querySelectorAll('a[href], button:not([disabled])')];
    const first = links[0];
    const last = links[links.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();

// Scroll moves only the diffuse light, leaving products and labels in place.
(() => {
  if (!window.matchMedia || !window.requestAnimationFrame || !('IntersectionObserver' in window)) return;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches) return;
  const surfaces = [...document.querySelectorAll('.visual-panel, .studio-hero, .hero, .contact, .ns-editorial-future')];
  if (!surfaces.length) return;
  const visible = new Set();
  let frame = null;
  let stopped = false;
  surfaces.forEach((surface) => surface.classList.add('ambient-wash'));

  const draw = () => {
    frame = null;
    if (stopped) return;
    const viewport = window.innerHeight;
    const amount = window.innerWidth <= 760 ? 10 : 22;
    visible.forEach((surface) => {
      const bounds = surface.getBoundingClientRect();
      const progress = Math.max(-1, Math.min(1, (viewport / 2 - bounds.top - bounds.height / 2) / (viewport / 2 + bounds.height / 2)));
      surface.style.setProperty('--wash-y', `${(progress * amount).toFixed(2)}px`);
      surface.style.setProperty('--wash-x', `${(progress * amount * .55).toFixed(2)}px`);
    });
  };
  const schedule = () => {
    if (!stopped && frame === null) frame = window.requestAnimationFrame(draw);
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    schedule();
  }, { rootMargin: '50px 0px' });
  surfaces.forEach((surface) => observer.observe(surface));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  if (preference.addEventListener) {
    preference.addEventListener('change', (event) => {
      if (!event.matches) return;
      stopped = true;
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame !== null) window.cancelAnimationFrame(frame);
      surfaces.forEach((surface) => {
        surface.style.removeProperty('--wash-y');
        surface.style.removeProperty('--wash-x');
      });
    });
  }
})();

// Gentle, one-time scroll reveals. Content remains visible without JavaScript
// and when the visitor has requested less motion.
(() => {
  if (!window.matchMedia || !('IntersectionObserver' in window)) return;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches) return;

  const selectors = [
    '.visual-panel-copy', '.home-section-heading', '.stories-story-copy', '.center-heading', '.showcase-intro',
    '.solution-copy', '.product-info', '.pricing-offer', '.guide-heading',
    '.product-facts', '.filter-copy', '.contact-lead', '.contact-card',
    '.editorial-intro', '.origin-story > div', '.questions-heading',
    '.questions-list', '.editorial-bridge > div',
    '.home-news-feature-copy', '.home-news-feature-media',
    '.news-feature-card', '.quote-card', '.ns-editorial-hero-copy',
    '.ns-editorial-intro > div', '.ns-editorial-split > div',
    '.ns-editorial-future > div', '.ns-editorial-crop',
    '.ns-section-heading', '.ns-editorial-closing',
    '.icon-cards > article', '.detail-features > article',
    '.showcase-grid > figure', '.photo-use-tiles > article',
    '.proof-grid > article', '.visual-menu > figure',
    '.guide-visual', '.guide-steps > li', '.catalog-grid > a',
    '.ns-editorial-product-grid > article', '.ns-editorial-stats > article'
  ];
  const targets = [...document.querySelectorAll(selectors.join(','))];
  if (!targets.length) return;
  const show = (element) => element.classList.remove('reveal-pending');
  const isInView = (element) => {
    const bounds = element.getBoundingClientRect();
    return bounds.top < window.innerHeight - 24 && bounds.bottom > 0;
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      show(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });

  try {
    targets.forEach((element) => {
      // Do not hide the first screen, or content already visible at a deep link.
      if (isInView(element)) return;
      const siblings = [...element.parentElement.children];
      const delay = Math.min(siblings.indexOf(element), 3) * 65;
      element.style.setProperty('--reveal-delay', `${delay}ms`);
      element.classList.add('reveal-target', 'reveal-pending');
      observer.observe(element);
    });
  } catch {
    observer.disconnect();
    targets.forEach(show);
  }

  const revealVisible = () => {
    targets.forEach((element) => {
      if (isInView(element)) show(element);
    });
  };
  document.addEventListener('focusin', (event) => {
    const pending = event.target.closest('.reveal-pending');
    if (pending) show(pending);
  });
  window.addEventListener('hashchange', revealVisible);
  window.addEventListener('pageshow', revealVisible);
  window.addEventListener('beforeprint', () => targets.forEach(show));
  if (preference.addEventListener) {
    preference.addEventListener('change', (event) => {
      if (!event.matches) return;
      observer.disconnect();
      targets.forEach(show);
    });
  }
})();

// A link to a question opens the native, keyboard-accessible disclosure.
(() => {
  const openQuestion = () => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (target && target.matches('.questions-list details')) target.open = true;
  };
  openQuestion();
  window.addEventListener('hashchange', openQuestion);
})();
