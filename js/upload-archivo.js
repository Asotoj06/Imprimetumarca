/**
 * imprimetumarca — Subida de archivo de impresión (Post-pago / Preprensa)
 *
 * NOTA: En modo prototipo, la subida simula el progreso y el guardado de metadatos
 * sin conectar aún a Supabase Storage.
 */
(function () {
  'use strict';

  const ALLOWED_EXTS = ['pdf', 'ai', 'cdr', 'eps', 'tiff', 'tif', 'png', 'jpg', 'jpeg'];
  const MAX_MB = 150;

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  document.addEventListener('DOMContentLoaded', function () {
    const orderBox = document.getElementById('order-summary-items');
    if (!orderBox) return;

    const cat = window.IMPRIMETUMARCA_CATALOGO;
    const params = new URLSearchParams(window.location.search);
    const sessionParam = params.get('session_id');
    const storageKey = (window.IMPRIMETUMARCA_CART && window.IMPRIMETUMARCA_CART.LAST_ORDER_KEY) || 'itm_last_order_v1';

    let order = null;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) order = JSON.parse(raw);
    } catch (e) {
      order = null;
    }

    if (!order) {
      order = {
        sessionId: sessionParam || 'demo_cs_ejemplo_2026',
        folio: 'ITM-840219',
        createdAt: new Date().toISOString(),
        estado: 'pagado_pendiente_archivo',
        cliente: {
          nombre: 'Pedido de ejemplo (demo)',
          email: 'cliente@tunegocio.com',
          telefono: '667 000 0000',
          entrega: 'Recolección en taller, Culiacán',
          notas: '',
        },
        items: [
          {
            sku: 'lona_2x1_13oz_bastilla_ojillos',
            nombre: 'Lonas Publicitarias',
            resumen: '2 × 1 m · Lona 13 oz · Bastilla y Ojillos',
            unitPrice: 340,
            stripePriceId: 'price_PLACEHOLDER_lona_2x1_13oz_bastilla_ojillos',
            incluyeDiseno: false,
            qty: 1,
          },
          {
            sku: 'tarjetas_1000_mate_2c',
            nombre: 'Tarjetas de Presentación',
            resumen: 'Laminado Mate · Ambos Lados · 1,000 pzas',
            unitPrice: 590,
            stripePriceId: 'price_PLACEHOLDER_tarjetas_1000_mate_2c',
            incluyeDiseno: false,
            qty: 1,
          },
        ],
        stripePayload: [
          { price_id: 'price_PLACEHOLDER_lona_2x1_13oz_bastilla_ojillos', quantity: 1 },
          { price_id: 'price_PLACEHOLDER_tarjetas_1000_mate_2c', quantity: 1 },
        ],
        totalMxn: 930,
      };
    }

    const folioEl = document.getElementById('order-folio');
    const sessionEl = document.getElementById('order-session-id');
    const clientEl = document.getElementById('order-client-info');
    const totalEl = document.getElementById('order-total-mxn');
    const payloadEl = document.getElementById('order-payload-json');

    if (folioEl) folioEl.textContent = order.folio || 'ITM-DEMO';
    if (sessionEl) sessionEl.textContent = sessionParam || order.sessionId || 'demo_cs_local';
    if (clientEl) {
      clientEl.innerHTML =
        '<strong>' + escapeHtml(order.cliente.nombre) + '</strong><br>' +
        escapeHtml(order.cliente.email) + ' · ' + escapeHtml(order.cliente.telefono) + '<br>' +
        '<span style="color:var(--ink-500);">' + escapeHtml(order.cliente.entrega) + '</span>';
    }

    orderBox.innerHTML = order.items
      .map(function (it) {
        const addon = it.incluyeDiseno ? cat.DESIGN_ADDON.precioMxn : 0;
        const line = (Number(it.unitPrice) + addon) * (Number(it.qty) || 1);
        return (
          '<div class="order-item-row">' +
          '  <div>' +
          '    <strong>' + escapeHtml(it.qty) + '× ' + escapeHtml(it.nombre) + '</strong>' +
          '    <div style="font-size:13px;color:var(--ink-600);">' + escapeHtml(it.resumen || '') + '</div>' +
          (it.incluyeDiseno
            ? '<span class="cart-item__addon" style="margin-top:4px;">+ Diseño básico incluido</span>'
            : '<div style="font-size:12.5px;font-weight:600;color:var(--ink-500);margin-top:4px;">Pendiente de archivo</div>') +
          '  </div>' +
          '  <strong class="tnum" style="white-space:nowrap;">' + cat.formatMXN(line) + '</strong>' +
          '</div>'
        );
      })
      .join('');

    if (totalEl) totalEl.textContent = cat.formatMXN(order.totalMxn);
    if (payloadEl) {
      payloadEl.textContent = JSON.stringify(
        {
          tabla_supabase: 'pedidos',
          bucket_storage: 'archivos-impresion',
          stripe_session_id: sessionParam || order.sessionId,
          stripe_price_ids: order.stripePayload || [],
          estado: order.archivoSubido ? 'preprensa' : 'pagado_pendiente_archivo',
        },
        null,
        2
      );
    }

    function markPreprensaDone() {
      const step1 = document.getElementById('tracker-step-1');
      const step2 = document.getElementById('tracker-step-2');
      if (step1) {
        step1.classList.remove('is-current');
        step1.classList.add('is-done');
      }
      if (step2) {
        step2.classList.add('is-current');
        const sub = step2.querySelector('span');
        if (sub) sub.textContent = 'Archivo recibido · Revisando';
      }
    }

    const dropzone = document.getElementById('upload-dropzone');
    const fileInput = document.getElementById('upload-file-input');
    const statusBox = document.getElementById('upload-status');
    const previewEl = document.getElementById('upload-preview');
    const nameEl = document.getElementById('upload-file-name');
    const metaEl = document.getElementById('upload-file-meta');
    const pctEl = document.getElementById('upload-pct');
    const barEl = document.getElementById('upload-progress-fill');
    const resultMsgEl = document.getElementById('upload-result-msg');
    const errorEl = document.getElementById('upload-error');

    function showError(msg) {
      if (!errorEl) return;
      errorEl.textContent = msg;
      errorEl.style.display = 'block';
    }

    function clearError() {
      if (!errorEl) return;
      errorEl.style.display = 'none';
      errorEl.textContent = '';
    }

    function handleFile(file) {
      if (!file) return;
      clearError();

      const parts = file.name.split('.');
      const ext = parts.length > 1 ? parts.pop().toLowerCase() : '';
      if (ALLOWED_EXTS.indexOf(ext) === -1) {
        showError('Formato no compatible (.' + ext + '). Sube un archivo PDF, AI, CDR, EPS, TIFF, PNG o JPG.');
        return;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        showError('El archivo excede el límite de ' + MAX_MB + ' MB. Comprímelo o compártelo por enlace.');
        return;
      }

      statusBox.classList.add('is-visible');
      if (dropzone) dropzone.classList.remove('is-complete');
      nameEl.textContent = file.name;
      metaEl.textContent = ext.toUpperCase() + ' · ' + formatBytes(file.size) + ' · Subiendo...';
      barEl.style.width = '12%';
      if (pctEl) pctEl.textContent = '12%';
      resultMsgEl.style.display = 'none';

      if (ext === 'png' || ext === 'jpg' || ext === 'jpeg') {
        const reader = new FileReader();
        reader.onload = function (ev) {
          previewEl.innerHTML =
            '<img src="' + ev.target.result + '" alt="Vista previa del archivo" style="width:100%;height:100%;object-fit:cover;">';
        };
        reader.readAsDataURL(file);
      } else {
        previewEl.textContent = '.' + ext.toUpperCase();
      }

      let pct = 12;
      const timer = setInterval(function () {
        pct = Math.min(100, pct + Math.floor(Math.random() * 24 + 14));
        barEl.style.width = pct + '%';
        if (pctEl) pctEl.textContent = pct + '%';
        if (pct >= 100) {
          clearInterval(timer);
          metaEl.textContent = ext.toUpperCase() + ' · ' + formatBytes(file.size) + ' · Listo para preprensa';
          resultMsgEl.style.display = 'block';
          resultMsgEl.innerHTML =
            '<strong>Archivo cargado en modo prototipo.</strong> Validación lista. Al conectar Supabase Storage, se guardará en el bucket privado <code>archivos-impresion</code> vinculado al folio <strong>' +
            escapeHtml(order.folio) +
            '</strong>.';
          if (dropzone) dropzone.classList.add('is-complete');
          markPreprensaDone();
          if (window.IMPRIMETUMARCA_CART) {
            window.IMPRIMETUMARCA_CART.showToast('Archivo listo para preprensa (demo)', 'cyan');
          }
        }
      }, 150);
    }

    if (dropzone && fileInput) {
      dropzone.addEventListener('click', function () {
        fileInput.click();
      });
      dropzone.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fileInput.click();
        }
      });
      fileInput.addEventListener('change', function () {
        if (fileInput.files && fileInput.files[0]) {
          handleFile(fileInput.files[0]);
        }
      });

      ['dragenter', 'dragover'].forEach(function (evName) {
        dropzone.addEventListener(evName, function (e) {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.add('is-dragover');
        });
      });
      ['dragleave', 'drop'].forEach(function (evName) {
        dropzone.addEventListener(evName, function (e) {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.remove('is-dragover');
        });
      });
      dropzone.addEventListener('drop', function (e) {
        const dt = e.dataTransfer;
        if (dt && dt.files && dt.files[0]) {
          handleFile(dt.files[0]);
        }
      });
    }
  });
})();
