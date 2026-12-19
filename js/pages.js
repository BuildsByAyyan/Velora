/**
 * VELORA — Page-Specific Controllers
 * Initializes interactive behaviors for Home, Shop, Order, and Contact pages.
 */
(function (global) {
  'use strict';

  const VELORA = global.VELORA = global.VELORA || {};

  function getEsc() {
    return VELORA.esc || function (s) { return String(s == null ? '' : s); };
  }

  // =========================================================================
  // 1. HOME PAGE CONTROLLER (Atmospheric Editorial Choreography)
  // =========================================================================
  function initHomePage() {
    const esc = getEsc();
    const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = global.matchMedia && global.matchMedia('(pointer: fine)').matches;

    // A. Hero Mouse & Scroll Depth Parallax (direct GPU transforms, zero CSS var reflow)
    const heroStage = document.querySelector('.hero-stage');
    if (heroStage && !reduced) {
      const heroBg = heroStage.querySelector('.hero-bg');
      const heroBehind = heroStage.querySelector('.hero-display-behind');
      const heroMonolith = heroStage.querySelector('.hero-monolith');
      const orb1 = heroStage.querySelector('.orb-1');
      const orb2 = heroStage.querySelector('.orb-2');
      const orb3 = heroStage.querySelector('.orb-3');
      const floatLeft = heroStage.querySelector('.hero-float-left');
      const floatRight = heroStage.querySelector('.hero-float-right');

      let targetMx = 0;
      let targetMy = 0;
      let curMx = 0;
      let curMy = 0;
      let scrollP = 0;
      let rafId = null;
      let heroScrollTicking = false;
      let heroVisible = true;
      let heroTop = 0;
      let heroHeight = Math.max(1, heroStage.offsetHeight);

      const measureHero = function () {
        heroTop = Math.round(heroStage.getBoundingClientRect().top + (global.scrollY || 0));
        heroHeight = Math.max(1, heroStage.offsetHeight);
      };

      const applyHeroTransforms = function () {
        if (heroBg) {
          heroBg.style.transform =
            'scale(1.05) translate3d(' + (curMx * -10).toFixed(2) + 'px,' + (scrollP * 55).toFixed(2) + 'px,0)';
        }
        if (heroBehind) {
          heroBehind.style.transform = 'translate3d(0,' + (scrollP * -36).toFixed(2) + 'px,0)';
        }
        if (heroMonolith) {
          heroMonolith.style.transform =
            'translate3d(' + (curMx * -12).toFixed(2) + 'px,' + (scrollP * 34).toFixed(2) + 'px,0)';
        }
        if (orb1) orb1.style.transform = 'translate3d(' + (curMx * 26).toFixed(2) + 'px,' + (curMy * 22).toFixed(2) + 'px,0)';
        if (orb2) orb2.style.transform = 'translate3d(' + (curMx * -22).toFixed(2) + 'px,' + (curMy * 18).toFixed(2) + 'px,0)';
        if (orb3) orb3.style.transform = 'translate3d(' + (curMx * 18).toFixed(2) + 'px,' + (curMy * -20).toFixed(2) + 'px,0)';
        if (floatLeft) floatLeft.style.translate = Math.round(curMx * 14) + 'px ' + Math.round(curMy * 12) + 'px';
        if (floatRight) floatRight.style.translate = Math.round(curMx * -14) + 'px ' + Math.round(curMy * -10) + 'px';
      };

      const updateScrollProgress = function () {
        heroScrollTicking = false;
        const y = global.scrollY || 0;
        if (!heroVisible && y > heroTop + heroHeight + 120) return;
        const nextP = Math.max(0, Math.min(1, (y - heroTop) / heroHeight));
        if (Math.abs(nextP - scrollP) < 0.001) return;
        scrollP = nextP;
        applyHeroTransforms();
      };

      const tickParallax = function () {
        curMx += (targetMx - curMx) * 0.1;
        curMy += (targetMy - curMy) * 0.1;
        applyHeroTransforms();
        if (Math.abs(targetMx - curMx) > 0.002 || Math.abs(targetMy - curMy) > 0.002) {
          rafId = requestAnimationFrame(tickParallax);
        } else {
          rafId = null;
        }
      };

      if (typeof IntersectionObserver !== 'undefined') {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            heroVisible = entry.isIntersecting;
            heroStage.classList.toggle('is-offscreen', !heroVisible);
          });
        }, { threshold: 0 }).observe(heroStage);
      }

      if (finePointer) {
        let stageRect = null;
        heroStage.addEventListener('mouseenter', function () {
          stageRect = heroStage.getBoundingClientRect();
        });
        heroStage.addEventListener('mousemove', function (e) {
          if (!stageRect) stageRect = heroStage.getBoundingClientRect();
          targetMx = ((e.clientX - stageRect.left) / stageRect.width - 0.5) * 2;
          targetMy = ((e.clientY - stageRect.top) / stageRect.height - 0.5) * 2;
          if (!rafId) rafId = requestAnimationFrame(tickParallax);
        });
        heroStage.addEventListener('mouseleave', function () {
          stageRect = null;
          targetMx = 0;
          targetMy = 0;
          if (!rafId) rafId = requestAnimationFrame(tickParallax);
        });
      }

      global.addEventListener('scroll', function () {
        if (heroScrollTicking) return;
        heroScrollTicking = true;
        requestAnimationFrame(updateScrollProgress);
      }, { passive: true });
      global.addEventListener('resize', function () {
        measureHero();
        updateScrollProgress();
      });
      measureHero();
      updateScrollProgress();
    }

    // Adaptive Liquid Glass Navbar (cached section bounds, zero layout reads during scroll)
    const navEl = document.querySelector('.nav');
    const darkSections = ['#collection-world', '.promo', 'footer'].map(function (sel) {
      return document.querySelector(sel);
    }).filter(Boolean);
    let recalcDarkBounds = function () {};
    if (navEl && darkSections.length) {
      let darkBounds = [];
      let lastOverDark = null;
      let navTicking = false;

      const syncHomeNavTheme = function () {
        navTicking = false;
        const probeY = (global.scrollY || 0) + 44;
        const overDark = darkBounds.some(function (b) {
          return probeY >= b.top && probeY <= b.bottom;
        });
        if (overDark !== lastOverDark) {
          lastOverDark = overDark;
          navEl.classList.toggle('is-over-dark', overDark);
        }
      };

      recalcDarkBounds = function () {
        const sy = global.scrollY || 0;
        darkBounds = darkSections.map(function (sec) {
          const r = sec.getBoundingClientRect();
          return { top: r.top + sy, bottom: r.bottom + sy };
        });
        syncHomeNavTheme();
      };

      global.addEventListener('scroll', function () {
        if (navTicking) return;
        navTicking = true;
        requestAnimationFrame(syncHomeNavTheme);
      }, { passive: true });
      global.addEventListener('resize', recalcDarkBounds);
      global.addEventListener('load', recalcDarkBounds);
      recalcDarkBounds();
    }

    // B. Philosophy Drawer Toggle ("Our Philosophy" circular pill CTA)
    let recalcHomeGeometry = function () {};
    const philToggle = document.getElementById('philosophy-toggle');
    const philDrawer = document.getElementById('philosophy-drawer');
    if (philToggle && philDrawer) {
      philToggle.addEventListener('click', function () {
        const isOpen = !philDrawer.hidden;
        philDrawer.hidden = isOpen;
        philToggle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        philToggle.classList.toggle('is-open', !isOpen);
        requestAnimationFrame(recalcHomeGeometry);
      });
    }

    // Keyboard activation (Enter / Space) on interactive Hero cards
    document.querySelectorAll('.hero-monolith, .hero-float-card').forEach(function (el) {
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.click();
        }
      });
    });

    // C. Interactive Stacked Editorial Lookbook Deck (#editorial-deck)
    const deck = document.getElementById('editorial-deck');
    const deckCaption = document.getElementById('deck-caption');
    const deckNextBtn = document.getElementById('deck-next-btn');
    if (deck) {
      const cards = Array.from(deck.querySelectorAll('.deck-card'));
      let topIndex = 0;

      const syncDeck = function () {
        cards.forEach(function (card, idx) {
          const pos = (idx - topIndex + cards.length) % cards.length;
          card.setAttribute('data-pos', String(pos));
          card.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
        });
        const activeCard = cards[topIndex];
        if (deckCaption && activeCard) {
          deckCaption.textContent = activeCard.getAttribute('data-caption') || '';
        }
      };

      const cycleDeck = function () {
        topIndex = (topIndex + 1) % cards.length;
        syncDeck();
      };

      deck.addEventListener('click', cycleDeck);
      deck.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cycleDeck();
        }
      });
      if (deckNextBtn) {
        deckNextBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          cycleDeck();
        });
      }
      syncDeck();
    }

    // D. Split-Color Garment Spotlight Switcher (#split-spotlight)
    const spotlight = document.getElementById('split-spotlight');
    if (spotlight) {
      const spotlightIds = ['winter-coat', 'women-trench', 'men-blazer', 'winter-puffer'];
      const pillsWrap = document.getElementById('spotlight-pills');
      const cardStage = document.getElementById('spotlight-stage');
      let activeId = spotlightIds[0];

      const renderSpotlight = function (animate) {
        const p = VELORA.getProductById(activeId) || VELORA.PRODUCTS[0];
        if (!p || !cardStage) return;

        if (pillsWrap) {
          pillsWrap.innerHTML = spotlightIds.map(function (id) {
            const item = VELORA.getProductById(id);
            if (!item) return '';
            return (
              '<button type="button" class="spotlight-pill' + (id === activeId ? ' is-active' : '') +
              '" data-spotlight-id="' + esc(id) + '">' + esc(item.name) + '</button>'
            );
          }).join('');
        }

        const updateDOM = function () {
          cardStage.innerHTML =
            '<div class="spotlight-card">' +
            '  <div class="spotlight-media" data-quick-view="' + esc(p.id) + '">' +
            (p.badge ? '<span class="card-badge">' + esc(p.badge) + '</span>' : '') +
            '    <img src="' + esc(p.image) + '" width="900" height="1125" alt="' + esc(p.name) + '" decoding="async">' +
            '  </div>' +
            '  <div class="spotlight-info">' +
            '    <span class="cat">' + esc(p.categoryLabel) + '</span>' +
            '    <h3>' + esc(p.name) + '</h3>' +
            '    <p class="spotlight-fabric">' + esc(p.fabric) + '</p>' +
            '    <div class="spotlight-price-row">' +
            '      <strong>' + VELORA.formatPKR(p.price) + '</strong>' +
            '      <span>' + esc(p.fit) + '</span>' +
            '    </div>' +
            '    <div class="spotlight-actions">' +
            '      <button type="button" class="btn-pill-dark" data-quick-add="' + esc(p.id) + '">+ Add to Bag</button>' +
            '      <button type="button" class="btn-pill-outline" data-quick-view="' + esc(p.id) + '">Quick View</button>' +
            '    </div>' +
            '  </div>' +
            '</div>';
        };

        if (animate && !reduced) {
          cardStage.classList.add('is-switching');
          setTimeout(function () {
            updateDOM();
            cardStage.classList.remove('is-switching');
          }, 150);
        } else {
          updateDOM();
        }
      };

      spotlight.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-spotlight-id]');
        if (!btn) return;
        const nextId = btn.getAttribute('data-spotlight-id');
        if (nextId && nextId !== activeId) {
          activeId = nextId;
          renderSpotlight(true);
        }
      });

      renderSpotlight(false);
    }

    // E. "CHECKOUT our collection." Hanging Print Clothesline Gallery (#collection-world)
    const world = document.getElementById('collection-world');
    const track = document.getElementById('collection-track');
    const clothesline = document.getElementById('collection-clothesline');
    const barFill = document.getElementById('collection-bar-fill');
    if (world && track && clothesline) {
      const galleryIds = [
        'winter-coat',
        'women-trench',
        'men-blazer',
        'women-silk-blouse',
        'winter-puffer',
        'acc-bag',
        'women-coord',
        'acc-watch',
        'men-linen-shirt',
        'winter-shawl'
      ];

      const galleryItems = galleryIds.map(function (id) {
        return VELORA.getProductById(id);
      }).filter(Boolean);

      track.innerHTML = galleryItems.map(function (p, idx) {
        const wished = VELORA.store.isWishlisted(p.id);
        return (
          '<article class="print-card" data-idx="' + idx + '">' +
          '  <span class="print-peg" aria-hidden="true"></span>' +
          '  <div class="print-paper">' +
          '    <img src="' + esc(p.image) + '" width="900" height="1125" alt="' + esc(p.name) + ' - ' + esc(p.categoryLabel) + '" loading="lazy" decoding="async" data-quick-view="' + esc(p.id) + '">' +
          '    <button type="button" class="wish-btn print-wish' + (wished ? ' is-active' : '') + '" data-wish-toggle="' + esc(p.id) + '" aria-label="Save ' + esc(p.name) + ' to wishlist" aria-pressed="' + (wished ? 'true' : 'false') + '">' +
          (wished ? '&#9829;' : '&#9825;') +
          '    </button>' +
          '    <div class="print-overlay">' +
          '      <button type="button" class="print-label" data-quick-view="' + esc(p.id) + '">' +
          '        <strong>' + esc(p.name) + '</strong>' +
          '        <span>' + VELORA.formatPKR(p.price) + '</span>' +
          '      </button>' +
          '      <button type="button" class="print-bag-btn" data-quick-add="' + esc(p.id) + '">+ Bag</button>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      }).join('');

      const printCards = Array.from(track.querySelectorAll('.print-card'));
      let maxTranslate = 0;
      let worldTop = 0;
      let totalTravel = 1;
      let winH = global.innerHeight || 900;
      let lastScrollY = global.scrollY || 0;
      let swayVel = 0;
      let swayRaf = null;
      let galleryTicking = false;

      const isDesktopPinned = function () {
        return global.innerWidth > 740 && !reduced;
      };

      const measureRunway = function () {
        winH = global.innerHeight || 900;
        if (!isDesktopPinned()) {
          world.style.height = '';
          track.style.transform = '';
          maxTranslate = 0;
          totalTravel = 1;
          worldTop = Math.round(world.getBoundingClientRect().top + (global.scrollY || 0));
          printCards.forEach(function (c) { c.style.transform = ''; });
          recalcDarkBounds();
          return;
        }
        const lastCard = printCards[printCards.length - 1];
        const trackStyles = global.getComputedStyle(track);
        const padRight = parseFloat(trackStyles.paddingRight) || 24;
        const exactTrackEnd = lastCard
          ? Math.ceil(lastCard.offsetLeft + lastCard.offsetWidth + padRight)
          : track.scrollWidth;
        maxTranslate = Math.max(0, exactTrackEnd - clothesline.clientWidth);
        world.style.height = (winH + maxTranslate) + 'px';
        worldTop = Math.round(world.getBoundingClientRect().top + (global.scrollY || 0));
        totalTravel = Math.max(1, world.offsetHeight - winH);
        recalcDarkBounds();
      };

      const renderSwayFrame = function () {
        swayVel *= 0.86;
        if (Math.abs(swayVel) <= 0.05) {
          swayVel = 0;
          printCards.forEach(function (card) { card.style.transform = ''; });
          swayRaf = null;
          return;
        }
        printCards.forEach(function (card, idx) {
          const dir = idx % 2 === 0 ? 1 : -1;
          const angle = Math.max(-4.2, Math.min(4.2, swayVel * dir));
          card.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
        });
        swayRaf = requestAnimationFrame(renderSwayFrame);
      };

      const updateGalleryScroll = function () {
        galleryTicking = false;
        const y = global.scrollY || 0;
        const delta = y - lastScrollY;
        lastScrollY = y;

        if (!isDesktopPinned()) {
          if (barFill) {
            const maxMob = Math.max(1, clothesline.scrollWidth - clothesline.clientWidth);
            barFill.style.transform = 'scaleX(' + Math.min(1, clothesline.scrollLeft / maxMob).toFixed(3) + ')';
          }
          return;
        }

        const p = Math.max(0, Math.min(1, (y - worldTop) / totalTravel));
        const tx = Math.max(0, Math.min(maxTranslate, Math.round(p * maxTranslate)));

        track.style.transform = 'translate3d(' + (-tx) + 'px,0,0)';
        if (barFill) barFill.style.transform = 'scaleX(' + p.toFixed(3) + ')';

        if (y >= worldTop - winH && y <= worldTop + totalTravel + winH && Math.abs(delta) > 0.5) {
          swayVel = Math.max(-3.6, Math.min(3.6, swayVel + delta * 0.065));
          if (!swayRaf) swayRaf = requestAnimationFrame(renderSwayFrame);
        }
      };

      // Pointer drag-to-swipe on desktop & mobile
      let dragging = false;
      let dragStartX = 0;
      let dragStartScroll = 0;
      let movedDuringDrag = false;

      track.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button')) return;
        dragging = true;
        movedDuringDrag = false;
        dragStartX = e.clientX;
        dragStartScroll = isDesktopPinned() ? global.scrollY : clothesline.scrollLeft;
        track.classList.add('is-dragging');
      });

      global.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) > 6) movedDuringDrag = true;
        if (isDesktopPinned()) {
          global.scrollTo({ top: Math.max(0, dragStartScroll - dx * 1.4), behavior: 'auto' });
        } else {
          clothesline.scrollLeft = dragStartScroll - dx;
        }
      });

      const stopDrag = function () {
        if (!dragging) return;
        dragging = false;
        track.classList.remove('is-dragging');
        if (movedDuringDrag) {
          setTimeout(function () { movedDuringDrag = false; }, 80);
        }
      };
      global.addEventListener('pointerup', stopDrag);
      global.addEventListener('pointercancel', stopDrag);

      track.addEventListener('click', function (e) {
        if (movedDuringDrag) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);

      clothesline.addEventListener('scroll', function () {
        if (!isDesktopPinned() && barFill) {
          const maxMob = Math.max(1, clothesline.scrollWidth - clothesline.clientWidth);
          barFill.style.transform = 'scaleX(' + Math.min(1, clothesline.scrollLeft / maxMob).toFixed(3) + ')';
        }
      }, { passive: true });

      global.addEventListener('scroll', function () {
        if (galleryTicking) return;
        galleryTicking = true;
        requestAnimationFrame(updateGalleryScroll);
      }, { passive: true });
      recalcHomeGeometry = function () {
        measureRunway();
        updateGalleryScroll();
      };
      let resizeTimer = null;
      const debouncedRecalc = function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(recalcHomeGeometry, 120);
      };
      global.addEventListener('resize', debouncedRecalc);
      if (typeof ResizeObserver !== 'undefined' && document.body) {
        let roTimer = null;
        new ResizeObserver(function () {
          clearTimeout(roTimer);
          roTimer = setTimeout(recalcHomeGeometry, 100);
        }).observe(document.body);
      }
      global.addEventListener('load', recalcHomeGeometry);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(recalcHomeGeometry);
      }

      recalcHomeGeometry();
    }
  }

  // =========================================================================
  // 2. SHOP PAGE CONTROLLER
  // =========================================================================
  function initShopPage() {
    const toolbar = document.getElementById('shop-toolbar');
    const dock = document.getElementById('shop-dock');
    const sentinel = document.getElementById('shop-dock-sentinel');
    const navEl = document.querySelector('.nav');
    const catalog = document.getElementById('shop-catalog');
    const stickyBar = document.getElementById('sticky-bag-bar');
    if (!toolbar || !catalog) return;

    const esc = getEsc();

    const params = new URLSearchParams(global.location.search);
    const hashCat = (global.location.hash || '').replace('#', '').toLowerCase();
    const paramCat = (params.get('category') || '').toLowerCase();
    const initialCat = VELORA.CATEGORIES[hashCat] ? hashCat : (VELORA.CATEGORIES[paramCat] ? paramCat : 'all');

    const shopState = {
      category: initialCat,
      search: params.get('q') || '',
      sort: 'featured'
    };

    const catOrder = ['all', 'men', 'women', 'winter', 'accessories'];
    const catCounts = { all: VELORA.PRODUCTS.length };
    ['men', 'women', 'winter', 'accessories'].forEach(function (c) {
      catCounts[c] = VELORA.PRODUCTS.filter(function (p) { return p.category === c; }).length;
    });

    const catTabsMarkup = function () {
      return catOrder.map(function (c) {
        const meta = VELORA.CATEGORIES[c];
        return (
          '<button type="button" role="tab" class="cat-tab' + (shopState.category === c ? ' is-active' : '') +
          '" data-cat="' + esc(c) + '" aria-selected="' + (shopState.category === c ? 'true' : 'false') + '">' +
          esc(meta.label) + ' <span>' + catCounts[c] + '</span></button>'
        );
      }).join('');
    };

    const sortOptionsMarkup =
      '<option value="featured">Sort: Featured</option>' +
      '<option value="price-asc">Price: Low to High</option>' +
      '<option value="price-desc">Price: High to Low</option>' +
      '<option value="name-asc">Name: A to Z</option>';

    toolbar.innerHTML =
      '<div class="shop-toolbar-inner">' +
      '  <div class="cat-tabs" role="tablist" aria-label="Product categories">' +
      catTabsMarkup() +
      '  </div>' +
      '  <div class="shop-controls">' +
      '    <div class="shop-search-wrap">' +
      '      <input type="search" id="shop-search-input" value="' + esc(shopState.search) + '" placeholder="Filter by piece, fabric or category..." aria-label="Filter products">' +
      '    </div>' +
      '    <select id="shop-sort-select" aria-label="Sort products">' +
      sortOptionsMarkup +
      '    </select>' +
      '  </div>' +
      '  <div class="shop-status-row">' +
      '    <span id="shop-count-label"></span>' +
      '    <button type="button" class="text-link" id="shop-clear-filters" hidden>Clear All Filters</button>' +
      '  </div>' +
      '</div>';

    if (VELORA.ui.enhanceSelects) VELORA.ui.enhanceSelects(toolbar);

    if (dock) {
      dock.innerHTML =
        '<div class="shop-dock-inner">' +
        '  <div class="cat-tabs" role="tablist" aria-label="Product categories">' +
        catTabsMarkup() +
        '  </div>' +
        '  <div class="shop-dock-controls">' +
        '    <select id="shop-dock-sort-select" aria-label="Sort products">' +
        sortOptionsMarkup +
        '    </select>' +
        '  </div>' +
        '</div>';
      if (VELORA.ui.enhanceSelects) VELORA.ui.enhanceSelects(dock);
    }

    // Zero-reflow IntersectionObserver handoff between inline toolbar and fixed floating oval dock
    if (dock && sentinel && typeof IntersectionObserver !== 'undefined') {
      let dockObserver = null;
      let isDocked = false;
      let currentMobile = global.innerWidth <= 740;

      const closeSelectsIn = function (root) {
        if (!root) return;
        root.querySelectorAll('.v-select.is-open').forEach(function (ws) {
          ws.classList.remove('is-open');
          const trig = ws.querySelector('.v-select-trigger');
          const menu = ws.querySelector('.v-select-menu');
          if (trig) trig.setAttribute('aria-expanded', 'false');
          if (menu) menu.hidden = true;
        });
      };

      const setDocked = function (next) {
        if (next === isDocked) return;
        isDocked = next;
        if (navEl) navEl.classList.toggle('is-docked', isDocked);
        toolbar.classList.toggle('is-handed-off', isDocked);
        dock.classList.toggle('is-open', isDocked);
        dock.setAttribute('aria-hidden', isDocked ? 'false' : 'true');
        if ('inert' in dock) dock.inert = !isDocked;
        closeSelectsIn(isDocked ? toolbar : dock);
      };

      const bindDockObserver = function () {
        if (dockObserver) dockObserver.disconnect();
        const dockY = currentMobile ? 62 : 74;
        dockObserver = new IntersectionObserver(function (entries) {
          const entry = entries[0];
          if (!entry) return;
          setDocked(!entry.isIntersecting && entry.boundingClientRect.top < dockY);
        }, { rootMargin: '-' + dockY + 'px 0px 0px 0px', threshold: 0 });
        dockObserver.observe(sentinel);
      };

      bindDockObserver();
      global.addEventListener('resize', function () {
        const nextMobile = global.innerWidth <= 740;
        if (nextMobile !== currentMobile) {
          currentMobile = nextMobile;
          bindDockObserver();
        }
      });
    }

    function getFilteredProducts() {
      const q = shopState.search.trim().toLowerCase();
      let list = VELORA.PRODUCTS.filter(function (p) {
        if (shopState.category !== 'all' && p.category !== shopState.category) return false;
        if (q) {
          const hay = (p.name + ' ' + p.categoryLabel + ' ' + p.description + ' ' + p.fabric + ' ' + p.colors.join(' ')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (shopState.sort === 'price-asc') {
        list = list.slice().sort(function (a, b) { return a.price - b.price; });
      } else if (shopState.sort === 'price-desc') {
        list = list.slice().sort(function (a, b) { return b.price - a.price; });
      } else if (shopState.sort === 'name-asc') {
        list = list.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
      }
      return list;
    }

    function renderCatalog() {
      const filtered = getFilteredProducts();
      const countLabel = document.getElementById('shop-count-label');
      const clearBtn = document.getElementById('shop-clear-filters');
      const hasFilters = shopState.category !== 'all' || shopState.search.trim() !== '' || shopState.sort !== 'featured';

      if (countLabel) {
        countLabel.textContent = 'Showing ' + filtered.length + ' of ' + VELORA.PRODUCTS.length + ' pieces';
      }
      if (clearBtn) {
        clearBtn.hidden = !hasFilters;
      }

      if (filtered.length === 0) {
        catalog.innerHTML =
          '<section class="wrap"><div class="empty-catalog">' +
          '  <h3>No matching pieces found</h3>' +
          '  <p>Try clearing a search filter to explore the full collection.</p>' +
          '  <button type="button" class="btn" id="empty-reset-btn">Reset Filters</button>' +
          '</div></section>';
        return;
      }

      const isDefaultGroupedView =
        shopState.category === 'all' &&
        shopState.sort === 'featured' &&
        shopState.search.trim() === '';

      if (isDefaultGroupedView) {
        const groups = ['men', 'women', 'winter', 'accessories'];
        let cardOffset = 0;
        catalog.innerHTML = groups.map(function (cat, idx) {
          const meta = VELORA.CATEGORIES[cat];
          const items = filtered.filter(function (p) { return p.category === cat; });
          const altClass = idx % 2 === 1 ? ' alt' : '';
          const cardsHtml = items.map(function (p) {
            return VELORA.ui.renderProductCard(p, cardOffset++);
          }).join('');
          return (
            '<section class="wrap' + altClass + '" id="' + esc(cat) + '">' +
            '  <h2>' + esc(meta.label) + '</h2>' +
            '  <p class="sub">' + esc(meta.subtitle) + ' &bull; ' + items.length + ' styles</p>' +
            '  <div class="grid">' + cardsHtml + '</div>' +
            '</section>'
          );
        }).join('');
      } else {
        const meta = VELORA.CATEGORIES[shopState.category] || VELORA.CATEGORIES.all;
        catalog.innerHTML =
          '<section class="wrap">' +
          '  <h2>' + esc(meta.label) + '</h2>' +
          '  <p class="sub">' + esc(meta.subtitle) + '</p>' +
          '  <div class="grid">' + filtered.map(function (p, idx) { return VELORA.ui.renderProductCard(p, idx); }).join('') + '</div>' +
          '</section>';
      }

      VELORA.ui.observeReveals(catalog);
    }

    function syncToolbarUI() {
      [toolbar, dock].forEach(function (root) {
        if (!root) return;
        root.querySelectorAll('.cat-tab').forEach(function (tab) {
          const active = tab.getAttribute('data-cat') === shopState.category;
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-selected', active ? 'true' : 'false');
        });
      });
      const searchEl = document.getElementById('shop-search-input');
      if (searchEl && searchEl.value !== shopState.search) searchEl.value = shopState.search;
      ['shop-sort-select', 'shop-dock-sort-select'].forEach(function (sid) {
        const sortEl = document.getElementById(sid);
        if (sortEl) {
          sortEl.value = shopState.sort;
          if (VELORA.ui.refreshSelect) VELORA.ui.refreshSelect(sortEl);
        }
      });
    }

    function resetFilters() {
      shopState.category = 'all';
      shopState.search = '';
      shopState.sort = 'featured';
      if (global.location.hash) {
        history.replaceState(null, '', global.location.pathname + global.location.search);
      }
      syncToolbarUI();
      renderCatalog();
    }

    // Toolbar & floating dock interactions
    const handleBarClick = function (e) {
      const tab = e.target.closest('[data-cat]');
      if (tab) {
        shopState.category = tab.getAttribute('data-cat');
        syncToolbarUI();
        renderCatalog();
        if (dock && dock.classList.contains('is-open')) {
          const targetY = Math.max(0, toolbar.offsetTop - (global.innerWidth <= 740 ? 62 : 74));
          global.scrollTo({ top: targetY, behavior: 'smooth' });
        }
        return;
      }

      if (e.target.closest('#shop-clear-filters')) {
        resetFilters();
      }
    };
    toolbar.addEventListener('click', handleBarClick);
    if (dock) dock.addEventListener('click', handleBarClick);

    catalog.addEventListener('click', function (e) {
      if (e.target.closest('#empty-reset-btn')) resetFilters();
    });

    let searchDebounce = null;
    const searchInput = document.getElementById('shop-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(function () {
          shopState.search = searchInput.value;
          renderCatalog();
        }, 140);
      });
    }

    ['shop-sort-select', 'shop-dock-sort-select'].forEach(function (sid) {
      const sortEl = document.getElementById(sid);
      if (sortEl) {
        sortEl.addEventListener('change', function () {
          shopState.sort = sortEl.value;
          syncToolbarUI();
          renderCatalog();
        });
      }
    });

    global.addEventListener('hashchange', function () {
      const next = (global.location.hash || '').replace('#', '').toLowerCase();
      if (VELORA.CATEGORIES[next]) {
        shopState.category = next;
        syncToolbarUI();
        renderCatalog();
      }
    });

    // Floating sticky bag bar
    function updateStickyBagBar() {
      if (!stickyBar) return;
      const totals = VELORA.store.getTotals();
      if (totals.count === 0) {
        stickyBar.classList.remove('is-visible');
        return;
      }
      stickyBar.classList.add('is-visible');
      stickyBar.innerHTML =
        '<div class="sticky-bag-inner">' +
        '  <div class="sticky-bag-meta">' +
        '    <span class="sticky-bag-count">' + totals.count + ' piece' + (totals.count === 1 ? '' : 's') + ' in bag</span>' +
        '    <strong>' + VELORA.formatPKR(totals.total) + '</strong>' +
        '  </div>' +
        '  <div class="sticky-bag-actions">' +
        '    <button type="button" class="btn light btn-sm" data-open-bag>View Bag</button>' +
        '    <a class="btn gold btn-sm" href="order.html">Checkout</a>' +
        '  </div>' +
        '</div>';
    }

    VELORA.store.subscribe(updateStickyBagBar);
    updateStickyBagBar();
    syncToolbarUI();
    renderCatalog();
  }

  // =========================================================================
  // 3. ORDER / CHECKOUT PAGE CONTROLLER
  // =========================================================================
  function initOrderPage() {
    const form = document.getElementById('checkout-form');
    const summaryEl = document.getElementById('order-summary');
    const quickSelect = document.getElementById('quick-add-product');
    const quickSizes = document.getElementById('quick-add-sizes');
    const quickColors = document.getElementById('quick-add-colors');
    const quickQty = document.getElementById('quick-add-qty');
    const quickBtn = document.getElementById('quick-add-btn');
    const recentWrap = document.getElementById('recent-orders');
    const paymentNote = document.getElementById('payment-note');
    if (!form || !summaryEl) return;

    const esc = getEsc();
    let quickState = { productId: VELORA.PRODUCTS[0].id, size: 'M', color: VELORA.PRODUCTS[0].colors[0] };

    // Populate grouped product selector (including all 35 products)
    if (quickSelect) {
      const groups = ['men', 'women', 'winter', 'accessories'];
      quickSelect.innerHTML = groups.map(function (cat) {
        const meta = VELORA.CATEGORIES[cat];
        const opts = VELORA.PRODUCTS
          .filter(function (p) { return p.category === cat; })
          .map(function (p) {
            return '<option value="' + esc(p.id) + '">' + esc(p.name) + ' — ' + VELORA.formatPKR(p.price) + '</option>';
          }).join('');
        return '<optgroup label="' + esc(meta.label) + '">' + opts + '</optgroup>';
      }).join('');

      function syncQuickAddOptions() {
        const prod = VELORA.getProductById(quickSelect.value) || VELORA.PRODUCTS[0];
        quickState.productId = prod.id;
        quickState.size = prod.sizes.indexOf('M') !== -1 ? 'M' : prod.sizes[0];
        quickState.color = prod.colors[0];

        const qaPreview = document.getElementById('quick-add-preview');
        if (qaPreview) {
          qaPreview.innerHTML =
            '<img src="' + esc(prod.image) + '" alt="' + esc(prod.name) + '" decoding="async">' +
            '<div><span class="cat">' + esc(prod.categoryLabel) + '</span><strong>' + esc(prod.name) + '</strong><small>' + VELORA.formatPKR(prod.price) + '</small></div>';
        }

        if (quickSizes) {
          quickSizes.innerHTML = prod.sizes.map(function (s) {
            return '<button type="button" class="size-pill' + (s === quickState.size ? ' is-selected' : '') + '" data-qa-size="' + esc(s) + '">' + esc(s) + '</button>';
          }).join('');
        }

        if (quickColors) {
          quickColors.innerHTML = prod.colors.map(function (c) {
            const hex = VELORA.COLOR_HEX[c] || '#333';
            return (
              '<button type="button" class="color-chip' + (c === quickState.color ? ' is-active' : '') + '" data-qa-color="' + esc(c) + '">' +
              '  <i style="background:' + esc(hex) + '"></i>' + esc(c) +
              '</button>'
            );
          }).join('');
        }
      }

      quickSelect.addEventListener('change', syncQuickAddOptions);
      syncQuickAddOptions();
      if (VELORA.ui.enhanceSelects) VELORA.ui.enhanceSelects(form);

      if (quickSizes) {
        quickSizes.addEventListener('click', function (e) {
          const btn = e.target.closest('[data-qa-size]');
          if (!btn) return;
          quickState.size = btn.getAttribute('data-qa-size');
          quickSizes.querySelectorAll('[data-qa-size]').forEach(function (b) {
            b.classList.toggle('is-selected', b === btn);
          });
        });
      }

      if (quickColors) {
        quickColors.addEventListener('click', function (e) {
          const btn = e.target.closest('[data-qa-color]');
          if (!btn) return;
          quickState.color = btn.getAttribute('data-qa-color');
          quickColors.querySelectorAll('[data-qa-color]').forEach(function (b) {
            b.classList.toggle('is-active', b === btn);
          });
        });
      }

      if (quickBtn) {
        quickBtn.addEventListener('click', function () {
          const qty = Math.max(1, Math.min(10, parseInt(quickQty ? quickQty.value : '1', 10) || 1));
          const added = VELORA.store.addToBag(quickState.productId, quickState.size, quickState.color, qty);
          if (added) {
            VELORA.ui.toast('Added ' + added.qty + ' × ' + added.product.name + ' to your order.', 'success');
          }
        });
      }
    }

    function syncCheckoutSteps(confirmed) {
      const stepsWrap = document.getElementById('checkout-steps');
      if (!stepsWrap) return;
      const count = VELORA.store.getBagCount();
      const s1 = stepsWrap.querySelector('[data-step="1"]');
      const s2 = stepsWrap.querySelector('[data-step="2"]');
      const s3 = stepsWrap.querySelector('[data-step="3"]');
      if (s1) {
        s1.classList.toggle('is-done', count > 0 || confirmed);
        s1.classList.toggle('is-active', count === 0 && !confirmed);
      }
      if (s2) {
        s2.classList.toggle('is-done', Boolean(confirmed));
        s2.classList.toggle('is-active', count > 0 && !confirmed);
      }
      if (s3) {
        s3.classList.toggle('is-active', Boolean(confirmed));
      }
    }

    function renderOrderSummary() {
      const totals = VELORA.store.getTotals();
      const quickPanel = document.getElementById('quick-add-details');
      if (quickPanel && totals.count === 0) {
        quickPanel.open = true;
      }
      syncCheckoutSteps(false);

      if (totals.count === 0) {
        summaryEl.innerHTML =
          '<div class="summary-head"><h3>Order Summary</h3><span>0 items</span></div>' +
          '<div class="summary-meter">' +
          '  <p class="meter-label">Complimentary express shipping on orders above <strong>' + VELORA.formatPKR(VELORA.SHIPPING.freeThreshold) + '</strong></p>' +
          '  <div class="meter-track"><span class="meter-fill" style="width:0%"></span></div>' +
          '</div>' +
          '<div class="summary-empty">' +
          '  <p>Your bag is currently empty. Add pieces from the <a href="shop.html"><u>Shop</u></a> or expand <strong>Add a Piece to Your Order</strong> on the left.</p>' +
          '</div>';
        return;
      }

      const meterHtml = totals.qualifiesFreeShipping
        ? '<div class="summary-meter"><p class="meter-label is-unlocked">&#10003; Complimentary Express Delivery unlocked</p><div class="meter-track"><span class="meter-fill" style="width:100%"></span></div></div>'
        : '<div class="summary-meter"><p class="meter-label">Add <strong>' + VELORA.formatPKR(totals.remainingForFree) + '</strong> more for complimentary delivery</p><div class="meter-track"><span class="meter-fill" style="width:' + totals.freeProgress + '%"></span></div></div>';

      const itemsHtml = totals.items.map(function (item) {
        return (
          '<div class="summary-item">' +
          '  <img src="' + esc(item.product.image) + '" alt="' + esc(item.product.name) + '" decoding="async">' +
          '  <div class="summary-item-info">' +
          '    <strong>' + esc(item.product.name) + '</strong>' +
          '    <small>' + esc(item.size) + ' &bull; ' + esc(item.color) + '</small>' +
          '    <div class="qty-stepper qty-xs">' +
          '      <button type="button" data-bag-qty="-1" data-key="' + esc(item.key) + '" aria-label="Decrease">&minus;</button>' +
          '      <span>' + item.qty + '</span>' +
          '      <button type="button" data-bag-qty="1" data-key="' + esc(item.key) + '" aria-label="Increase">+</button>' +
          '    </div>' +
          '  </div>' +
          '  <div class="summary-item-right">' +
          '    <span>' + VELORA.formatPKR(item.lineTotal) + '</span>' +
          '    <button type="button" class="text-remove" data-bag-remove="' + esc(item.key) + '">Remove</button>' +
          '  </div>' +
          '</div>'
        );
      }).join('');

      const promoHtml = totals.promo
        ? '<div class="promo-applied">' +
          '  <span>Code <strong>' + esc(totals.promo.code) + '</strong> (' + esc(totals.promo.label) + ')</span>' +
          '  <button type="button" data-promo-clear>Remove</button>' +
          '</div>'
        : '<div class="promo-form" id="checkout-promo-row">' +
          '  <input type="text" id="checkout-promo-input" placeholder="Promo code (e.g. VELORA10)">' +
          '  <button type="button" class="btn btn-sm" id="checkout-promo-apply">Apply</button>' +
          '</div>' +
          '<p class="promo-hint-line">First order? Tap <button type="button" class="promo-chip-inline" data-copy-promo="VELORA10">VELORA10</button> for 10% off.</p>';

      summaryEl.innerHTML =
        '<div class="summary-head"><h3>Order Summary</h3><span>' + totals.count + ' item' + (totals.count === 1 ? '' : 's') + '</span></div>' +
        meterHtml +
        '<div class="summary-items">' + itemsHtml + '</div>' +
        promoHtml +
        '<div class="totals-list">' +
        '  <div><span>Subtotal</span><span>' + VELORA.formatPKR(totals.subtotal) + '</span></div>' +
        (totals.discount > 0
          ? '<div class="discount-row"><span>Discount (' + esc(totals.promo.code) + ')</span><span>&minus;' + VELORA.formatPKR(totals.discount) + '</span></div>'
          : '') +
        '  <div><span>Shipping</span><span>' + (totals.shipping === 0 ? 'Complimentary' : VELORA.formatPKR(totals.shipping)) + '</span></div>' +
        '  <div class="grand-total"><span>Total Payable</span><span>' + VELORA.formatPKR(totals.total) + '</span></div>' +
        '</div>';
    }

    summaryEl.addEventListener('click', function (e) {
      if (e.target.closest('#checkout-promo-apply')) {
        const input = document.getElementById('checkout-promo-input');
        const res = VELORA.store.applyPromo(input ? input.value : '');
        VELORA.ui.toast(res.message, res.ok ? 'success' : 'error');
      }
    });

    // Payment method contextual notes
    const PAYMENT_NOTES = {
      'Cash on Delivery': 'Pay in cash upon doorstep delivery. Nationwide 3–5 working days.',
      'Raast / Bank Transfer': 'Instant Raast IBAN transfer details will be included on your confirmation receipt.',
      'JazzCash / EasyPaisa': 'Mobile wallet verification link will be shared via SMS/WhatsApp within 30 minutes.'
    };
    form.querySelectorAll('input[name="payment"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (paymentNote) paymentNote.textContent = PAYMENT_NOTES[radio.value] || '';
      });
    });

    // Phone normalization
    const phoneInput = form.querySelector('input[name="phone"]');
    if (phoneInput) {
      phoneInput.addEventListener('blur', function () {
        phoneInput.value = phoneInput.value.replace(/[\s-]+/g, '');
      });
    }

    function setFieldError(name, msg) {
      const field = form.querySelector('[name="' + name + '"]');
      if (!field) return;
      const label = field.closest('label');
      if (!label) return;
      let err = label.querySelector('.field-error');
      if (!err) {
        err = document.createElement('span');
        err.className = 'field-error';
        label.appendChild(err);
      }
      err.textContent = msg || '';
      field.classList.toggle('has-error', Boolean(msg));
    }

    function validateCheckoutForm() {
      let valid = true;
      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const phone = form.phone.value.replace(/[\s-]+/g, '');
      form.phone.value = phone;
      const city = form.city.value;
      const address = form.address.value.trim();

      if (name.length < 3) { setFieldError('name', 'Please enter at least 3 characters.'); valid = false; }
      else setFieldError('name', '');

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setFieldError('email', 'Enter a valid email address.'); valid = false; }
      else setFieldError('email', '');

      if (!/^03\d{9}$/.test(phone)) { setFieldError('phone', 'Use 11 digits starting with 03 (e.g. 03001234567).'); valid = false; }
      else setFieldError('phone', '');

      if (!city) { setFieldError('city', 'Please select your city.'); valid = false; }
      else setFieldError('city', '');

      if (address.length < 10) { setFieldError('address', 'Please enter your complete street & house address.'); valid = false; }
      else setFieldError('address', '');

      return valid;
    }

    function showOrderConfirmation(order) {
      let modal = document.getElementById('order-receipt-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'order-receipt-modal';
        modal.setAttribute('aria-hidden', 'true');
        document.body.appendChild(modal);
      }

      const rows = order.items.map(function (it) {
        return (
          '<tr>' +
          '  <td>' + esc(it.name) + ' <small>(' + esc(it.size) + ', ' + esc(it.color) + ')</small></td>' +
          '  <td>&times;' + it.qty + '</td>' +
          '  <td style="text-align:right">' + VELORA.formatPKR(it.lineTotal) + '</td>' +
          '</tr>'
        );
      }).join('');

      const mailBody = [
        'Order ID: ' + order.id,
        'Customer: ' + order.customer.name,
        'Phone: ' + order.customer.phone,
        'City: ' + order.customer.city,
        'Address: ' + order.customer.address,
        'Payment: ' + order.payment,
        '',
        'Items:',
        order.items.map(function (i) {
          return '- ' + i.name + ' (' + i.size + ', ' + i.color + ') x' + i.qty + ' = ' + VELORA.formatPKR(i.lineTotal);
        }).join('\n'),
        '',
        'Total: ' + VELORA.formatPKR(order.total),
        order.notes ? 'Notes: ' + order.notes : ''
      ].filter(Boolean).join('\n');

      const mailHref = 'mailto:veloraofficial@gmail.com?subject=' +
        encodeURIComponent('VELORA Order ' + order.id) +
        '&body=' + encodeURIComponent(mailBody);

      modal.innerHTML =
        '<div class="receipt-dialog" role="dialog" aria-modal="true" aria-label="Order Confirmation Receipt">' +
        '  <button type="button" class="icon-close qv-close" id="receipt-close-btn" aria-label="Close receipt">&times;</button>' +
        '  <div class="receipt-head">' +
        '    <div class="receipt-check">&#10003;</div>' +
        '    <span class="eyebrow" style="color:#9a8460">Order Confirmed</span>' +
        '    <h2>Thank you, ' + esc(order.customer.name.split(' ')[0]) + '</h2>' +
        '    <p>Order Reference: <strong>' + esc(order.id) + '</strong> &bull; Est. Delivery: 3&ndash;5 working days</p>' +
        '  </div>' +
        '  <div class="receipt-meta">' +
        '    <div><span>Deliver To</span><strong>' + esc(order.customer.address) + ', ' + esc(order.customer.city) + '</strong></div>' +
        '    <div><span>Contact</span><strong>' + esc(order.customer.phone) + ' &bull; ' + esc(order.customer.email) + '</strong></div>' +
        '    <div><span>Payment</span><strong>' + esc(order.payment) + '</strong></div>' +
        '  </div>' +
        '  <table class="receipt-table"><thead><tr><th>Piece</th><th>Qty</th><th style="text-align:right">Amount</th></tr></thead><tbody>' +
        rows +
        (order.discount > 0 ? '<tr><td colspan="2">Discount (' + esc(order.promoCode) + ')</td><td style="text-align:right">&minus;' + VELORA.formatPKR(order.discount) + '</td></tr>' : '') +
        '<tr><td colspan="2">Express Shipping</td><td style="text-align:right">' + (order.shipping === 0 ? 'Complimentary' : VELORA.formatPKR(order.shipping)) + '</td></tr>' +
        '<tr class="total"><td colspan="2">Total</td><td style="text-align:right">' + VELORA.formatPKR(order.total) + '</td></tr>' +
        '  </tbody></table>' +
        '  <div class="receipt-actions">' +
        '    <button type="button" class="btn" id="receipt-copy-btn">Copy Summary</button>' +
        '    <button type="button" class="btn outline-dark" id="receipt-print-btn">Print Receipt</button>' +
        '    <a class="btn gold" href="' + mailHref + '">Send via Email</a>' +
        '  </div>' +
        '</div>';

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.documentElement.classList.add('overlay-open');
      document.body.classList.add('overlay-open');

      const closeModal = function () {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('overlay-open');
        document.body.classList.remove('overlay-open');
      };

      document.getElementById('receipt-close-btn')?.addEventListener('click', closeModal);
      modal.onclick = function (e) {
        if (e.target === modal) closeModal();
      };
      document.getElementById('receipt-copy-btn')?.addEventListener('click', function () {
        VELORA.ui.copyText(mailBody, 'Order summary copied to clipboard.');
      });
      document.getElementById('receipt-print-btn')?.addEventListener('click', function () {
        global.print();
      });
    }

    function renderRecentOrders() {
      if (!recentWrap) return;
      const orders = VELORA.store.getOrders();
      if (orders.length === 0) {
        recentWrap.innerHTML = '';
        return;
      }

      recentWrap.innerHTML =
        '<div class="panel" style="margin-top:24px">' +
        '  <h3>Recent Orders</h3>' +
        orders.slice(0, 3).map(function (ord) {
          const dateStr = new Date(ord.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
          return (
            '<div class="recent-order-row">' +
            '  <div><strong>' + esc(ord.id) + '</strong><small>' + esc(dateStr) + ' &bull; ' + ord.items.length + ' piece(s)</small></div>' +
            '  <div class="recent-order-right"><span class="status-pill">Confirmed</span><strong>' + VELORA.formatPKR(ord.total) + '</strong></div>' +
            '</div>'
          );
        }).join('') +
        '</div>';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const totals = VELORA.store.getTotals();
      if (totals.count === 0) {
        VELORA.ui.toast('Your bag is empty. Add at least one item before placing an order.', 'error');
        const qp = document.getElementById('quick-add-details');
        if (qp) {
          qp.open = true;
          qp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      if (!validateCheckoutForm()) {
        VELORA.ui.toast('Please check the highlighted form fields.', 'error');
        return;
      }

      const paymentChecked = form.querySelector('input[name="payment"]:checked');
      const orderId = 'VLR-2026-' + String(Math.floor(1000 + Math.random() * 9000));
      const order = {
        id: orderId,
        createdAt: new Date().toISOString(),
        customer: {
          name: form.name.value.trim(),
          email: form.email.value.trim(),
          phone: form.phone.value.trim(),
          city: form.city.value,
          address: form.address.value.trim()
        },
        payment: paymentChecked ? paymentChecked.value : 'Cash on Delivery',
        notes: form.notes ? form.notes.value.trim() : '',
        promoCode: totals.promo ? totals.promo.code : '',
        subtotal: totals.subtotal,
        discount: totals.discount,
        shipping: totals.shipping,
        total: totals.total,
        items: totals.items.map(function (it) {
          return {
            productId: it.productId,
            name: it.product.name,
            size: it.size,
            color: it.color,
            qty: it.qty,
            lineTotal: it.lineTotal
          };
        })
      };

      VELORA.store.saveOrder(order);
      VELORA.store.clearBag();
      VELORA.store.clearPromo();
      form.reset();
      if (VELORA.ui.refreshSelect && form.city) VELORA.ui.refreshSelect(form.city);
      if (paymentNote) paymentNote.textContent = PAYMENT_NOTES['Cash on Delivery'];
      VELORA.ui.toast('Order ' + orderId + ' confirmed!', 'success');
      showOrderConfirmation(order);
      syncCheckoutSteps(true);
    });

    VELORA.store.subscribe(function () {
      renderOrderSummary();
      renderRecentOrders();
    });

    renderOrderSummary();
    renderRecentOrders();
  }

  // =========================================================================
  // 4. CONTACT PAGE CONTROLLER
  // =========================================================================
  function initContactPage() {
    const esc = getEsc();

    // Live Studio Hours indicator in Pakistan Standard Time (UTC+5)
    const statusPill = document.getElementById('studio-live-status');
    if (statusPill) {
      const now = new Date();
      const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      const pkt = new Date(utcMs + 5 * 3600000);
      const day = pkt.getDay(); // 0 = Sun, 1..6 = Mon..Sat
      const hour = pkt.getHours();
      const isOpen = day >= 1 && day <= 6 && hour >= 10 && hour < 20;
      statusPill.classList.toggle('is-open', isOpen);
      statusPill.innerHTML = isOpen
        ? '<span class="status-dot"></span>Studio Open Now &bull; Mon&ndash;Sat, 10am&ndash;8pm PKT'
        : '<span class="status-dot"></span>Offline &bull; Replies Next Business Day (10am&ndash;8pm)';
    }

    // Copy-to-clipboard info cards
    document.querySelectorAll('[data-copy-text]').forEach(function (card) {
      card.addEventListener('click', function () {
        const text = card.getAttribute('data-copy-text');
        VELORA.ui.copyText(text, 'Copied ' + text + ' to clipboard.');
      });
    });

    const msgInput = document.getElementById('contact-message');
    const charCount = document.getElementById('contact-char-count');
    if (msgInput && charCount) {
      const updateCount = function () {
        const len = msgInput.value.length;
        charCount.textContent = len + ' / 500';
      };
      msgInput.addEventListener('input', updateCount);
      updateCount();
    }

    const form = document.getElementById('contact-form');
    const confirmBox = document.getElementById('contact-confirmation');
    const formCard = document.getElementById('concierge-form-card');
    if (form && confirmBox) {
      if (VELORA.ui.enhanceSelects) VELORA.ui.enhanceSelects(form);

      const syncTopicUI = function (topicValue) {
        if (!topicValue) return;
        if (form.topic && form.topic.value !== topicValue) {
          form.topic.value = topicValue;
          if (VELORA.ui.refreshSelect) VELORA.ui.refreshSelect(form.topic);
        }
        document.querySelectorAll('.topic-chip[data-topic-chip]').forEach(function (chip) {
          chip.classList.toggle('is-active', chip.getAttribute('data-topic-chip') === topicValue);
        });
        document.querySelectorAll('.concierge-pillar[data-select-topic]').forEach(function (pillar) {
          pillar.classList.toggle('is-active', pillar.getAttribute('data-select-topic') === topicValue);
        });
      };

      if (form.topic) {
        form.topic.addEventListener('change', function () {
          syncTopicUI(form.topic.value);
        });
        syncTopicUI(form.topic.value);
      }

      document.querySelectorAll('.topic-chip[data-topic-chip]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          syncTopicUI(chip.getAttribute('data-topic-chip'));
        });
      });

      document.querySelectorAll('.concierge-pillar[data-select-topic]').forEach(function (pillar) {
        pillar.addEventListener('click', function () {
          const val = pillar.getAttribute('data-select-topic');
          confirmBox.hidden = true;
          form.hidden = false;
          syncTopicUI(val);
          if (formCard) {
            formCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          if (form.subject && !form.subject.value.trim()) {
            form.subject.focus({ preventScroll: true });
          }
        });
      });

      form.addEventListener('reset', function () {
        setTimeout(function () {
          if (form.topic && form.topic.options.length) {
            syncTopicUI(form.topic.options[0].value);
          }
          if (charCount) charCount.textContent = '0 / 500';
        }, 0);
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const name = form.name.value.trim();
        const email = form.email.value.trim();
        const topic = form.topic ? form.topic.value : 'General Inquiry';
        const subject = form.subject.value.trim();
        const message = form.message.value.trim();

        if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !subject || message.length < 10) {
          VELORA.ui.toast('Please fill in all fields (message must be at least 10 characters).', 'error');
          return;
        }

        const refId = 'INQ-' + String(Math.floor(1000 + Math.random() * 9000));
        const mailHref = 'mailto:veloraofficial@gmail.com?subject=' +
          encodeURIComponent('[' + refId + '] ' + topic + ': ' + subject) +
          '&body=' + encodeURIComponent('From: ' + name + ' (' + email + ')\n\n' + message);

        confirmBox.hidden = false;
        confirmBox.innerHTML =
          '<div class="contact-success">' +
          '  <strong>Inquiry Received &bull; Ref ' + esc(refId) + '</strong>' +
          '  <p>Thank you, ' + esc(name) + '. Our studio support team replies within 1 business day (Mon&ndash;Sat, 10am&ndash;8pm).</p>' +
          '  <div class="btns" style="margin-top:12px">' +
          '    <a class="btn btn-sm gold" href="' + mailHref + '">Open in Email App</a>' +
          '    <button type="button" class="btn btn-sm outline-dark" id="contact-new-msg">Send Another</button>' +
          '  </div>' +
          '</div>';

        form.hidden = true;
        VELORA.ui.toast('Message submitted (Ref: ' + refId + ').', 'success');

        document.getElementById('contact-new-msg')?.addEventListener('click', function () {
          form.reset();
          if (form.topic && form.topic.options.length) syncTopicUI(form.topic.options[0].value);
          if (charCount) charCount.textContent = '0 / 500';
          confirmBox.hidden = true;
          form.hidden = false;
        });
      });
    }
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  document.addEventListener('DOMContentLoaded', function () {
    const page = document.body ? document.body.dataset.page : '';
    if (page === 'home') initHomePage();
    else if (page === 'shop') initShopPage();
    else if (page === 'order') initOrderPage();
    else if (page === 'contact') initContactPage();
  });
})(window);
