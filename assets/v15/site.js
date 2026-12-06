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

// Review browsing is manual; nothing moves until a visitor scrolls or clicks.
for (const region of document.querySelectorAll('.customer-reviews')) {
  const track = region.querySelector('.reviews-track');
  if (!track) continue;
  for (const [selector, direction] of [['.reviews-prev', -1], ['.reviews-next', 1]]) {
    region.querySelector(selector)?.addEventListener('click', () => {
      track.scrollBy({ left: direction * Math.min(380, track.clientWidth * 0.9), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
  }
}
