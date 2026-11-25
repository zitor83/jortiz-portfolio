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

    if (!('IntersectionObserver' in window)) return;

    // Aparición suave de bloques al hacer scroll
    var revealElements = document.querySelectorAll('.timeline-item, .skill-group, .project-card');

    var revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });

    revealElements.forEach(function (element, index) {
        element.classList.add('reveal');
        if (element.classList.contains('skill-group') || element.classList.contains('project-card')) {
            element.style.setProperty('--reveal-delay', (index % 3) * 80 + 'ms');
        }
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
