// Thème CHOISI appliqué avant la première peinture (05/10). Script classique externe,
// bloquant, autorisé par la CSP (script-src 'self' — aucun script inline, m57) ; hors du
// bundle (public/), donc exécuté bien avant main.tsx. Même règle que initializeTheme
// (src/main.tsx) : localStorage.theme, sinon le réglage système.
(function () {
  try {
    var saved = localStorage.getItem('theme');
    // Même détection que Capacitor (getPlatformId) : dans l'app iOS et Android, rien ne change. Ni sur l'ancien site, quand
    // VITE_SITE_ANCIEN=1 le rallume : vite.config.ts pose l'attribut.
    var kit = window.webkit;
    var web = !window.androidBridge && !(kit && kit.messageHandlers && kit.messageHandlers.bridge)
      && !document.documentElement.hasAttribute('data-site-ancien');
    // Site : « Automatique » (première visite, ou choix du compte) relit l'appareil à chaque ouverture ; voir src/site/shell/theme.ts
    var auto = web && (!saved || saved === localStorage.getItem('theme_auto'));
    var dark = saved && !auto ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (auto) {
      localStorage.setItem('theme', dark ? 'dark' : 'light');
      localStorage.setItem('theme_auto', dark ? 'dark' : 'light');
    }
    var root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    // Site web (24/12/2026) : pas de fond indigo en attendant React, c'est le lancement de l'app.
    if (web) {
      var sheet = document.styleSheets[0];
      var add = function (rule) { sheet.insertRule(rule, sheet.cssRules.length); };
      add('#root:empty { background: none !important; }');
      // Dès la première image, le fond de la page qui arrive (site gris clair ou bleu nuit ; accueil blanc ou noir, data-accueil),
      // barre du navigateur comprise ; ensuite src/site/preload.ts tient les deux à jour, d'une page à l'autre
      var home = /^\/+$/.test(window.location.pathname);
      root.toggleAttribute('data-accueil', home);
      var paint = function (on, day, night) {
        add('html' + on + ', html' + on + ':root body { background: ' + day + '; }');
        add('html.dark' + on + ', html.dark' + on + ':root body { background: ' + night + '; }');
        return dark ? night : day;
      };
      var ground = paint(':root', '#f5f5f7', '#101318');
      var homeGround = paint('[data-accueil]', '#ffffff', '#000000');
      document.querySelector('meta[name="theme-color"]').setAttribute('content', home ? homeGround : ground);

      // Un fichier de départ (script, feuille de style) n'est pas arrivé, réseau coupé : la page resterait vide ou nue ; dans Safari même
      // rechargée, car un script préchargé et raté n'y est plus redemandé, sauf par un fetch. On redemande donc ceux de la page jusqu'à une
      // réponse, puis on recharge, une fois par minute au plus. src/lib/missingChunk.ts fait de même, avec la même clé, pour les suivants.
      var started = false;
      document.addEventListener('DOMContentLoaded', function () { started = true; });
      window.addEventListener('error', function rescue(e) {
        var file = e.target;
        var blank = file && file.tagName === 'SCRIPT' && file.type === 'module';
        if (!blank && !(file && file.tagName === 'LINK' && file.rel === 'stylesheet' && !started)) return;
        window.removeEventListener('error', rescue, true);
        var urls = [];
        document.querySelectorAll('script[type=module][src], link[rel=modulepreload], link[rel=stylesheet]').forEach(function (x) { urls.push(x.src || x.href); });
        // Demandé pendant une mise en ligne, avant son arrivée, un fichier est remplacé par une page, que le navigateur garde un an :
        // « reload » la remplace par ce que le serveur a maintenant. Toujours une page : on attend encore, sept secondes en tout.
        var isPage = function (r) { return /html/.test(r.headers.get('content-type')); };
        var get = function (url, last) {
          return fetch(url).then(function (r) { return isPage(r) ? fetch(url, { cache: 'reload' }) : r; }).then(function (r) {
            if (isPage(r) && !last) throw r;
            return r.arrayBuffer();
          });
        };
        var leave = function () {
          var left = 60000 - (Date.now() - Number(sessionStorage.getItem('ss_reload')));
          if (left > 0) { if (blank) setTimeout(leave, left); return; } // sans sa feuille, la page marche : pas de rechargement chaque minute
          sessionStorage.setItem('ss_reload', String(Date.now()));
          window.location.reload();
        };
        var ask = function (wait) {
          Promise.all(urls.map(function (url) { return get(url, wait > 4000); }))
            .then(leave, function () { setTimeout(ask, wait, Math.min(2 * wait, 10000)); });
        };
        ask(500);
      }, true);
    }
  } catch (e) {
    // stockage indisponible : la feuille de style inline suit le réglage système
  }
})();
