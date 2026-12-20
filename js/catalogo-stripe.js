/**
 * imprimetumarca — Catálogo y diccionario estático de variantes (listo para Stripe)
 *
 * IMPORTANTE (Modo Prototipo):
 * - Stripe NO está conectado todavía. Todos los `stripePriceId` son placeholders
 *   estáticos con el formato exacto que usará `/api/create-checkout` en Cloudflare Pages.
 * - Cuando se cree el catálogo en Stripe Dashboard, bastará con reemplazar los valores
 *   `price_PLACEHOLDER_...` (y opcionalmente `paymentLinkUrl`).
 */
(function () {
  'use strict';

  const DESIGN_ADDON = {
    sku: 'servicio_diseno_basico',
    nombre: 'Servicio de Diseño Básico',
    descripcion: 'Armado de arte final listo para impresión (hasta 2 rondas de ajuste).',
    precioMxn: 250,
    stripePriceId: 'price_PLACEHOLDER_diseno_basico',
  };

  function slugPart(str) {
    return String(str)
      .toLowerCase()
      .replace(/\./g, 'p')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
  }

  function makeVariant(sku, precioMxn, precioAnteriorMxn, extra) {
    const ahorroPct =
      precioAnteriorMxn && precioAnteriorMxn > precioMxn
        ? Math.round(((precioAnteriorMxn - precioMxn) / precioAnteriorMxn) * 100)
        : 0;
    return Object.assign(
      {
        sku,
        precioMxn,
        precioAnteriorMxn: precioAnteriorMxn || null,
        ahorroPct,
        stripePriceId: 'price_PLACEHOLDER_' + slugPart(sku),
        paymentLinkUrl: null,
      },
      extra || {}
    );
  }

  /* ------------------------------------------------------------------------
   * Generadores determinísticos de tablas estáticas de variantes
   * (Produce un diccionario plano varianteKey -> { sku, precioMxn, stripePriceId })
   * ------------------------------------------------------------------------ */

  function buildTarjetasVariants() {
    const map = {};
    const basePrices = { 500: 360, 1000: 490, 2000: 840, 5000: 1790 };
    const oldPrices = { 500: 420, 1000: 590, 2000: 1050, 5000: 2290 };
    const acabadoAdd = { mate: 0, brillante: 0, barniz_uv: 110 };
    const carasMult = { frente: 1, ambos_lados: 1.2 };

    Object.keys(basePrices).forEach(function (qtyStr) {
      const qty = Number(qtyStr);
      ['mate', 'brillante', 'barniz_uv'].forEach(function (acabado) {
        ['frente', 'ambos_lados'].forEach(function (caras) {
          const key = [acabado, caras, qtyStr].join('|');
          const raw = (basePrices[qty] + acabadoAdd[acabado]) * carasMult[caras];
          const oldRaw = (oldPrices[qty] + acabadoAdd[acabado]) * carasMult[caras];
          const precio = Math.round(raw / 10) * 10;
          const precioOld = Math.round(oldRaw / 10) * 10;
          const sku = 'tarjetas_' + qty + '_' + acabado + '_' + (caras === 'frente' ? '1c' : '2c');
          map[key] = makeVariant(sku, precio, precioOld, {
            unitLabel: '$' + (precio / qty).toFixed(2) + ' / tarjeta',
            cantidadNumerica: qty,
          });
        });
      });
    });
    return map;
  }

  function buildLonasVariants() {
    const map = {};
    const medidas = {
      '1x1': { m2: 1, std: 190, old: 230 },
      '2x1': { m2: 2, std: 340, old: 410 },
      '3x1': { m2: 3, std: 490, old: 590 },
      '2x1.5': { m2: 3, std: 510, old: 610 },
      '3x2': { m2: 6, std: 920, old: 1120 },
      '4x2': { m2: 8, std: 1190, old: 1450 },
    };
    const matAddPerM2 = { lona_13oz: 0, lona_mesh: 55 };
    const finishAdd = { bastilla_ojillos: 0, bolsa_tubo: 40, rollup_85x200: 650 };

    Object.keys(medidas).forEach(function (med) {
      const info = medidas[med];
      ['lona_13oz', 'lona_mesh'].forEach(function (mat) {
        ['bastilla_ojillos', 'bolsa_tubo', 'rollup_85x200'].forEach(function (acabado) {
          const key = [med, mat, acabado].join('|');
          const precio = Math.round((info.std + info.m2 * matAddPerM2[mat] + finishAdd[acabado]) / 10) * 10;
          const precioOld = Math.round((info.old + info.m2 * matAddPerM2[mat] + finishAdd[acabado]) / 10) * 10;
          const sku = 'lona_' + slugPart(med) + '_' + (mat === 'lona_13oz' ? '13oz' : 'mesh') + '_' + acabado;
          map[key] = makeVariant(sku, precio, precioOld, {
            unitLabel: '$' + Math.round(precio / info.m2) + ' MXN / m² (' + info.m2 + ' m²)',
            areaM2: info.m2,
          });
        });
      });
    });
    return map;
  }

  function buildStickersVariants() {
    const map = {};
    const baseByQty = { 100: 290, 250: 540, 500: 890, 1000: 1490 };
    const oldByQty = { 100: 350, 250: 660, 500: 1120, 1000: 1890 };
    const sizeMult = { '5x5': 1, '7x7': 1.25, '10x10': 1.55 };
    const cutAdd = { circular: 0, troquelado: 50, planilla: -20 };

    Object.keys(baseByQty).forEach(function (qtyStr) {
      const qty = Number(qtyStr);
      ['circular', 'troquelado', 'planilla'].forEach(function (corte) {
        ['5x5', '7x7', '10x10'].forEach(function (med) {
          const key = [corte, med, qtyStr].join('|');
          const precio = Math.max(190, Math.round((baseByQty[qty] * sizeMult[med] + cutAdd[corte]) / 10) * 10);
          const precioOld = Math.round((oldByQty[qty] * sizeMult[med] + Math.max(0, cutAdd[corte])) / 10) * 10;
          const sku = 'stickers_' + qty + '_' + corte + '_' + med;
          map[key] = makeVariant(sku, precio, precioOld, {
            unitLabel: '$' + (precio / qty).toFixed(2) + ' / sticker',
            cantidadNumerica: qty,
          });
        });
      });
    });
    return map;
  }

  function buildVolantesVariants() {
    const map = {};
    const baseByQty = { 500: 520, 1000: 760, 2000: 1320, 5000: 2790 };
    const oldByQty = { 500: 620, 1000: 940, 2000: 1650, 5000: 3550 };
    const sizeMult = { 'cuarto_carta': 0.85, 'media_carta': 1, 'carta': 1.45 };
    const impMult = { frente: 1, ambos_lados: 1.22 };

    Object.keys(baseByQty).forEach(function (qtyStr) {
      const qty = Number(qtyStr);
      ['cuarto_carta', 'media_carta', 'carta'].forEach(function (tam) {
        ['frente', 'ambos_lados'].forEach(function (imp) {
          const key = [tam, imp, qtyStr].join('|');
          const precio = Math.round((baseByQty[qty] * sizeMult[tam] * impMult[imp]) / 10) * 10;
          const precioOld = Math.round((oldByQty[qty] * sizeMult[tam] * impMult[imp]) / 10) * 10;
          const sku = 'volantes_' + qty + '_' + tam + '_' + (imp === 'frente' ? '1c' : '2c');
          map[key] = makeVariant(sku, precio, precioOld, {
            unitLabel: '$' + (precio / qty).toFixed(2) + ' / volante',
            cantidadNumerica: qty,
          });
        });
      });
    });
    return map;
  }

  function buildVinilVariants() {
    const map = {};
    const tipoBaseM2 = {
      adherible_brillante: 320,
      adherible_mate: 330,
      microperforado: 420,
      corte_vinil: 390,
    };
    const medidas = {
      '1x1': 1,
      '2x1': 2,
      '3x1': 3,
      '2x1.5': 3,
      '3x2': 6,
    };
    const lamAdd = { sin_laminar: 0, laminado_uv: 95 };

    Object.keys(tipoBaseM2).forEach(function (tipo) {
      Object.keys(medidas).forEach(function (med) {
        const m2 = medidas[med];
        const volDisc = m2 >= 6 ? 0.88 : m2 >= 3 ? 0.93 : 1;
        ['sin_laminar', 'laminado_uv'].forEach(function (lam) {
          const key = [tipo, med, lam].join('|');
          const precio = Math.round((m2 * (tipoBaseM2[tipo] + lamAdd[lam]) * volDisc) / 10) * 10;
          const precioOld = Math.round((m2 * (tipoBaseM2[tipo] + lamAdd[lam]) * 1.15) / 10) * 10;
          const sku = 'vinil_' + tipo + '_' + slugPart(med) + '_' + lam;
          map[key] = makeVariant(sku, precio, precioOld, {
            unitLabel: '$' + Math.round(precio / m2) + ' MXN / m² (' + m2 + ' m²)',
            areaM2: m2,
          });
        });
      });
    });
    return map;
  }

  /* ------------------------------------------------------------------------
   * Catálogo Principal
   * ------------------------------------------------------------------------ */
  const PRODUCTOS = {
    tarjetas: {
      id: 'tarjetas',
      nombre: 'Tarjetas de Presentación',
      slug: 'productos/tarjetas-presentacion.html',
      categoria: 'Papelería Comercial',
      nivel: 1,
      badge: 'Más vendido',
      imagen: 'assets/img/prod-tarjetas.jpg',
      galeria: [
        'assets/img/prod-tarjetas.jpg',
        'assets/img/hero-imprenta.jpg',
        'assets/img/kits-negocio.jpg',
      ],
      precioDesde: 360,
      descripcionCorta: 'Couché 300g de alta blancura con corte preciso e impresión CMYK nítida.',
      tiempoProduccion: '24 horas hábiles (corte diario 2:00 PM)',
      atributos: [
        {
          id: 'acabado',
          label: 'Acabado',
          hint: 'Protección profesional',
          opciones: [
            { value: 'mate', label: 'Laminado Mate', meta: 'Tacto suave' },
            { value: 'brillante', label: 'Brillante', meta: 'Colores vivos' },
            { value: 'barniz_uv', label: 'Barniz UV', meta: 'Alto brillo' },
          ],
          default: 'mate',
        },
        {
          id: 'caras',
          label: 'Impresión',
          hint: 'Medida estándar 9×5 cm',
          opciones: [
            { value: 'frente', label: 'Solo Frente', meta: '4×0 tintas' },
            { value: 'ambos_lados', label: 'Ambos Lados', meta: '4×4 tintas' },
          ],
          default: 'ambos_lados',
        },
        {
          id: 'cantidad',
          label: 'Cantidad',
          hint: 'Mayor volumen = mejor precio',
          opciones: [
            { value: '500', label: '500 pzas', meta: 'Emprendedor' },
            { value: '1000', label: '1,000 pzas', meta: 'Más pedido', tag: 'Más pedido' },
            { value: '2000', label: '2,000 pzas', meta: '-19% unitario' },
            { value: '5000', label: '5,000 pzas', meta: 'Mejor precio', tag: 'Mejor precio' },
          ],
          default: '1000',
        },
      ],
      variantes: buildTarjetasVariants(),
      especificaciones: {
        medidaFinal: '9.0 × 5.0 cm',
        medidaArchivo: '9.4 × 5.4 cm (con rebase)',
        resolucion: '300 DPI reales en CMYK',
        formatos: 'PDF, AI, CDR, EPS, TIFF, PNG/JPG alta',
        sustrato: 'Cartulina Couché 300g importada',
      },
    },

    lonas: {
      id: 'lonas',
      nombre: 'Lonas Publicitarias',
      slug: 'productos/lonas-publicitarias.html',
      categoria: 'Gran Formato',
      nivel: 1,
      badge: 'Entrega rápida',
      imagen: 'assets/img/prod-lonas.jpg',
      galeria: [
        'assets/img/prod-lonas.jpg',
        'assets/img/hero-imprenta.jpg',
        'assets/img/kits-negocio.jpg',
      ],
      precioDesde: 190,
      descripcionCorta: 'Lona front 13oz o mesh exterior resistente al sol y lluvia, lista para colgar.',
      tiempoProduccion: 'Mismo día / 24 hrs (corte 2:00 PM)',
      atributos: [
        {
          id: 'medida',
          label: 'Medida (Ancho × Alto)',
          hint: 'Estándar o por m²',
          opciones: [
            { value: '1x1', label: '1 × 1 m', meta: '1 m² · Estándar' },
            { value: '2x1', label: '2 × 1 m', meta: '2 m² · Popular', tag: 'Más pedido' },
            { value: '3x1', label: '3 × 1 m', meta: '3 m² · Fachada' },
            { value: '2x1.5', label: '2 × 1.5 m', meta: '3 m² · Cuadrada' },
            { value: '3x2', label: '3 × 2 m', meta: '6 m² · Gran impacto' },
            { value: '4x2', label: '4 × 2 m', meta: '8 m² · Espectacular', tag: 'Mayoreo' },
          ],
          default: '2x1',
        },
        {
          id: 'material',
          label: 'Material',
          hint: 'Tintas ecosolventes UV',
          opciones: [
            { value: 'lona_13oz', label: 'Lona 13 oz', meta: 'Exterior estándar' },
            { value: 'lona_mesh', label: 'Lona Mesh', meta: 'Permite paso de aire' },
          ],
          default: 'lona_13oz',
        },
        {
          id: 'acabado',
          label: 'Acabado',
          hint: 'Lista para instalar',
          opciones: [
            { value: 'bastilla_ojillos', label: 'Bastilla y Ojillos', meta: 'Incluido' },
            { value: 'bolsa_tubo', label: 'Bolsa para Tubo', meta: '+$40 MXN' },
            { value: 'rollup_85x200', label: 'Con Roll-Up', meta: 'Estructura +$650' },
          ],
          default: 'bastilla_ojillos',
        },
      ],
      variantes: buildLonasVariants(),
      especificaciones: {
        medidaFinal: 'Según selección (tolerancia ±1 cm)',
        medidaArchivo: 'Tamaño real 1:1 sin rebasado extra',
        resolucion: '150 DPI reales a escala 1:1 (CMYK)',
        formatos: 'PDF, TIFF, JPG alta, AI/CDR en curvas',
        sustrato: 'Lona PVC front 13 oz o Mesh microperforada',
      },
    },

    stickers: {
      id: 'stickers',
      nombre: 'Stickers y Etiquetas',
      slug: 'productos/stickers-etiquetas.html',
      categoria: 'Etiquetas y Empaque',
      nivel: 2,
      badge: 'Troquel preciso',
      imagen: 'assets/img/prod-stickers.jpg',
      galeria: [
        'assets/img/prod-stickers.jpg',
        'assets/img/hero-imprenta.jpg',
        'assets/img/kits-negocio.jpg',
      ],
      precioDesde: 270,
      descripcionCorta: 'Vinil autoadherible resistente al agua, ideales para empaques, vasos y marca.',
      tiempoProduccion: '24 a 48 horas hábiles',
      atributos: [
        {
          id: 'corte',
          label: 'Tipo de corte',
          hint: 'Fácil despegue',
          opciones: [
            { value: 'circular', label: 'Circular / Cuadrado', meta: 'Clásico' },
            { value: 'troquelado', label: 'Troquelado', meta: 'Silueta de logo', tag: 'Más pedido' },
            { value: 'planilla', label: 'En Planilla', meta: 'Kiss-cut económico' },
          ],
          default: 'troquelado',
        },
        {
          id: 'medida',
          label: 'Medida aproximada',
          hint: 'Proporción del diseño',
          opciones: [
            { value: '5x5', label: '5 × 5 cm', meta: 'Empaque pequeño' },
            { value: '7x7', label: '7 × 7 cm', meta: 'Vasos / bolsas' },
            { value: '10x10', label: '10 × 10 cm', meta: 'Alto impacto' },
          ],
          default: '5x5',
        },
        {
          id: 'cantidad',
          label: 'Cantidad',
          hint: 'Descuento por volumen',
          opciones: [
            { value: '100', label: '100 pzas', meta: 'Prueba' },
            { value: '250', label: '250 pzas', meta: 'Negocio' },
            { value: '500', label: '500 pzas', meta: 'Ahorra 20%', tag: 'Ahorra 20%' },
            { value: '1000', label: '1,000 pzas', meta: 'Mejor precio', tag: 'Mejor precio' },
          ],
          default: '250',
        },
      ],
      variantes: buildStickersVariants(),
      especificaciones: {
        medidaFinal: '5×5, 7×7 o 10×10 cm (o proporcional)',
        medidaArchivo: 'Incluir línea de corte vectorizada + 2 mm rebase',
        resolucion: '300 DPI en CMYK',
        formatos: 'PDF, AI, CDR, PNG fondo transparente 300 DPI',
        sustrato: 'Vinil PVC blanco brillante o mate impermeable',
      },
    },

    volantes: {
      id: 'volantes',
      nombre: 'Volantes y Flyers',
      slug: 'productos/volantes-flyers.html',
      categoria: 'Promoción Masiva',
      nivel: 2,
      badge: 'Por millar',
      imagen: 'assets/img/prod-volantes.jpg',
      galeria: [
        'assets/img/prod-volantes.jpg',
        'assets/img/hero-imprenta.jpg',
        'assets/img/kits-negocio.jpg',
      ],
      precioDesde: 440,
      descripcionCorta: 'Impresión vibrante en couché 150g para promociones, menús y campañas locales.',
      tiempoProduccion: '24 a 48 horas hábiles',
      atributos: [
        {
          id: 'tamano',
          label: 'Tamaño',
          hint: 'Estándar comercial',
          opciones: [
            { value: 'cuarto_carta', label: '1/4 Carta', meta: '10.7 × 14 cm' },
            { value: 'media_carta', label: '1/2 Carta', meta: '14 × 21.5 cm', tag: 'Más pedido' },
            { value: 'carta', label: 'Carta', meta: '21.5 × 28 cm' },
          ],
          default: 'media_carta',
        },
        {
          id: 'impresion',
          label: 'Caras',
          hint: 'Todo color CMYK',
          opciones: [
            { value: 'frente', label: 'Solo Frente', meta: '4×0 tintas' },
            { value: 'ambos_lados', label: 'Ambos Lados', meta: '4×4 tintas' },
          ],
          default: 'ambos_lados',
        },
        {
          id: 'cantidad',
          label: 'Cantidad',
          hint: 'Precio por millar',
          opciones: [
            { value: '500', label: '500 pzas', meta: 'Campaña local' },
            { value: '1000', label: '1,000 pzas', meta: '1 millar', tag: 'Más pedido' },
            { value: '2000', label: '2,000 pzas', meta: '2 millares' },
            { value: '5000', label: '5,000 pzas', meta: 'Masivo', tag: 'Mejor precio' },
          ],
          default: '1000',
        },
      ],
      variantes: buildVolantesVariants(),
      especificaciones: {
        medidaFinal: '1/4 carta, 1/2 carta o carta completa',
        medidaArchivo: 'Agregar 3 mm de rebase por lado',
        resolucion: '300 DPI en CMYK',
        formatos: 'PDF, AI, CDR, EPS, JPG alta resolución',
        sustrato: 'Papel Couché brillante de 150g',
      },
    },

    vinil: {
      id: 'vinil',
      nombre: 'Vinil Adherible y Microperforado',
      slug: 'productos/vinil-adherible.html',
      categoria: 'Rotulación y Ventanales',
      nivel: 2,
      badge: 'Exterior UV',
      imagen: 'assets/img/prod-vinil.jpg',
      galeria: [
        'assets/img/prod-vinil.jpg',
        'assets/img/prod-lonas.jpg',
        'assets/img/hero-imprenta.jpg',
      ],
      precioDesde: 320,
      descripcionCorta: 'Rotulación de vitrinas, muros, vehículos y ventanas con adhesivo de larga duración.',
      tiempoProduccion: '24 a 48 horas hábiles',
      atributos: [
        {
          id: 'tipo',
          label: 'Tipo de vinil',
          hint: 'Acabado profesional',
          opciones: [
            { value: 'adherible_brillante', label: 'Brillante', meta: 'Color intenso' },
            { value: 'adherible_mate', label: 'Mate', meta: 'Sin reflejos' },
            { value: 'microperforado', label: 'Microperforado', meta: 'Ventanas' },
            { value: 'corte_vinil', label: 'Corte de Vinil', meta: 'Logo calado' },
          ],
          default: 'adherible_brillante',
        },
        {
          id: 'medida',
          label: 'Área / Medida',
          hint: 'Descuento desde 3 m²',
          opciones: [
            { value: '1x1', label: '1 × 1 m', meta: '1 m²' },
            { value: '2x1', label: '2 × 1 m', meta: '2 m²' },
            { value: '3x1', label: '3 × 1 m', meta: '3 m² · -7%' },
            { value: '2x1.5', label: '2 × 1.5 m', meta: '3 m² · -7%' },
            { value: '3x2', label: '3 × 2 m', meta: '6 m² · -12%', tag: 'Mayoreo' },
          ],
          default: '2x1',
        },
        {
          id: 'laminado',
          label: 'Protección extra',
          hint: 'Para mayor durabilidad',
          opciones: [
            { value: 'sin_laminar', label: 'Estándar', meta: 'Uso interior / medio' },
            { value: 'laminado_uv', label: 'Laminado UV', meta: 'Anti-rayón exterior' },
          ],
          default: 'sin_laminar',
        },
      ],
      variantes: buildVinilVariants(),
      especificaciones: {
        medidaFinal: 'Por m² según medida seleccionada',
        medidaArchivo: 'Tamaño real 1:1 (convertir fuentes a curvas)',
        resolucion: '150–300 DPI reales en CMYK',
        formatos: 'PDF, AI, CDR, EPS, TIFF',
        sustrato: 'Vinil calandrado PVC con adhesivo permanente o microperforado 60/40',
      },
    },
  };

  /* ------------------------------------------------------------------------
   * Kits para Negocios (Nivel 3 - B2B)
   * ------------------------------------------------------------------------ */
  const KITS = {
    kit_apertura: {
      id: 'kit_apertura',
      sku: 'kit_apertura_negocio',
      nombre: 'Kit Apertura de Negocio',
      badge: 'Ahorra $250 MXN',
      descripcion: 'Todo lo necesario para inaugurar tu local y atraer clientes desde el día uno.',
      incluye: [
        '1 Lona exterior 2×1 m (13 oz con bastilla y ojillos)',
        '1,000 Tarjetas de presentación (Couché 300g mate, 2 caras)',
        '500 Volantes 1/2 carta a todo color (Couché 150g)',
      ],
      precioMxn: 1190,
      precioAnteriorMxn: 1440,
      imagen: 'assets/img/kits-negocio.jpg',
      stripePriceId: 'price_PLACEHOLDER_kit_apertura_negocio',
      paymentLinkUrl: null,
    },
    kit_emprendedor: {
      id: 'kit_emprendedor',
      sku: 'kit_emprendedor_logo',
      nombre: 'Kit Emprendedor',
      badge: 'Ahorra $120 MXN',
      descripcion: 'Ideal para marcas nuevas, entregas a domicilio y empaques personalizados.',
      incluye: [
        '500 Tarjetas de presentación (Couché 300g mate)',
        '100 Stickers troquelados con tu logo (vinil impermeable)',
        'Revisión básica de archivo (preprensa incluida)',
      ],
      precioMxn: 590,
      precioAnteriorMxn: 710,
      imagen: 'assets/img/prod-stickers.jpg',
      stripePriceId: 'price_PLACEHOLDER_kit_emprendedor_logo',
      paymentLinkUrl: null,
    },
  };

  function getVariant(productId, selection) {
    const prod = PRODUCTOS[productId];
    if (!prod) return null;
    const key = prod.atributos
      .map(function (attr) {
        return selection[attr.id] !== undefined ? selection[attr.id] : attr.default;
      })
      .join('|');
    return prod.variantes[key] || null;
  }

  function formatSelectionSummary(productId, selection) {
    const prod = PRODUCTOS[productId];
    if (!prod) return '';
    return prod.atributos
      .map(function (attr) {
        const val = selection[attr.id] !== undefined ? selection[attr.id] : attr.default;
        const opt = attr.opciones.find(function (o) {
          return o.value === val;
        });
        return opt ? opt.label : val;
      })
      .join(' · ');
  }

  function buscar(query) {
    const q = String(query || '').trim().toLowerCase();
    const results = [];

    Object.keys(PRODUCTOS).forEach(function (id) {
      const p = PRODUCTOS[id];
      const hay = (p.nombre + ' ' + p.categoria + ' ' + p.descripcionCorta + ' ' + p.id).toLowerCase();
      if (!q || hay.indexOf(q) !== -1) {
        results.push({
          tipo: 'producto',
          id: p.id,
          titulo: p.nombre,
          subtitulo: p.categoria + ' · ' + p.tiempoProduccion,
          precio: 'Desde $' + p.precioDesde.toLocaleString('es-MX'),
          imagen: p.imagen,
          href: p.slug,
        });
      }
    });

    Object.keys(KITS).forEach(function (kid) {
      const k = KITS[kid];
      const hay = (k.nombre + ' kit paquete negocio ' + k.incluye.join(' ')).toLowerCase();
      if (!q || hay.indexOf(q) !== -1) {
        results.push({
          tipo: 'kit',
          id: k.id,
          titulo: k.nombre,
          subtitulo: 'Kit B2B · ' + k.badge,
          precio: '$' + k.precioMxn.toLocaleString('es-MX') + ' MXN',
          imagen: k.imagen,
          href: 'index.html#kits',
        });
      }
    });

    return results;
  }

  function formatMXN(amount) {
    return '$' + Number(amount || 0).toLocaleString('es-MX') + ' MXN';
  }

  window.IMPRIMETUMARCA_CATALOGO = {
    DESIGN_ADDON,
    PRODUCTOS,
    KITS,
    getVariant,
    formatSelectionSummary,
    buscar,
    formatMXN,
  };
})();
