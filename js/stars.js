/*
 * Fondo de estrellas del hero. Canvas 2D, sin librerías.
 * - Pocas estrellas, tenues y con movimiento muy lento.
 * - Se pausa cuando el hero no está en pantalla o la pestaña está oculta.
 * - Con "reducir movimiento" se dibuja una sola vez, sin animación.
 */
(function () {
    var canvas = document.querySelector('.hero-stars');
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext('2d');
    var header = canvas.parentElement;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var stars = [];
    var width = 0;
    var height = 0;
    var frame = null;
    var visible = true;

    function random(min, max) {
        return min + Math.random() * (max - min);
    }

    function createStars() {
        // Densidad según el área: menos estrellas en móvil.
        var count = Math.round(Math.min(150, Math.max(35, (width * height) / 9000)));
        stars = [];
        for (var i = 0; i < count; i++) {
            stars.push({
                x: Math.random() * width,
                y: Math.random() * height,
                r: random(0.4, 1.3),
                alpha: random(0.25, 0.75),
                phase: Math.random() * Math.PI * 2,
                speed: random(0.004, 0.015),   // parpadeo
                drift: random(0.03, 0.12),     // desplazamiento hacia arriba
                gold: Math.random() < 0.12     // algunas con el amarillo de la web
            });
        }
    }

    function resize() {
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = header.clientWidth;
        height = header.clientHeight;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        createStars();
        draw(false);
    }

    function draw(animate) {
        ctx.clearRect(0, 0, width, height);
        for (var i = 0; i < stars.length; i++) {
            var s = stars[i];
            if (animate) {
                s.phase += s.speed;
                s.y -= s.drift;
                if (s.y < -2) {
                    s.y = height + 2;
                    s.x = Math.random() * width;
                }
            }
            var twinkle = 0.6 + 0.4 * Math.sin(s.phase);
            var a = s.alpha * twinkle;
            ctx.fillStyle = s.gold
                ? 'rgba(201, 196, 24, ' + a + ')'
                : 'rgba(226, 232, 240, ' + a + ')';
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function loop() {
        draw(true);
        frame = requestAnimationFrame(loop);
    }

    function start() {
        if (reduceMotion || frame !== null || !visible || document.hidden) return;
        frame = requestAnimationFrame(loop);
    }

    function stop() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
    }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 150);
    });

    document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop(); else start();
    });

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible) start(); else stop();
        }).observe(header);
    }

    resize();
    start();
})();
