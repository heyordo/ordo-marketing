const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero[data-reveal]');
if (hero && !reducedMotion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      hero.classList.add('in');
      reveal.disconnect();
    }
  }, { threshold: .08 });
  hero.classList.add('ready');
  reveal.observe(hero);
}
const video = document.querySelector('#hero-video');
const toggle = document.querySelector('.video-toggle');
let visible = false;
let manuallyPaused = false;
if (video && toggle) {
  function label() {
    toggle.textContent = video.ended ? 'Replay preview' : video.paused ? 'Play preview' : 'Pause preview';
  }
  function load() {
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    video.muted = true;
  }
  function motionPolicy() {
    video.autoplay = !reducedMotion.matches;
    video.loop = !reducedMotion.matches;
    video.muted = true;
    if (reducedMotion.matches) {
      video.pause();
      video.removeAttribute('src');
      video.load(); // Return to the sorted-list poster.
      hero?.classList.remove('ready');
    } else if (visible && !manuallyPaused) {
      load();
      video.play().catch(label);
    }
    label();
  }
  motionPolicy(); // No source is attached before checking Reduce Motion.
  const observer = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (visible && !reducedMotion.matches && !manuallyPaused) {
      load();
      video.play().catch(label);
    } else if (!visible) video.pause();
  }, { threshold: .15 });
  observer.observe(video);
  toggle.addEventListener('click', () => {
    if (!video.paused) {
      manuallyPaused = true;
      video.pause();
    } else {
      manuallyPaused = false;
      load();
      if (video.ended) video.currentTime = 0;
      video.play().catch(label);
    }
  });
  for (const name of ['play','pause','ended']) video.addEventListener(name,label);
  reducedMotion.addEventListener('change', motionPolicy);
}
for (const menu of document.querySelectorAll('.mobile-menu')) {
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); }
  });
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
}
if (['heyordo.app', 'www.heyordo.app'].includes(location.hostname)) {
  const script = document.createElement('script');
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.dataset.cfBeacon = JSON.stringify({ token: '1800c1b89d7c4f4d8214115383064fd0' });
  document.head.append(script);
}

// Keep the reviews readable: native scrolling, no cloned cards, optional motion.
for (const region of document.querySelectorAll('.customer-reviews')) {
  const track = region.querySelector('.reviews-track');
  const motion = region.querySelector('.reviews-motion');
  if (!track || !motion) continue;
  let paused = false;
  let hovering = false;
  let focused = false;
  let dragging = false;
  let inView = !('IntersectionObserver' in window);
  let direction = 1;
  let frame = 0;
  let lastTime = 0;
  let position = track.scrollLeft;
  let holdUntil = 0;

  function canMove() {
    return inView && !document.hidden && !reducedMotion.matches && !paused && !hovering && !focused && !dragging;
  }
  function start() {
    if (!frame && canMove()) {
      position = track.scrollLeft;
      lastTime = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    frame = 0;
    if (!canMove()) { lastTime = 0; return; }
    const elapsed = lastTime ? Math.min(now - lastTime, 50) : 0;
    lastTime = now;
    const max = track.scrollWidth - track.clientWidth;
    if (now < holdUntil) position = track.scrollLeft;
    if (max > 0 && now >= holdUntil) {
      position = Math.max(0, Math.min(max, position + direction * elapsed * 0.018));
      track.scrollLeft = position;
      if ((direction > 0 && position >= max) || (direction < 0 && position <= 0)) {
        direction = position >= max ? -1 : 1;
        holdUntil = now + 1800;
      }
    }
    frame = requestAnimationFrame(tick);
  }
  function manualPause() {
    holdUntil = performance.now() + 6000;
    position = track.scrollLeft;
  }
  function motionPreference() {
    motion.hidden = reducedMotion.matches;
    start();
  }
  motion.addEventListener('click', () => {
    paused = !paused;
    motion.textContent = paused ? 'Play motion' : 'Pause motion';
    motion.setAttribute('aria-pressed', String(paused));
    start();
  });
  for (const [selector, step] of [['.reviews-prev', -1], ['.reviews-next', 1]]) {
    region.querySelector(selector)?.addEventListener('click', () => {
      manualPause();
      track.scrollBy({ left: step * Math.min(380, track.clientWidth * 0.9), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
  }
  region.addEventListener('mouseenter', () => { hovering = true; });
  region.addEventListener('mouseleave', () => { hovering = false; start(); });
  region.addEventListener('focusin', () => { focused = true; });
  region.addEventListener('focusout', event => {
    focused = region.contains(event.relatedTarget);
    if (!focused) start();
  });
  track.addEventListener('pointerdown', () => { dragging = true; manualPause(); }, { passive: true });
  for (const event of ['pointerup', 'pointercancel']) {
    window.addEventListener(event, () => {
      if (dragging) { dragging = false; manualPause(); start(); }
    }, { passive: true });
  }
  track.addEventListener('wheel', manualPause, { passive: true });
  track.addEventListener('keydown', manualPause);
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', motionPreference);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      inView = entries.some(entry => entry.isIntersecting);
      start();
    }, { threshold: 0.1 });
    observer.observe(region);
  }
  motionPreference();
}
