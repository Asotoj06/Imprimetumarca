# imprimetumarca

Plataforma e-commerce para imprenta digital publicada en **[imprimetumarca.com.mx](https://imprimetumarca.com.mx)**, construida con **HTML5, CSS3 y JavaScript (Vanilla)** sin frameworks pesados. Permite cotizar al instante lonas publicitarias, tarjetas de presentación, stickers, volantes, vinil adherible y kits para negocios sin depender de cotizaciones manuales por chat.

> **Estado actual:** Prototipo funcional en producción (**Stripe y Supabase aún no están conectados**). El flujo de compra, confirmación y carga de archivos funciona en modo demostración sin realizar cobros reales.

---

## Qué se realizó

### 1. Identidad visual y activos gráficos
- Integración del **logotipo oficial** optimizado para web (`assets/img/logo-imprimetumarca-web.png`) conservando el archivo original (`assets/img/logo-imprimetumarca.png`).
- Generación del **favicon** cuadrado a partir del isotipo CMYK (`assets/favicon/favicon.png`).
- 7 fotografías de estudio consistentes con la paleta CMYK para el hero, productos y kits (`hero-imprenta.jpg`, `prod-tarjetas.jpg`, `prod-lonas.jpg`, `prod-stickers.jpg`, `prod-volantes.jpg`, `prod-vinil.jpg`, `kits-negocio.jpg`).
- Paleta CMYK oficial (`#00AEEF` cian, `#EC008C` magenta, `#FFF200` amarillo siempre con tinta oscura y `#0D151D` negro tinta) combinada con una escala neutra en un solo tono (*ink-slate*, `hue 208°`).

### 2. Sistema de diseño y refinamiento UI/UX (`css/styles.css`)
- **Geometría concéntrica:** radio interior calculado a partir del exterior menos el padding (`--r-inner: calc(var(--r-outer) - var(--pad-frame))`).
- **Tipografía y legibilidad:** `Montserrat` + `Inter`, contraste WCAG AA/AAA (cian sólido `#0077B3` para CTAs), cero texto pequeño delgado, cero cursivas sueltas, **números tabulares** (`tabular-nums`) en precios y contadores, **monospace con ceros tachados** (`slashed-zero`) solo para SKUs/IDs/código y **comillas colgantes** en testimonios.
- **Layout y accesibilidad:** contenedor unificado (`1200px`), `overflow-x: clip`, alturas de drawers/modales en `svh`, foco visible global (`:focus-visible`), botones en una sola línea con áreas táctiles ≥ `44px` (*Fitts's Law*) y soporte para `prefers-reduced-motion`.
- **Micro-interacciones útiles:** *pulse to confirm*, *crossfade* de iconos con desenfoque (`blur(4px)`), expansión progresiva (`grid-template-rows`) en FAQ y detalle de diseño, *stage the focus* detrás de overlays, *reveal with mask* (`clip-path`), rebote elástico (*rubber band*) en tiras horizontales táctiles y estados de carga en formularios.

### 3. Catálogo interactivo y flujo de compra (modo demo)
- **`js/catalogo-stripe.js`:** diccionario estático de **5 líneas de producto (160 variantes)**, **2 kits B2B** (`Kit Apertura` y `Kit Emprendedor`) y el extra fijo `Servicio de Diseño Básico (+$250 MXN)`. Cada variante incluye `sku`, precios MXN y `stripePriceId` *placeholder* listo para la futura integración con Stripe.
  - **Tarjetas de presentación:** 24 variantes (`$360 – $2,280 MXN`)
  - **Lonas publicitarias (incl. Roll-Up):** 36 variantes (`$190 – $2,280 MXN`)
  - **Stickers y etiquetas:** 36 variantes (`$270 – $2,360 MXN`)
  - **Volantes y flyers:** 24 variantes (`$440 – $4,940 MXN`)
  - **Vinil adherible y microperforado:** 40 variantes (`$320 – $2,720 MXN`)
- **`js/checkout.js`:** búsqueda instantánea sin retardo en header, cotizador rápido en la portada, carrito persistente en `localStorage`, modal de checkout demo (con vista previa del payload `[{ price_id, quantity }]` para Stripe) y modal de solicitud de tarifa maquila para agencias.
- **`js/selector-productos.js`:** configurador dedicado por producto con galería de miniaturas, tabs de especificaciones/preprensa, cambio de precio en vivo y dos caminos claros (*Ya tengo mi archivo* / *Necesito diseño +$250*).
- **`js/upload-archivo.js` (`orden-confirmada.html`):** pantalla post-pago con zona *drag & drop* que valida formato (`.pdf`, `.ai`, `.cdr`, `.eps`, `.tiff`, `.png`, `.jpg`) y tamaño (máx. 150 MB), muestra vista previa/progreso y avanza el tracker de estado (`Recibido` → `En preprensa`).

### 4. SEO técnico y stubs de backend
- Metaetiquetas completas (`description`, `theme-color`, Open Graph y Twitter Cards con imagen de vista previa) en las 7 páginas HTML.
- Datos estructurados JSON-LD (`LocalBusiness` en portada y `Product` en cada configurador).
- `robots.txt` y `sitemap.xml` apuntando a `https://imprimetumarca.com.mx`.
- Stubs preparados en `functions/api/` (`create-checkout.js` y `stripe-webhook.js`) respondiendo HTTP `501` hasta conectar Stripe y Supabase.

### 5. Despliegue en producción (Cloudflare + GitHub + Hostinger)
- **Control de versiones:** repositorio en GitHub (`Asotoj06/Imprimetumarca`, rama `main`). Se agregó `.gitignore` para excluir documentos internos (`Contexto/`).
- **Hosting y CI/CD:** desplegado en **Cloudflare Workers (Static Assets)** mediante `wrangler.jsonc` (con logs y trazas de observabilidad habilitados) y `.assetsignore` (para no exponer archivos internos, `functions/` ni este `README.md` como assets públicos). Cada `git push` a `main` actualiza el sitio automáticamente.
- **Dominio y DNS:** `imprimetumarca.com.mx` (registrado en Hostinger) migrado a los nameservers de Cloudflare, limpiando los registros de *parking* anteriores y conectado al Worker como dominio personalizado (`imprimetumarca.com.mx` y `www.imprimetumarca.com.mx`) con SSL/HTTPS gestionado por Cloudflare.

---

## Estructura del repositorio

```text
Imprimetumarca/
├── index.html                      # Portada, cotizador rápido, productos gancho y kits B2B
├── orden-confirmada.html           # Post-pago demo y subida de archivo (preprensa)
├── productos/
│   ├── tarjetas-presentacion.html  # Configurador SEO de tarjetas couché 300g
│   ├── lonas-publicitarias.html    # Configurador SEO de lonas 13 oz, mesh y Roll-Up
│   ├── stickers-etiquetas.html     # Configurador SEO de stickers en vinil
│   ├── volantes-flyers.html        # Configurador SEO de volantes por millar
│   └── vinil-adherible.html        # Configurador SEO de vinil y microperforado
├── css/
│   └── styles.css                  # Sistema de diseño CMYK y micro-interacciones
├── js/
│   ├── catalogo-stripe.js          # Catálogo, variantes, SKUs y placeholders price_id
│   ├── checkout.js                 # Carrito, búsqueda, cotizador rápido y checkout demo
│   ├── selector-productos.js       # Lógica de configuradores de producto
│   └── upload-archivo.js           # Validación y carga simulada de artes finales
├── assets/
│   ├── favicon/                    # favicon.png (isotipo oficial)
│   └── img/                        # Logo web, logo original y fotos de productos
├── functions/api/                  # Stubs sin conectar para Stripe y Supabase (HTTP 501)
├── robots.txt                      # Reglas de rastreo para buscadores
├── sitemap.xml                     # Mapa del sitio para imprimetumarca.com.mx
├── wrangler.jsonc                  # Configuración de despliegue Cloudflare Workers
├── .assetsignore                   # Exclusiones de archivos no públicos en Cloudflare
└── .gitignore                      # Exclusiones del repositorio (Contexto/, temporales)
```

---

## Cómo probarlo localmente

Todas las rutas son relativas, así que no necesitas instalar dependencias ni levantar servidor: abre `index.html` directamente en tu navegador para probar la búsqueda, el cotizador rápido, los configuradores, el carrito, el checkout demo y la subida de archivo en `orden-confirmada.html`.

---

## Próximos pasos

1. Validar precios finales en MXN y crear los productos en **Stripe**, reemplazando los `price_PLACEHOLDER_...` en `js/catalogo-stripe.js`.
2. Conectar las rutas de backend (`/api/create-checkout` y `/api/stripe-webhook`) con las variables secretas de Stripe (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) en Cloudflare.
3. Conectar **Supabase** (tabla `pedidos` y bucket privado `archivos-impresion`) para registrar órdenes pagadas y almacenar los archivos de impresión reales.
4. Configurar notificaciones automáticas (ej. Resend / Make / Zapier) para confirmar pedidos al cliente y alertar al taller.
