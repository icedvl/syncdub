// SyncDub: лендинг. Переключатель языка, статус синхронизации на макете телефона, мелочи навигации.
(() => {
  // ---- Анонимная статистика: просмотры страниц и скачивания. Без cookies и идентификаторов ----
  const track = (name, s1, s2) => {
    try {
      const body = JSON.stringify({ src: 'site', name, lang: document.documentElement.lang || '', s1, s2 });
      if (!navigator.sendBeacon || !navigator.sendBeacon('/api/e', body)) fetch('/api/e', { method: 'POST', body, keepalive: true });
    } catch (e) { /* статистика не важнее сайта */ }
  };
  if (location.hostname === 'syncdub.app') {
    let ref = '';
    try { const r = document.referrer && new URL(document.referrer); if (r && r.hostname !== location.hostname) ref = r.hostname; } catch (e) {}
    track('pageview', location.pathname, ref);
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      const h = a.href;
      const kind = /SyncDub-android\.apk/.test(h) ? 'android-apk' : /Packer-mac/.test(h) ? 'mac' : /Packer-windows/.test(h) ? 'windows'
        : /Packer-linux/.test(h) ? 'linux' : /apps\.apple\.com/.test(h) ? 'app-store' : /play\.google\.com/.test(h) ? 'google-play' : null;
      if (kind) track('download', kind);
    });
  }

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  // ---- Язык: выбор запоминается, после него сайт больше не угадывает язык по браузеру ----
  const lang = document.querySelector('.lang');
  if (lang) {
    lang.querySelectorAll('a[data-lang]').forEach(a => {
      a.addEventListener('click', () => {
        try { localStorage.setItem('syncdub-lang', a.dataset.lang); } catch (e) { /* приватный режим */ }
      });
    });
    const close = () => lang.removeAttribute('open');
    document.addEventListener('click', e => { if (lang.open && !lang.contains(e.target)) close(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && lang.open) { close(); lang.querySelector('summary').focus(); }
    });
  }

  // Граница у шапки после прокрутки
  const top = document.querySelector('.top');
  if (top) {
    const onScroll = () => {
      const scrolled = window.scrollY > 8;
      top.classList.toggle('scrolled', scrolled);
      top.classList.toggle('at-top', !scrolled);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Подсветка пункта оглавления инструкции
  const tocLinks = [...document.querySelectorAll('.toc a')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const map = new Map(tocLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          tocLinks.forEach(a => a.classList.remove('on'));
          map.get(e.target.id)?.classList.add('on');
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    map.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  }

  // ---- Hero: телефон сначала ищет место в фильме, потом входит в синхрон ----
  const phone = document.querySelector('.phone');
  if (!phone || phone.classList.contains('has-shot')) return;
  const hero = document.querySelector('.hero');
  const status = phone.querySelector('[data-status]');
  const statusText = status?.querySelector('span');
  const timeEl = phone.querySelector('[data-time]');
  const arcs = [...phone.querySelectorAll('[data-arc]')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PROGRESS = 54; // позиция 1:12:34 из 2:14:05, в процентах

  const setStatus = synced => {
    phone.classList.toggle('searching', !synced);
    hero?.classList.toggle('searching', !synced);
    if (statusText) statusText.textContent = synced ? status.dataset.synced : status.dataset.searching;
    arcs.forEach(a => a.setAttribute('stroke-dasharray', `${synced ? PROGRESS : 0} 100`));
  };

  if (reduce) {
    setStatus(true);
  } else {
    setStatus(false);
    setTimeout(() => setStatus(true), 2200);
  }

  // Таймер на экране телефона идёт, как в настоящем сеансе
  if (timeEl && !reduce) {
    let sec = 1 * 3600 + 12 * 60 + 34;
    const fmt = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    setInterval(() => {
      if (phone.classList.contains('searching')) return;
      sec += 1; timeEl.textContent = fmt(sec);
    }, 1000);
  }
})();
