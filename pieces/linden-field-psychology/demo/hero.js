/*
  Home page only: Tunnel View hero video.
  This is the real photo with gentle motion.
  Picks the landscape file on wide screens and the vertical file on phones.
  People who ask for less motion just see the still photo.
*/
(function () {
  const film = document.getElementById('hero-film');
  if (!film) return;

  const phone = matchMedia('(max-width: 640px)');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');

  const desktop = 'videos/tunnel-view-animated-desktop.mp4';
  const mobile = 'videos/tunnel-view-animated-mobile.mp4';
  const posterD = 'images/tunnel-view-animated-desktop.webp';
  const posterM = 'images/tunnel-view-animated-mobile.webp';

  function apply() {
    const next = phone.matches ? mobile : desktop;
    const poster = phone.matches ? posterM : posterD;

    if (quiet.matches) {
      film.removeAttribute('autoplay');
      film.removeAttribute('src');
      film.removeAttribute('data-src');
      film.poster = poster;
      film.load();
      return;
    }

    film.poster = poster;
    film.muted = true;
    film.defaultMuted = true;
    film.loop = true;
    film.playsInline = true;
    film.setAttribute('muted', '');
    film.setAttribute('autoplay', '');
    film.setAttribute('loop', '');
    film.setAttribute('playsinline', '');
    if (film.getAttribute('data-src') === next && film.src) {
      film.play().catch(function () {});
      return;
    }
    film.setAttribute('data-src', next);
    film.src = next;
    film.preload = 'auto';
    film.load();
    film.play().catch(function () {});
  }

  apply();
  phone.addEventListener('change', apply);
  quiet.addEventListener('change', apply);
})();
