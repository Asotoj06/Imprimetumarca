/**
 * imprimetumarca — Selector interactivo de variantes para páginas /productos/*.html
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const root = document.getElementById('product-configurator');
    if (!root || !window.IMPRIMETUMARCA_CATALOGO) return;

    const cat = window.IMPRIMETUMARCA_CATALOGO;
    const productId = root.dataset.productId;
    const producto = cat.PRODUCTOS[productId];
    if (!producto) return;

    const optionsContainer = document.getElementById('config-options');
    const totalEl = document.getElementById('cfg-total');
    const unitEl = document.getElementById('cfg-unit');
    const oldRowEl = document.getElementById('cfg-old-row');
    const oldPriceEl = document.getElementById('cfg-old-price');
    const savingsEl = document.getElementById('cfg-savings');
    const summaryEl = document.getElementById('cfg-summary');
    const skuEl = document.getElementById('cfg-sku');
    const priceIdEl = document.getElementById('cfg-price-id');
    const addBtn = document.getElementById('cfg-add-cart');
    const buyBtn = document.getElementById('cfg-buy-now');
    const designExpand = document.getElementById('design-expand');

    const state = {
      selection: {},
      incluyeDiseno: false,
    };

    producto.atributos.forEach(function (attr) {
      state.selection[attr.id] = attr.default;
    });

    function renderAttributeGroups() {
      if (!optionsContainer) return;
      optionsContainer.innerHTML = producto.atributos
        .map(function (attr) {
          const pills = attr.opciones
            .map(function (opt) {
              const selected = state.selection[attr.id] === opt.value ? ' is-selected' : '';
              return (
                '<button type="button" class="option-pill' + selected + '" ' +
                'aria-pressed="' + (selected ? 'true' : 'false') + '" ' +
                'data-attr="' + attr.id + '" data-value="' + opt.value + '">' +
                '  <span class="option-pill__name">' + opt.label + '</span>' +
                '  <span class="option-pill__meta">' + opt.meta + '</span>' +
                (opt.tag ? '<span class="option-pill__tag">' + opt.tag + '</span>' : '') +
                '</button>'
              );
            })
            .join('');

          return (
            '<div class="option-group">' +
            '  <div class="option-group__label">' +
            '    <span>' + attr.label + '</span>' +
            (attr.hint ? '<span class="option-group__hint">' + attr.hint + '</span>' : '') +
            '  </div>' +
            '  <div class="option-pills">' + pills + '</div>' +
            '</div>'
          );
        })
        .join('');

      optionsContainer.querySelectorAll('.option-pill').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const attrId = btn.dataset.attr;
          state.selection[attrId] = btn.dataset.value;
          btn.parentElement.querySelectorAll('.option-pill').forEach(function (p) {
            const active = p === btn;
            p.classList.toggle('is-selected', active);
            p.setAttribute('aria-pressed', String(active));
          });
          updatePricing(true);
        });
      });
    }

    function bindDesignToggle() {
      const choices = document.querySelectorAll('.design-choice');
      choices.forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.incluyeDiseno = btn.dataset.design === 'si';
          choices.forEach(function (c) {
            const active = c === btn;
            c.classList.toggle('is-selected', active);
            c.setAttribute('aria-pressed', String(active));
          });
          if (designExpand) {
            designExpand.classList.toggle('is-open', state.incluyeDiseno);
          }
          updatePricing(true);
        });
      });
    }

    function updatePricing(animate) {
      const variant = cat.getVariant(productId, state.selection);
      if (!variant) return;

      const designFee = state.incluyeDiseno ? cat.DESIGN_ADDON.precioMxn : 0;
      const total = variant.precioMxn + designFee;

      if (totalEl) {
        totalEl.innerHTML = '$' + total.toLocaleString('es-MX') + '<small>MXN</small>';
        if (animate) {
          totalEl.classList.add('is-updated');
          setTimeout(function () {
            totalEl.classList.remove('is-updated');
          }, 180);
        }
      }
      if (unitEl) unitEl.textContent = variant.unitLabel || '';

      if (oldRowEl && oldPriceEl && savingsEl) {
        if (variant.precioAnteriorMxn && variant.precioAnteriorMxn > variant.precioMxn) {
          const oldTotal = variant.precioAnteriorMxn + designFee;
          oldPriceEl.textContent = cat.formatMXN(oldTotal);
          savingsEl.textContent = 'Ahorras ' + variant.ahorroPct + '%';
          oldRowEl.style.display = 'flex';
        } else {
          oldRowEl.style.display = 'none';
        }
      }
      if (summaryEl) {
        summaryEl.textContent =
          cat.formatSelectionSummary(productId, state.selection) +
          (state.incluyeDiseno ? ' · Diseño básico incluido (+$250 MXN)' : ' · Archivo propio ($0 MXN)');
      }
      if (skuEl) skuEl.textContent = variant.sku;
      if (priceIdEl) priceIdEl.textContent = variant.stripePriceId;
    }

    function buildCartItem() {
      const variant = cat.getVariant(productId, state.selection);
      if (!variant) return null;
      return {
        sku: variant.sku,
        nombre: producto.nombre,
        resumen: cat.formatSelectionSummary(productId, state.selection),
        imagen: producto.imagen,
        unitPrice: variant.precioMxn,
        stripePriceId: variant.stripePriceId,
        incluyeDiseno: state.incluyeDiseno,
        qty: 1,
      };
    }

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        const item = buildCartItem();
        if (!item) return;
        window.IMPRIMETUMARCA_CART.addItem(item, addBtn);
        setTimeout(function () {
          window.IMPRIMETUMARCA_CART.openDrawer();
        }, 280);
      });
    }

    if (buyBtn) {
      buyBtn.addEventListener('click', function () {
        const item = buildCartItem();
        if (!item) return;
        window.IMPRIMETUMARCA_CART.addItem(item, buyBtn);
        setTimeout(function () {
          window.IMPRIMETUMARCA_CART.openCheckout();
        }, 220);
      });
    }

    const mainImg = document.getElementById('gallery-main-img');
    document.querySelectorAll('.gallery-thumb').forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        if (mainImg && thumb.dataset.full) {
          mainImg.src = thumb.dataset.full;
        }
        document.querySelectorAll('.gallery-thumb').forEach(function (t) {
          t.classList.remove('is-active');
        });
        thumb.classList.add('is-active');
      });
    });

    document.querySelectorAll('.specs-tabs__btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.dataset.tab;
        const container = btn.closest('.specs-tabs');
        if (!container) return;
        container.querySelectorAll('.specs-tabs__btn').forEach(function (b) {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        container.querySelectorAll('.specs-tabs__panel').forEach(function (p) {
          p.classList.toggle('is-active', p.id === target);
        });
      });
    });

    renderAttributeGroups();
    bindDesignToggle();
    updatePricing(false);
  });
})();
