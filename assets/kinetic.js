/* Kinetic layer: hero constellation, cycling focus, live impact counters,
   one-time scroll reveals and the "/" search shortcut.
   Content is complete without this file; reduced motion keeps everything still. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const easeOutExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

  /* ---------- Impact numbers are counted from the publication list ---------- */
  const cards = [...document.querySelectorAll('.paper-card')];
  const leadRoles = ['first', 'co-first', 'core'];
  const journals = cards.filter(card => card.dataset.kind === 'journal');
  const values = {
    total: cards.length,
    lead: cards.filter(card => leadRoles.includes(card.dataset.authorRole)).length,
    neurips: cards.filter(card => /neurips/i.test(card.dataset.venue || '')).length,
    journal: journals.length,
  };
  const journalTerm = document.querySelector('[data-impact="journal"]')?.parentElement.querySelector('dt');
  const journalVenues = [...new Set(journals.map(card => card.dataset.venue).filter(Boolean))];
  if (journalTerm && journalVenues.length) journalTerm.textContent = `Journal articles · ${journalVenues.join(', ')}`;
  const impactValues = [...document.querySelectorAll('[data-impact]')].filter(el => Number.isFinite(values[el.dataset.impact]));
  impactValues.forEach(el => { el.textContent = String(values[el.dataset.impact]); });

  const band = document.querySelector('.impact-band');
  if (band && !reduce.matches && 'IntersectionObserver' in window) {
    const countUp = () => {
      const began = performance.now();
      impactValues.forEach((el, index) => {
        const target = values[el.dataset.impact];
        const holder = el.closest('.impact');
        const delay = index * 130;
        const tick = now => {
          const t = Math.max(0, Math.min(1, (now - began - delay) / 1500));
          const eased = easeOutExpo(t);
          el.textContent = String(Math.round(target * eased));
          holder?.style.setProperty('--impact-progress', eased.toFixed(3));
          if (t < 1) requestAnimationFrame(tick);
          else holder?.style.removeProperty('--impact-progress');
        };
        requestAnimationFrame(tick);
      });
    };
    // Real values stay in place until the band is about to scroll into view,
    // so crawlers, previews and anyone who never scrolls there read the true counts.
    const zero = () => impactValues.forEach(el => {
      el.textContent = '0';
      el.closest('.impact')?.style.setProperty('--impact-progress', '0');
    });
    let primed = false, counted = false;
    const prime = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting) || counted) return;
      prime.disconnect();
      primed = true;
      zero();
    }, { rootMargin: '0px 0px 240px 0px' });
    const start = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      start.disconnect(); prime.disconnect();
      if (!primed) zero();
      counted = true;
      countUp();
    }, { threshold: .35 });
    prime.observe(band);
    start.observe(band);
    addEventListener('beforeprint', () => {
      prime.disconnect(); start.disconnect();
      impactValues.forEach(el => { el.textContent = String(values[el.dataset.impact]); });
    });
  }

  /* ---------- Current focus types through the research directions ---------- */
  const focus = document.querySelector('.focus-cycle');
  const phrases = (focus?.dataset.phrases || '').split('|').map(text => text.trim()).filter(Boolean);
  if (focus && phrases.length > 1 && !reduce.matches) {
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = focus.textContent;
    const typed = document.createElement('span');
    typed.setAttribute('aria-hidden', 'true');
    typed.textContent = focus.textContent;
    const caret = document.createElement('span');
    caret.className = 'focus-caret';
    caret.setAttribute('aria-hidden', 'true');
    focus.replaceChildren(label, typed, caret);
    let phrase = 0, timer = null;
    const wait = (fn, ms) => { timer = setTimeout(fn, ms); };
    const erase = () => {
      if (document.hidden) return wait(erase, 600);
      if (typed.textContent.length) { typed.textContent = typed.textContent.slice(0, -1); return wait(erase, 26); }
      phrase = (phrase + 1) % phrases.length;
      wait(type, 260);
    };
    const type = () => {
      const goal = phrases[phrase];
      if (typed.textContent.length < goal.length) {
        typed.textContent = goal.slice(0, typed.textContent.length + 1);
        return wait(type, 48 + Math.random() * 40);
      }
      wait(erase, 2800);
    };
    wait(erase, 3600);
    reduce.addEventListener('change', () => {
      if (!reduce.matches) return;
      clearTimeout(timer);
      typed.textContent = phrases[0];
    });
  }

  /* ---------- Hero constellation: drifting nodes that gather around the pointer ---------- */
  const hero = document.querySelector('.hero');
  function startField() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.className = 'hero-field';
    canvas.setAttribute('aria-hidden', 'true');
    hero.prepend(canvas);
    const LINK = 120, REACH = 175;
    const pointer = { x: 0, y: 0, active: false };
    let width = 0, height = 0, nodes = [], rgb = '21, 85, 204', frame = null, onScreen = true;
    const spawn = () => ({
      x: Math.random() * width, y: Math.random() * height,
      vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3,
      r: Math.random() * 1.5 + .6, phase: Math.random() * Math.PI * 2,
    });
    const readColor = () => { rgb = getComputedStyle(root).getPropertyValue('--field-rgb').trim() || rgb; };
    function resize() {
      const bounds = hero.getBoundingClientRect();
      width = bounds.width; height = bounds.height;
      const dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(110, Math.max(26, width * height / 9000)));
      while (nodes.length < count) nodes.push(spawn());
      nodes.length = count;
      nodes.forEach(node => {
        if (node.x > width) node.x = Math.random() * width;
        if (node.y > height) node.y = Math.random() * height;
      });
      if (frame === null) draw(performance.now());
    }
    function draw(now) {
      const dark = root.dataset.theme === 'dark';
      ctx.clearRect(0, 0, width, height);
      for (const node of nodes) {
        if (pointer.active) {
          const dx = pointer.x - node.x, dy = pointer.y - node.y, distance = Math.hypot(dx, dy);
          if (distance < REACH && distance > 18) {
            const pull = .0009 * (1 - distance / REACH);
            node.vx += dx * pull; node.vy += dy * pull;
          }
        }
        node.vx = node.vx * .986 + (Math.random() - .5) * .014;
        node.vy = node.vy * .986 + (Math.random() - .5) * .014;
        node.x += node.vx; node.y += node.vy;
        if (node.x < -12) node.x = width + 12; else if (node.x > width + 12) node.x = -12;
        if (node.y < -12) node.y = height + 12; else if (node.y > height + 12) node.y = -12;
      }
      ctx.lineWidth = 1;
      const linkAlpha = dark ? .36 : .24;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 > LINK * LINK) continue;
          ctx.strokeStyle = `rgba(${rgb}, ${((1 - Math.sqrt(d2) / LINK) * linkAlpha).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      if (pointer.active) {
        const glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 150);
        glow.addColorStop(0, `rgba(${rgb}, ${dark ? .17 : .11})`);
        glow.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(pointer.x - 150, pointer.y - 150, 300, 300);
        for (const node of nodes) {
          const distance = Math.hypot(node.x - pointer.x, node.y - pointer.y);
          if (distance > REACH) continue;
          ctx.strokeStyle = `rgba(${rgb}, ${((1 - distance / REACH) * .55).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(node.x, node.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
        }
      }
      for (const node of nodes) {
        const twinkle = dark ? .62 + .38 * Math.sin(now * .0017 + node.phase) : .8 + .2 * Math.sin(now * .001 + node.phase);
        ctx.fillStyle = `rgba(${rgb}, ${((dark ? 1 : .72) * twinkle).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(node.x, node.y, dark ? node.r * 1.3 : node.r, 0, Math.PI * 2); ctx.fill();
      }
      frame = null;
      if (onScreen && !document.hidden && !reduce.matches) frame = requestAnimationFrame(draw);
    }
    const resume = () => { if (frame === null && onScreen && !document.hidden) frame = requestAnimationFrame(draw); };
    const pause = () => { if (frame !== null) cancelAnimationFrame(frame); frame = null; };
    hero.addEventListener('pointermove', event => {
      if (!finePointer.matches) return;
      const bounds = hero.getBoundingClientRect();
      pointer.x = event.clientX - bounds.left;
      pointer.y = event.clientY - bounds.top;
      pointer.active = true;
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { pointer.active = false; });
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      onScreen ? resume() : pause();
    }).observe(hero);
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()));
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
    else addEventListener('resize', resize, { passive: true });
    new MutationObserver(readColor).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    reduce.addEventListener('change', () => { if (reduce.matches) { pause(); canvas.remove(); } });
    readColor();
    resize();
    requestAnimationFrame(() => canvas.classList.add('is-live'));
  }
  if (hero && !reduce.matches && 'IntersectionObserver' in window) startField();

  /* ---------- One-time scroll reveals; content is visible again before printing ---------- */
  if (!reduce.matches && 'IntersectionObserver' in window) {
    const targets = [...document.querySelectorAll(
      'main > section:not(.hero) > .section-head, .bio-card, .timeline-card, .paper-card, .project-card, .simple-card'
    )];
    const settle = element => {
      element.classList.remove('reveal-pending', 'reveal-run');
      element.style.removeProperty('--reveal-delay');
    };
    const reveal = (element, order) => {
      element.style.setProperty('--reveal-delay', `${Math.min(order, 3) * 70}ms`);
      element.classList.add('reveal-run');
      requestAnimationFrame(() => element.classList.remove('reveal-pending'));
      setTimeout(() => settle(element), 1100 + Math.min(order, 3) * 70);
    };
    const observer = new IntersectionObserver(entries => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        reveal(entry.target, order++);
      }
    }, { rootMargin: '0px 0px 6% 0px', threshold: 0 });
    root.classList.add('kinetic-ready');
    targets.forEach(element => {
      const bounds = element.getBoundingClientRect();
      // Already on screen, above the fold, or hidden by a filter: leave it alone.
      if (bounds.bottom <= 0 || bounds.top < innerHeight * .9) return;
      element.classList.add('reveal-pending');
      observer.observe(element);
    });
    addEventListener('beforeprint', () => { observer.disconnect(); targets.forEach(settle); });
    reduce.addEventListener('change', () => { if (reduce.matches) { observer.disconnect(); targets.forEach(settle); } });
  }

  /* ---------- "/" jumps to publication search ---------- */
  const search = document.getElementById('pub-search');
  addEventListener('keydown', event => {
    if (event.key !== '/' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    if (!search || search.closest('[hidden]')) return;
    event.preventDefault();
    search.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' });
    search.focus({ preventScroll: true });
  });
})();
