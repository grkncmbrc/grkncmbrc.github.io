// Portfolio behaviour: language toggle, mobile menu, store gallery + lightbox,
// section navigation with scrollspy, prev/next project, back-to-top, reveal.
// Everything is generated from the existing markup, so pages need no extra HTML.
(function () {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tr = (t, e) => `<span lang="tr">${t}</span><span lang="en">${e}</span>`;

  // ---- language ----
  let lang = 'tr';
  try { lang = localStorage.getItem('pf-lang') || (navigator.language || 'tr').slice(0, 2); } catch (e) {}
  if (lang !== 'en') lang = 'tr';
  function setLang(l) {
    root.lang = l;
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    try { localStorage.setItem('pf-lang', l); } catch (e) {}
  }
  setLang(lang);
  $$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

  // ---- mobile menu: the header nav becomes a dropdown on narrow screens ----
  const top = $('.top'), nav = $('.top .nav');
  if (top && nav) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'menu-btn';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<i></i><i></i>' + `<span class="sr">${tr('Menü', 'Menu')}</span>`;
    $('.top .wrap').insertBefore(btn, $('.top .lang'));
    const close = () => { top.classList.remove('menu-open'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => {
      const open = !top.classList.contains('menu-open');
      top.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', e => { if (e.target.closest('a')) close(); });
    document.addEventListener('click', e => { if (!top.contains(e.target)) close(); });
  }

  // ---- lightbox with previous/next, keyboard and swipe ----
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.innerHTML = `<img alt="">
    <button type="button" class="lb-btn lb-prev" aria-label="Önceki / Previous">‹</button>
    <button type="button" class="lb-btn lb-next" aria-label="Sonraki / Next">›</button>
    <button type="button" class="lb-btn lb-close" aria-label="Kapat / Close">×</button>
    <span class="lb-count mono"></span>`;
  document.body.appendChild(box);
  const boxImg = $('img', box), boxCount = $('.lb-count', box);
  let list = [], idx = 0;
  function render() {
    const it = list[idx]; boxImg.src = it.src; boxImg.alt = it.alt || '';
    const many = list.length > 1;
    box.classList.toggle('single', !many);
    boxCount.textContent = many ? `${idx + 1} / ${list.length}` : '';
  }
  function openBox(items, i) { list = items; idx = i; render(); box.classList.add('open'); }
  function step(d) { if (list.length > 1) { idx = (idx + d + list.length) % list.length; render(); } }
  const closeBox = () => box.classList.remove('open');
  $('.lb-prev', box).addEventListener('click', e => { e.stopPropagation(); step(-1); });
  $('.lb-next', box).addEventListener('click', e => { e.stopPropagation(); step(1); });
  $('.lb-close', box).addEventListener('click', closeBox);
  box.addEventListener('click', e => { if (e.target === box || e.target === boxImg) closeBox(); });
  document.addEventListener('keydown', e => {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape') closeBox();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  function swipe(el, onLeft, onRight) {
    let x0 = null, y0 = 0;
    el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? onLeft : onRight)();
    }, { passive: true });
  }
  swipe(box, () => step(1), () => step(-1));

  // Standalone zoomable images: each group (same parent section) browses together.
  $$('[data-zoom]').forEach(el => el.addEventListener('click', () => {
    const group = $$('[data-zoom]', el.closest('.phones-row') || el.parentElement);
    const items = group.map(g => ({ src: g.dataset.zoom || g.src, alt: g.alt }));
    openBox(items, Math.max(0, group.indexOf(el)));
  }));

  // ---- store gallery: thumbs, arrows, counter, keyboard, swipe ----
  $$('[data-gallery]').forEach(gal => {
    const main = $('.media-main', gal);
    const thumbs = $$('.thumbs button', gal);
    if (!main || !thumbs.length) return;
    main.tabIndex = 0;
    main.setAttribute('aria-label', 'Galeri / Gallery');
    const prev = document.createElement('button'), next = document.createElement('button'), count = document.createElement('span');
    prev.type = next.type = 'button';
    prev.className = 'mm-btn mm-prev'; next.className = 'mm-btn mm-next'; count.className = 'mm-count mono';
    prev.setAttribute('aria-label', 'Önceki / Previous'); next.setAttribute('aria-label', 'Sonraki / Next');
    prev.textContent = '‹'; next.textContent = '›';
    let cur = 0;
    const images = () => thumbs.filter(t => !t.dataset.video).map(t => ({ src: t.dataset.src, alt: $('img', t).alt }));
    function show(i, focusThumb) {
      cur = (i + thumbs.length) % thumbs.length;
      const btn = thumbs[cur];
      thumbs.forEach(t => t.setAttribute('aria-current', String(t === btn)));
      $$('video', main).forEach(v => v.pause());
      let media;
      if (btn.dataset.video) {
        media = document.createElement('video');
        media.src = btn.dataset.video; media.poster = btn.dataset.poster || '';
        media.controls = true; media.playsInline = true; media.preload = 'metadata';
      } else {
        media = document.createElement('img');
        media.src = btn.dataset.src; media.alt = $('img', btn).alt;
        media.addEventListener('click', () => {
          const imgs = images();
          openBox(imgs, Math.max(0, imgs.findIndex(x => x.src === btn.dataset.src)));
        });
      }
      count.textContent = `${cur + 1} / ${thumbs.length}`;
      main.replaceChildren(media, prev, next, count);
      // keep the active thumb in view by scrolling only the strip, never the page
      const strip = btn.parentElement;
      const l = btn.offsetLeft - strip.offsetLeft, r = l + btn.offsetWidth;
      if (l < strip.scrollLeft || r > strip.scrollLeft + strip.clientWidth)
        strip.scrollTo({ left: l - strip.clientWidth / 2 + btn.offsetWidth / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
      if (focusThumb) btn.focus();
    }
    prev.addEventListener('click', () => show(cur - 1));
    next.addEventListener('click', () => show(cur + 1));
    thumbs.forEach((t, i) => t.addEventListener('click', () => show(i)));
    gal.addEventListener('keydown', e => {
      if (e.target.closest('video')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1, e.target.closest('.thumbs')); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1, e.target.closest('.thumbs')); }
    });
    swipe(main, () => show(cur + 1), () => show(cur - 1));
    show(0);
  });

  // ---- home: featured stage + project list (rotates every 6 s, pauses on hover/focus) ----
  $$('[data-feature]').forEach(feat => {
    const slides = $$('.slide', feat), items = $$('.pitem', feat);
    if (!slides.length) return;
    let cur = 0, timer = null, paused = false;
    function show(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('on', k === cur));
      items.forEach((it, k) => {
        it.setAttribute('aria-current', String(k === cur));
        const bar = $('.bar i', it); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      });
      feat.style.setProperty('--c', slides[cur].style.getPropertyValue('--c'));
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (!reduceMotion && !paused) timer = setTimeout(() => show(cur + 1), 6000);
    }
    items.forEach((it, k) => it.addEventListener('click', () => show(k)));
    const pause = v => { paused = v; feat.classList.toggle('paused', v); schedule(); };
    feat.addEventListener('mouseenter', () => pause(true));
    feat.addEventListener('mouseleave', () => pause(false));
    feat.addEventListener('focusin', () => pause(true));
    feat.addEventListener('focusout', () => pause(false));
    swipe($('.stage', feat), () => show(cur + 1), () => show(cur - 1));
    if (reduceMotion) feat.classList.add('paused');
    show(0);
  });

  // ---- section navigation (project pages): desktop list in the aside, mobile chip bar ----
  const heads = $$('.detail article > h2');
  if (heads.length > 1) {
    heads.forEach((h, i) => { if (!h.id) h.id = 'bolum-' + (i + 1); });
    const links = heads.map((h, i) => `<a href="#${h.id}"><b class="mono">${String(i + 1).padStart(2, '0')}</b>${h.innerHTML}</a>`).join('');
    const side = document.createElement('nav');
    side.className = 'aside-box toc'; side.setAttribute('aria-label', 'Bu sayfada / On this page');
    side.innerHTML = `<h3>${tr('Bu sayfada', 'On this page')}</h3>${links}`;
    const aside = $('.detail > aside');
    if (aside) aside.append(side); // last box in the aside; it stays sticky while reading
    const bar = document.createElement('nav');
    bar.className = 'toc-bar'; bar.setAttribute('aria-label', 'Bu sayfada / On this page');
    bar.innerHTML = `<div class="wrap">${links}</div>`;
    $('.detail').before(bar);
    const all = $$('.toc a, .toc-bar a');
    let active = null;
    function spy() {
      let cur = heads[0];
      for (const h of heads) if (h.getBoundingClientRect().top < 160) cur = h;
      // at the bottom of the page the last section may never reach the top: mark it anyway
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = heads[heads.length - 1];
      if (cur === active) return;
      active = cur;
      all.forEach(a => {
        const on = a.getAttribute('href') === '#' + cur.id;
        a.classList.toggle('on', on);
        if (on && a.closest('.toc-bar')) a.parentElement.scrollTo({ left: a.offsetLeft - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    }
    // the chip bar only shows once the reader reaches the detail section
    const detail = $('.detail');
    function barVis() { bar.classList.toggle('show', detail.getBoundingClientRect().top < 120 && detail.getBoundingClientRect().bottom > 200); }
    addEventListener('scroll', () => { spy(); barVis(); }, { passive: true });
    spy(); barVis();
  }

  // ---- previous / next project, built from the header nav order ----
  const navLinks = $$('.top .nav a');
  const curIdx = navLinks.findIndex(a => a.hasAttribute('aria-current'));
  if (curIdx >= 0 && navLinks.length > 1 && $('.detail')) {
    const p = navLinks[(curIdx - 1 + navLinks.length) % navLinks.length];
    const n = navLinks[(curIdx + 1) % navLinks.length];
    const pn = document.createElement('nav');
    pn.className = 'wrap proj-nav'; pn.setAttribute('aria-label', 'Projeler / Projects');
    pn.innerHTML = `
      <a href="${p.getAttribute('href')}"><span class="mono">← ${tr('Önceki proje', 'Previous project')}</span><b>${p.innerHTML}</b></a>
      <a href="${n.getAttribute('href')}" class="next"><span class="mono">${tr('Sonraki proje', 'Next project')} →</span><b>${n.innerHTML}</b></a>`;
    $('main').after(pn);
  }

  // ---- deep links (e.g. presto.html#yol-haritasi) ----
  // A tiny script in <head> removes the hash before the browser can jump (and later get pushed
  // around by loading images). Here we glide there once, smoothly, after the layout has settled.
  const deep = window.__pfHash || '';
  const target = deep && document.getElementById(decodeURIComponent(deep.slice(1)));
  if (target) {
    // The page is hidden (html.pf-deep) until it sits on the target, then fades in:
    // no visible jump or glide on any browser.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const place = () => {
      const y = target.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
      root.style.scrollBehavior = 'auto'; // html has smooth scrolling; this move must be instant everywhere
      scrollTo(0, y);
      root.style.scrollBehavior = '';
    };
    let done = false;
    const land = () => {
      if (done) return; done = true;
      history.replaceState(null, '', location.pathname + location.search + deep);
      place();
      requestAnimationFrame(() => { place(); root.classList.add('pf-in'); root.classList.remove('pf-deep'); });
      setTimeout(() => root.classList.remove('pf-in'), 600);
    };
    const ready = Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })),
    ]);
    ready.then(land);
    setTimeout(land, 1200); // never keep the page hidden for long on a slow connection
  } else if (location.hash.length > 1) {
    const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t) addEventListener('load', () => t.scrollIntoView({ block: 'start' }), { once: true });
  }

  // ---- back to top ----
  const up = document.createElement('button');
  up.type = 'button'; up.className = 'to-top'; up.setAttribute('aria-label', 'Yukarı çık / Back to top');
  up.textContent = '↑';
  document.body.appendChild(up);
  up.addEventListener('click', () => scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
  addEventListener('scroll', () => up.classList.toggle('show', scrollY > 1200), { passive: true });

  // ---- card light that follows the pointer ----
  $$('.card').forEach(card => card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  // ---- reveal on scroll (content stays visible without JS or IntersectionObserver) ----
  $$('.feature, .stats, .phones-row, .wide-shot, .roadmap, .aside-box, .wip-banner').forEach(el => el.classList.add('reveal'));
  const items = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    root.classList.add('js');
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add('in'); io.unobserve(el);
      setTimeout(() => el.classList.remove('reveal', 'in'), 1100);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    items.forEach(el => io.observe(el));
  }
})();
