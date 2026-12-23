(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];

  // Header and phone menu
  const top = $('.top');
  const menu = $('.menu');
  const setMenu = (open) => {
    top.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menu.addEventListener('click', () => setMenu(!top.classList.contains('open')));
  $$('.nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  // Hero layers follow the pointer a little
  const stage = $('.stage');
  if (stage && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $('.hero').addEventListener('pointermove', (e) => {
      if (calm.matches) return;
      stage.style.setProperty('--x', (e.clientX / innerWidth - 0.5).toFixed(3) * 2);
      stage.style.setProperty('--y', (e.clientY / innerHeight - 0.5).toFixed(3) * 2);
    });

    // A project's picture follows the pointer over the list
    const peek = $('.peek');
    const img = $('img', peek);
    $$('.more a').forEach((a) => {
      a.addEventListener('pointerenter', () => {
        if (!a.dataset.pic) { peek.classList.remove('on'); return; }
        img.src = a.dataset.pic;
        peek.classList.add('on');
      });
      a.addEventListener('pointermove', (e) => {
        peek.style.transform = `translate(${Math.min(e.clientX + 28, innerWidth - 350)}px, ${e.clientY - 230}px)`;
      });
      a.addEventListener('pointerleave', () => peek.classList.remove('on'));
    });
  }

  // Put flat screenshots onto the laptop's glass: the matrix that maps a rectangle to four corners
  const onto = (w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => {
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
    const det = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
    return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1]})`;
  };

  const wide = matchMedia('(min-width: 900px)');
  const jobs = $$('.job').map((el) => {
    const scene = $('.scene', el), box = $('.screens', el), shots = $$('img', box), tabs = $$('.tabs button', el);
    const corners = JSON.parse(scene.dataset.corners);
    let now = 0;
    const show = (i) => {
      if (i === now) return;
      shots.forEach((s, n) => { s.classList.toggle('was', n === now); s.classList.toggle('show', n === i); });
      tabs.forEach((t, n) => t.setAttribute('aria-pressed', n === i));
      now = i;
    };
    const fit = () => {
      const c = corners[wide.matches ? 'wide' : 'tall'];
      box.style.transform = onto(1200, 750, c.map(([x, y]) => [x * scene.offsetWidth, y * scene.offsetHeight]));
      box.classList.add('ready');
    };
    new ResizeObserver(fit).observe(scene);
    let held = null;
    tabs.forEach((t, i) => t.addEventListener('click', () => { held = scrollY; show(i); }));
    const still = el.classList.contains('still');
    return {
      scroll() {
        if (still) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const p = wide.matches
          ? -r.top / (r.height - innerHeight)
          : (innerHeight * 0.55 - scene.getBoundingClientRect().top) / (innerHeight * 0.75);
        if (wide.matches && !calm.matches) {
          const near = Math.min(1, Math.max(0, r.top / innerHeight));
          scene.style.setProperty('--z', (1 + near * 0.16).toFixed(4));
        }
        // After a tap, wait for a real scroll before the page picks screens again
        if (held !== null && Math.abs(scrollY - held) < 160) return;
        held = null;
        show(Math.min(shots.length - 1, Math.max(0, Math.floor(p * shots.length))));
      },
    };
  });

  // The path between the four steps draws itself
  const trail = $('.trail'), ink = $('.ink'), steps = $$('.trail li');
  if (ink) ink.style.strokeDasharray = 1;
  const draw = () => {
    if (!trail) return;
    const r = trail.getBoundingClientRect();
    const p = calm.matches ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.86 - r.top) / (innerHeight * (wide.matches ? 0.5 : 0.2) + (wide.matches ? 0 : r.height * 0.9))));
    ink.style.strokeDashoffset = 1 - p;
    steps.forEach((s, i) => s.classList.toggle('lit', p >= i / (steps.length - 1) - 0.02 && p > 0.01));
  };

  const links = $$('.nav a[href^="#"]:not(.btn)');
  const parts = links.length ? [...links.map((a) => $(a.hash)), $('#contact')] : [];
  let queued = false;
  const frame = () => {
    queued = false;
    top.classList.toggle('solid', scrollY > 24);
    jobs.forEach((j) => j.scroll());
    draw();
    const at = parts.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.4);
    links.forEach((a, i) => a.classList.toggle('on', i === at));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  frame();

  const seen = new IntersectionObserver((list) => {
    list.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in-view'); seen.unobserve(x.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('[data-r]').forEach((el) => seen.observe(el));

  // A project's scene on the home page grows into the top of its own page
  const named = (url) => {
    const file = url && new URL(url).pathname.split('/').pop().replace(/\.html$/, '');
    return file && ($(`main[data-case="${file}"] .scene`) || $(`.job a[href="${file}.html"]`)?.closest('.job').querySelector('.scene'));
  };
  const name = (e, url) => {
    const el = e.viewTransition && !calm.matches && named(url);
    if (!el) return;
    el.style.viewTransitionName = 'project';
    e.viewTransition.finished.finally(() => { el.style.viewTransitionName = ''; });
  };
  addEventListener('pageswap', (e) => {
    const to = e.activation?.entry?.url;
    name(e, $('main[data-case]') ? location.href : to);
  });
  addEventListener('pagereveal', (e) => {
    const from = window.navigation?.activation?.from?.url;
    name(e, $('main[data-case]') ? location.href : from);
  });

  // Contact form: opens the visitor's email app until the form service is connected
  $('form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.currentTarget.elements;
    const body = `${f.message.value.trim()}\n\n${f.name.value.trim()}\n${f.email.value.trim()}`;
    $('.note').textContent = 'Your email app should open with the message ready. If it does not, please use WhatsApp.';
    location.href = `mailto:pramodyadav3142@gmail.com?subject=${encodeURIComponent('Project enquiry from ' + f.name.value.trim())}&body=${encodeURIComponent(body)}`;
  });
})();
