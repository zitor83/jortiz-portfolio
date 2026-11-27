/*
 * Terminal de "Sobre mí": pide datos reales a la API de mi portfolio backend
 * (Spring Boot) y muestra solo algunos campos, igual que haría `jq`.
 * Si la API tarda o el navegador bloquea la petición (CORS), se muestra la
 * última respuesta guardada, indicándolo claramente.
 */
(function () {
    var terminal = document.querySelector('[data-api-terminal]');
    if (!terminal) return;

    var FIELDS = ['firstName', 'lastName', 'title', 'githubUrl'];
    var TIMEOUT_MS = 8000;

    // Respuesta real de GET /api/personal-info/1 (capturada el 26/11/2026), ya filtrada.
    var SNAPSHOT = {
        firstName: 'José Antonio',
        lastName: 'Ortiz Sánchez',
        title: 'Java Backend Developer',
        githubUrl: 'https://github.com/zitor83'
    };

    var endpoint = terminal.getAttribute('data-endpoint');

    // Solo en local: ?api=http://localhost:8091 prueba la web contra un backend local.
    // En jortiz.dev se ignora.
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.URLSearchParams) {
        var apiOverride = new URLSearchParams(location.search).get('api');
        if (apiOverride) endpoint = apiOverride.replace(/\/$/, '') + '/api/personal-info/1';
    }
    var cmd = terminal.querySelector('.terminal-cmd');
    var status = terminal.querySelector('.terminal-status');
    var output = terminal.querySelector('.terminal-output code');
    var runButton = terminal.querySelector('.terminal-run');
    var fullCommand = cmd.textContent;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var running = false;
    var EN = document.documentElement.lang === 'en';

    function pick(data) {
        var source = Array.isArray(data) ? data[0] : data;
        var result = {};
        FIELDS.forEach(function (key) {
            if (source && source[key] !== undefined) result[key] = source[key];
        });
        return result;
    }

    function span(className, text) {
        var el = document.createElement('span');
        el.className = className;
        el.textContent = text;
        return el;
    }

    // Pinta el JSON con colores. Se usa textContent: nunca se inserta HTML de la API.
    function renderJson(obj) {
        output.textContent = '';
        output.appendChild(span('tok-punct', '{\n'));
        var keys = Object.keys(obj);
        keys.forEach(function (key, i) {
            output.appendChild(document.createTextNode('  '));
            output.appendChild(span('tok-key', '"' + key + '"'));
            output.appendChild(span('tok-punct', ': '));
            var value = obj[key];
            var type = typeof value === 'string' ? 'tok-string' : 'tok-number';
            output.appendChild(span(type, JSON.stringify(value)));
            output.appendChild(span('tok-punct', i < keys.length - 1 ? ',\n' : '\n'));
        });
        output.appendChild(span('tok-punct', '}'));
    }

    function setStatus(kind, text) {
        status.className = 'terminal-status is-' + kind;
        status.textContent = text;
    }

    function typeCommand(done) {
        if (reduceMotion) {
            cmd.textContent = fullCommand;
            done();
            return;
        }
        var i = 0;
        cmd.textContent = '';
        cmd.classList.add('is-typing');
        var timer = setInterval(function () {
            i += 3;
            cmd.textContent = fullCommand.slice(0, i);
            if (i >= fullCommand.length) {
                clearInterval(timer);
                cmd.classList.remove('is-typing');
                done();
            }
        }, 18);
    }

    function request() {
        var controller = window.AbortController ? new AbortController() : null;
        var timer = setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT_MS);
        var start = performance.now();

        setStatus('loading', EN ? 'Connecting to api.jortiz.dev…' : 'Conectando con api.jortiz.dev…');
        output.textContent = '';

        return fetch(endpoint, {
            headers: { Accept: 'application/json' },
            cache: 'no-store', // cada ejecución va a la red y genera una traza nueva
            signal: controller ? controller.signal : undefined
        }).then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.json();
        }).then(function (data) {
            var ms = Math.round(performance.now() - start);
            setStatus('live', 'HTTP 200 · ' + ms + ' ms · ' + (EN ? 'live' : 'en directo'));
            renderJson(pick(data));
            // js/trace.js dibuja la traza a partir de los tiempos de esta petición
            terminal.dispatchEvent(new CustomEvent('api:response', {
                detail: { url: new URL(endpoint, location.href).href }
            }));
        }).catch(function () {
            setStatus('cached', EN ? 'Saved response · no live connection' : 'Respuesta guardada · sin conexión en directo');
            renderJson(SNAPSHOT);
            terminal.dispatchEvent(new CustomEvent('api:cached'));
        }).finally(function () {
            clearTimeout(timer);
        });
    }

    function run() {
        if (running) return;
        running = true;
        runButton.disabled = true;
        typeCommand(function () {
            request().finally(function () {
                running = false;
                runButton.disabled = false;
            });
        });
    }

    runButton.addEventListener('click', run);

    // Se ejecuta la primera vez que el terminal aparece en pantalla.
    if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) {
                observer.disconnect();
                run();
            }
        }, { threshold: 0.3 });
        observer.observe(terminal);
    } else {
        run();
    }
})();
