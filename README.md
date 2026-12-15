# Consorzio Vivai Pontini

Vista italiana de 19 páginas en HTML, CSS y JavaScript. La versión de revisión se publica en https://pontini.vercel.app/ mediante el build de la rama principal.

## Desarrollo y pruebas

- `npm run dev` sirve la raíz en http://127.0.0.1:4173/ para desarrollo local.
- `npm run check` comprueba la sintaxis de JavaScript.
- `npm run qa` recorre las páginas, comprueba los enlaces, el menú, el contenido de galerías, el calendario y la composición de consultas. Requiere el servidor, Playwright y Chromium disponibles en Node. Se puede definir `PONTINI_PREVIEW` para otra URL de prueba. Resultados en `tmp/qa/`.
- `npm run build` genera `dist/` con las páginas, estilos, scripts y assets públicos. El resto de los documentos y las auditorías quedan fuera. Vercel usa este directorio.

## Edición

Los HTML de la raíz contienen los textos e imágenes. Para la oferta común de doce páginas, editar `components/catalog-offer.html` y ejecutar `python3 scripts/sync-catalog-offer.py`. Verificar con `python3 scripts/sync-catalog-offer.py --check`. Las migas y el JSON-LD se regeneran en el build desde `scripts/breadcrumbs.mjs`. Los textos de los niveles contemplan italiano e inglés. La web actual está en italiano. El anterior generador de esquemas de wireframe queda para referencia histórica y no debe sobrescribir el contenido editorial.

El PDF descargable en `assets/catalogo-pontini.pdf` recoge las 57 plantas fotografiadas de las dos familias. El breve montaje de Capolavoro! usa recursos de marca en dos formatos, MP4 y WebM, con reproducción iniciada por el visitante. Son propuestas para validar. Sustituirlos por las piezas finales que proporcione Floramedia.

## Integraciones y material pendiente

- El portal B2B enlaza al destino publicado por el Consorzio. El formulario compone un borrador en el navegador y permite abrir la aplicación de correo o copiar el texto. No existe almacenamiento de consultas en el sitio ni envío automático. Comprobar el destinatario con el cliente antes de configurar SMTP. La disponibilidad semanal se solicita por correo y los seis calendarios son estáticos. Anthurium y Pothos tienen suministro anual confirmado. Los otros cuatro calendarios muestran meses de ejemplo.
- Google Maps solo se carga por petición del visitante. Revisar la información de privacidad y los servicios con el cliente antes del lanzamiento. WhatsApp necesita número confirmado.
- El mapa identifica el origen de la producción. Queda pendiente la cobertura por país. La cartografía base procede de Natural Earth, dominio público. Siguen en revisión los banners de categoría, las fotos de equipo, textos de Monstera y Phalaenopsis, iconos complementarios y tipografía. Playfair Display Bold sustituye a Acta Display temporalmente.
- La integración con el CMS y la traducción son fases posteriores. El entorno de WordPress de pruebas se documenta en `staging/estado-servidor.md`.

Los documentos de `docs/` e `investigacion/` recogen las decisiones y referencias de las fases previas.
