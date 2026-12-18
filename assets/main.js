// Синхрон: лендинг. Волны в первом экране, статус синхронизации, мелочи навигации.
(() => {
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  // Граница у шапки после прокрутки
  const top = document.querySelector('.top');
  if (top) {
    const onScroll = () => top.classList.toggle('scrolled', window.scrollY > 8);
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

  // ---- Hero: две дорожки сходятся в одну у телефона ----
  const svg = document.querySelector('.hero-waves');
  const phone = document.querySelector('.phone');
  const ring = document.querySelector('.ring');
  if (!svg || !phone) return;
  const pWhite = svg.querySelector('.w-white');
  const pAmber = svg.querySelector('.w-amber');
  const pGlow = svg.querySelector('.w-glow');
  const status = document.querySelector('[data-status]');
  const statusText = status?.querySelector('span');
  const timeEl = document.querySelector('[data-time]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let W = 0, H = 0, mx = 0, cy = 0, x0 = 0;
  const copy = document.querySelector('.hero .lead');

  function measure() {
    const r = svg.getBoundingClientRect();
    const target = (ring || phone).getBoundingClientRect();
    W = r.width; H = r.height;
    mx = target.left + target.width / 2 - r.left;
    cy = target.top + target.height / 2 - r.top;
    // на широком экране волны начинаются справа от текста, чтобы не резать заголовок
    x0 = 0;
    if (copy && W > 900) {
      const c = copy.getBoundingClientRect();
      x0 = Math.max(0, Math.min(c.right - r.left - 100, mx - 320));
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  }

  // p: 0 → 1, насколько дорожки «сошлись»; time: секунды, для бегущей волны
  function draw(p, time) {
    const lam = Math.max(150, Math.min(220, W / 7));
    const k = (2 * Math.PI) / lam;
    const flow = time * 2.4;
    const sep0 = Math.min(78, H * 0.09) * (1 + (1 - p) * 0.5);
    const dphi = 1.5 + (1 - p) * 2.6;
    let w = '', a = '';
    const step = 3;
    for (let x = x0; x <= W + step; x += step) {
      if (x <= mx) {
        const t = mx > x0 ? (x - x0) / (mx - x0) : 1;
        const s = sep0 * (1 - sm(0.25, 1, t));
        const amp = 5 + 17 * sm(0, 0.8, t);
        const ph = dphi * (1 - sm(0.2, 1, t));
        const yw = cy - s + amp * Math.sin(k * x - flow + ph);
        const ya = cy + s + amp * Math.sin(k * x - flow);
        w += (x > x0 ? 'L' : 'M') + x.toFixed(1) + ' ' + yw.toFixed(1);
        a += (x > x0 ? 'L' : 'M') + x.toFixed(1) + ' ' + ya.toFixed(1);
      } else {
        const u = (x - mx) / Math.max(1, W - mx);
        const amp = 22 * (1 - 0.75 * sm(0, 1, u));
        const ya = cy + amp * Math.sin(k * x - flow);
        a += 'L' + x.toFixed(1) + ' ' + ya.toFixed(1);
      }
    }
    pWhite.setAttribute('d', w);
    pAmber.setAttribute('d', a);
    pGlow.setAttribute('d', a);
  }

  const setStatus = synced => {
    if (!status) return;
    status.classList.toggle('searching', !synced);
    statusText.textContent = synced ? 'Синхронизировано' : 'Ищу место в фильме…';
  };

  measure();
  let finalTime = 0;

  if (reduce) {
    draw(1, 0);
  } else {
    setStatus(false);
    const DUR = 2600;
    let start = 0, synced = false;
    const tick = now => {
      if (!start) start = now;
      const el = now - start;
      const lin = Math.min(1, el / DUR);
      const p = 1 - Math.pow(1 - lin, 3);
      // волна бежит и замедляется к моменту захвата
      finalTime = (el / 1000) * (1 - lin * 0.5);
      draw(p, finalTime);
      if (!synced && lin > 0.72) { synced = true; setStatus(true); }
      if (lin < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { measure(); draw(1, finalTime); }, 60);
  });

  // Таймер на экране телефона идёт, как в настоящем сеансе
  if (timeEl && !reduce) {
    let sec = 1 * 3600 + 12 * 60 + 33;
    const fmt = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    setInterval(() => {
      if (status && status.classList.contains('searching')) return;
      sec += 1; timeEl.textContent = fmt(sec);
    }, 1000);
  }
})();
