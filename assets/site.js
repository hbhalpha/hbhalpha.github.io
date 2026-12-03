/* Bohan Hou — homepage behavior.
   Everything here enhances content that is already in the HTML: without this file
   every section, paper and link is still readable. Reduced motion stops the motion. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const THEME_KEY = 'bohan-homepage-theme';
  const EMAIL = 'bohanhou@foxmail.com';
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* ---------------------------------------------------------------- Theme */
  const themeToggle = $('#theme-toggle');
  const themeMeta = $('#theme-color-meta');
  const storedTheme = () => { try { return localStorage.getItem(THEME_KEY); } catch (_) { return null; } };
  function applyTheme(theme) {
    const light = theme === 'light';
    root.dataset.theme = light ? 'light' : 'dark';
    themeToggle?.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    themeToggle?.setAttribute('aria-pressed', String(!light));
    if (themeMeta) themeMeta.content = light ? '#f5f8fc' : '#09090b';
    document.dispatchEvent(new Event('themechange'));
  }
  function switchTheme(origin) {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(THEME_KEY, next); } catch (_) { /* this visit only */ }
    if (!document.startViewTransition || reduce.matches) { applyTheme(next); return; }
    // The new palette spreads out from the toggle as a circle.
    const box = origin?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : innerWidth - 40;
    const y = box ? box.top + box.height / 2 : 40;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.22,.61,.36,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  }
  applyTheme(root.dataset.theme);
  themeToggle?.addEventListener('click', () => switchTheme(themeToggle));
  matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', event => {
    if (!storedTheme()) applyTheme(event.matches ? 'light' : 'dark');
  });

  /* ------------------------------------------------------------ Toast/copy */
  const toast = $('#toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      showToast(`Copied ${EMAIL}`);
      return true;
    } catch (_) { return false; }
  }
  $$('[data-copy]').forEach(control => control.addEventListener('click', async event => {
    if (control.matches('a')) {
      event.preventDefault();
      if (!(await copyEmail())) location.href = `mailto:${EMAIL}`;
    } else if (!(await copyEmail())) {
      location.href = `mailto:${EMAIL}`;
    }
  }));

  /* -------------------------------------------------------------- Backdrop */
  const backdrop = $('.backdrop');

  /* ------------------------------------------------------------------- Sky */
  // Stars for the dark theme, on one canvas: they twinkle, shift a little with
  // scrolling, brighten near the pointer, and now and then one falls.
  // The flowing gold and cloud brushwork is CSS (.backdrop-flow).
  const skyPointer = { x: -999, y: -999 };
  (function initSky() {
    if (!backdrop) return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.className = 'backdrop-sky';
    backdrop.prepend(canvas);
    let seed = 20261130;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const stars = Array.from({ length: 170 }, (_, i) => ({
      x: random(), y: random(), r: .35 + Math.pow(random(), 3) * 1.3,
      alpha: .22 + random() * .65, speed: .4 + random() * 1.4, phase: random() * 6.2832, warm: i % 6 === 0,
    }));
    let width = 0, height = 0, dark = true, star = '232,238,255', warm = '220,184,112';
    let frame = null, last = 0, meteor = null, nextMeteor = 7;
    const rgb = name => {
      const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(getComputedStyle(root).getPropertyValue(name).trim());
      return m ? `${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)}` : null;
    };
    function restyle() {
      dark = root.dataset.theme !== 'light';
      star = rgb('--star') || star;
      warm = rgb('--flow') || warm;
    }
    function draw(now) {
      frame = null;
      const still = reduce.matches;
      if (!still && now - last < 40) { frame = requestAnimationFrame(draw); return; }
      last = now;
      ctx.clearRect(0, 0, width, height);
      if (!dark) return; // no stars by day; the loop restarts on a theme change
      const seconds = now * .001;
      const travelled = still ? 0 : scrollY;
      for (const s of stars) {
        const x = s.x * width;
        const y = ((s.y * height - travelled * (.015 + s.r * .03)) % height + height) % height;
        let alpha = s.alpha * (still ? .8 : .6 + .4 * Math.sin(seconds * s.speed + s.phase));
        const distance = Math.hypot(x - skyPointer.x, y - skyPointer.y);
        if (distance < 170) alpha = Math.min(1, alpha + (1 - distance / 170) * .7);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `rgb(${s.warm ? warm : star})`;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, 6.2832);
        ctx.fill();
      }
      if (!still) {
        if (!meteor && seconds > nextMeteor) meteor = { x: width * (.3 + random() * .65), y: height * random() * .3, born: seconds };
        if (meteor) {
          const age = (seconds - meteor.born) / .9;
          if (age >= 1) { meteor = null; nextMeteor = seconds + 10 + random() * 14; }
          else {
            const x = meteor.x - age * 260, y = meteor.y + age * 120;
            const tail = ctx.createLinearGradient(x, y, x + 90, y - 42);
            tail.addColorStop(0, `rgba(${star},${(.9 * Math.sin(age * Math.PI)).toFixed(3)})`);
            tail.addColorStop(1, `rgba(${star},0)`);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = tail;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 90, y - 42);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      if (!still && !document.hidden) frame = requestAnimationFrame(draw);
    }
    const kick = () => { if (frame === null) frame = requestAnimationFrame(draw); };
    function resize() {
      width = innerWidth;
      height = innerHeight;
      const ratio = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      restyle();
      kick();
    }
    addEventListener('resize', resize, { passive: true });
    document.addEventListener('themechange', () => { restyle(); kick(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    reduce.addEventListener?.('change', kick);
    resize();
  })();

  /* ------------------------------------------------------------ Navigation */
  const navShell = $('.nav-shell');
  const navLinks = $('#nav-links');
  const navToggle = $('#nav-toggle');
  function setMenu(open, returnFocus = false) {
    navLinks.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (!open && returnFocus) navToggle.focus();
  }
  navToggle?.addEventListener('click', () => setMenu(!navLinks.classList.contains('is-open')));
  navLinks?.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('click', event => {
    if (navLinks?.classList.contains('is-open') && !event.target.closest('.nav')) setMenu(false);
  });

  const spySections = ['journey', 'about', 'research', 'publications', 'contact'].map(id => document.getElementById(id)).filter(Boolean);
  const spyLinks = $$('a', navLinks);
  const timeline = $('#timeline');
  const timelineItems = $$('.tl-item');
  let scrollFrame = null;
  function onScroll() {
    scrollFrame = null;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    root.style.setProperty('--progress', (scrollY / max).toFixed(4));
    navShell?.classList.toggle('is-scrolled', scrollY > 24);
    const line = innerHeight * .35;
    let current = '';
    for (const section of spySections) if (section.getBoundingClientRect().top <= line) current = section.id;
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) current = spySections.at(-1)?.id || current;
    spyLinks.forEach(link => {
      if (current && link.getAttribute('href') === `#${current}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (timeline) {
      const box = timeline.getBoundingClientRect();
      const progress = clamp((innerHeight * .6 - box.top) / Math.max(1, box.height), 0, 1);
      timeline.style.setProperty('--tl-progress', progress.toFixed(3));
      timelineItems.forEach(item => item.classList.toggle('is-lit', item.getBoundingClientRect().top < innerHeight * .6));
    }
  }
  const requestScroll = () => { if (scrollFrame === null) scrollFrame = requestAnimationFrame(onScroll); };
  addEventListener('scroll', requestScroll, { passive: true });
  addEventListener('resize', requestScroll, { passive: true });
  onScroll();

  /* ----------------------------------------------- Featured research loops */
  const highlightVideos = $$('#research .tile-media.is-video video');
  if (highlightVideos.length && 'IntersectionObserver' in window) {
    const players = new Map(highlightVideos.map(video => {
      const control = document.createElement('button');
      const project = video.getAttribute('aria-label').split(':')[0];
      control.type = 'button';
      control.className = 'highlight-playback';
      video.after(control);
      video.controls = false;
      video.muted = true;
      let visible = false;
      let viewerChoice = null;

      function updateControl() {
        const label = `${video.paused ? 'Play' : 'Pause'} ${project} video`;
        control.dataset.playing = String(!video.paused);
        control.setAttribute('aria-label', label);
        control.title = label;
      }

      function play() {
        video.play().catch(updateControl);
      }

      function sync() {
        const shouldPlay = visible && !document.hidden && (viewerChoice ?? !reduce.matches);
        if (shouldPlay && video.paused) play();
        if (!shouldPlay && !video.paused) video.pause();
        updateControl();
      }

      control.addEventListener('click', () => {
        viewerChoice = video.paused;
        if (viewerChoice) play();
        else video.pause();
        updateControl();
      });
      video.addEventListener('play', updateControl);
      video.addEventListener('pause', updateControl);
      video.addEventListener('error', updateControl);
      updateControl();
      return [video, {
        setVisible(value) { visible = value; sync(); },
        sync,
      }];
    }));
    const observeVideos = new IntersectionObserver(entries => {
      entries.forEach(entry => players.get(entry.target).setVisible(entry.isIntersecting && entry.intersectionRatio >= .32));
    }, { threshold: .32 });
    highlightVideos.forEach(video => observeVideos.observe(video));
    const syncVideos = () => players.forEach(player => player.sync());
    document.addEventListener('visibilitychange', syncVideos);
    reduce.addEventListener('change', syncVideos);
  } else if (!reduce.matches) {
    highlightVideos.forEach(video => { video.autoplay = true; });
  }

  /* ------------------------------------------------- Pointer: tile highlight */
  let glowFrame = null, pointerX = 0, pointerY = 0, spotTarget = null;
  const watchers = []; // robots whose eyes follow the pointer
  function paintPointer() {
    glowFrame = null;
    skyPointer.x = pointerX;
    skyPointer.y = pointerY;
    for (const bot of watchers) {
      const box = bot.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) continue;
      const dx = pointerX - (box.left + box.width / 2), dy = pointerY - (box.top + box.height * .38);
      const distance = Math.hypot(dx, dy) || 1, reach = Math.min(1, distance / 90) * 2.4;
      bot.style.setProperty('--ex', `${(dx / distance * reach).toFixed(2)}px`);
      bot.style.setProperty('--ey', `${(dy / distance * reach).toFixed(2)}px`);
    }
    if (spotTarget) {
      const box = spotTarget.getBoundingClientRect();
      spotTarget.style.setProperty('--mx', `${pointerX - box.left}px`);
      spotTarget.style.setProperty('--my', `${pointerY - box.top}px`);
    }
  }
  document.addEventListener('pointermove', event => {
    if (!finePointer.matches || event.pointerType === 'touch') return;
    pointerX = event.clientX; pointerY = event.clientY;
    spotTarget = event.target instanceof Element ? event.target.closest('.tile') : null;
    if (glowFrame === null) glowFrame = requestAnimationFrame(paintPointer);
  }, { passive: true });

  const portrait = $('[data-tilt]');
  const frame = portrait && $('.portrait-frame', portrait);
  if (portrait && frame) {
    portrait.addEventListener('pointermove', event => {
      if (!finePointer.matches || reduce.matches) return;
      const box = portrait.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width, py = (event.clientY - box.top) / box.height;
      frame.style.setProperty('--ry', `${(px - .5) * 8}deg`);
      frame.style.setProperty('--rx', `${(.5 - py) * 7}deg`);
    });
    portrait.addEventListener('pointerleave', () => { ['--rx', '--ry'].forEach(name => frame.style.setProperty(name, '0deg')); });
  }

  /* ---------------------------------------------------------- Image states */
  $$('img.original-asset').forEach(img => {
    const holder = img.closest('.paper-thumb, .portrait-frame, .tl-logo');
    if (!holder) return;
    const setState = state => { holder.dataset.imageState = state; };
    if (img.complete && img.naturalWidth) { setState('ready'); return; }
    if (img.complete) { setState('error'); return; }
    setState('loading');
    img.addEventListener('load', () => setState('ready'), { once: true });
    img.addEventListener('error', () => setState('error'), { once: true });
  });

  /* ---------------------------------------------------- Publication filters */
  const cards = $$('.paper-card');
  const topicButtons = $$('.topic-filter');
  const roleButtons = $$('.role-filter');
  const search = $('#pub-search');
  const countLabel = $('#result-count');
  const resetButton = $('#reset-filters');
  const empty = $('#empty-results');
  const normalize = value => value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  const searchable = new Map(cards.map(card => [card, normalize(`${card.textContent} ${card.dataset.searchAlias || ''}`)]));
  const cardTopics = new Map(cards.map(card => [card, (card.dataset.topics || '').split(/\s+/)]));
  const validTopics = new Set(topicButtons.map(button => button.dataset.filter));
  const leadRoles = ['first', 'co-first', 'core'];
  let activeTopic = 'selected', activeRole = 'all', searchTimer = null, filtersReady = false;
  const matchesTopic = (card, topic) => topic === 'selected' ? card.dataset.selected === 'true' : topic === 'all' || cardTopics.get(card).includes(topic);
  const matchesRole = (card, role) => role === 'all' || (role === 'lead' ? leadRoles.includes(card.dataset.authorRole) : card.dataset.authorRole === role);
  function applyFilters({ animate = true } = {}) {
    clearTimeout(searchTimer); searchTimer = null;
    const words = normalize(search?.value || '').split(' ').filter(Boolean);
    const matchesQuery = card => words.every(word => searchable.get(card).includes(word));
    let shown = 0;
    const revealed = [];
    cards.forEach(card => {
      const visible = matchesQuery(card) && matchesTopic(card, activeTopic) && matchesRole(card, activeRole);
      if (visible && card.hidden) revealed.push(card);
      card.hidden = !visible;
      if (visible) shown += 1;
    });
    // Each facet counts against the search and the other facet, never itself.
    topicButtons.forEach(button => {
      const count = cards.filter(card => matchesQuery(card) && matchesRole(card, activeRole) && matchesTopic(card, button.dataset.filter)).length;
      button.querySelector('.filter-count').textContent = String(count);
      button.setAttribute('aria-pressed', String(button.dataset.filter === activeTopic));
      button.disabled = count === 0 && button.dataset.filter !== activeTopic;
    });
    roleButtons.forEach(button => {
      const count = cards.filter(card => matchesQuery(card) && matchesTopic(card, activeTopic) && matchesRole(card, button.dataset.roleFilter)).length;
      button.querySelector('.filter-count').textContent = String(count);
      button.setAttribute('aria-pressed', String(button.dataset.roleFilter === activeRole));
      button.disabled = count === 0 && button.dataset.roleFilter !== activeRole;
    });
    if (countLabel) {
      countLabel.textContent = activeTopic === 'selected' ? `${shown} selected publications`
        : shown === cards.length ? `${shown} publications` : `${shown} of ${cards.length} publications`;
    }
    if (resetButton) resetButton.hidden = !words.length && ['all', 'selected'].includes(activeTopic) && activeRole === 'all';
    if (empty) empty.hidden = shown !== 0;
    if (animate && filtersReady && !reduce.matches) {
      revealed.slice(0, 8).forEach((card, index) => {
        card.classList.add('is-visible');
        card.animate?.([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
          { duration: 520, delay: index * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      });
    } else revealed.forEach(card => card.classList.add('is-visible'));
  }
  function resetFilters() { activeTopic = 'all'; activeRole = 'all'; if (search) search.value = ''; applyFilters(); }
  topicButtons.forEach(button => button.addEventListener('click', () => { activeTopic = button.dataset.filter; applyFilters(); }));
  roleButtons.forEach(button => button.addEventListener('click', () => { activeRole = button.dataset.roleFilter; applyFilters(); }));
  search?.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(applyFilters, 140); });
  resetButton?.addEventListener('click', () => { resetFilters(); search?.focus(); });
  $('#empty-reset')?.addEventListener('click', () => { resetFilters(); search?.focus(); });
  $$('a[data-topic]').forEach(link => link.addEventListener('click', () => {
    if (!validTopics.has(link.dataset.topic)) return;
    activeTopic = link.dataset.topic; activeRole = 'all'; if (search) search.value = ''; applyFilters();
  }));
  if (cards.length) {
    $('#pub-controls').hidden = false;
    $('#results-row').hidden = false;
    applyFilters({ animate: false });
    filtersReady = true;
  }
  root.classList.remove('selected-pending');

  // Links to a paper reveal it even if the current filters hid it.
  function revealTarget(id) {
    const target = document.getElementById(id);
    if (target?.classList.contains('paper-card') && target.hidden) resetFilters();
    return target;
  }
  document.addEventListener('click', event => {
    const anchor = event.target instanceof Element && event.target.closest('a[href^="#paper-"]');
    if (anchor) revealTarget(anchor.getAttribute('href').slice(1));
  });
  function revealHash() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
    if (!id.startsWith('paper-')) return;
    const target = document.getElementById(id);
    if (target?.hidden) { revealTarget(id); target.scrollIntoView({ block: 'start' }); }
  }
  addEventListener('hashchange', revealHash);
  revealHash();

  // Complete author lists when printing.
  let reopened = [];
  addEventListener('beforeprint', () => { reopened = $$('.author-details:not([open])'); reopened.forEach(details => { details.open = true; }); });
  addEventListener('afterprint', () => { reopened.forEach(details => { details.open = false; }); reopened = []; });

  /* ------------------------------------------------------- Impact numbers */
  const journals = cards.filter(card => card.dataset.kind === 'journal');
  const impact = {
    total: cards.length,
    lead: cards.filter(card => leadRoles.includes(card.dataset.authorRole)).length,
    neurips: cards.filter(card => /neurips/i.test(card.dataset.venue || '')).length,
    journal: journals.length,
  };
  const journalLabel = $('[data-impact-label="journal"]');
  const venues = [...new Set(journals.map(card => card.dataset.venue).filter(Boolean))];
  if (journalLabel && venues.length) journalLabel.textContent = `Journal articles · ${venues.join(', ')}`;
  const impactValues = $$('[data-impact]').filter(el => Number.isFinite(impact[el.dataset.impact]));
  impactValues.forEach(el => { el.textContent = String(impact[el.dataset.impact]); });
  const statsBand = $('.stats');
  if (statsBand && !reduce.matches && 'IntersectionObserver' in window) {
    // True values stay in the page until the band is about to be seen.
    const zero = () => impactValues.forEach(el => { el.textContent = '0'; el.closest('.stat')?.style.setProperty('--impact-progress', '0'); });
    const count = () => {
      const began = performance.now();
      impactValues.forEach((el, index) => {
        const target = impact[el.dataset.impact];
        const holder = el.closest('.stat');
        const tick = now => {
          const t = clamp((now - began - 500 - index * 120) / 1500, 0, 1);
          const eased = t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
          el.textContent = String(Math.round(target * eased));
          holder?.style.setProperty('--impact-progress', eased.toFixed(3));
          if (t < 1) requestAnimationFrame(tick); else holder?.style.removeProperty('--impact-progress');
        };
        requestAnimationFrame(tick);
      });
    };
    let primed = false;
    const prime = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      prime.disconnect(); primed = true; zero();
    }, { rootMargin: '0px 0px 240px 0px' });
    const start = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      start.disconnect(); prime.disconnect();
      if (!primed) zero();
      count();
    }, { threshold: .3 });
    prime.observe(statsBand); start.observe(statsBand);
    addEventListener('beforeprint', () => { prime.disconnect(); start.disconnect(); impactValues.forEach(el => { el.textContent = String(impact[el.dataset.impact]); }); });
  }

  /* ---------------------------------------------------------------- Reveal */
  cards.forEach(card => card.classList.add('reveal'));
  // Headings rise word by word and the name letter by letter. The readable text
  // stays in one piece for assistive technology; the split copy is hidden from it.
  function splitText(element, byLetter) {
    const label = element.textContent.replace(/\s+/g, ' ').trim();
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    let index = 0;
    for (const text of texts) {
      const pieces = document.createDocumentFragment();
      for (const part of text.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { pieces.append(' '); continue; }
        const word = document.createElement('span');
        word.className = 'w';
        for (const unit of byLetter ? [...part] : [part]) {
          const inner = document.createElement('span');
          if (byLetter) inner.className = 'c';
          inner.textContent = unit;
          inner.style.setProperty('--i', String(index++));
          word.append(inner);
        }
        pieces.append(word);
      }
      text.replaceWith(pieces);
    }
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    visual.append(...element.childNodes);
    const spoken = document.createElement('span');
    spoken.className = 'sr-only';
    spoken.textContent = label;
    element.append(spoken, visual);
  }
  if (!reduce.matches && 'IntersectionObserver' in window) {
    $$('.section-head h2, .contact-title').forEach(heading => splitText(heading, false));
    const name = $('.hero-name-en');
    if (name) splitText(name, true);
  }
  const revealables = $$('.reveal');
  const heroReveals = new Set($$('.hero .reveal'));
  if (!reduce.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        entry.target.style.setProperty('--reveal-delay', `${Math.min(order++, 5) * 70}ms`);
        const shown = entry.target;
        shown.classList.add('is-visible');
        setTimeout(() => { shown.style.removeProperty('--reveal-delay'); shown.classList.remove('reveal'); }, 2000);
      }
    }, { rootMargin: '0px 0px 6% 0px' });
    revealables.forEach(el => {
      const box = el.getBoundingClientRect();
      // On screen, above the fold, hidden by a filter, or part of the hero (CSS animates it): show now.
      if (heroReveals.has(el)) el.classList.add('is-visible');
      else if (box.bottom <= 0 || box.top < innerHeight * .92) { el.classList.add('is-visible'); el.classList.remove('reveal'); }
      else observer.observe(el);
    });
    root.classList.add('reveal-ready');
    addEventListener('beforeprint', () => revealables.forEach(el => el.classList.add('is-visible')));
  } else revealables.forEach(el => el.classList.add('is-visible'));

  /* ------------------------------------------------------ Command palette */
  const palette = $('#palette');
  const paletteInput = $('#palette-input');
  const paletteList = $('#palette-list');
  const paletteOpener = $('#palette-open');
  let paletteItems = [], filteredItems = [], activeIndex = 0, lastFocus = null;
  function goTo(id) {
    const target = revealTarget(id) || document.getElementById(id);
    if (!target) return;
    history.pushState(null, '', `#${id}`);
    target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
  }
  function buildPalette() {
    const sections = [['journey', 'Education & experience'], ['about', 'About'], ['research', 'Featured research'], ['publications', 'Publications'], ['honors', 'Honors'], ['contact', 'Contact']];
    paletteItems = [
      ...sections.map(([id, label]) => ({ group: 'Sections', label, hint: `#${id}`, icon: '§', run: () => goTo(id) })),
      ...cards.map(card => {
        const title = ($('.paper-title', card)?.textContent || card.id).trim();
        return { group: 'Papers', label: title, hint: card.dataset.venue || '', icon: '¶', keywords: card.dataset.searchAlias || '', run: () => goTo(card.id) };
      }),
      { group: 'Actions', label: 'Toggle light / dark theme', hint: 'Theme', icon: '◐', run: () => switchTheme(themeToggle) },
      { group: 'Actions', label: `Copy email address`, hint: EMAIL, icon: '@', run: () => { copyEmail().then(ok => { if (!ok) location.href = `mailto:${EMAIL}`; }); } },
      { group: 'Actions', label: 'Show all publications', hint: 'Filters', icon: '≡', run: () => { resetFilters(); goTo('publications'); } },
      { group: 'Links', label: 'Google Scholar', hint: 'scholar.google.com', icon: '↗', run: () => { location.href = 'https://scholar.google.com.hk/citations?hl=zh-CN&pli=1&user=RLW64pQAAAAJ'; } },
      { group: 'Links', label: 'GitHub', hint: 'github.com/hbhalpha', icon: '↗', run: () => { location.href = 'https://github.com/hbhalpha'; } },
    ];
  }
  function renderPalette() {
    const words = normalize(paletteInput.value).split(' ').filter(Boolean);
    filteredItems = paletteItems.filter(item => {
      const haystack = normalize(`${item.label} ${item.hint} ${item.keywords || ''} ${item.group}`);
      return words.every(word => haystack.includes(word));
    });
    activeIndex = clamp(activeIndex, 0, Math.max(0, filteredItems.length - 1));
    paletteList.replaceChildren();
    if (!filteredItems.length) {
      const none = document.createElement('li');
      none.className = 'palette-empty'; none.textContent = 'No matches';
      paletteList.append(none);
      paletteInput.removeAttribute('aria-activedescendant');
      return;
    }
    let group = '';
    filteredItems.forEach((item, index) => {
      if (item.group !== group) {
        group = item.group;
        const heading = document.createElement('li');
        heading.className = 'palette-group'; heading.setAttribute('role', 'presentation'); heading.textContent = group;
        paletteList.append(heading);
      }
      const row = document.createElement('li');
      row.className = 'palette-item'; row.id = `palette-option-${index}`;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(index === activeIndex));
      const icon = document.createElement('span'); icon.className = 'palette-item-icon'; icon.textContent = item.icon; icon.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span'); text.className = 'palette-item-text'; text.textContent = item.label;
      const hint = document.createElement('span'); hint.className = 'palette-item-hint'; hint.textContent = item.hint;
      row.append(icon, text, hint);
      row.addEventListener('pointermove', () => { if (activeIndex !== index) { activeIndex = index; markActive(); } });
      row.addEventListener('click', () => runItem(index));
      paletteList.append(row);
    });
    markActive();
  }
  function markActive() {
    $$('.palette-item', paletteList).forEach(row => row.setAttribute('aria-selected', String(row.id === `palette-option-${activeIndex}`)));
    const current = $(`#palette-option-${activeIndex}`);
    if (current) { paletteInput.setAttribute('aria-activedescendant', current.id); current.scrollIntoView({ block: 'nearest' }); }
  }
  function runItem(index) {
    const item = filteredItems[index];
    if (!item) return;
    closePalette(false);
    item.run();
  }
  function openPalette() {
    if (!palette || !palette.hidden) return;
    if (!paletteItems.length) buildPalette();
    lastFocus = document.activeElement;
    palette.hidden = false;
    paletteInput.value = ''; activeIndex = 0;
    renderPalette();
    paletteInput.focus();
    document.body.style.overflow = 'hidden';
  }
  function closePalette(restore = true) {
    if (!palette || palette.hidden) return;
    palette.hidden = true;
    document.body.style.overflow = '';
    if (restore && lastFocus instanceof HTMLElement) lastFocus.focus();
  }
  paletteOpener?.addEventListener('click', openPalette);
  palette?.addEventListener('click', event => { if (event.target.closest('[data-close]')) closePalette(); });
  paletteInput?.addEventListener('input', () => { activeIndex = 0; renderPalette(); });
  paletteInput?.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); activeIndex = (activeIndex + 1) % Math.max(1, filteredItems.length); markActive(); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); activeIndex = (activeIndex - 1 + filteredItems.length) % Math.max(1, filteredItems.length); markActive(); }
    else if (event.key === 'Enter') { event.preventDefault(); runItem(activeIndex); }
    else if (event.key === 'Tab') event.preventDefault();
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
    $$('.nav-kbd, .footer-hint kbd').forEach(kbd => { kbd.textContent = '⌘K'; });
    paletteOpener?.setAttribute('aria-label', 'Quick search (⌘K)');
  }

  document.addEventListener('keydown', event => {
    const typing = event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]');
    if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      palette?.hidden ? openPalette() : closePalette();
    } else if (event.key === 'Escape') {
      if (palette && !palette.hidden) closePalette();
      else if (navLinks?.classList.contains('is-open')) setMenu(false, true);
    } else if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey && search && !search.closest('[hidden]')) {
      event.preventDefault();
      search.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' });
      search.focus({ preventScroll: true });
    }
  });

  /* ---------------------------------------------------------------- Robots */
  // Small line-drawn robots. Purely decorative: hidden from assistive tech,
  // absent without JavaScript, and still under reduced motion.
  const BOT_SVG = `<svg viewBox="0 0 64 72" focusable="false">
    <g class="bot-leg bot-leg-l"><path d="M26 62v8h-4"/></g>
    <g class="bot-leg bot-leg-r"><path d="M38 62v8h4"/></g>
    <g class="bot-arm bot-arm-l"><path d="M19 50l-8 7"/></g>
    <g class="bot-arm bot-arm-r"><path d="M45 50l8 7"/></g>
    <rect class="bot-fill" x="19" y="45" width="26" height="18" rx="7"/>
    <circle class="bot-light" cx="32" cy="54" r="2.2"/>
    <path d="M32 41v4"/>
    <g class="bot-head">
      <path d="M32 14V7"/>
      <circle class="bot-tip" cx="32" cy="5" r="2.6"/>
      <rect class="bot-fill" x="12" y="14" width="40" height="27" rx="10"/>
      <path d="M8 24v7M56 24v7"/>
      <g class="bot-eyes"><circle cx="25" cy="27.5" r="3"/><circle cx="39" cy="27.5" r="3"/></g>
    </g>
  </svg>`;
  function makeBot(kind) {
    const bot = document.createElement('span');
    bot.className = `bot bot-${kind}`;
    bot.setAttribute('aria-hidden', 'true');
    bot.innerHTML = BOT_SVG;
    return bot;
  }
  function replay(element, name, duration) {
    element.classList.remove(name);
    void element.offsetWidth; // restart the CSS animation
    element.classList.add(name);
    setTimeout(() => element.classList.remove(name), duration);
  }
  // 1. The greeter stands on the stats line, watches the pointer and talks when clicked.
  const greeterSlot = $('[data-bot="greeter"]');
  if (greeterSlot) {
    const bot = makeBot('greeter');
    const say = document.createElement('span');
    say.className = 'bot-say';
    bot.append(say);
    greeterSlot.replaceWith(bot);
    watchers.push(bot);
    const shortcut = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K';
    const lines = matchMedia('(hover: none)').matches
      ? ['Hi!', 'Beep boop.', 'Tap the model ↑', 'Papers are below ↓']
      : ['Hi!', 'Beep boop.', `Try ${shortcut}`, 'Click the model ↑', 'Papers are below ↓'];
    let line = 0, quiet = null;
    const speak = () => {
      say.textContent = lines[line++ % lines.length];
      bot.classList.add('is-saying');
      clearTimeout(quiet);
      quiet = setTimeout(() => bot.classList.remove('is-saying'), 2600);
      replay(bot, 'is-waving', 1500);
    };
    bot.addEventListener('click', () => { speak(); replay(bot, 'is-jumping', 560); });
    if (!reduce.matches) setTimeout(speak, 1600);
  }
  // 2. The rider travels down the timeline with the reading position.
  if (timeline) {
    const rider = document.createElement('li');
    rider.className = 'tl-rider';
    rider.setAttribute('aria-hidden', 'true');
    rider.setAttribute('role', 'presentation');
    const bot = makeBot('rider');
    bot.style.setProperty('--ey', '1.6px');
    rider.append(bot);
    timeline.append(rider);
  }
  // 3. The walker patrols the footer line; it hops when clicked.
  const walkerTrack = $('[data-bot="walker"]');
  if (walkerTrack) {
    const bot = makeBot('walker');
    walkerTrack.append(bot);
    bot.addEventListener('click', () => replay(bot, 'is-jumping', 560));
  }
  // 4. A puzzled one keeps you company when no paper matches.
  $('[data-bot="confused"]')?.replaceWith(makeBot('confused'));

  /* ------------------------------------------------- Hero: embodied loop */
  initWorld();
  function initWorld() {
    const canvas = $('#world-canvas');
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const stageButtons = $$('.hud-stages button');
    const stageWords = $$('.stage-word');
    const compact = matchMedia('(max-width: 640px)').matches;
    const N = compact ? 1200 : 2100;
    const HOLD = 5600, MORPH = 1900;

    // Deterministic noise so every visit draws the same shapes.
    let seed = 20261129;
    const rand = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

    // Stage 0 — perceive: a sphere, like an eye taking in the world.
    const sphere = new Float32Array(N * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), phi = i * golden;
      sphere.set([Math.cos(phi) * r * .95, y * .95, Math.sin(phi) * r * .95], i * 3);
    }
    // Stage 1 — reason: a trefoil-like torus knot, loops of thought.
    const knot = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2, p = 2, q = 3;
      const r = Math.cos(q * t) + 2.1;
      const jitter = () => (rand() - .5) * .16;
      knot.set([r * Math.cos(p * t) / 3.1 + jitter(), -Math.sin(q * t) / 2.2 + jitter(), r * Math.sin(p * t) / 3.1 + jitter()], i * 3);
    }
    // Stage 2 — imagine: a living terrain, the world model's dream (y is animated).
    const side = Math.ceil(Math.sqrt(N));
    const terrain = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const gx = i % side, gz = Math.floor(i / side);
      terrain.set([(gx / (side - 1) - .5) * 2.3, 0, (gz / (side - 1) - .5) * 2.3], i * 3);
    }
    const terrainHeight = (x, z, t) => .2 * Math.sin(x * 3.1 + t * .0011) * Math.cos(z * 2.7 - t * .0009) + .1 * Math.sin((x + z) * 5 + t * .0016);
    // Stage 3 — act: a robot arm whose joints move every frame.
    const parts = [
      { kind: 'disc', share: .13 }, { kind: 'seg', from: 'base', to: 'shoulder', r: .15, share: .1 },
      { kind: 'ball', at: 'shoulder', r: .2, share: .08 }, { kind: 'seg', from: 'shoulder', to: 'elbow', r: .12, share: .21 },
      { kind: 'ball', at: 'elbow', r: .15, share: .07 }, { kind: 'seg', from: 'elbow', to: 'wrist', r: .1, share: .19 },
      { kind: 'ball', at: 'wrist', r: .11, share: .06 }, { kind: 'seg', from: 'wrist', to: 'tipA', r: .045, share: .08 },
      { kind: 'seg', from: 'wrist', to: 'tipB', r: .045, share: .08 },
    ];
    const armPart = new Uint8Array(N), armA = new Float32Array(N), armB = new Float32Array(N), armC = new Float32Array(N);
    {
      let index = 0;
      parts.forEach((part, partIndex) => {
        const count = partIndex === parts.length - 1 ? N - index : Math.round(part.share * N);
        for (let k = 0; k < count && index < N; k++, index++) {
          armPart[index] = partIndex;
          if (part.kind === 'ball') { const u = rand() * 2 - 1, a = rand() * Math.PI * 2; armA[index] = u; armB[index] = a; }
          else if (part.kind === 'disc') { armA[index] = Math.sqrt(rand()); armB[index] = rand() * Math.PI * 2; armC[index] = rand(); }
          else { armA[index] = rand(); armB[index] = rand() * Math.PI * 2; }
        }
      });
    }
    function armJoints(t) {
      const sway = Math.sin(t * .0007) * .55;
      const a1 = 1.05 + Math.sin(t * .0011) * .3;
      const a2 = a1 - 1.75 + Math.sin(t * .0015 + 1) * .35;
      const a3 = a2 - .35;
      const grip = .07 + Math.sin(t * .003) * .045;
      const S = [0, -.25, 0];
      const E = [S[0] + Math.cos(a1) * .82, S[1] + Math.sin(a1) * .82, 0];
      const W = [E[0] + Math.cos(a2) * .6, E[1] + Math.sin(a2) * .6, 0];
      const tip = [W[0] + Math.cos(a3) * .28, W[1] + Math.sin(a3) * .28];
      const joints = { base: [0, -.92, 0], shoulder: S, elbow: E, wrist: W, tipA: [tip[0], tip[1], grip], tipB: [tip[0], tip[1], -grip] };
      // Centre the reach and turn the whole arm about its base.
      const cos = Math.cos(sway), sin = Math.sin(sway);
      for (const key in joints) {
        const [x, y, z] = joints[key];
        const cx = x - .35;
        joints[key] = [cx * cos - z * sin, y, cx * sin + z * cos];
      }
      return { joints, cos, sin };
    }
    function armPoint(i, j, out, offset) {
      const part = parts[armPart[i]];
      const { joints } = j;
      if (part.kind === 'disc') {
        const r = armA[i] * .5, a = armB[i];
        const base = joints.base;
        out[offset] = base[0] + Math.cos(a) * r; out[offset + 1] = -.95 + armC[i] * .08; out[offset + 2] = base[2] + Math.sin(a) * r;
        return;
      }
      if (part.kind === 'ball') {
        const c = joints[part.at], u = armA[i], a = armB[i], s = Math.sqrt(1 - u * u);
        out[offset] = c[0] + s * Math.cos(a) * part.r; out[offset + 1] = c[1] + u * part.r; out[offset + 2] = c[2] + s * Math.sin(a) * part.r;
        return;
      }
      const A = joints[part.from], B = joints[part.to];
      const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
      const length = Math.hypot(dx, dy, dz) || 1;
      const ax = dx / length, ay = dy / length, az = dz / length;
      // Any vector not parallel to the axis gives a stable frame around the segment.
      let ux = -ay, uy = ax, uz = 0;
      const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
      const s = armA[i], a = armB[i], c = Math.cos(a) * part.r, d = Math.sin(a) * part.r;
      out[offset] = A[0] + dx * s + ux * c + vx * d;
      out[offset + 1] = A[1] + dy * s + uy * c + vy * d;
      out[offset + 2] = A[2] + dz * s + uz * c + vz * d;
    }

    const position = new Float32Array(N * 3);
    const from = new Float32Array(N * 3);
    const target = new Float32Array(N * 3);
    const delay = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      // Start as a wide cloud that condenses into the first stage.
      const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = 1.6 + rand() * 1.4, s = Math.sqrt(1 - u * u);
      position.set([s * Math.cos(a) * r, u * r, s * Math.sin(a) * r], i * 3);
      delay[i] = rand() * .35;
    }
    from.set(position);
    const sx = new Float32Array(N), sy = new Float32Array(N), size = new Float32Array(N), bucket = new Uint8Array(N);
    const BUCKETS = 8;
    let stage = 0, stageClock = performance.now(), morphClock = stageClock, morphLength = 2400;
    let width = 0, height = 0, dpr = 1, running = false, frameId = null, onScreen = true;
    let yaw = 0, pitch = -.35, aimYaw = 0, aimPitch = 0, hover = null;
    let colors = [];

    function readColors() {
      const style = getComputedStyle(root);
      const hex = name => {
        const value = style.getPropertyValue(name).trim();
        const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(value);
        return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [120, 120, 255];
      };
      const light = root.dataset.theme === 'light';
      const stops = [hex('--p-far'), hex('--p-mid'), hex('--p-near')];
      colors = Array.from({ length: BUCKETS }, (_, k) => {
        const t = k / (BUCKETS - 1);
        const [c0, c1, w] = t < .5 ? [stops[0], stops[1], t * 2] : [stops[1], stops[2], (t - .5) * 2];
        const rgb = c0.map((v, n) => Math.round(v + (c1[n] - v) * w));
        const alpha = light ? .3 + t * .6 : .28 + t * .62;
        return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
      });
    }
    function setStage(next, now = performance.now()) {
      from.set(position);
      stage = next;
      stageClock = now; morphClock = now; morphLength = MORPH;
      stageButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.stage) === stage)));
      stageWords.forEach(word => word.classList.toggle('is-active', Number(word.dataset.stage) === stage));
      if (!running) draw(now);
    }
    function fillTarget(now) {
      if (stage === 0) target.set(sphere);
      else if (stage === 1) target.set(knot);
      else if (stage === 2) {
        for (let i = 0; i < N; i++) {
          const o = i * 3, x = terrain[o], z = terrain[o + 2];
          target[o] = x; target[o + 1] = terrainHeight(x, z, now) - .1; target[o + 2] = z;
        }
      } else {
        const joints = armJoints(now);
        for (let i = 0; i < N; i++) armPoint(i, joints, target, i * 3);
      }
    }
    function resize() {
      const box = canvas.getBoundingClientRect();
      width = box.width; height = box.height;
      dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) draw(performance.now());
    }
    function draw(now) {
      frameId = null;
      const elapsed = now - morphClock;
      fillTarget(now);
      for (let i = 0; i < N; i++) {
        const t = clamp((elapsed / morphLength - delay[i]) / .65, 0, 1);
        const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const o = i * 3;
        position[o] = from[o] + (target[o] - from[o]) * e;
        position[o + 1] = from[o + 1] + (target[o + 1] - from[o + 1]) * e;
        position[o + 2] = from[o + 2] + (target[o + 2] - from[o + 2]) * e;
      }
      // Camera: slow orbit, steered by the pointer.
      const basePitch = stage === 2 ? -.62 : stage === 3 ? -.18 : -.32;
      yaw += ((reduce.matches ? .6 : now * .00016) + aimYaw - yaw) * .06;
      pitch += (basePitch + aimPitch - pitch) * .06;
      const cy = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const R = Math.min(width, height) * .36, centerX = width / 2, centerY = height * .45, fov = 3.2;
      for (let i = 0; i < N; i++) {
        const o = i * 3;
        const x = position[o], y = position[o + 1], z = position[o + 2];
        const x1 = x * cy - z * syw, z1 = x * syw + z * cy;
        const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const scale = fov / (fov + z2);
        let px = centerX + x1 * R * scale, py = centerY - y2 * R * scale;
        if (hover) {
          const dx = px - hover.x, dy = py - hover.y, d = Math.hypot(dx, dy);
          if (d < 80 && d > .01) { const push = (1 - d / 80) * 22; px += dx / d * push; py += dy / d * push; }
        }
        sx[i] = px; sy[i] = py;
        const depth = clamp((1.4 - z2) / 2.8, 0, 1);
        size[i] = (.7 + depth * 1.9) * (compact ? .9 : 1);
        bucket[i] = Math.min(BUCKETS - 1, Math.floor(depth * BUCKETS));
      }
      ctx.clearRect(0, 0, width, height);
      const light = root.dataset.theme === 'light';
      ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
      for (let b = 0; b < BUCKETS; b++) {
        ctx.fillStyle = colors[b];
        for (let i = 0; i < N; i++) {
          if (bucket[i] !== b) continue;
          const s = size[i];
          ctx.fillRect(sx[i] - s / 2, sy[i] - s / 2, s, s);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      // Stage timing and the progress bar under the active HUD button.
      const cycle = HOLD + MORPH;
      const progress = clamp((now - stageClock) / cycle, 0, 1);
      const activeButton = stageButtons[stage];
      activeButton?.style.setProperty('--stage-progress', progress.toFixed(3));
      if (!reduce.matches && progress >= 1) setStage((stage + 1) % 4, now);
      if (running) frameId = requestAnimationFrame(draw);
    }
    function play() {
      if (running || reduce.matches || !onScreen || document.hidden) return;
      running = true;
      frameId = requestAnimationFrame(draw);
    }
    function pause() {
      running = false;
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
    }
    stageButtons.forEach(button => button.addEventListener('click', () => setStage(Number(button.dataset.stage))));
    canvas.addEventListener('click', () => setStage((stage + 1) % 4));
    canvas.addEventListener('pointermove', event => {
      const box = canvas.getBoundingClientRect();
      const nx = (event.clientX - box.left) / box.width - .5, ny = (event.clientY - box.top) / box.height - .5;
      aimYaw = nx * .9; aimPitch = ny * .5;
      hover = event.pointerType === 'mouse' ? { x: event.clientX - box.left, y: event.clientY - box.top } : null;
    }, { passive: true });
    canvas.addEventListener('pointerleave', () => { aimYaw = 0; aimPitch = 0; hover = null; });
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; onScreen ? play() : pause(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
    document.addEventListener('themechange', () => { readColors(); if (!running) draw(performance.now()); });
    reduce.addEventListener?.('change', () => { if (reduce.matches) { pause(); morphLength = 1; draw(performance.now()); } else play(); });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else addEventListener('resize', resize);
    readColors();
    if (reduce.matches) morphLength = 1;
    stageWords.forEach(word => word.classList.toggle('is-active', Number(word.dataset.stage) === 0));
    resize();
    play();
  }
})();
