(() => {
// The full film is loaded only after an explicit request.
const trigger = document.querySelector('[data-full-demo]');
const dialog = document.querySelector('#full-demo');
const hero = document.querySelector('#hero-video');
const player = dialog?.querySelector('video');
let resumeHero = false;
if (trigger && dialog && player && typeof dialog.showModal === 'function') {
  trigger.addEventListener('click', event => {
    event.preventDefault();
    resumeHero = Boolean(hero && !hero.paused);
    hero?.pause();
    if (!player.getAttribute('src')) player.src = player.dataset.src;
    dialog.showModal();
    player.play().catch(() => {}); // Native controls remain available if playback is blocked.
  });
  dialog.querySelector('.full-demo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    player.pause();
    trigger.focus({ preventScroll: true });
    const bounds = hero?.getBoundingClientRect();
    if (resumeHero && bounds && bounds.bottom > 0 && bounds.top < innerHeight && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      hero.play().catch(() => {});
    }
    resumeHero = false;
  });
}
})();
