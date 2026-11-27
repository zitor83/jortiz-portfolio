"""
Genera la versión inglesa (en/index.html) a partir de index.html.

Uso:  python tools/build-en.py

Cada entrada de TRANSLATIONS es (texto en español, texto en inglés). Los saltos
de línea y espacios del HTML no importan al buscar. Si una frase en español ya
no existe (porque se ha cambiado en index.html), el script se detiene y dice
cuál: así las dos versiones no se desincronizan sin que nadie lo note.
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'index.html')
DST = os.path.join(ROOT, 'en', 'index.html')

# (español, inglés). Si el texto aparece varias veces, se traducen todas.
TRANSLATIONS = [
    # --- <head> ---
    ('<html lang="es">', '<html lang="en">'),
    ('content="José Antonio Ortiz Sánchez, desarrollador backend Java y Spring Boot en Málaga. APIs REST, seguridad con JWT, PostgreSQL y Docker. Proyectos con demo, experiencia y contacto."',
     'content="José Antonio Ortiz Sánchez, Java and Spring Boot backend developer in Málaga, Spain. REST APIs, JWT security, PostgreSQL and Docker. Projects with live demos, experience and contact."'),
    ('<link rel="canonical" href="https://www.jortiz.dev/">', '<link rel="canonical" href="https://www.jortiz.dev/en/">'),
    ('<meta property="og:locale" content="es_ES">', '<meta property="og:locale" content="en_GB">'),
    ('<meta property="og:locale:alternate" content="en_GB">', '<meta property="og:locale:alternate" content="es_ES">'),
    ('<meta property="og:url" content="https://www.jortiz.dev/">', '<meta property="og:url" content="https://www.jortiz.dev/en/">'),
    ('content="Desarrollador backend Java y Spring Boot en Málaga. Proyectos con demo, experiencia y contacto."',
     'content="Java and Spring Boot backend developer in Málaga, Spain. Projects with live demos, experience and contact."'),
    ('https://www.jortiz.dev/img/og-image.png', 'https://www.jortiz.dev/img/og-image-en.png'),
    ('content="José Antonio Ortiz Sánchez, desarrollador backend Java y Spring Boot"',
     'content="José Antonio Ortiz Sánchez, Java and Spring Boot backend developer"'),
    ('"@id": "https://www.jortiz.dev/#webpage", "url": "https://www.jortiz.dev/",',
     '"@id": "https://www.jortiz.dev/en/#webpage", "url": "https://www.jortiz.dev/en/",'),
    ('"inLanguage": "es"', '"inLanguage": "en"'),
    ('"description": "Desarrollador backend Java y Spring Boot en Málaga."',
     '"description": "Java and Spring Boot backend developer in Málaga, Spain."'),

    # --- Navegación ---
    ('aria-label="Navegación principal"', 'aria-label="Main navigation"'),
    ('aria-label="Abrir menú de navegación"', 'aria-label="Open navigation menu"'),
    ('>Sobre mí<', '>About<'),
    ('>Proyectos<', '>Projects<'),
    ('>Experiencia<', '>Experience<'),
    ('>Habilidades<', '>Skills<'),
    ('>Formación<', '>Education<'),
    ('>Contacto<', '>Contact<'),
    ('aria-label="Idioma"', 'aria-label="Language"'),
    ('<a href="/" lang="es" hreflang="es" aria-current="page">ES</a> <a href="/en/" lang="en" hreflang="en">EN</a>',
     '<a href="/" lang="es" hreflang="es">ES</a> <a href="/en/" lang="en" hreflang="en" aria-current="page">EN</a>'),

    # --- Hero ---
    ('Hola, soy', "Hi, I'm"),
    ('Desarrollador backend · Java y Spring Boot', 'Backend developer · Java and Spring Boot'),
    ('Málaga · presencial, híbrido o remoto', 'Málaga, Spain · on-site, hybrid or remote'),
    ('Abierto a nuevas oportunidades', 'Open to new opportunities'),
    ('>Ver proyectos<', '>View projects<'),
    ('Descargar CV', 'Download CV'),
    ('<li><a href="docs/CV_JoseOrtiz_OnePage.pdf" download>Español <span>PDF</span></a></li> <li><a href="docs/CV_EN_JoseOrtiz_OnePage.pdf" download>English <span>PDF</span></a></li>',
     '<li><a href="docs/CV_EN_JoseOrtiz_OnePage.pdf" download>English <span>PDF</span></a></li> <li><a href="docs/CV_JoseOrtiz_OnePage.pdf" download>Español <span>PDF</span></a></li>'),
    ('alt="Fotografía de José Antonio Ortiz Sánchez"', 'alt="Photo of José Antonio Ortiz Sánchez"'),

    # --- Sobre mí ---
    ('Pasé diez años organizando equipos y operaciones en hostelería. En 2025 di el salto al desarrollo de software y me centré en el backend con Java y Spring Boot: diseñar APIs, modelar datos y dejar el código fácil de mantener para quien venga detrás.',
     'I spent ten years running teams and operations in hospitality. In 2025 I moved into software development and focused on the backend with Java and Spring Boot: designing APIs, modelling data and writing code that is easy to maintain for whoever comes next.'),
    ('De la Diplomatura en Empresariales y de esos años gestionando equipos me quedo con algo que aplico al programar: entender primero qué necesita el negocio y después decidir cómo construirlo.',
     'From my Business Studies degree and those years managing teams I keep one thing I apply when coding: first understand what the business needs, then decide how to build it.'),
    ('aria-label="Volver a ejecutar la petición"', 'aria-label="Run the request again"'),
    ('Respuesta de la API REST de mi', 'Response from the REST API of my'),
    ('>Ver en Swagger<', '>View in Swagger<'),

    # --- Proyectos ---
    ('Documentación Swagger de la API REST de My Portfolio Backend con sus endpoints',
     'Swagger documentation of the My Portfolio Backend REST API and its endpoints'),
    ('API REST con Java 21 y Spring Boot 4 que hice como proyecto técnico para aplicar y demostrar desarrollo backend.',
     'REST API built with Java 21 and Spring Boot 4 as a technical project to apply and showcase backend development.'),
    ('<strong>Incluye:</strong> persistencia con PostgreSQL, seguridad con Spring Security, vistas con Thymeleaf e integración con IA mediante Groq.',
     '<strong>Includes:</strong> PostgreSQL persistence, Spring Security, Thymeleaf views and AI integration through Groq.'),
    ('aria-label="Tecnologías"', 'aria-label="Technologies"'),
    ('Cómo está hecho', "How it's built"),
    ('aria-label="Arquitectura de ', 'aria-label="Architecture of '),
    ('>Clientes<', '>Clients<'),
    ('>Cliente<', '>Client<'),
    ('>Aplicación<', '>Application<'),
    ('>Datos<', '>Data<'),
    ('<span class="arch-layer">API REST</span>', '<span class="arch-layer">REST API</span>'),
    ('Navegador y clientes de la API', 'Browser and API clients'),
    ('Vistas Thymeleaf renderizadas en servidor', 'Server-side rendered Thymeleaf views'),
    ('Swagger UI y este portfolio (GET públicos)', 'Swagger UI and this portfolio (public GETs)'),
    ('Controladores web y API REST', 'Web controllers and REST API'),
    ('Spring Security: login de administración, CORS', 'Spring Security: admin login, CORS'),
    ('Pulsa una pieza para ver su código en GitHub.', 'Click a piece to see its code on GitHub.'),
    ('title="Ver el código en GitHub"', 'title="View the code on GitHub"'),
    ('Servicios y repositorios con JdbcTemplate (SQL a mano)', 'Services and repositories with JdbcTemplate (hand-written SQL)'),
    ('Modera los mensajes del libro de visitas con un LLM antes de guardarlos',
     'Moderates guestbook messages with an LLM before saving them'),
    ('Render despliega automáticamente cada commit en <code>main</code> a partir del',
     'Render automatically deploys every commit to <code>main</code> from the'),
    ('> Código</a>', '> Code</a>'),
    ('Portada de GoGoMap, aplicación para descubrir puntos sostenibles de Málaga',
     'GoGoMap landing page, an app to discover sustainable spots in Málaga'),
    ('Aplicación web colaborativa para localizar puntos relacionados con los 17 ODS en Málaga. Proyecto en equipo.',
     'Collaborative web app to find places related to the 17 UN Sustainable Development Goals in Málaga. Team project.'),
    ('<strong>Mi parte:</strong> el backend (API REST, autenticación y autorización con JWT, persistencia y lógica de negocio). También participé en el frontend y en el despliegue en la nube.',
     '<strong>My part:</strong> the backend (REST API, JWT authentication and authorization, persistence and business logic). I also contributed to the frontend and the cloud deployment.'),
    ('Mapa interactivo con Leaflet', 'Interactive map with Leaflet'),
    ('Spring Security + OAuth2 Resource Server (valida JWT)', 'Spring Security + OAuth2 Resource Server (validates JWT)'),
    # El específico va antes que el genérico, que también aparece en Event Management
    ('DTOs con MapStruct y mappers propios', 'DTOs with MapStruct and hand-written mappers'),
    ('DTOs con MapStruct', 'DTOs with MapStruct'),
    ('CI con <a class="code-link"', 'CI with <a class="code-link"'),
    ('>GitHub Actions</a> en cada push y pull request: tests de Maven, build del frontend e imagen Docker del backend.',
     '>GitHub Actions</a> on every push and pull request: Maven tests, frontend build and backend Docker image.'),
    ('Lista de eventos en la aplicación Event Management tras iniciar sesión',
     'Event list in the Event Management app after signing in'),
    ('Plataforma full-stack para gestionar eventos, con el frontend en Angular 20 y el foco puesto en el backend.',
     'Full-stack platform for managing events, with an Angular 20 frontend and the focus on the backend.'),
    ('<strong>Backend:</strong> API REST con Java 21 y Spring Boot 3.5, autenticación JWT, roles (RBAC), persistencia con JPA y consultas optimizadas para evitar el problema N+1.',
     '<strong>Backend:</strong> REST API with Java 21 and Spring Boot 3.5, JWT authentication, roles (RBAC), JPA persistence and queries optimized to avoid the N+1 problem.'),
    ('SPA con login y gestión de eventos', 'SPA with login and event management'),
    ('Spring Security + JWT con roles (RBAC)', 'Spring Security + JWT with roles (RBAC)'),
    ('Spring Data JPA: JOIN FETCH y @EntityGraph contra N+1', 'Spring Data JPA: JOIN FETCH and @EntityGraph against N+1'),
    ('Tests con <a class="code-link"', 'Tests with <a class="code-link"'),
    ('>JUnit 5, Mockito y MockMvc</a>; base de datos H2 en memoria para las pruebas.',
     '>JUnit 5, Mockito and MockMvc</a>; in-memory H2 database for testing.'),
    ('Las demos están en planes gratuitos que se duermen sin uso. Al abrir esta página se despiertan solas y el indicador de cada proyecto avisa cuando están listas (puede tardar hasta dos minutos).',
     'The demos run on free plans that sleep when idle. Opening this page wakes them up, and the indicator on each project shows when they are ready (it can take up to two minutes).'),

    # --- Experiencia ---
    ('Nov 2025 – Dic 2025 · Málaga', 'Nov 2025 – Dec 2025 · Málaga'),
    ('Desarrollador de software en prácticas (frontend y automatización)', 'Software developer intern (frontend and automation)'),
    ('Desarrollé vistas en Angular y TypeScript conectadas a APIs REST.', 'Built Angular and TypeScript views connected to REST APIs.'),
    ('Automaticé procesos con n8n y trabajé con datos en SQL.', 'Automated processes with n8n and worked with data in SQL.'),
    ('Usé Git a diario y participé en debugging, pruebas y documentación técnica.',
     'Used Git daily and took part in debugging, testing and technical documentation.'),
    ('Oct 2024 – Feb 2025 · Remoto', 'Oct 2024 – Feb 2025 · Remote'),
    ('Especialista en entrenamiento de IA (freelance)', 'AI training specialist (freelance)'),
    ('Evalué respuestas de modelos de lenguaje y detecté errores, sesgos y alucinaciones.',
     'Evaluated language model responses and flagged errors, bias and hallucinations.'),
    ('Redacté prompts y ejemplos para datasets de entrenamiento (SFT y RLHF).', 'Wrote prompts and examples for training datasets (SFT and RLHF).'),
    ('Revisé la calidad de las tareas siguiendo guías de evaluación.', 'Reviewed task quality following evaluation guidelines.'),
    ('>Hostelería<', '>Hospitality<'),
    ('Dirigí equipos y organicé las operaciones del día a día.', 'Led teams and organized day-to-day operations.'),
    ('Me encargué de la planificación, la coordinación y la resolución de incidencias.', 'Handled planning, coordination and incident resolution.'),

    # --- Habilidades ---
    ('>Datos y mensajería<', '>Data and messaging<'),
    ('>Pruebas<', '>Testing<'),
    ('>Herramientas<', '>Tools<'),
    ('Liderazgo de equipos', 'Team leadership'),
    ('Gestión de negocio', 'Business management'),
    ('>Gestión<', '>Management<'),

    # --- Formación ---
    ('Oct 2025 – Jun 2027 · En curso', 'Oct 2025 – Jun 2027 · In progress'),
    ('Desarrollo de Aplicaciones Web (DAW)', 'Web Application Development (DAW)'),
    ('Programa Backend Java con GenAI', 'Backend Java with GenAI program'),
    ('Accenture · Programa Tu Futuro (primera edición)', 'Accenture · Programa Tu Futuro (first edition)'),
    ('Abr 2025 – Dic 2025', 'Apr 2025 – Dec 2025'),
    ('IFCD0112 · Programación con lenguajes orientados a objetos y bases de datos relacionales',
     'IFCD0112 · Object-oriented programming and relational databases'),
    ('Diplomatura en Ciencias Empresariales', 'Diploma in Business Studies'),
    ('>Universidad de Málaga<', '>University of Málaga<'),
    ('Inglés C1', 'English C1'),
    ('Certificaciones y cursos', 'Certifications and courses'),
    ('Google · Ene 2026', 'Google · Jan 2026'),
    ('Amazon Web Services · Curso · Dic 2025', 'Amazon Web Services · Course · Dec 2025'),
    ('Java: Spring Boot – Guía Definitiva', 'Java: Spring Boot – Definitive Guide'),
    ('DevTalles · Curso · 2026', 'DevTalles · Course · 2026'),

    # --- Contacto y pie ---
    ('¿Tienes una oferta o quieres comentar algún proyecto? Escríbeme directamente, por',
     'Have an offer or want to talk about a project? Email me directly, reach me on'),
    ('LinkedIn</a> o con el formulario.', 'LinkedIn</a> or use the form.'),
    ('value="Nuevo mensaje desde jortiz.dev"', 'value="New message from jortiz.dev (EN)"'),
    ('>Nombre<', '>Name<'),
    ('>Mensaje<', '>Message<'),
    ('Enviar mensaje', 'Send message'),
    ('Volver arriba', 'Back to top'),
]

# Palabras que delatan texto en español sin traducir (se ignoran nombres propios)
SPANISH_HINTS = re.compile(
    r'\b(?:y|de|del|con|para|en|los|las|una|que|mi|está|también|cómo|más|sobre|desde|tras)\b')
IGNORE_IN_CHECK = ('Programa Tu Futuro', 'Fundación Esplai', 'Universidad de Málaga', 'Español',
                   'CPIFP Alan Turing', 'EOI Málaga')


def pattern(text):
    """Convierte el texto en una expresión regular insensible a saltos de línea y espacios."""
    parts = re.split(r'\s+', text.strip())
    return re.compile(r'\s+'.join(re.escape(p) for p in parts))


def main():
    html = io.open(SRC, encoding='utf-8').read()

    missing = []
    for es, en in TRANSLATIONS:
        html, n = pattern(es).subn(lambda _m, en=en: en, html)
        if n == 0:
            missing.append(es)
    if missing:
        print('No encuentro estos textos en index.html (¿han cambiado?). Actualiza TRANSLATIONS:')
        for m in missing:
            print('  -', m[:110])
        sys.exit(1)

    # Rutas relativas -> absolutas, porque la página vive en /en/
    html = re.sub(r'((?:href|src)=")(?!https?:|#|/|mailto:|tel:|data:)', r'\1/', html)

    # Comprobación: texto visible que parezca seguir en español
    visible = re.sub(r'<script.*?</script>|<!--.*?-->|<[^>]+>', '\n', html, flags=re.S)
    suspects = []
    for line in (l.strip() for l in visible.splitlines()):
        if not line or any(x in line for x in IGNORE_IN_CHECK):
            continue
        if SPANISH_HINTS.search(line):
            suspects.append(line)
    if suspects:
        print('Aviso, texto que podría seguir en español:')
        for s in suspects:
            print('  -', s[:110])

    os.makedirs(os.path.dirname(DST), exist_ok=True)
    with io.open(DST, 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)
    print('Generado en/index.html')


if __name__ == '__main__':
    main()
