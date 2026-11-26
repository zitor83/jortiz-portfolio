// La versión inglesa está en /en/ con <html lang="en">
var EN = document.documentElement.lang === 'en';

document.addEventListener('DOMContentLoaded', function () {
    var nav = document.querySelector('nav[data-nav-public]');
    var toggleButton = nav && nav.querySelector('.nav-toggle');
    var menuList = nav && nav.querySelector('#public-nav-list');

    // Menú móvil
    if (toggleButton && menuList) {
        var closeMenu = function () {
            menuList.classList.remove('active');
            toggleButton.setAttribute('aria-expanded', 'false');
        };

        toggleButton.addEventListener('click', function () {
            var isActive = menuList.classList.toggle('active');
            toggleButton.setAttribute('aria-expanded', String(isActive));
        });

        menuList.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                if (window.innerWidth <= 768) closeMenu();
            });
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 768) closeMenu();
        });
    }

    // Formulario de contacto: envío sin salir de la página
    var form = document.querySelector('.contact-form');
    var status = form && form.querySelector('.form-status');

    if (form && status && window.fetch) {
        form.addEventListener('submit', function (event) {
            event.preventDefault();
            var button = form.querySelector('button[type="submit"]');
            button.disabled = true;
            status.hidden = false;
            status.className = 'form-status';
            status.textContent = EN ? 'Sending…' : 'Enviando…';

            fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            }).then(function (response) {
                if (!response.ok) throw new Error(response.status);
                form.reset();
                status.classList.add('is-ok');
                status.textContent = EN
                    ? 'Thanks, I have received your message. I will get back to you as soon as possible.'
                    : 'Gracias, he recibido tu mensaje. Te responderé lo antes posible.';
            }).catch(function () {
                status.classList.add('is-error');
                status.innerHTML = (EN ? 'The message could not be sent. Email me at ' : 'No se ha podido enviar. Escríbeme a ') +
                    '<a href="mailto:ortizsanchezjoseantonio@gmail.com">ortizsanchezjoseantonio@gmail.com</a>.';
            }).finally(function () {
                button.disabled = false;
            });
        });
    }

    if (!('IntersectionObserver' in window)) return;

    // Aparición suave de bloques. Se activa antes de que entren en pantalla
    // (margen inferior positivo) para que nunca se vea un hueco en blanco.
    // Los proyectos no se animan: son lo primero que busca quien visita.
    var revealElements = document.querySelectorAll('.timeline-item, .skill-group, .cert-card');

    var revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        });
    }, { rootMargin: '0px 0px 25% 0px', threshold: 0 });

    revealElements.forEach(function (element) {
        element.classList.add('reveal');
        revealObserver.observe(element);
    });

    // Marca en el menú la sección que se está viendo
    if (!menuList) return;
    var links = {};
    menuList.querySelectorAll('a[href^="#"]').forEach(function (link) {
        links[link.getAttribute('href').slice(1)] = link;
    });

    var sectionObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            var link = links[entry.target.id];
            if (!link || !entry.isIntersecting) return;
            Object.keys(links).forEach(function (id) {
                links[id].classList.remove('is-current');
                links[id].removeAttribute('aria-current');
            });
            link.classList.add('is-current');
            link.setAttribute('aria-current', 'true');
        });
    }, { rootMargin: '-45% 0px -50% 0px' });

    document.querySelectorAll('main section[id]').forEach(function (section) {
        sectionObserver.observe(section);
    });
});

// Menú "Descargar CV": se cierra al pulsar fuera, con Escape o al elegir idioma
(function () {
    var menu = document.querySelector('.cv-menu');
    if (!menu) return;

    function close() {
        menu.removeAttribute('open');
    }

    document.addEventListener('click', function (event) {
        if (menu.open && !menu.contains(event.target)) close();
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && menu.open) {
            close();
            menu.querySelector('summary').focus();
        }
    });

    menu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
            setTimeout(close, 100);
        });
    });
})();
