(() => {
  const button = document.getElementById('hamburger');
  const menu = document.getElementById('mobile-menu');
  if (!button || !menu) return;

  function setOpen(open) {
    menu.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  }

  button.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menu.classList.contains('open')) return;
    setOpen(false);
    button.focus({ preventScroll: true });
  });

  window.matchMedia('(max-width: 980px)').addEventListener('change', (event) => {
    if (!event.matches) setOpen(false);
  });
})();
