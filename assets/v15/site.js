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

// Forward-only review loop. Copies are decorative, never extra accessible reviews.
for (const region of document.querySelectorAll('.customer-reviews')) {
  const track = region.querySelector('.reviews-track');
  const motion = region.querySelector('.reviews-motion');
  if (!track || !motion) continue;
  const originals = [...track.children];
  const copies = originals.map(card => {
    const copy = card.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.setAttribute('role', 'presentation');
    copy.setAttribute('data-review-copy', '');
    copy.inert = true;
    for (const link of copy.querySelectorAll('a')) link.removeAttribute('href');
    track.append(copy);
    return copy;
  });
  let paused = false, hovering = false, focused = false, dragging = false;
  let inView = !('IntersectionObserver' in window);
  let frame = 0, lastTime = 0, position = track.scrollLeft, holdUntil = 0;
  let cycle = 0;
  function measure() {
    cycle = copies[0].offsetLeft - originals[0].offsetLeft;
  }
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
    if (now < holdUntil) position = track.scrollLeft;
    else if (cycle > 0) {
      position = (position + elapsed * 0.025) % cycle;
      track.scrollLeft = position;
    }
    frame = requestAnimationFrame(tick);
  }
  function manualPause() { holdUntil = performance.now() + 6000; }
  function preference() {
    copies.forEach(copy => { copy.hidden = reducedMotion.matches; });
    motion.hidden = reducedMotion.matches;
    measure();
    if (reducedMotion.matches && cycle > 0) track.scrollLeft %= cycle;
    start();
  }
  motion.addEventListener('click', () => {
    paused = !paused;
    motion.textContent = paused ? 'Play motion' : 'Pause motion';
    motion.setAttribute('aria-pressed', String(paused));
    start();
  });
  for (const [selector, direction] of [['.reviews-prev', -1], ['.reviews-next', 1]]) {
    region.querySelector(selector)?.addEventListener('click', () => {
      manualPause();
      track.scrollBy({ left: direction * Math.min(380, track.clientWidth * 0.9), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
  }
  region.addEventListener('mouseenter', () => { hovering = true; });
  region.addEventListener('mouseleave', () => { hovering = false; start(); });
  region.addEventListener('focusin', () => { focused = true; });
  region.addEventListener('focusout', event => { focused = region.contains(event.relatedTarget); if (!focused) start(); });
  track.addEventListener('pointerdown', () => { dragging = true; manualPause(); }, { passive: true });
  for (const event of ['pointerup', 'pointercancel']) window.addEventListener(event, () => {
    if (dragging) { dragging = false; manualPause(); start(); }
  }, { passive: true });
  track.addEventListener('wheel', manualPause, { passive: true });
  track.addEventListener('keydown', manualPause);
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', preference);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    inView = entries.some(entry => entry.isIntersecting); start();
  }, { threshold: 0.1 }).observe(region);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(track);
  else window.addEventListener('resize', measure);
  preference();
}
