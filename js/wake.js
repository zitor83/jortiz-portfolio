/*
 * Despierta las APIs de las demos en cuanto se abre la página.
 *
 * Los backends están en el plan gratuito de Render, que los duerme tras unos
 * 15 minutos sin uso y tarda 30-60 s en arrancarlos. Con una petición nada más
 * cargar la página, cuando el visitante llega a Proyectos suelen estar listos.
 *
 * Se usa mode: 'no-cors': no se puede leer la respuesta (no hace falta tocar el
 * CORS de cada backend), pero la promesa se resuelve cuando el servidor contesta.
 */
(function () {
    var badges = document.querySelectorAll('.demo-status[data-wake]');
    if (!badges.length || !window.fetch) return;

    var EN = document.documentElement.lang === 'en';
    var TEXT = EN
        ? { checking: 'Checking…', waking: 'Starting up…', online: 'Online', slow: 'Slow to respond' }
        : { checking: 'Comprobando…', waking: 'Arrancando…', online: 'En línea', slow: 'Tarda en responder' };
    var TITLE_WAKING = EN
        ? 'The demo runs on a free plan that sleeps when idle; it can take up to two minutes to start.'
        : 'La demo está en un plan gratuito que se duerme sin uso; puede tardar hasta dos minutos en arrancar.';
    var QUICK_MS = 1500;          // si contesta antes, estaba despierta
    var ATTEMPT_MS = 60000;       // espera máxima de cada intento
    var TOTAL_MS = 180000;        // un arranque en frío de Spring en Render ronda los 2 min
    var RETRY_DELAY_MS = 3000;

    function set(badge, state) {
        badge.className = 'demo-status is-' + state;
        badge.textContent = TEXT[state];
        if (state === 'waking') badge.title = TITLE_WAKING; else badge.removeAttribute('title');
    }

    function ping(url) {
        var controller = window.AbortController ? new AbortController() : null;
        var timer = setTimeout(function () { if (controller) controller.abort(); }, ATTEMPT_MS);
        return fetch(url, {
            mode: 'no-cors',
            cache: 'no-store',
            credentials: 'omit',
            signal: controller ? controller.signal : undefined
        }).finally(function () { clearTimeout(timer); });
    }

    function wake(badge) {
        var url = badge.getAttribute('data-wake');
        var start = Date.now();
        var done = false;

        set(badge, 'checking');
        var slowTimer = setTimeout(function () { if (!done) set(badge, 'waking'); }, QUICK_MS);

        // Mientras el servicio arranca, Render puede cortar la conexión o no contestar:
        // se reintenta hasta TOTAL_MS antes de darlo por lento.
        (function attempt() {
            ping(url).then(function () {
                done = true;
                clearTimeout(slowTimer);
                set(badge, 'online');
            }).catch(function () {
                if (Date.now() - start + RETRY_DELAY_MS < TOTAL_MS) {
                    if (!done) set(badge, 'waking');
                    setTimeout(attempt, RETRY_DELAY_MS);
                } else {
                    done = true;
                    clearTimeout(slowTimer);
                    set(badge, 'slow');
                }
            });
        })();
    }

    badges.forEach(wake);
})();
