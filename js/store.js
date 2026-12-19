/**
 * VELORA — Shared Luxury Storefront Engine
 * Handles persistent bag/wishlist/promo/order state, slide-over drawers,
 * Quick View modal, global Search overlay, toast notifications,
 * custom luxury selects, scroll progress, reveal observer, and footer newsletter.
 */
(function (global) {
  'use strict';

  const VELORA = global.VELORA = global.VELORA || {};

  const KEYS = {
    bag: 'velora_bag_v1',
    wishlist: 'velora_wishlist_v1',
    promo: 'velora_promo_v1',
    orders: 'velora_orders_v1',
    newsletter: 'velora_newsletter_v1'
  };

  function safeRead(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Ignore quota / privacy mode errors cleanly
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  VELORA.esc = esc;

  function safeArray(val) {
    return Array.isArray(val) ? val : [];
  }

  // =========================================================================
  // 1. PERSISTENT STATE & PUB/SUB STORE
  // =========================================================================
  const listeners = new Set();
  let state = {
    bag: safeArray(safeRead(global.localStorage, KEYS.bag, [])),
    wishlist: safeArray(safeRead(global.localStorage, KEYS.wishlist, [])),
    promoCode: String(safeRead(global.sessionStorage, KEYS.promo, '') || ''),
    orders: safeArray(safeRead(global.localStorage, KEYS.orders, []))
  };

  function emit(reason) {
    listeners.forEach(function (fn) {
      try {
        fn(store, reason);
      } catch (err) {
        console.error('VELORA store subscriber error:', err);
      }
    });
  }

  function persistBag() {
    safeWrite(global.localStorage, KEYS.bag, state.bag);
  }

  const store = {
    subscribe: function (fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return function () { listeners.delete(fn); };
    },

    getBag: function () {
      return state.bag
        .map(function (item) {
          const product = VELORA.getProductById(item.productId);
          if (!product) return null;
          return Object.assign({}, item, {
            product: product,
            lineTotal: product.price * item.qty
          });
        })
        .filter(Boolean);
    },

    getBagCount: function () {
      return state.bag.reduce(function (sum, item) {
        return sum + (Number(item.qty) || 0);
      }, 0);
    },

    addToBag: function (productId, size, color, qty) {
      const product = VELORA.getProductById(productId);
      if (!product) return null;

      const resolvedSize = size || product.sizes[0] || 'One Size';
      const resolvedColor = color || product.colors[0] || 'Black';
      const addQty = Math.max(1, Math.min(20, parseInt(qty, 10) || 1));
      const key = product.id + '__' + resolvedSize + '__' + resolvedColor;

      const existing = state.bag.find(function (i) { return i.key === key; });
      if (existing) {
        existing.qty = Math.min(20, existing.qty + addQty);
      } else {
        state.bag.push({
          key: key,
          productId: product.id,
          size: resolvedSize,
          color: resolvedColor,
          qty: addQty
        });
      }

      persistBag();
      emit('bag');
      return { product: product, size: resolvedSize, color: resolvedColor, qty: addQty };
    },

    updateQty: function (key, delta) {
      const idx = state.bag.findIndex(function (i) { return i.key === key; });
      if (idx === -1) return;
      const next = state.bag[idx].qty + delta;
      if (next <= 0) {
        state.bag.splice(idx, 1);
      } else {
        state.bag[idx].qty = Math.min(20, next);
      }
      persistBag();
      emit('bag');
    },

    removeFromBag: function (key) {
      state.bag = state.bag.filter(function (i) { return i.key !== key; });
      persistBag();
      emit('bag');
    },

    clearBag: function () {
      state.bag = [];
      persistBag();
      emit('bag');
    },

    getWishlist: function () {
      return state.wishlist
        .map(function (id) { return VELORA.getProductById(id); })
        .filter(Boolean);
    },

    isWishlisted: function (productId) {
      return state.wishlist.indexOf(productId) !== -1;
    },

    toggleWishlist: function (productId) {
      const idx = state.wishlist.indexOf(productId);
      let added = false;
      if (idx === -1) {
        state.wishlist.push(productId);
        added = true;
      } else {
        state.wishlist.splice(idx, 1);
      }
      safeWrite(global.localStorage, KEYS.wishlist, state.wishlist);
      emit('wishlist');
      return added;
    },

    getPromo: function () {
      if (!state.promoCode) return null;
      return VELORA.PROMOS[state.promoCode] || null;
    },

    applyPromo: function (code) {
      const clean = String(code || '').trim().toUpperCase();
      if (!clean) return { ok: false, message: 'Enter a promo code.' };
      const promo = VELORA.PROMOS[clean];
      if (!promo) {
        return { ok: false, message: 'Invalid code. Try VELORA10 or WINTER15.' };
      }
      state.promoCode = clean;
      safeWrite(global.sessionStorage, KEYS.promo, clean);
      emit('promo');
      return { ok: true, promo: promo, message: promo.code + ' applied (' + promo.label + ').' };
    },

    clearPromo: function () {
      state.promoCode = '';
      safeWrite(global.sessionStorage, KEYS.promo, '');
      emit('promo');
    },

    getTotals: function () {
      const items = store.getBag();
      const subtotal = items.reduce(function (sum, it) { return sum + it.lineTotal; }, 0);
      const promo = store.getPromo();
      let discount = 0;

      if (promo && subtotal > 0) {
        if (promo.type === 'percent') {
          discount = Math.round(subtotal * (promo.value / 100));
        } else if (promo.type === 'flat') {
          discount = Math.min(subtotal, promo.value);
        }
      }

      const discountedSubtotal = Math.max(0, subtotal - discount);
      const freeThreshold = VELORA.SHIPPING.freeThreshold;
      const qualifiesFreeShipping = subtotal >= freeThreshold || subtotal === 0;
      const shipping = qualifiesFreeShipping ? 0 : VELORA.SHIPPING.flatRate;
      const total = discountedSubtotal + shipping;
      const remainingForFree = Math.max(0, freeThreshold - subtotal);
      const freeProgress = subtotal === 0 ? 0 : Math.min(100, Math.round((subtotal / freeThreshold) * 100));

      return {
        items: items,
        count: store.getBagCount(),
        subtotal: subtotal,
        discount: discount,
        promo: promo,
        shipping: shipping,
        qualifiesFreeShipping: qualifiesFreeShipping,
        remainingForFree: remainingForFree,
        freeProgress: freeProgress,
        total: total
      };
    },

    saveOrder: function (order) {
      state.orders.unshift(order);
      if (state.orders.length > 10) state.orders = state.orders.slice(0, 10);
      safeWrite(global.localStorage, KEYS.orders, state.orders);
      emit('orders');
      return order;
    },

    getOrders: function () {
      return state.orders.slice();
    }
  };

  VELORA.store = store;

  // =========================================================================
  // 2. UI ENGINE (SHELL, DRAWERS, MODALS, CUSTOM SELECTS, TOASTS, REVEAL)
  // =========================================================================
  let quickViewState = { productId: null, color: '', size: '', qty: 1 };
  let revealObserver = null;

  function ensureShellElements() {
    if (document.getElementById('velora-shell-mounted')) return;

    const marker = document.createElement('div');
    marker.id = 'velora-shell-mounted';
    marker.hidden = true;
    document.body.appendChild(marker);

    // 1. Scroll progress bar
    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.id = 'scroll-progress';
    document.body.prepend(progress);

    // 2. Backdrop + Slide-over Bag Drawer
    const backdrop = document.createElement('div');
    backdrop.className = 'drawer-backdrop';
    backdrop.id = 'drawer-backdrop';
    document.body.appendChild(backdrop);

    const bagDrawer = document.createElement('aside');
    bagDrawer.className = 'drawer';
    bagDrawer.id = 'bag-drawer';
    bagDrawer.setAttribute('aria-label', 'Shopping Bag');
    bagDrawer.setAttribute('aria-hidden', 'true');
    bagDrawer.innerHTML =
      '<div class="drawer-head">' +
      '  <div><span class="eyebrow" style="color:#9a8460">VELORA Studio</span><h3>Your Shopping Bag</h3></div>' +
      '  <button type="button" class="icon-close" data-close-overlay aria-label="Close bag">&times;</button>' +
      '</div>' +
      '<div class="shipping-meter" id="bag-shipping-meter"></div>' +
      '<div class="drawer-body" id="bag-drawer-body"></div>' +
      '<div class="drawer-foot" id="bag-drawer-foot"></div>';
    document.body.appendChild(bagDrawer);

    // 4. Slide-over Wishlist Drawer
    const wishDrawer = document.createElement('aside');
    wishDrawer.className = 'drawer';
    wishDrawer.id = 'wishlist-drawer';
    wishDrawer.setAttribute('aria-label', 'Saved Wishlist');
    wishDrawer.setAttribute('aria-hidden', 'true');
    wishDrawer.innerHTML =
      '<div class="drawer-head">' +
      '  <div><span class="eyebrow" style="color:#9a8460">Curated Pieces</span><h3>Saved Wishlist</h3></div>' +
      '  <button type="button" class="icon-close" data-close-overlay aria-label="Close wishlist">&times;</button>' +
      '</div>' +
      '<div class="drawer-body" id="wishlist-drawer-body"></div>';
    document.body.appendChild(wishDrawer);

    // 5. Global Search Overlay
    const searchOverlay = document.createElement('div');
    searchOverlay.className = 'modal-overlay';
    searchOverlay.id = 'search-overlay';
    searchOverlay.setAttribute('aria-hidden', 'true');
    searchOverlay.innerHTML =
      '<div class="search-dialog" role="dialog" aria-modal="true" aria-label="Search VELORA collection">' +
      '  <div class="search-bar">' +
      '    <span class="search-icon" aria-hidden="true"><svg class="nav-svg-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="20" y1="20" x2="16.65" y2="16.65"></line></svg></span>' +
      '    <input type="search" id="global-search-input" placeholder="Search coats, hoodies, linen, camel, accessories..." autocomplete="off">' +
      '    <kbd class="kbd-hint">ESC</kbd>' +
      '    <button type="button" class="icon-close" data-close-overlay aria-label="Close search">&times;</button>' +
      '  </div>' +
      '  <div class="search-meta" id="global-search-meta"></div>' +
      '  <div class="search-results" id="global-search-results"></div>' +
      '</div>';
    document.body.appendChild(searchOverlay);

    // 6. Quick View Modal
    const qvModal = document.createElement('div');
    qvModal.className = 'modal-overlay';
    qvModal.id = 'quickview-modal';
    qvModal.setAttribute('aria-hidden', 'true');
    qvModal.innerHTML =
      '<div class="qv-dialog" role="dialog" aria-modal="true" aria-label="Product Quick View">' +
      '  <button type="button" class="icon-close qv-close" data-close-overlay aria-label="Close product quick view">&times;</button>' +
      '  <div class="qv-content" id="qv-content"></div>' +
      '</div>';
    document.body.appendChild(qvModal);

    // 7. Toast Stack
    const toastStack = document.createElement('div');
    toastStack.className = 'toast-stack';
    toastStack.id = 'toast-stack';
    toastStack.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastStack);

    // 8. Back-to-Top Button
    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'back-to-top';
    topBtn.id = 'back-to-top';
    topBtn.setAttribute('aria-label', 'Back to top');
    topBtn.innerHTML = '&#8593;';
    document.body.appendChild(topBtn);
  }

  function closeAllOverlays() {
    document.getElementById('drawer-backdrop')?.classList.remove('is-open');
    ['bag-drawer', 'wishlist-drawer', 'search-overlay', 'quickview-modal'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('is-open');
        el.setAttribute('aria-hidden', 'true');
      }
    });
    document.documentElement.classList.remove('overlay-open');
    document.body.classList.remove('overlay-open');
  }

  function openOverlay(id) {
    closeAllOverlays();
    const el = document.getElementById(id);
    if (!el) return;
    if (id === 'bag-drawer' || id === 'wishlist-drawer') {
      document.getElementById('drawer-backdrop')?.classList.add('is-open');
    }
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('overlay-open');
    document.body.classList.add('overlay-open');
  }

  let lastBagCount = null;
  let lastWishCount = null;

  function triggerBadgePop(badge) {
    badge.classList.remove('is-popping');
    void badge.offsetWidth;
    badge.classList.add('is-popping');
  }

  function renderBadges() {
    const bagCount = store.getBagCount();
    const wishCount = store.getWishlist().length;
    const bagIncreased = lastBagCount !== null && bagCount > lastBagCount;
    const wishIncreased = lastWishCount !== null && wishCount > lastWishCount;
    lastBagCount = bagCount;
    lastWishCount = wishCount;

    document.querySelectorAll('[data-bag-badge]').forEach(function (badge) {
      badge.textContent = String(bagCount);
      badge.classList.toggle('is-empty', bagCount === 0);
      if (bagIncreased) triggerBadgePop(badge);
    });

    document.querySelectorAll('[data-wish-badge]').forEach(function (badge) {
      badge.textContent = String(wishCount);
      badge.classList.toggle('is-empty', wishCount === 0);
      if (wishIncreased) triggerBadgePop(badge);
    });

    // Update wishlist toggle buttons on rendered cards
    document.querySelectorAll('[data-wish-toggle]').forEach(function (btn) {
      const id = btn.getAttribute('data-wish-toggle');
      const active = store.isWishlisted(id);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.innerHTML = active ? '&#9829;' : '&#9825;';
    });
  }

  function renderBagDrawer() {
    const meter = document.getElementById('bag-shipping-meter');
    const body = document.getElementById('bag-drawer-body');
    const foot = document.getElementById('bag-drawer-foot');
    if (!meter || !body || !foot) return;

    const totals = store.getTotals();

    if (totals.count === 0) {
      meter.innerHTML =
        '<p class="meter-label">Complimentary express shipping on orders above <strong>' +
        VELORA.formatPKR(VELORA.SHIPPING.freeThreshold) + '</strong></p>' +
        '<div class="meter-track"><span class="meter-fill" style="width:0%"></span></div>';

      body.innerHTML =
        '<div class="drawer-empty">' +
        '  <div class="empty-icon">&#128717;</div>' +
        '  <h4>Your VELORA bag is empty</h4>' +
        '  <p>Explore our tailored coats, structured knitwear, and everyday essentials.</p>' +
        '  <a class="btn" href="shop.html">Explore Collection</a>' +
        '</div>';
      foot.innerHTML = '';
      return;
    }

    if (totals.qualifiesFreeShipping) {
      meter.innerHTML =
        '<p class="meter-label is-unlocked">&#10003; Complimentary Express Delivery unlocked</p>' +
        '<div class="meter-track"><span class="meter-fill" style="width:100%"></span></div>';
    } else {
      meter.innerHTML =
        '<p class="meter-label">Add <strong>' + VELORA.formatPKR(totals.remainingForFree) +
        '</strong> more for complimentary delivery</p>' +
        '<div class="meter-track"><span class="meter-fill" style="width:' + totals.freeProgress + '%"></span></div>';
    }

    body.innerHTML = totals.items.map(function (item) {
      const hex = VELORA.COLOR_HEX[item.color] || '#333';
      return (
        '<div class="bag-item">' +
        '  <img src="' + esc(item.product.image) + '" alt="' + esc(item.product.name) + '" loading="lazy" decoding="async">' +
        '  <div class="bag-item-info">' +
        '    <div class="bag-item-top">' +
        '      <h4>' + esc(item.product.name) + '</h4>' +
        '      <button type="button" class="bag-remove" data-bag-remove="' + esc(item.key) + '" aria-label="Remove ' + esc(item.product.name) + '">&times;</button>' +
        '    </div>' +
        '    <div class="bag-item-meta">' +
        '      <span>Size: <strong>' + esc(item.size) + '</strong></span>' +
        '      <span><i class="dot" style="background:' + esc(hex) + '"></i>' + esc(item.color) + '</span>' +
        '    </div>' +
        '    <div class="bag-item-bottom">' +
        '      <div class="qty-stepper">' +
        '        <button type="button" data-bag-qty="-1" data-key="' + esc(item.key) + '" aria-label="Decrease quantity">&minus;</button>' +
        '        <span>' + item.qty + '</span>' +
        '        <button type="button" data-bag-qty="1" data-key="' + esc(item.key) + '" aria-label="Increase quantity">+</button>' +
        '      </div>' +
        '      <strong>' + VELORA.formatPKR(item.lineTotal) + '</strong>' +
        '    </div>' +
        '  </div>' +
        '</div>'
      );
    }).join('');

    const promoHtml = totals.promo
      ? '<div class="promo-applied">' +
        '  <span>Code <strong>' + esc(totals.promo.code) + '</strong> (' + esc(totals.promo.label) + ')</span>' +
        '  <button type="button" data-promo-clear>Remove</button>' +
        '</div>'
      : '<form class="promo-form" id="drawer-promo-form">' +
        '  <input type="text" name="code" placeholder="Promo code (e.g. VELORA10)" aria-label="Promo code">' +
        '  <button type="submit" class="btn btn-sm">Apply</button>' +
        '</form>';

    foot.innerHTML =
      promoHtml +
      '<div class="totals-list">' +
      '  <div><span>Subtotal</span><span>' + VELORA.formatPKR(totals.subtotal) + '</span></div>' +
      (totals.discount > 0
        ? '<div class="discount-row"><span>Discount (' + esc(totals.promo.code) + ')</span><span>&minus;' + VELORA.formatPKR(totals.discount) + '</span></div>'
        : '') +
      '  <div><span>Express Shipping</span><span>' + (totals.shipping === 0 ? 'Complimentary' : VELORA.formatPKR(totals.shipping)) + '</span></div>' +
      '  <div class="grand-total"><span>Total</span><span>' + VELORA.formatPKR(totals.total) + '</span></div>' +
      '</div>' +
      '<div class="drawer-actions">' +
      '  <a class="btn gold" href="order.html">Proceed to Checkout</a>' +
      '  <button type="button" class="btn outline-dark" data-close-overlay>Continue Shopping</button>' +
      '</div>';
  }

  function renderWishlistDrawer() {
    const body = document.getElementById('wishlist-drawer-body');
    if (!body) return;
    const items = store.getWishlist();

    if (items.length === 0) {
      body.innerHTML =
        '<div class="drawer-empty">' +
        '  <div class="empty-icon">&#9825;</div>' +
        '  <h4>No saved pieces yet</h4>' +
        '  <p>Tap the heart icon on any garment to curate your personal edit.</p>' +
        '  <a class="btn" href="shop.html">Discover Styles</a>' +
        '</div>';
      return;
    }

    body.innerHTML = items.map(function (p) {
      return (
        '<div class="bag-item">' +
        '  <img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async">' +
        '  <div class="bag-item-info">' +
        '    <div class="bag-item-top">' +
        '      <div><span class="cat">' + esc(p.categoryLabel) + '</span><h4>' + esc(p.name) + '</h4></div>' +
        '      <button type="button" class="bag-remove" data-wish-toggle="' + esc(p.id) + '" aria-label="Remove from wishlist">&times;</button>' +
        '    </div>' +
        '    <p style="font-size:.85rem;color:#666">' + VELORA.formatPKR(p.price) + '</p>' +
        '    <div class="bag-item-bottom" style="margin-top:8px">' +
        '      <button type="button" class="btn btn-sm" data-quick-view="' + esc(p.id) + '">Select Options</button>' +
        '    </div>' +
        '  </div>' +
        '</div>'
      );
    }).join('');
  }

  function renderSearchResults(query) {
    const meta = document.getElementById('global-search-meta');
    const container = document.getElementById('global-search-results');
    if (!meta || !container) return;

    const q = String(query || '').trim().toLowerCase();
    const matches = q
      ? VELORA.PRODUCTS.filter(function (p) {
          return (
            p.name.toLowerCase().indexOf(q) !== -1 ||
            p.categoryLabel.toLowerCase().indexOf(q) !== -1 ||
            p.description.toLowerCase().indexOf(q) !== -1 ||
            p.colors.join(' ').toLowerCase().indexOf(q) !== -1
          );
        })
      : VELORA.PRODUCTS.filter(function (p) { return p.trending || p.badge; }).slice(0, 6);

    meta.textContent = q
      ? matches.length + ' result' + (matches.length === 1 ? '' : 's') + ' for "' + query.trim() + '"'
      : 'Curated Highlights';

    if (matches.length === 0) {
      container.innerHTML =
        '<div class="search-empty"><p>No pieces found matching "' + esc(query) + '". Try "Coat", "Hoodie", "Kurti", or "Camel".</p></div>';
      return;
    }

    container.innerHTML = matches.slice(0, 8).map(function (p) {
      return (
        '<button type="button" class="search-item" data-quick-view="' + esc(p.id) + '">' +
        '  <img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" decoding="async">' +
        '  <div class="search-item-info">' +
        '    <span class="cat">' + esc(p.categoryLabel) + '</span>' +
        '    <strong>' + esc(p.name) + '</strong>' +
        '    <small>' + esc(p.colors.join(', ')) + '</small>' +
        '  </div>' +
        '  <span class="search-item-price">' + VELORA.formatPKR(p.price) + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderQuickView(productId) {
    const product = VELORA.getProductById(productId);
    const content = document.getElementById('qv-content');
    if (!product || !content) return;

    quickViewState = {
      productId: product.id,
      color: product.colors[0],
      size: product.sizes.indexOf('M') !== -1 ? 'M' : product.sizes[0],
      qty: 1
    };

    const isWished = store.isWishlisted(product.id);
    const colorSwatches = product.colors.map(function (c) {
      const hex = VELORA.COLOR_HEX[c] || '#333';
      const active = c === quickViewState.color ? ' is-selected' : '';
      return (
        '<button type="button" class="swatch-btn' + active + '" data-qv-color="' + esc(c) + '" title="' + esc(c) + '" aria-label="Color ' + esc(c) + '">' +
        '  <span style="background:' + esc(hex) + '"></span>' +
        '</button>'
      );
    }).join('');

    const sizePills = product.sizes.map(function (s) {
      const active = s === quickViewState.size ? ' is-selected' : '';
      return (
        '<button type="button" class="size-pill' + active + '" data-qv-size="' + esc(s) + '">' + esc(s) + '</button>'
      );
    }).join('');

    const sizeGuideRows = VELORA.SIZE_GUIDE.map(function (r) {
      return '<tr><td>' + r.size + '</td><td>' + r.chest + '</td><td>' + r.waist + '</td><td>' + r.length + '</td></tr>';
    }).join('');

    content.innerHTML =
      '<div class="qv-media">' +
      (product.badge ? '<span class="card-badge">' + esc(product.badge) + '</span>' : '') +
      '  <div class="qv-zoom-wrap"><img src="' + esc(product.image) + '" alt="' + esc(product.name) + '" decoding="async"></div>' +
      '</div>' +
      '<div class="qv-details">' +
      '  <span class="cat">' + esc(product.categoryLabel) + '</span>' +
      '  <h2>' + esc(product.name) + '</h2>' +
      '  <div class="qv-price">' + VELORA.formatPKR(product.price) + '</div>' +
      '  <p class="qv-desc">' + esc(product.description) + '</p>' +
      '  <div class="qv-group">' +
      '    <div class="qv-label">Color: <strong id="qv-color-label">' + esc(quickViewState.color) + '</strong></div>' +
      '    <div class="swatch-row">' + colorSwatches + '</div>' +
      '  </div>' +
      '  <div class="qv-group">' +
      '    <div class="qv-label-row">' +
      '      <span class="qv-label">Size: <strong id="qv-size-label">' + esc(quickViewState.size) + '</strong></span>' +
      (product.sizes.length > 1
        ? '<button type="button" class="text-link" id="qv-size-guide-toggle">Size Guide</button>'
        : '') +
      '    </div>' +
      '    <div class="size-row">' + sizePills + '</div>' +
      (product.sizes.length > 1
        ? '<div class="size-guide-box" id="qv-size-guide" hidden>' +
          '  <table><thead><tr><th>Size</th><th>Chest</th><th>Waist</th><th>Length</th></tr></thead><tbody>' +
          sizeGuideRows +
          '  </tbody></table>' +
          '</div>'
        : '') +
      '  </div>' +
      '  <div class="qv-actions">' +
      '    <div class="qty-stepper qv-qty">' +
      '      <button type="button" data-qv-qty="-1" aria-label="Decrease quantity">&minus;</button>' +
      '      <span id="qv-qty-val">1</span>' +
      '      <button type="button" data-qv-qty="1" aria-label="Increase quantity">+</button>' +
      '    </div>' +
      '    <button type="button" class="btn gold qv-add-btn" id="qv-add-btn">Add to Bag</button>' +
      '    <button type="button" class="btn-icon-outline' + (isWished ? ' is-active' : '') + '" data-wish-toggle="' + esc(product.id) + '" aria-label="Toggle wishlist">' +
      (isWished ? '&#9829;' : '&#9825;') +
      '    </button>' +
      '  </div>' +
      '  <details class="qv-specs" open>' +
      '    <summary>Fabric, Fit &amp; Care</summary>' +
      '    <ul>' +
      '      <li><strong>Fabric:</strong> ' + esc(product.fabric) + '</li>' +
      '      <li><strong>Fit:</strong> ' + esc(product.fit) + '</li>' +
      '      <li><strong>Care:</strong> ' + esc(product.care) + '</li>' +
      '    </ul>' +
      '  </details>' +
      '</div>';

    // Subtle cursor-tracking zoom on desktop hover
    const zoomWrap = content.querySelector('.qv-zoom-wrap');
    const zoomImg = zoomWrap && zoomWrap.querySelector('img');
    if (zoomWrap && zoomImg) {
      zoomWrap.addEventListener('mousemove', function (e) {
        const rect = zoomWrap.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        zoomImg.style.transformOrigin = x.toFixed(1) + '% ' + y.toFixed(1) + '%';
      });
    }
  }

  const ui = {
    toast: function (message, type) {
      const stack = document.getElementById('toast-stack');
      if (!stack) return;

      const toast = document.createElement('div');
      toast.className = 'toast toast-' + (type || 'info');
      toast.innerHTML =
        '<span class="toast-dot"></span>' +
        '<span class="toast-msg">' + esc(message) + '</span>';
      stack.appendChild(toast);

      requestAnimationFrame(function () {
        toast.classList.add('is-visible');
      });

      setTimeout(function () {
        toast.classList.remove('is-visible');
        setTimeout(function () { toast.remove(); }, 280);
      }, 3200);
    },

    openBag: function () {
      renderBagDrawer();
      openOverlay('bag-drawer');
    },

    openWishlist: function () {
      renderWishlistDrawer();
      openOverlay('wishlist-drawer');
    },

    openSearch: function (initialQuery) {
      openOverlay('search-overlay');
      const input = document.getElementById('global-search-input');
      if (input) {
        if (typeof initialQuery === 'string') input.value = initialQuery;
        renderSearchResults(input.value);
        setTimeout(function () { input.focus(); }, 60);
      }
    },

    openQuickView: function (productId) {
      renderQuickView(productId);
      openOverlay('quickview-modal');
    },

    closeOverlays: closeAllOverlays,

    copyText: function (text, successMsg) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          ui.toast(successMsg || 'Copied to clipboard.', 'success');
        }).catch(function () {
          fallbackCopy(text, successMsg);
        });
      } else {
        fallbackCopy(text, successMsg);
      }
    },

    renderProductCard: function (product, idx) {
      const wished = store.isWishlisted(product.id);
      const dots = product.colors.map(function (c) {
        const hex = VELORA.COLOR_HEX[c] || '#333';
        return '<span class="card-swatch" title="' + esc(c) + '" style="background:' + esc(hex) + '"></span>';
      }).join('');

      const sizeText = product.sizes.length > 1
        ? 'Sizes: ' + product.sizes.join(', ')
        : 'One Size';
      const imgAttrs = (typeof idx === 'number' && idx < 4)
        ? 'fetchpriority="high" decoding="async"'
        : 'loading="lazy" decoding="async"';

      return (
        '<article class="card" data-product-id="' + esc(product.id) + '" data-reveal>' +
        '  <div class="card-media">' +
        (product.badge ? '<span class="card-badge">' + esc(product.badge) + '</span>' : '') +
        '    <button type="button" class="wish-btn' + (wished ? ' is-active' : '') + '" data-wish-toggle="' + esc(product.id) + '" aria-label="Save ' + esc(product.name) + ' to wishlist" aria-pressed="' + (wished ? 'true' : 'false') + '">' +
        (wished ? '&#9829;' : '&#9825;') +
        '    </button>' +
        '    <img src="' + esc(product.image) + '" width="900" height="1125" alt="' + esc(product.name) + ' - ' + esc(product.categoryLabel) + '" ' + imgAttrs + ' data-quick-view="' + esc(product.id) + '">' +
        '    <div class="card-hover-actions">' +
        '      <button type="button" class="card-action-btn" data-quick-view="' + esc(product.id) + '">Quick View</button>' +
        '      <button type="button" class="card-action-btn is-gold" data-quick-add="' + esc(product.id) + '">+ Quick Add</button>' +
        '    </div>' +
        '  </div>' +
        '  <div class="card-body">' +
        '    <span class="cat">' + esc(product.categoryLabel) + '</span>' +
        '    <h3><button type="button" class="card-title-btn" data-quick-view="' + esc(product.id) + '">' + esc(product.name) + '</button></h3>' +
        '    <p>' + esc(product.description) + '</p>' +
        '    <div class="card-meta-row">' +
        '      <b>' + VELORA.formatPKR(product.price) + '</b>' +
        '      <div class="card-swatches" aria-label="Available colors: ' + esc(product.colors.join(', ')) + '">' + dots + '</div>' +
        '    </div>' +
        '    <small>' + esc(sizeText) + ' &bull; ' + esc(product.colors.join(', ')) + '</small>' +
        '    <div class="card-mobile-actions">' +
        '      <button type="button" class="btn" data-quick-add="' + esc(product.id) + '">Add to Bag</button>' +
        '    </div>' +
        '  </div>' +
        '</article>'
      );
    },

    observeReveals: function (root) {
      const scope = root || document;
      const staggerContainers = [];
      if (scope.matches && scope.matches('[data-stagger], .grid')) {
        staggerContainers.push(scope);
      }
      scope.querySelectorAll('[data-stagger], .grid').forEach(function (c) {
        staggerContainers.push(c);
      });
      staggerContainers.forEach(function (container) {
        const items = container.querySelectorAll('[data-reveal]:not(.is-visible)');
        items.forEach(function (item, idx) {
          item.style.setProperty('--reveal-delay', Math.min(idx * 45, 180) + 'ms');
        });
      });

      const targets = scope.querySelectorAll('[data-reveal]:not(.is-visible), [data-reveal-media]:not(.is-visible)');
      if (!targets.length) return;

      const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced || typeof IntersectionObserver === 'undefined') {
        targets.forEach(function (el) { el.classList.add('is-visible'); });
        return;
      }

      if (!revealObserver) {
        revealObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      }

      targets.forEach(function (el) {
        revealObserver.observe(el);
      });
    },

    enhanceSelects: function (root) {
      const scope = root || document;
      scope.querySelectorAll('select:not([data-native-select])').forEach(function (sel) {
        if (sel.closest('.v-select')) {
          ui.refreshSelect(sel);
          return;
        }
        const wrapper = document.createElement('div');
        wrapper.className = 'v-select';
        sel.parentNode.insertBefore(wrapper, sel);
        wrapper.appendChild(sel);
        sel.classList.add('v-select-native');
        sel.setAttribute('tabindex', '-1');
        sel.setAttribute('aria-hidden', 'true');

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'v-select-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        const label = sel.getAttribute('aria-label') || '';
        if (label) trigger.setAttribute('aria-label', label);

        const menu = document.createElement('div');
        menu.className = 'v-select-menu';
        menu.setAttribute('role', 'listbox');
        menu.hidden = true;

        wrapper.appendChild(trigger);
        wrapper.appendChild(menu);

        sel.addEventListener('change', function () {
          ui.refreshSelect(sel);
        });

        ui.refreshSelect(sel);
      });
    },

    refreshSelect: function (sel) {
      if (!sel) return;
      const wrapper = sel.closest('.v-select');
      if (!wrapper) return;
      const trigger = wrapper.querySelector('.v-select-trigger');
      const menu = wrapper.querySelector('.v-select-menu');
      if (!trigger || !menu) return;

      const selectedOpt = sel.options[sel.selectedIndex] || sel.options[0];
      const currentText = selectedOpt ? selectedOpt.textContent : 'Select';
      trigger.innerHTML =
        '<span class="v-select-value">' + esc(currentText) + '</span>' +
        '<svg class="v-select-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';

      const renderOptBtn = function (opt) {
        const val = opt.value;
        const selected = opt.selected;
        return (
          '<button type="button" class="v-select-option' + (selected ? ' is-selected' : '') +
          '" role="option" data-v-option="' + esc(val) + '" aria-selected="' + (selected ? 'true' : 'false') + '">' +
          '<span>' + esc(opt.textContent) + '</span>' +
          (selected ? '<span class="v-select-check" aria-hidden="true">&#10003;</span>' : '') +
          '</button>'
        );
      };

      let html = '';
      Array.from(sel.children).forEach(function (child) {
        if (child.tagName === 'OPTGROUP') {
          html += '<div class="v-select-group">' + esc(child.label) + '</div>';
          Array.from(child.children).forEach(function (opt) {
            html += renderOptBtn(opt);
          });
        } else if (child.tagName === 'OPTION') {
          html += renderOptBtn(child);
        }
      });
      menu.innerHTML = html;
    }
  };

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      ui.toast(successMsg || 'Copied to clipboard.', 'success');
    } catch (e) {
      ui.toast('Copy failed — please copy manually.', 'error');
    }
    ta.remove();
  }

  VELORA.ui = ui;

  // =========================================================================
  // 3. GLOBAL INTERACTIONS & LIFECYCLE BINDINGS
  // =========================================================================
  function closeAllSelects(exceptWrapper) {
    document.querySelectorAll('.v-select.is-open').forEach(function (ws) {
      if (exceptWrapper && ws === exceptWrapper) return;
      ws.classList.remove('is-open');
      const trig = ws.querySelector('.v-select-trigger');
      const menu = ws.querySelector('.v-select-menu');
      if (trig) trig.setAttribute('aria-expanded', 'false');
      if (menu) menu.hidden = true;
    });
  }

  function bindGlobalEvents() {
    // Subscribe UI to store updates
    store.subscribe(function () {
      renderBadges();
      if (document.getElementById('bag-drawer')?.classList.contains('is-open')) {
        renderBagDrawer();
      }
      if (document.getElementById('wishlist-drawer')?.classList.contains('is-open')) {
        renderWishlistDrawer();
      }
    });

    // Cross-tab storage sync for Bag, Wishlist & Orders
    global.addEventListener('storage', function (e) {
      if (e.key === KEYS.bag) {
        state.bag = safeArray(safeRead(global.localStorage, KEYS.bag, []));
        emit('bag');
      } else if (e.key === KEYS.wishlist) {
        state.wishlist = safeArray(safeRead(global.localStorage, KEYS.wishlist, []));
        emit('wishlist');
      } else if (e.key === KEYS.orders) {
        state.orders = safeArray(safeRead(global.localStorage, KEYS.orders, []));
        emit('orders');
      }
    });

    // Graceful fallback if an image ever fails to load
    document.addEventListener('error', function (e) {
      const target = e.target;
      if (target && target.tagName === 'IMG' && !target.dataset.imgFallback) {
        target.dataset.imgFallback = '1';
        target.style.opacity = '0';
      }
    }, true);

    // Scroll effects (rAF throttled, zero layout reads during scroll)
    const bar = document.getElementById('scroll-progress');
    const nav = document.querySelector('.nav');
    const topBtn = document.getElementById('back-to-top');
    let docH = Math.max(0, document.documentElement.scrollHeight - global.innerHeight);
    let lastScrolled = null;
    let lastTopVisible = null;
    let ticking = false;

    const renderScrollState = function () {
      ticking = false;
      const scrollY = global.scrollY || global.pageYOffset || 0;
      const pct = docH > 0 ? Math.min(1, scrollY / docH) : 0;

      if (bar) bar.style.transform = 'scaleX(' + pct.toFixed(4) + ')';

      const isScrolled = scrollY > 24;
      if (nav && isScrolled !== lastScrolled) {
        lastScrolled = isScrolled;
        nav.classList.toggle('scrolled', isScrolled);
      }

      const isTopVisible = scrollY > 450;
      if (topBtn && isTopVisible !== lastTopVisible) {
        lastTopVisible = isTopVisible;
        topBtn.classList.toggle('is-visible', isTopVisible);
      }
    };

    const updateDocHeight = function () {
      docH = Math.max(0, document.documentElement.scrollHeight - global.innerHeight);
      renderScrollState();
    };

    if (typeof ResizeObserver !== 'undefined' && document.body) {
      new ResizeObserver(updateDocHeight).observe(document.body);
    }
    global.addEventListener('resize', updateDocHeight);
    global.addEventListener('load', updateDocHeight);

    const onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(renderScrollState);
    };
    global.addEventListener('scroll', onScroll, { passive: true });
    updateDocHeight();

    // Auto-close mobile checkbox nav when clicking a nav link
    const menuCheck = document.getElementById('menu');
    document.querySelectorAll('.nav nav a, .nav nav button').forEach(function (el) {
      el.addEventListener('click', function () {
        if (menuCheck) menuCheck.checked = false;
      });
    });

    // Global delegated clicks
    document.addEventListener('click', function (e) {
      const target = e.target;

      // Custom .v-select interactions
      const vOpt = target.closest('[data-v-option]');
      if (vOpt) {
        const ws = vOpt.closest('.v-select');
        const sel = ws && ws.querySelector('select.v-select-native');
        if (sel) {
          sel.value = vOpt.getAttribute('data-v-option');
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          ui.refreshSelect(sel);
        }
        closeAllSelects();
        ws?.querySelector('.v-select-trigger')?.focus();
        return;
      }

      const vTrig = target.closest('.v-select-trigger');
      if (vTrig) {
        const ws = vTrig.closest('.v-select');
        const menu = ws && ws.querySelector('.v-select-menu');
        const willOpen = !ws.classList.contains('is-open');
        closeAllSelects(ws);
        ws.classList.toggle('is-open', willOpen);
        vTrig.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        if (menu) menu.hidden = !willOpen;
        return;
      }

      if (!target.closest('.v-select')) {
        closeAllSelects();
      }

      // Nav overlay openers
      if (target.closest('[data-open-bag]')) {
        e.preventDefault();
        ui.openBag();
        return;
      }
      if (target.closest('[data-open-wishlist]')) {
        e.preventDefault();
        ui.openWishlist();
        return;
      }
      if (target.closest('[data-open-search]')) {
        e.preventDefault();
        ui.openSearch();
        return;
      }

      // Close overlays
      if (target.closest('[data-close-overlay]') || target.id === 'drawer-backdrop' || target.classList.contains('modal-overlay')) {
        closeAllOverlays();
        return;
      }

      // Back to top
      if (target.closest('#back-to-top')) {
        global.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Quick View trigger
      const qvBtn = target.closest('[data-quick-view]');
      if (qvBtn) {
        e.preventDefault();
        ui.openQuickView(qvBtn.getAttribute('data-quick-view'));
        return;
      }

      // Quick Add trigger
      const qaBtn = target.closest('[data-quick-add]');
      if (qaBtn) {
        e.preventDefault();
        const pid = qaBtn.getAttribute('data-quick-add');
        const prod = VELORA.getProductById(pid);
        if (!prod) return;
        const defaultSize = prod.sizes.indexOf('M') !== -1 ? 'M' : prod.sizes[0];
        const added = store.addToBag(prod.id, defaultSize, prod.colors[0], 1);
        if (added) {
          ui.toast('Added ' + prod.name + ' (' + added.size + ', ' + added.color + ') to bag.', 'success');
          qaBtn.classList.add('is-added');
          setTimeout(function () { qaBtn.classList.remove('is-added'); }, 900);
        }
        return;
      }

      // Wishlist toggle
      const wishBtn = target.closest('[data-wish-toggle]');
      if (wishBtn) {
        e.preventDefault();
        const pid = wishBtn.getAttribute('data-wish-toggle');
        const prod = VELORA.getProductById(pid);
        const added = store.toggleWishlist(pid);
        if (prod) {
          ui.toast(
            added ? 'Saved ' + prod.name + ' to your wishlist.' : 'Removed ' + prod.name + ' from wishlist.',
            added ? 'success' : 'info'
          );
        }
        // If inside Quick View, sync its button icon
        const qvWish = document.querySelector('#qv-content [data-wish-toggle="' + pid + '"]');
        if (qvWish) {
          qvWish.classList.toggle('is-active', added);
          qvWish.innerHTML = added ? '&#9829;' : '&#9825;';
        }
        return;
      }

      // Bag drawer item controls
      const qtyBtn = target.closest('[data-bag-qty]');
      if (qtyBtn) {
        store.updateQty(qtyBtn.getAttribute('data-key'), parseInt(qtyBtn.getAttribute('data-bag-qty'), 10));
        return;
      }
      const remBtn = target.closest('[data-bag-remove]');
      if (remBtn) {
        store.removeFromBag(remBtn.getAttribute('data-bag-remove'));
        ui.toast('Item removed from bag.', 'info');
        return;
      }
      if (target.closest('[data-promo-clear]')) {
        store.clearPromo();
        ui.toast('Promo code removed.', 'info');
        return;
      }

      // Quick View internal controls
      const qvColor = target.closest('[data-qv-color]');
      if (qvColor) {
        quickViewState.color = qvColor.getAttribute('data-qv-color');
        document.querySelectorAll('[data-qv-color]').forEach(function (b) {
          b.classList.toggle('is-selected', b === qvColor);
        });
        const lbl = document.getElementById('qv-color-label');
        if (lbl) lbl.textContent = quickViewState.color;
        return;
      }

      const qvSize = target.closest('[data-qv-size]');
      if (qvSize) {
        quickViewState.size = qvSize.getAttribute('data-qv-size');
        document.querySelectorAll('[data-qv-size]').forEach(function (b) {
          b.classList.toggle('is-selected', b === qvSize);
        });
        const lbl = document.getElementById('qv-size-label');
        if (lbl) lbl.textContent = quickViewState.size;
        return;
      }

      const qvQty = target.closest('[data-qv-qty]');
      if (qvQty) {
        quickViewState.qty = Math.max(1, Math.min(10, quickViewState.qty + parseInt(qvQty.getAttribute('data-qv-qty'), 10)));
        const val = document.getElementById('qv-qty-val');
        if (val) val.textContent = String(quickViewState.qty);
        return;
      }

      if (target.closest('#qv-size-guide-toggle')) {
        const box = document.getElementById('qv-size-guide');
        if (box) box.hidden = !box.hidden;
        return;
      }

      if (target.closest('#qv-add-btn')) {
        const added = store.addToBag(
          quickViewState.productId,
          quickViewState.size,
          quickViewState.color,
          quickViewState.qty
        );
        if (added) {
          ui.toast('Added ' + added.qty + ' × ' + added.product.name + ' to your bag.', 'success');
          ui.openBag();
        }
        return;
      }

      // Copy promo code buttons anywhere
      const copyPromo = target.closest('[data-copy-promo]');
      if (copyPromo) {
        const code = copyPromo.getAttribute('data-copy-promo');
        store.applyPromo(code);
        ui.copyText(code, 'Code ' + code + ' copied & applied to your bag.');
        return;
      }
    });

    // Global delegated form submissions (Drawer promo + Footer VIP newsletter)
    document.addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'drawer-promo-form') {
        e.preventDefault();
        const input = e.target.querySelector('input[name="code"]');
        const res = store.applyPromo(input ? input.value : '');
        ui.toast(res.message, res.ok ? 'success' : 'error');
        return;
      }

      if (e.target && e.target.classList.contains('footer-newsletter')) {
        e.preventDefault();
        const input = e.target.querySelector('input[type="email"]');
        const email = input ? input.value.trim() : '';
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          ui.toast('Please enter a valid email address.', 'error');
          return;
        }
        safeWrite(global.localStorage, KEYS.newsletter, email);
        const msgBox = e.target.parentElement.querySelector('.newsletter-note');
        if (msgBox) {
          msgBox.innerHTML =
            'Welcome to VELORA Privé. Use code <button type="button" class="promo-chip-inline" data-copy-promo="VELORA10">VELORA10</button> for 10% off.';
        }
        if (input) input.value = '';
        ui.toast('Subscribed! Code VELORA10 unlocked.', 'success');
      }
    });

    // Global search live input
    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'global-search-input') {
        renderSearchResults(e.target.value);
      }
    });

    // Keyboard shortcuts: Escape closes overlays/selects/mobile menu, Ctrl+K / '/' opens search
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAllOverlays();
        closeAllSelects();
        if (menuCheck) menuCheck.checked = false;
        return;
      }

      // Keyboard navigation inside open .v-select
      const openSelect = document.querySelector('.v-select.is-open');
      if (openSelect && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter')) {
        const opts = Array.from(openSelect.querySelectorAll('.v-select-option'));
        if (opts.length) {
          const focusedIdx = opts.indexOf(document.activeElement);
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            opts[(focusedIdx + 1) % opts.length].focus();
            return;
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            opts[(focusedIdx - 1 + opts.length) % opts.length].focus();
            return;
          }
          if (e.key === 'Enter' && focusedIdx !== -1) {
            e.preventDefault();
            opts[focusedIdx].click();
            return;
          }
        }
      }

      const tag = document.activeElement ? document.activeElement.tagName : '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ui.openSearch();
      } else if (!isTyping && e.key === '/') {
        e.preventDefault();
        ui.openSearch();
      }
    });

    // Desktop subtle magnetic pull on [data-magnetic] CTAs (cached bounds, rAF throttled)
    const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = global.matchMedia && global.matchMedia('(pointer: fine)').matches;
    if (!reduced && finePointer) {
      document.querySelectorAll('[data-magnetic]').forEach(function (magEl) {
        let mr = null;
        let magRaf = null;
        let lastX = 0;
        let lastY = 0;

        magEl.addEventListener('mouseenter', function () {
          mr = magEl.getBoundingClientRect();
        });

        magEl.addEventListener('mousemove', function (e) {
          lastX = e.clientX;
          lastY = e.clientY;
          if (magRaf) return;
          magRaf = requestAnimationFrame(function () {
            magRaf = null;
            if (!mr) mr = magEl.getBoundingClientRect();
            const mx = Math.round((lastX - mr.left - mr.width / 2) * 0.12);
            const my = Math.round((lastY - mr.top - mr.height / 2) * 0.12);
            magEl.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
          });
        });

        magEl.addEventListener('mouseleave', function () {
          if (magRaf) {
            cancelAnimationFrame(magRaf);
            magRaf = null;
          }
          mr = null;
          magEl.style.transform = '';
        });
      });
    }
  }

  function initFooterPopup() {
    const popupFooter = document.querySelector('footer[data-footer-popup]');
    if (!popupFooter) return;

    const popNow = function () {
      popupFooter.classList.add('is-popped');
    };

    const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      popNow();
      return;
    }

    if (popupFooter.getBoundingClientRect().top <= global.innerHeight + 40) {
      popNow();
      return;
    }

    const obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          popNow();
          obs.disconnect();
        }
      });
    }, { threshold: 0.01, rootMargin: '0px 0px 40px 0px' });

    obs.observe(popupFooter);
  }

  document.addEventListener('DOMContentLoaded', function () {
    ensureShellElements();
    bindGlobalEvents();
    renderBadges();
    ui.enhanceSelects(document);
    ui.observeReveals(document);
    initFooterPopup();
  });
})(window);
