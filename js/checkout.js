/**
 * imprimetumarca — Carrito, Checkout Demo, Búsqueda instantánea y Micro-interacciones
 *
 * NOTA: Stripe NO está conectado todavía. El checkout guarda la orden en localStorage
 * y redirige a orden-confirmada.html?session_id=demo_cs_... para probar el flujo completo.
 */
(function () {
  'use strict';

  const CART_KEY = 'itm_cart_v1';
  const LAST_ORDER_KEY = 'itm_last_order_v1';
  let lastFocusedEl = null;

  function getBase() {
    return document.body.dataset.base || './';
  }

  function getCat() {
    return window.IMPRIMETUMARCA_CATALOGO;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
   * Stage the focus (overlay backdrop + body scale + focus restoration)
   * ------------------------------------------------------------------------ */
  function syncOverlayState() {
    const anyOpen =
      Boolean(document.querySelector('.cart-drawer.is-open')) ||
      Boolean(document.querySelector('.modal-backdrop.is-open')) ||
      Boolean(document.querySelector('.mobile-nav.is-open'));
    document.body.classList.toggle('has-overlay', anyOpen);
    if (!anyOpen && lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      try {
        lastFocusedEl.focus({ preventScroll: true });
      } catch (e) {
        // ignore
      }
      lastFocusedEl = null;
    }
  }

  function rememberFocus() {
    if (!lastFocusedEl) {
      lastFocusedEl = document.activeElement;
    }
  }

  /* ------------------------------------------------------------------------
   * Pulse to confirm + Crossfade icons w/ blur
   * ------------------------------------------------------------------------ */
  function pulseElement(el) {
    if (!el) return;
    el.classList.remove('is-pulsing');
    void el.offsetWidth; // restart animation cleanly
    el.classList.add('is-pulsing');
    setTimeout(function () {
      el.classList.remove('is-pulsing');
    }, 520);
  }

  function triggerConfirmPulse(btn, confirmLabel) {
    if (btn) {
      const labelEl = btn.querySelector('[data-btn-label]');
      const origLabel = labelEl ? labelEl.textContent : null;
      btn.classList.add('is-confirmed');
      pulseElement(btn);
      if (labelEl && confirmLabel) labelEl.textContent = confirmLabel;
      setTimeout(function () {
        btn.classList.remove('is-confirmed');
        if (labelEl && origLabel) labelEl.textContent = origLabel;
      }, 1150);
    }
    document.querySelectorAll('.cart-btn').forEach(pulseElement);
    document.querySelectorAll('[data-cart-count]').forEach(pulseElement);
  }

  /* ------------------------------------------------------------------------
   * Estado del carrito (localStorage)
   * ------------------------------------------------------------------------ */
  function readCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeCart(items) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch (e) {
      // ignore
    }
    updateCartBadge(items);
    renderCartDrawer(items);
  }

  function getCartCount(items) {
    return items.reduce(function (sum, it) {
      return sum + (Number(it.qty) || 1);
    }, 0);
  }

  function getCartSubtotal(items) {
    const addonPrice = getCat().DESIGN_ADDON.precioMxn;
    return items.reduce(function (sum, it) {
      const line = (Number(it.unitPrice) + (it.incluyeDiseno ? addonPrice : 0)) * (Number(it.qty) || 1);
      return sum + line;
    }, 0);
  }

  function buildStripePayload(items) {
    const payload = [];
    const addonId = getCat().DESIGN_ADDON.stripePriceId;
    items.forEach(function (it) {
      payload.push({ price_id: it.stripePriceId, quantity: Number(it.qty) || 1 });
      if (it.incluyeDiseno) {
        payload.push({ price_id: addonId, quantity: Number(it.qty) || 1 });
      }
    });
    return payload;
  }

  function addItem(item, sourceBtn) {
    const items = readCart();
    const uid = item.sku + (item.incluyeDiseno ? '__diseno' : '__archivo');
    const existing = items.find(function (x) {
      return x.uid === uid;
    });
    if (existing) {
      existing.qty += Number(item.qty) || 1;
    } else {
      items.push(Object.assign({ uid, qty: 1 }, item));
    }
    writeCart(items);
    triggerConfirmPulse(sourceBtn, 'Agregado');
    showToast('Agregado: ' + item.nombre, 'cyan');
  }

  function updateCartBadge(items) {
    const count = getCartCount(items || readCart());
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = String(count);
    });
  }

  /* ------------------------------------------------------------------------
   * Toast Notifications (fade overlaps as a group)
   * ------------------------------------------------------------------------ */
  function ensureToastContainer() {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, tone) {
    const container = ensureToastContainer();
    const el = document.createElement('div');
    el.className = 'toast' + (tone === 'yellow' ? ' toast--yellow' : '');
    el.setAttribute('role', 'status');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px) scale(0.96)';
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(function () {
        el.remove();
      }, 200);
    }, 2800);
  }

  /* ------------------------------------------------------------------------
   * Overlays compartidos (Drawer + Modales)
   * ------------------------------------------------------------------------ */
  function injectSharedOverlays() {
    if (document.getElementById('cart-drawer')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML =
      '<div class="drawer-backdrop" id="drawer-backdrop"></div>' +
      '<aside class="cart-drawer" id="cart-drawer" aria-label="Carrito de compras" aria-hidden="true">' +
      '  <div class="cart-drawer__head">' +
      '    <h2>Tu Carrito</h2>' +
      '    <button type="button" class="icon-close" data-close-cart aria-label="Cerrar carrito">' +
      '      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>' +
      '    </button>' +
      '  </div>' +
      '  <div class="cart-drawer__body" id="cart-drawer-body"></div>' +
      '  <div class="cart-drawer__foot" id="cart-drawer-foot"></div>' +
      '</aside>' +
      '<div class="modal-backdrop" id="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-modal-title">' +
      '  <div class="modal">' +
      '    <div class="modal__head">' +
      '      <h2 id="checkout-modal-title">Confirmar pedido (demo)</h2>' +
      '      <button type="button" class="icon-close" data-close-modal="checkout-modal" aria-label="Cerrar">' +
      '        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>' +
      '      </button>' +
      '    </div>' +
      '    <form class="modal__body" id="demo-checkout-form">' +
      '      <div class="demo-note" style="margin-top:0;">' +
      '        <strong>Sin cobro real.</strong> Stripe se conectará en la siguiente fase. Al confirmar pasarás directo a la pantalla de subida de archivo.' +
      '      </div>' +
      '      <div class="form-grid">' +
      '        <div class="field span-2">' +
      '          <label for="co-nombre">Nombre completo o razón social</label>' +
      '          <input id="co-nombre" name="nombre" type="text" required placeholder="Ej. María López / Café Central">' +
      '        </div>' +
      '        <div class="field">' +
      '          <label for="co-email">Correo electrónico</label>' +
      '          <input id="co-email" name="email" type="email" required placeholder="correo@tunegocio.com">' +
      '        </div>' +
      '        <div class="field">' +
      '          <label for="co-tel">Teléfono o WhatsApp</label>' +
      '          <input id="co-tel" name="telefono" type="tel" required placeholder="667 123 4567">' +
      '        </div>' +
      '        <div class="field span-2">' +
      '          <label for="co-entrega">Método de entrega</label>' +
      '          <select id="co-entrega" name="entrega">' +
      '            <option value="Recolección en taller (Culiacán)">Recolección en taller, Culiacán (sin costo)</option>' +
      '            <option value="Envío local a domicilio">Envío local a domicilio</option>' +
      '            <option value="Paquetería nacional">Envío por paquetería a todo México</option>' +
      '          </select>' +
      '        </div>' +
      '        <div class="field span-2">' +
      '          <label for="co-notas">Notas para taller (opcional)</label>' +
      '          <textarea id="co-notas" name="notas" rows="2" placeholder="Ej. Ojillos cada 50 cm, entrega el viernes"></textarea>' +
      '        </div>' +
      '      </div>' +
      '      <div class="cart-summary-row" style="padding-top:12px;border-top:1px solid var(--line-200);">' +
      '        <span>Total estimado</span>' +
      '        <strong id="checkout-modal-total">$0 MXN</strong>' +
      '      </div>' +
      '      <details class="payload-details">' +
      '        <summary>Ver payload técnico para Stripe</summary>' +
      '        <pre id="checkout-payload-preview">[]</pre>' +
      '      </details>' +
      '      <button type="submit" class="btn btn--primary btn--lg btn--block" id="checkout-submit-btn">Confirmar pedido y subir archivo</button>' +
      '    </form>' +
      '  </div>' +
      '</div>' +
      '<div class="modal-backdrop" id="maquila-modal" role="dialog" aria-modal="true" aria-labelledby="maquila-modal-title">' +
      '  <div class="modal">' +
      '    <div class="modal__head">' +
      '      <h2 id="maquila-modal-title">Tarifa maquila para agencias</h2>' +
      '      <button type="button" class="icon-close" data-close-modal="maquila-modal" aria-label="Cerrar">' +
      '        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>' +
      '      </button>' +
      '    </div>' +
      '    <form class="modal__body" id="maquila-form">' +
      '      <p style="font-size:14.5px;color:var(--ink-600);">Precios preferenciales subiendo tus archivos listos para prensa. Respuesta en menos de 24 horas hábiles.</p>' +
      '      <div class="form-grid">' +
      '        <div class="field span-2">' +
      '          <label for="mq-nombre">Nombre o agencia</label>' +
      '          <input id="mq-nombre" type="text" required placeholder="Estudio Creativo Norte">' +
      '        </div>' +
      '        <div class="field">' +
      '          <label for="mq-email">Correo</label>' +
      '          <input id="mq-email" type="email" required placeholder="hola@agencia.mx">' +
      '        </div>' +
      '        <div class="field">' +
      '          <label for="mq-vol">Volumen mensual</label>' +
      '          <select id="mq-vol">' +
      '            <option>10 a 30 m² al mes</option>' +
      '            <option>30 a 100 m² al mes</option>' +
      '            <option>Más de 100 m² al mes</option>' +
      '          </select>' +
      '        </div>' +
      '      </div>' +
      '      <div id="maquila-feedback" style="display:none;" class="demo-note"></div>' +
      '      <button type="submit" class="btn btn--dark btn--block" id="maquila-submit-btn">Solicitar lista de precios</button>' +
      '    </form>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(wrap);
  }

  function renderCartDrawer(items) {
    const body = document.getElementById('cart-drawer-body');
    const foot = document.getElementById('cart-drawer-foot');
    if (!body || !foot) return;

    const list = items || readCart();
    const base = getBase();
    const cat = getCat();

    if (list.length === 0) {
      body.innerHTML =
        '<div class="cart-empty">' +
        '  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="color:var(--ink-500)"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>' +
        '  <strong style="font-family:var(--font-display);font-size:17px;color:var(--ink-950);">Tu carrito está vacío</strong>' +
        '  <p style="font-size:14px;">Configura lonas, tarjetas o un kit de apertura en menos de dos minutos.</p>' +
        '  <a href="' + base + 'productos/lonas-publicitarias.html" class="btn btn--primary btn--sm">Cotizar lona</a>' +
        '</div>';
      foot.innerHTML =
        '<div class="demo-note" style="margin-top:0;">Modo prototipo: el cobro con Stripe se conectará próximamente.</div>';
      return;
    }

    body.innerHTML = list
      .map(function (it, idx) {
        const lineUnit = Number(it.unitPrice) + (it.incluyeDiseno ? cat.DESIGN_ADDON.precioMxn : 0);
        const lineTotal = lineUnit * (Number(it.qty) || 1);
        return (
          '<article class="cart-item">' +
          '  <img class="cart-item__img" src="' + base + escapeHtml(it.imagen || 'assets/img/prod-lonas.jpg') + '" alt="' + escapeHtml(it.nombre) + '">' +
          '  <div>' +
          '    <div class="cart-item__title">' + escapeHtml(it.nombre) + '</div>' +
          '    <div class="cart-item__meta">' + escapeHtml(it.resumen || '') + '</div>' +
          (it.incluyeDiseno
            ? '<span class="cart-item__addon">+ Diseño básico (+$' + cat.DESIGN_ADDON.precioMxn + ' MXN)</span>'
            : '<div style="font-size:12.5px;font-weight:600;color:var(--cmyk-c-solid);margin-bottom:4px;">Archivo propio</div>') +
          '    <div class="cart-item__controls">' +
          '      <div class="qty-stepper">' +
          '        <button type="button" data-cart-dec="' + idx + '" aria-label="Disminuir cantidad">−</button>' +
          '        <span>' + (Number(it.qty) || 1) + '</span>' +
          '        <button type="button" data-cart-inc="' + idx + '" aria-label="Aumentar cantidad">+</button>' +
          '      </div>' +
          '      <span class="cart-item__price">' + cat.formatMXN(lineTotal) + '</span>' +
          '    </div>' +
          '    <button type="button" class="cart-item__remove" data-cart-rm="' + idx + '">Eliminar</button>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');

    const subtotal = getCartSubtotal(list);
    foot.innerHTML =
      '<div class="cart-summary-row">' +
      '  <span style="color:var(--ink-600);font-weight:600;">Subtotal (' + getCartCount(list) + ' art.)</span>' +
      '  <strong>' + cat.formatMXN(subtotal) + '</strong>' +
      '</div>' +
      '<div style="font-size:13px;font-weight:500;color:var(--ink-500);">Preprensa básica incluida · Corte diario 2:00 PM</div>' +
      '<button type="button" class="btn btn--primary btn--block" id="btn-open-checkout">Continuar al pago (demo)</button>';

    const btnOpen = document.getElementById('btn-open-checkout');
    if (btnOpen) {
      btnOpen.addEventListener('click', function () {
        closeCartDrawer();
        openCheckoutModal();
      });
    }
  }

  function openCartDrawer() {
    rememberFocus();
    renderCartDrawer();
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    if (drawer && backdrop) {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      backdrop.classList.add('is-open');
      syncOverlayState();
      const closeBtn = drawer.querySelector('[data-close-cart]');
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }
  }

  function closeCartDrawer() {
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    if (drawer && backdrop) {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      backdrop.classList.remove('is-open');
      syncOverlayState();
    }
  }

  function openCheckoutModal() {
    const items = readCart();
    if (!items.length) {
      showToast('Agrega al menos un producto primero.', 'yellow');
      return;
    }
    rememberFocus();
    const modal = document.getElementById('checkout-modal');
    const totalEl = document.getElementById('checkout-modal-total');
    const payloadEl = document.getElementById('checkout-payload-preview');
    if (totalEl) totalEl.textContent = getCat().formatMXN(getCartSubtotal(items));
    if (payloadEl) {
      payloadEl.textContent = JSON.stringify(
        { endpoint_futuro: '/api/create-checkout', items: buildStripePayload(items) },
        null,
        2
      );
    }
    if (modal) {
      modal.classList.add('is-open');
      syncOverlayState();
      const firstInput = modal.querySelector('#co-nombre');
      if (firstInput) firstInput.focus({ preventScroll: true });
    }
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('is-open');
      syncOverlayState();
    }
  }

  /* ------------------------------------------------------------------------
   * Búsqueda instantánea en Header (Doherty threshold: 0ms lag)
   * ------------------------------------------------------------------------ */
  function bindHeaderSearch() {
    const input = document.getElementById('header-search-input');
    const resultsBox = document.getElementById('header-search-results');
    if (!input || !resultsBox) return;

    const base = getBase();

    function render(query) {
      const list = getCat().buscar(query);
      if (!list.length) {
        resultsBox.innerHTML =
          '<div class="search-results__empty">Sin resultados para "' +
          escapeHtml(query) +
          '". Prueba con lonas, tarjetas o stickers.</div>';
        resultsBox.classList.add('is-open');
        return;
      }
      resultsBox.innerHTML = list
        .map(function (r) {
          return (
            '<a class="search-results__item" href="' + base + escapeHtml(r.href) + '">' +
            '  <img class="search-results__thumb" src="' + base + escapeHtml(r.imagen) + '" alt="' + escapeHtml(r.titulo) + '">' +
            '  <div class="search-results__info">' +
            '    <div class="search-results__title">' + escapeHtml(r.titulo) + '</div>' +
            '    <div class="search-results__sub">' + escapeHtml(r.subtitulo) + '</div>' +
            '  </div>' +
            '  <span class="search-results__price">' + escapeHtml(r.precio) + '</span>' +
            '</a>'
          );
        })
        .join('');
      resultsBox.classList.add('is-open');
    }

    input.addEventListener('input', function () {
      render(input.value);
    });
    input.addEventListener('focus', function () {
      render(input.value);
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.header-search')) {
        resultsBox.classList.remove('is-open');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        resultsBox.classList.remove('is-open');
        closeCartDrawer();
        closeModal('checkout-modal');
        closeModal('maquila-modal');
        const nav = document.getElementById('mobile-nav');
        const mb = document.getElementById('mobile-nav-backdrop');
        if (nav && mb) {
          nav.classList.remove('is-open');
          mb.classList.remove('is-open');
          syncOverlayState();
        }
      }
    });

    const form = input.closest('form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const first = getCat().buscar(input.value)[0];
        if (first) window.location.href = base + first.href;
      });
    }
  }

  /* ------------------------------------------------------------------------
   * Cotizador Rápido en Homepage
   * ------------------------------------------------------------------------ */
  function bindQuickQuote() {
    const root = document.getElementById('quick-quote');
    if (!root) return;

    const cat = getCat();
    const base = getBase();
    const prodSelect = document.getElementById('qq-producto');
    const opt1Select = document.getElementById('qq-opt1');
    const opt1Label = document.getElementById('qq-opt1-label');
    const opt2Select = document.getElementById('qq-opt2');
    const opt2Label = document.getElementById('qq-opt2-label');
    const designSelect = document.getElementById('qq-diseno');
    const priceEl = document.getElementById('qq-price');
    const detailEl = document.getElementById('qq-detail');
    const skuEl = document.getElementById('qq-sku');
    const addBtn = document.getElementById('qq-add-btn');
    const customLink = document.getElementById('qq-custom-link');

    function populateOptions(productId) {
      const p = cat.PRODUCTOS[productId];
      if (!p) return;

      const a1 = p.atributos[0];
      const a2 = p.atributos[p.atributos.length - 1];
      opt1Label.textContent = a1.label;
      opt1Select.innerHTML = a1.opciones
        .map(function (o) {
          return '<option value="' + o.value + '"' + (o.value === a1.default ? ' selected' : '') + '>' + o.label + '</option>';
        })
        .join('');

      opt2Label.textContent = a2.label;
      opt2Select.innerHTML = a2.opciones
        .map(function (o) {
          return '<option value="' + o.value + '"' + (o.value === a2.default ? ' selected' : '') + '>' + o.label + '</option>';
        })
        .join('');

      customLink.href = base + p.slug;
      recalc();
    }

    function getCurrentSelection() {
      const p = cat.PRODUCTOS[prodSelect.value];
      const sel = {};
      p.atributos.forEach(function (a) {
        sel[a.id] = a.default;
      });
      sel[p.atributos[0].id] = opt1Select.value;
      sel[p.atributos[p.atributos.length - 1].id] = opt2Select.value;
      return sel;
    }

    function recalc() {
      const p = cat.PRODUCTOS[prodSelect.value];
      const sel = getCurrentSelection();
      const variant = cat.getVariant(p.id, sel);
      if (!variant) return;
      const incluyeDiseno = designSelect.value === 'si';
      const total = variant.precioMxn + (incluyeDiseno ? cat.DESIGN_ADDON.precioMxn : 0);
      priceEl.textContent = cat.formatMXN(total);
      detailEl.textContent =
        (variant.unitLabel ? variant.unitLabel + ' · ' : '') +
        (incluyeDiseno ? 'Incluye diseño básico (+$250)' : 'Subes tu archivo al finalizar');
      if (skuEl) skuEl.textContent = variant.sku;
    }

    prodSelect.addEventListener('change', function () {
      populateOptions(prodSelect.value);
    });
    opt1Select.addEventListener('change', recalc);
    opt2Select.addEventListener('change', recalc);
    designSelect.addEventListener('change', recalc);

    addBtn.addEventListener('click', function () {
      const p = cat.PRODUCTOS[prodSelect.value];
      const sel = getCurrentSelection();
      const variant = cat.getVariant(p.id, sel);
      if (!variant) return;
      addItem(
        {
          sku: variant.sku,
          nombre: p.nombre,
          resumen: cat.formatSelectionSummary(p.id, sel),
          imagen: p.imagen,
          unitPrice: variant.precioMxn,
          stripePriceId: variant.stripePriceId,
          incluyeDiseno: designSelect.value === 'si',
          qty: 1,
        },
        addBtn
      );
      setTimeout(openCartDrawer, 260);
    });

    populateOptions(prodSelect.value);
  }

  /* ------------------------------------------------------------------------
   * Botones rápidos, Drawer y Modales
   * ------------------------------------------------------------------------ */
  function bindQuickAddButtons() {
    document.addEventListener('click', function (e) {
      const kitBtn = e.target.closest('[data-add-kit]');
      if (kitBtn) {
        const kit = getCat().KITS[kitBtn.dataset.addKit];
        if (!kit) return;
        addItem(
          {
            sku: kit.sku,
            nombre: kit.nombre,
            resumen: 'Paquete B2B completo',
            imagen: kit.imagen,
            unitPrice: kit.precioMxn,
            stripePriceId: kit.stripePriceId,
            incluyeDiseno: false,
            qty: 1,
          },
          kitBtn
        );
        setTimeout(openCartDrawer, 240);
        return;
      }

      const hookBtn = e.target.closest('[data-quick-add]');
      if (hookBtn) {
        const cat = getCat();
        const prodId = hookBtn.dataset.quickAdd;
        const p = cat.PRODUCTOS[prodId];
        if (!p) return;
        let sel = {};
        p.atributos.forEach(function (a) {
          sel[a.id] = a.default;
        });
        if (hookBtn.dataset.variant) {
          try {
            sel = Object.assign(sel, JSON.parse(hookBtn.dataset.variant));
          } catch (err) {
            // use defaults
          }
        }
        const v = cat.getVariant(prodId, sel);
        if (!v) return;
        addItem(
          {
            sku: v.sku,
            nombre: p.nombre,
            resumen: cat.formatSelectionSummary(prodId, sel),
            imagen: p.imagen,
            unitPrice: v.precioMxn,
            stripePriceId: v.stripePriceId,
            incluyeDiseno: false,
            qty: 1,
          },
          hookBtn
        );
        return;
      }

      if (e.target.closest('[data-open-cart]')) {
        openCartDrawer();
        return;
      }
      if (e.target.closest('[data-close-cart]') || e.target.id === 'drawer-backdrop') {
        closeCartDrawer();
        return;
      }
      if (e.target.closest('[data-open-maquila]')) {
        e.preventDefault();
        rememberFocus();
        const modal = document.getElementById('maquila-modal');
        if (modal) {
          modal.classList.add('is-open');
          syncOverlayState();
          const first = modal.querySelector('#mq-nombre');
          if (first) first.focus({ preventScroll: true });
        }
        return;
      }
      const closeModalBtn = e.target.closest('[data-close-modal]');
      if (closeModalBtn) {
        closeModal(closeModalBtn.dataset.closeModal);
        return;
      }
      if (e.target.classList && e.target.classList.contains('modal-backdrop')) {
        e.target.classList.remove('is-open');
        syncOverlayState();
        return;
      }

      const incBtn = e.target.closest('[data-cart-inc]');
      if (incBtn) {
        const items = readCart();
        const idx = Number(incBtn.dataset.cartInc);
        if (items[idx]) {
          items[idx].qty = (Number(items[idx].qty) || 1) + 1;
          writeCart(items);
        }
        return;
      }
      const decBtn = e.target.closest('[data-cart-dec]');
      if (decBtn) {
        const items = readCart();
        const idx = Number(decBtn.dataset.cartDec);
        if (items[idx]) {
          if (items[idx].qty > 1) items[idx].qty -= 1;
          else items.splice(idx, 1);
          writeCart(items);
        }
        return;
      }
      const rmBtn = e.target.closest('[data-cart-rm]');
      if (rmBtn) {
        const items = readCart();
        items.splice(Number(rmBtn.dataset.cartRm), 1);
        writeCart(items);
        return;
      }
    });
  }

  /* ------------------------------------------------------------------------
   * Formularios Demo con estado de carga
   * ------------------------------------------------------------------------ */
  function bindForms() {
    const coForm = document.getElementById('demo-checkout-form');
    if (coForm) {
      coForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const items = readCart();
        if (!items.length) return;
        const submitBtn = document.getElementById('checkout-submit-btn');
        if (submitBtn) {
          submitBtn.classList.add('is-loading');
          submitBtn.textContent = 'Preparando orden...';
        }

        const sessionId = 'demo_cs_' + Date.now();
        const order = {
          sessionId: sessionId,
          folio: 'ITM-' + String(Date.now()).slice(-6),
          createdAt: new Date().toISOString(),
          estado: 'pagado_pendiente_archivo',
          cliente: {
            nombre: document.getElementById('co-nombre').value.trim(),
            email: document.getElementById('co-email').value.trim(),
            telefono: document.getElementById('co-tel').value.trim(),
            entrega: document.getElementById('co-entrega').value,
            notas: document.getElementById('co-notas').value.trim(),
          },
          items: items,
          stripePayload: buildStripePayload(items),
          totalMxn: getCartSubtotal(items),
          archivoSubido: null,
        };

        try {
          localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
        } catch (err) {
          // ignore
        }
        writeCart([]);
        setTimeout(function () {
          window.location.href = getBase() + 'orden-confirmada.html?session_id=' + encodeURIComponent(sessionId);
        }, 320);
      });
    }

    const mqForm = document.getElementById('maquila-form');
    if (mqForm) {
      mqForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const submitBtn = document.getElementById('maquila-submit-btn');
        const fb = document.getElementById('maquila-feedback');
        if (submitBtn) {
          submitBtn.classList.add('is-loading');
          submitBtn.textContent = 'Enviando...';
        }
        setTimeout(function () {
          if (submitBtn) {
            submitBtn.classList.remove('is-loading');
            submitBtn.classList.add('is-confirmed');
            submitBtn.textContent = 'Solicitud enviada';
          }
          if (fb) {
            fb.style.display = 'block';
            fb.innerHTML =
              '<strong>Solicitud demo registrada.</strong> En producción esto enviará tu correo de bienvenida con la lista preferencial de maquila.';
          }
          showToast('Solicitud de maquila enviada (demo)', 'yellow');
        }, 280);
      });
    }
  }

  /* ------------------------------------------------------------------------
   * Menú móvil, FAQ expandible (grid-template-rows)
   * ------------------------------------------------------------------------ */
  function bindNavigationAndFaq() {
    const openBtn = document.getElementById('mobile-menu-open');
    const closeBtn = document.getElementById('mobile-menu-close');
    const nav = document.getElementById('mobile-nav');
    const backdrop = document.getElementById('mobile-nav-backdrop');

    function setMobile(open) {
      if (!nav || !backdrop) return;
      if (open) rememberFocus();
      nav.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      syncOverlayState();
      if (open && closeBtn) closeBtn.focus({ preventScroll: true });
    }

    if (openBtn) openBtn.addEventListener('click', function () { setMobile(true); });
    if (closeBtn) closeBtn.addEventListener('click', function () { setMobile(false); });
    if (backdrop) backdrop.addEventListener('click', function () { setMobile(false); });
    if (nav) {
      nav.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () { setMobile(false); });
      });
    }

    document.querySelectorAll('.faq-item__q').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const item = btn.closest('.faq-item');
        if (!item) return;
        const nextOpen = !item.classList.contains('is-open');
        item.classList.toggle('is-open', nextOpen);
        btn.setAttribute('aria-expanded', String(nextOpen));
      });
    });
  }

  /* ------------------------------------------------------------------------
   * Reveal with mask (IntersectionObserver con fallback inmediato)
   * ------------------------------------------------------------------------ */
  function bindMaskReveals() {
    const els = document.querySelectorAll('[data-reveal]');
    if (!els.length) return;

    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) {
        el.classList.add('is-revealed');
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );

    els.forEach(function (el) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add('is-revealed');
      } else {
        observer.observe(el);
      }
    });
  }

  /* ------------------------------------------------------------------------
   * Rubber band past the edge (para tiras horizontales desplazables)
   * ------------------------------------------------------------------------ */
  function bindRubberBandTracks() {
    document.querySelectorAll('[data-rubber-scroll]').forEach(function (track) {
      let startX = 0;
      let pulling = false;

      track.addEventListener(
        'touchstart',
        function (e) {
          startX = e.touches[0].clientX;
          pulling = true;
          track.style.transition = 'none';
        },
        { passive: true }
      );

      track.addEventListener(
        'touchmove',
        function (e) {
          if (!pulling) return;
          const dx = e.touches[0].clientX - startX;
          const atStart = track.scrollLeft <= 0;
          const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
          if ((atStart && dx > 0) || (atEnd && dx < 0)) {
            const damped = Math.max(-18, Math.min(18, dx * 0.28));
            track.style.transform = 'translateX(' + damped + 'px)';
          }
        },
        { passive: true }
      );

      function release() {
        if (!pulling) return;
        pulling = false;
        track.style.transition = 'transform 360ms cubic-bezier(0.34, 1.56, 0.64, 1)';
        track.style.transform = 'translateX(0px)';
      }

      track.addEventListener('touchend', release, { passive: true });
      track.addEventListener('touchcancel', release, { passive: true });
    });
  }

  window.IMPRIMETUMARCA_CART = {
    addItem: addItem,
    openDrawer: openCartDrawer,
    openCheckout: openCheckoutModal,
    showToast: showToast,
    triggerConfirmPulse: triggerConfirmPulse,
    LAST_ORDER_KEY: LAST_ORDER_KEY,
  };

  document.addEventListener('DOMContentLoaded', function () {
    injectSharedOverlays();
    updateCartBadge();
    bindHeaderSearch();
    bindQuickQuote();
    bindQuickAddButtons();
    bindForms();
    bindNavigationAndFaq();
    bindMaskReveals();
    bindRubberBandTracks();
  });
})();
