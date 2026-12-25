/* Pages fixes du site : le thème, et son bouton. Même règle que public/theme-init.js et src/site/shell/theme.ts, mais rien ici ne recharge la
   page : celle du mot de passe retire de l'adresse le jeton reçu par e-mail, un rechargement le perdrait. */
(function () {
  var root = document.documentElement;
  var device = window.matchMedia('(prefers-color-scheme: dark)');
  var kept = function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } };
  /* Aucun choix, ou « Automatique » : la dernière valeur posée d'après l'appareil */
  var follows = function () { return !kept('theme') || kept('theme') === kept('theme_auto'); };

  var paint = function (dark) {
    root.classList.toggle('dark', dark);
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#101318' : '#f5f5f7');
    var button = document.getElementById('theme');
    if (!button) return;
    button.title = dark ? 'Passer en mode clair' : 'Passer en mode sombre';
    button.setAttribute('aria-label', button.title);
  };
  var fromDevice = function () { if (follows()) paint(device.matches); };
  var choose = function (dark) {
    paint(dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); localStorage.removeItem('theme_auto'); } catch (e) { /* vaut pour la visite */ }
  };

  /* La nouvelle couleur part du bouton et gagne la page. Mesures et parade pour Safari : src/site/shell/theme.ts, « reveal » */
  var last = null;
  var spread = function (dark, icon) {
    var safari = 'GestureEvent' in window;
    var box = icon.getBoundingClientRect();
    var x = box.left + box.width / 2;
    var y = box.top + box.height / 2;
    var far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.classList.remove('is-vague');
    root.classList.toggle('is-photo', safari);
    var here = last = document.startViewTransition(function () {
      if (safari) { root.classList.remove('is-photo'); root.classList.add('is-vague'); }
      choose(dark);
    });
    /* En route, le navigateur ne donne les clics qu'à <html> (Safari : à <body>) : l'effet finit d'un coup et le clic va à ce qu'il visait */
    var relay = function (e) {
      if (e.target !== root && e.target !== document.body) return;
      here.skipTransition();
      root.removeEventListener('click', relay);
      var aimed = document.elementFromPoint(e.clientX, e.clientY);
      if (!aimed) return;
      if (aimed.matches('input')) aimed.focus(); /* un clic renvoyé ne donne pas la main au champ */
      aimed.dispatchEvent(new MouseEvent('click', e));
    };
    root.addEventListener('click', relay);
    here.finished.finally(function () {
      setTimeout(function () { root.removeEventListener('click', relay); }, 80);
      if (last === here) root.classList.remove('is-photo', 'is-vague');
    });
    here.ready.then(function () {
      var at = safari ? document.getElementById('root').getBoundingClientRect() : { left: 0, top: 0 };
      var name = safari ? 'page' : 'root';
      var move = function (frames, side) {
        root.animate(frames, { duration: 500, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-' + side + '(' + name + ')' });
      };
      if (at.top) move({ transform: ['translateY(' + -at.top + 'px)', 'translateY(' + -at.top + 'px)'] }, 'old');
      var from = 'at ' + (x - at.left) + 'px ' + (y - at.top) + 'px)';
      move({ clipPath: ['circle(0px ' + from, 'circle(' + far + 'px ' + from] }, 'new');
    }, function () { /* effet sauté */ });
  };

  paint(follows() ? device.matches : kept('theme') === 'dark');
  if (device.addEventListener) device.addEventListener('change', fromDevice);
  document.addEventListener('DOMContentLoaded', function () {
    var button = document.getElementById('theme');
    paint(root.classList.contains('dark'));
    button.addEventListener('click', function () {
      var dark = !root.classList.contains('dark');
      if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) choose(dark);
      else spread(dark, button);
    });
  });
})();
