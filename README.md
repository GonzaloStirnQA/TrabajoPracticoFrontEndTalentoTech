# Lo de Liam

Sitio web de **Lo de Liam**, un emprendimiento familiar de productos de limpieza. Es un e-commerce sencillo: muestra el catálogo (cargado desde un archivo JSON con `fetch`) con filtro por categoría y buscador, permite armar un carrito de compras, leer reseñas y contactar al negocio. Incluye modo oscuro.

Proyecto final de Front End (Talento Tech).

**Sitio publicado:** https://gonzalostirnqa.github.io/TrabajoPracticoFrontEndTalentoTech/

## Tecnologías

- **HTML5 semántico**: `header`, `nav`, `main`, `section`, `footer`.
- **CSS** (`styles.css`) + **Bootstrap 5**: navbar responsive, panel del carrito (offcanvas), modal, avisos (toast) y estilos de formulario.
- **Flexbox** para las cards de productos y **Grid** para las reseñas. Media queries en la sección de contacto.
- **JavaScript** (`script.js`):
  - `fetch` para cargar los productos desde `productos.json` y mostrarlos como cards.
  - Filtro por categoría (Cocina, Desinfección, Pisos, Accesorios) y buscador de productos.
  - Modo oscuro que se recuerda en el navegador (`localStorage`) y respeta la preferencia del sistema.
  - Carrito de compras con `localStorage`: agregar, cambiar cantidades, eliminar, vaciar, contador y total en tiempo real. El carrito se mantiene al recargar o cerrar la página.
  - Compra simulada (no se realiza ningún cobro).
  - Validación del formulario de contacto (campos requeridos y formato de correo).
- **Formspree** para el envío del formulario de contacto.
- **SEO y accesibilidad**: metaetiquetas (description, Open Graph, canonical), `alt` en las imágenes, enlace para saltar al contenido, etiquetas ARIA, foco visible y navegación completa con teclado.

## Estructura

```
├── index.html
├── styles.css
├── script.js
├── productos.json
├── README.md
└── assets/img/   (logo e imágenes de productos)
```

## Cómo probarlo en tu computadora

Como la página usa `fetch`, no funciona abriendo `index.html` con doble clic. Hay que servirla con un servidor local, por ejemplo con la extensión **Live Server** de VS Code, o verla directamente en GitHub Pages.
