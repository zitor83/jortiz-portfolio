/*
 * Traza de la petición del terminal ("Sobre mí").
 *
 * Combina dos fuentes reales:
 *  - Red, medida por el navegador (Resource Timing API): DNS, conexión TCP/TLS,
 *    espera hasta el primer byte y descarga.
 *  - Servidor, enviada por la API en la cabecera Server-Timing: Spring Security,
 *    controlador + servicio y PostgreSQL.
 *
 * El navegador solo da estos datos si la API responde con Timing-Allow-Origin.
 * Si no los hay, la traza no se muestra.
 */
(function () {
    var terminal = document.querySelector('[data-api-terminal]');
    var box = document.querySelector('[data-trace]');
    if (!terminal || !box || !window.performance || !performance.getEntriesByName) return;

    var EN = document.documentElement.lang === 'en';
    var T = EN ? {
        title: 'Request trace',
        dns: 'DNS lookup',
        connect: 'TCP + TLS connection',
        wait: 'Waiting for response',
        download: 'Download',
        server: 'Inside Spring Boot',
        auth: 'Spring Security',
        app: 'Controller + service',
        db: 'PostgreSQL',
        network: 'Network (Cloudflare · Render)',
        total: function (all, srv) { return 'Total ' + all + ' · ' + srv + ' of it inside the server'; },
        note: 'Network times measured by your browser · server phases sent by the API (Server-Timing)'
    } : {
        title: 'Traza de la petición',
        dns: 'Resolución DNS',
        connect: 'Conexión TCP + TLS',
        wait: 'Esperando respuesta',
        download: 'Descarga',
        server: 'Dentro de Spring Boot',
        auth: 'Spring Security',
        app: 'Controlador + servicio',
        db: 'PostgreSQL',
        network: 'Red (Cloudflare · Render)',
        total: function (all, srv) { return 'Total ' + all + ' · ' + srv + ' dentro del servidor'; },
        note: 'Tiempos de red medidos por tu navegador · fases del servidor enviadas por la API (Server-Timing)'
    };

    function ms(value) {
        return (value < 10 ? value.toFixed(1) : Math.round(value)) + ' ms';
    }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    // Una fila de la cascada: etiqueta, barra situada en la línea de tiempo y duración
    function row(label, start, duration, scale, kind, index) {
        var r = el('div', 'trace-row');
        r.appendChild(el('span', 'trace-label', label));
        var track = el('span', 'trace-track');
        var bar = el('span', 'trace-bar is-' + kind);
        bar.style.left = (start / scale * 100) + '%';
        bar.style.setProperty('--w', Math.max(duration / scale * 100, 0.6) + '%');
        bar.style.setProperty('--delay', (index * 120) + 'ms');
        track.appendChild(bar);
        r.appendChild(track);
        r.appendChild(el('span', 'trace-ms', ms(duration)));
        return r;
    }

    function render(entry) {
        var timing = {};
        (entry.serverTiming || []).forEach(function (t) { timing[t.name] = t.duration; });

        // Sin Timing-Allow-Origin el navegador deja a 0 el desglose y vacía serverTiming
        if (!entry.requestStart || timing.total === undefined) {
            box.hidden = true;
            return;
        }

        var origin = entry.startTime;
        var phases = [
            { label: T.dns, start: entry.domainLookupStart, end: entry.domainLookupEnd, kind: 'net' },
            { label: T.connect, start: entry.connectStart, end: entry.connectEnd, kind: 'net' },
            { label: T.wait, start: entry.requestStart, end: entry.responseStart, kind: 'wait' },
            { label: T.download, start: entry.responseStart, end: entry.responseEnd, kind: 'net' }
        ].filter(function (p) { return p.end - p.start >= 0.5; });

        var scale = entry.responseEnd - origin;
        var server = timing.total;
        var waiting = entry.responseStart - entry.requestStart;

        box.textContent = '';
        var head = el('div', 'trace-head');
        head.appendChild(el('span', 'trace-title', T.title));
        head.appendChild(el('span', 'trace-total', T.total(ms(scale), ms(server))));
        box.appendChild(head);

        var i = 0;
        phases.forEach(function (p) {
            box.appendChild(row(p.label, p.start - origin, p.end - p.start, scale, p.kind, i++));
        });

        // Zoom: cómo se reparte el tiempo dentro del servidor, en una barra apilada
        var zoom = el('div', 'trace-zoom');
        zoom.appendChild(el('span', 'trace-label', T.server));
        var stack = el('span', 'trace-stack');
        stack.style.setProperty('--delay', (i * 120) + 'ms');
        [['auth', timing.auth], ['app', timing.app], ['db', timing.db]].forEach(function (part) {
            if (!part[1]) return;
            var seg = el('span', 'trace-seg is-' + part[0]);
            seg.style.flexGrow = part[1];
            seg.title = T[part[0]] + ' · ' + ms(part[1]);
            stack.appendChild(seg);
        });
        zoom.appendChild(stack);
        zoom.appendChild(el('span', 'trace-ms', ms(server)));
        box.appendChild(zoom);

        var legend = el('ul', 'trace-legend');
        [['auth', timing.auth], ['app', timing.app], ['db', timing.db],
            ['network', Math.max(0, waiting - server)]].forEach(function (part) {
            if (part[1] === undefined) return;
            var item = el('li', 'is-' + part[0]);
            item.appendChild(el('span', 'trace-dot'));
            item.appendChild(document.createTextNode(T[part[0]] + ' '));
            item.appendChild(el('strong', '', ms(part[1])));
            legend.appendChild(item);
        });
        box.appendChild(legend);
        box.appendChild(el('p', 'trace-note', T.note));

        box.hidden = false;
        // Reinicia la animación de las barras en cada ejecución
        box.classList.remove('is-drawn');
        void box.offsetWidth;
        box.classList.add('is-drawn');
    }

    terminal.addEventListener('api:response', function (event) {
        var url = event.detail && event.detail.url;
        if (!url) return;
        var tries = 0;
        (function find() {
            var entries = performance.getEntriesByName(url);
            var entry = entries[entries.length - 1];
            if (entry && entry.responseEnd > 0) {
                render(entry);
            } else if (++tries < 10) {
                setTimeout(find, 50);
            }
        })();
    });

    terminal.addEventListener('api:cached', function () {
        box.hidden = true;
    });
})();
