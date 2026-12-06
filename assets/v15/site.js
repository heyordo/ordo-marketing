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

// A compositor-driven strip: no per-frame native scrolling or hover restarts.
for (const region of document.querySelectorAll('.customer-reviews')) {
  const viewport = region.querySelector('.reviews-viewport');
  const track = region.querySelector('.reviews-track');
  if (!viewport || !track || !track.children.length) continue;
  const group = document.createElement('div');
  group.className = 'reviews-group';
  group.setAttribute('role', 'presentation');
  group.append(...track.children);
  track.append(group);
  const copy = group.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  copy.setAttribute('data-review-copy', '');
  copy.inert = true;
  for (const link of copy.querySelectorAll('a')) link.removeAttribute('href');
  track.append(copy);
  track.classList.add('reviews-loop');
  region.classList.add('reviews-enhanced');

  let animation = null, distance = 0, duration = 0, phase = 0;
  let inView = !('IntersectionObserver' in window), reading = false;
  const speed = 25; // Same gentle speed on desktop and phone.
  function remember() {
    if (animation && duration) phase = ((Number(animation.currentTime) || 0) % duration) / duration;
  }
  function playback() {
    if (!animation) return;
    if (inView && !document.hidden) animation.play();
    else animation.pause();
  }
  function layout() {
    const manual = reducedMotion.matches || reading || !track.animate;
    remember();
    copy.hidden = manual;
    region.classList.toggle('reviews-manual', manual);
    if (manual) {
      animation?.cancel();
      animation = null;
      return;
    }
    const nextDistance = group.getBoundingClientRect().width;
    if (nextDistance <= 0) return;
    viewport.scrollLeft = 0;
    if (!animation || Math.abs(nextDistance - distance) > 0.01) {
      animation?.cancel();
      distance = nextDistance;
      duration = distance / speed * 1000;
      animation = track.animate([
        { transform: 'translate3d(0,0,0)' },
        { transform: `translate3d(-${distance}px,0,0)` }
      ], { duration, iterations: Infinity, easing: 'linear' });
      animation.currentTime = phase * duration;
    }
    playback();
  }
  viewport.addEventListener('focusin', event => {
    // Keyboard users get a stationary, scrollable original list without buttons.
    if (!event.target.matches(':focus-visible')) return;
    reading = true;
    layout();
    if (event.target === viewport && distance > 0 && !reducedMotion.matches) viewport.scrollLeft = phase * distance;
    else event.target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  });
  viewport.addEventListener('focusout', event => {
    if (!viewport.contains(event.relatedTarget) && reading) {
      if (distance > 0) phase = viewport.scrollLeft / distance;
      reading = false;
      layout();
    }
  });
  reducedMotion.addEventListener('change', layout);
  document.addEventListener('visibilitychange', playback);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    inView = entries.some(entry => entry.isIntersecting);
    playback();
  }, { threshold: 0 }).observe(region);
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(viewport);
  else window.addEventListener('resize', layout);
  layout();
}
