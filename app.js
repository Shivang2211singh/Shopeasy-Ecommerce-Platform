/* ShopEasy Event Wiring & Initialization */
(function () {
  const store = window.ShopStore;
  const ui = window.ShopUI;

  const MODAL_IDS = [
    "product-modal-backdrop",
    "checkout-modal-backdrop",
    "orders-modal-backdrop",
    "auth-modal-backdrop",
    "admin-modal-backdrop"
  ];

  function openDrawer(drawerId, backdropId) {
    document.getElementById(backdropId).hidden = false;
    const drawer = document.getElementById(drawerId);
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  }

  function anyModalOpen() {
    return MODAL_IDS.some((id) => !document.getElementById(id).hidden);
  }

  function closeAllDrawers() {
    ["cart-drawer", "wishlist-drawer", "mobile-nav-drawer"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove("open");
        el.setAttribute("aria-hidden", "true");
      }
    });
    ["cart-backdrop", "wishlist-backdrop", "mobile-nav-backdrop"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    });
    if (!anyModalOpen()) document.body.classList.remove("no-scroll");
  }

  function closeAllModals() {
    MODAL_IDS.forEach((id) => {
      document.getElementById(id).hidden = true;
    });
    document.body.classList.remove("no-scroll");
  }

  function openModal(id) {
    closeAllDrawers();
    closeAllModals();
    document.getElementById(id).hidden = false;
    document.body.classList.add("no-scroll");
  }

  function scrollToCatalog() {
    const el = document.getElementById("catalog");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openAuth(defaultTab = "signin") {
    ui.renderAuthModal(defaultTab);
    openModal("auth-modal-backdrop");
  }

  function openOrders() {
    ui.renderOrdersModal();
    openModal("orders-modal-backdrop");
  }

  function openAdmin(defaultTab = "overview") {
    if (!store.isAdmin()) {
      openAuth("signin");
      ui.toast("Please sign in with an authorized ID", "error");
      return;
    }
    ui.renderAdminDashboard(defaultTab);
    openModal("admin-modal-backdrop");
  }

  function initCountdown() {
    let remaining = 8 * 3600 + 42 * 60 + 19;
    const hEl = document.getElementById("cd-hours");
    const mEl = document.getElementById("cd-mins");
    const sEl = document.getElementById("cd-secs");
    const tick = () => {
      const h = Math.floor(remaining / 3600);
      const m = Math.floor((remaining % 3600) / 60);
      const s = remaining % 60;
      hEl.textContent = String(h).padStart(2, "0");
      mEl.textContent = String(m).padStart(2, "0");
      sEl.textContent = String(s).padStart(2, "0");
      remaining = remaining > 0 ? remaining - 1 : 8 * 3600;
    };
    tick();
    setInterval(tick, 1000);
  }

  function bindEvents() {
    // Currency toggle
    document.getElementById("currency-toggle").addEventListener("click", () => {
      store.toggleCurrency();
      ui.toast(`Prices switched to ${store.getState().currency}`);
    });

    // Global click delegation
    document.addEventListener("click", (e) => {
      // Auth tab switching
      const authTabBtn = e.target.closest("[data-auth-tab]");
      if (authTabBtn) {
        ui.renderAuthModal(authTabBtn.dataset.authTab);
        return;
      }

      // Admin tabs
      const adminTabBtn = e.target.closest("[data-admin-tab]");
      if (adminTabBtn) {
        ui.renderAdminDashboard(adminTabBtn.dataset.adminTab);
        return;
      }

      // Admin save product inline edits
      const saveProdBtn = e.target.closest("[data-admin-save-prod]");
      if (saveProdBtn) {
        const id = saveProdBtn.dataset.adminSaveProd;
        const priceEl = document.querySelector(`[data-edit-price="${id}"]`);
        const stockEl = document.querySelector(`[data-edit-stock="${id}"]`);
        const price = Number(priceEl?.value);
        const stockCount = Number(stockEl?.value);
        if (!price || price < 1) {
          ui.toast("Enter a valid price", "error");
          return;
        }
        const res = store.updateProduct(id, { price, stockCount: Math.max(0, stockCount || 0), inStock: stockCount > 0 });
        ui.toast(res.ok ? "Product updated live!" : res.message, res.ok ? "success" : "error");
        return;
      }

      // Admin delete product
      const delProdBtn = e.target.closest("[data-admin-del-prod]");
      if (delProdBtn) {
        const id = delProdBtn.dataset.adminDelProd;
        const res = store.deleteProduct(id);
        ui.toast(res.ok ? "Product removed from catalog" : res.message, res.ok ? "success" : "error");
        return;
      }

      // Account modal buttons
      if (e.target.id === "account-logout-btn") {
        store.logout();
        closeAllModals();
        ui.toast("Signed out");
        return;
      }
      if (e.target.id === "account-open-admin-btn") {
        openAdmin("overview");
        return;
      }

      // Promo pill copy
      const copyBtn = e.target.closest("[data-copy-code]");
      if (copyBtn) {
        const code = copyBtn.dataset.copyCode;
        navigator.clipboard?.writeText(code).catch(() => {});
        ui.toast(`Promo code ${code} copied — apply it in your bag!`);
        return;
      }

      // Navigation category filter links
      const navFilter = e.target.closest("[data-nav-filter]");
      if (navFilter) {
        const val = navFilter.dataset.navFilter;
        closeAllDrawers();
        if (val === "all") store.resetFilters();
        else if (val === "new") store.setFilter({ category: "all", onlyNew: true, onSale: false });
        else store.setFilter({ category: val, onlyNew: false, onSale: false });
        return;
      }

      // Category cards
      const catCard = e.target.closest("[data-select-category]");
      if (catCard) {
        store.setFilter({ category: catCard.dataset.selectCategory, onlyNew: false, onSale: false });
        scrollToCatalog();
        return;
      }

      // Filter chips
      const chip = e.target.closest("[data-filter-cat]");
      if (chip) {
        store.setFilter({ category: chip.dataset.filterCat, onlyNew: false });
        return;
      }

      // Color swatch on product card
      const swatch = e.target.closest("[data-swatch-product]");
      if (swatch) {
        const card = swatch.closest("[data-product-card]");
        card.dataset.selectedColor = swatch.dataset.swatchColor;
        card.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
        swatch.classList.add("active");
        return;
      }

      // Add to cart button
      const addBtn = e.target.closest("[data-add-cart]");
      if (addBtn) {
        const id = addBtn.dataset.addCart;
        const card = addBtn.closest("[data-product-card]");
        const color = card ? card.dataset.selectedColor : null;
        const product = store.addToCart(id, { color });
        if (product) ui.toast(`Added ${product.name} to your bag`);
        return;
      }

      // Wishlist toggle
      const wishBtn = e.target.closest("[data-toggle-wish]");
      if (wishBtn) {
        const id = wishBtn.dataset.toggleWish;
        const added = store.toggleWishlist(id);
        const p = store.getProductById(id);
        ui.toast(added ? `Saved ${p?.name || "item"} to wishlist` : `Removed from wishlist`);
        return;
      }

      // Move wishlist item to cart
      const moveBtn = e.target.closest("[data-move-to-cart]");
      if (moveBtn) {
        const id = moveBtn.dataset.moveToCart;
        const p = store.addToCart(id);
        store.toggleWishlist(id);
        if (p) ui.toast(`Moved ${p.name} to your bag`);
        openDrawer("cart-drawer", "cart-backdrop");
        document.getElementById("wishlist-drawer").classList.remove("open");
        document.getElementById("wishlist-backdrop").hidden = true;
        return;
      }

      // Quick view modal
      const qv = e.target.closest("[data-quick-view]");
      if (qv) {
        ui.openProductModal(qv.dataset.quickView);
        return;
      }

      // Search dropdown pick
      const sp = e.target.closest("[data-search-pick]");
      if (sp) {
        document.getElementById("search-results").hidden = true;
        ui.openProductModal(sp.dataset.searchPick);
        return;
      }

      // Cart qty & remove
      const qtyBtn = e.target.closest("[data-cart-qty]");
      if (qtyBtn) {
        store.updateCartQty(Number(qtyBtn.dataset.cartQty), Number(qtyBtn.dataset.delta));
        return;
      }
      const remBtn = e.target.closest("[data-cart-remove]");
      if (remBtn) {
        store.removeCartItem(Number(remBtn.dataset.cartRemove));
        ui.toast("Item removed from bag");
        return;
      }

      // Empty drawer "Start shopping"
      if (e.target.closest("[data-close-drawer-shop]")) {
        closeAllDrawers();
        scrollToCatalog();
        return;
      }

      // Product modal internal selectors
      const pmColor = e.target.closest("[data-pm-pick-color]");
      if (pmColor) {
        const grid = pmColor.closest("[data-pm-id]");
        grid.dataset.pmColor = pmColor.dataset.pmPickColor;
        document.getElementById("pm-color-label").textContent = pmColor.dataset.pmPickColor;
        grid.querySelectorAll("[data-pm-pick-color]").forEach((b) => b.classList.remove("active"));
        pmColor.classList.add("active");
        return;
      }
      const pmSize = e.target.closest("[data-pm-pick-size]");
      if (pmSize) {
        const grid = pmSize.closest("[data-pm-id]");
        grid.dataset.pmSize = pmSize.dataset.pmPickSize;
        grid.querySelectorAll("[data-pm-pick-size]").forEach((b) => b.classList.remove("active"));
        pmSize.classList.add("active");
        return;
      }
      const pmQty = e.target.closest("[data-pm-qty]");
      if (pmQty) {
        const valEl = document.getElementById("pm-qty-val");
        const next = Math.max(1, Math.min(10, Number(valEl.textContent) + Number(pmQty.dataset.pmQty)));
        valEl.textContent = String(next);
        return;
      }
      if (e.target.id === "pm-add-cart-btn") {
        const grid = e.target.closest("[data-pm-id]");
        const qty = Number(document.getElementById("pm-qty-val").textContent) || 1;
        const p = store.addToCart(grid.dataset.pmId, {
          qty,
          color: grid.dataset.pmColor,
          size: grid.dataset.pmSize
        });
        closeAllModals();
        if (p) ui.toast(`Added ${qty}× ${p.name} to your bag`);
        openDrawer("cart-drawer", "cart-backdrop");
        return;
      }
      if (e.target.id === "pm-wish-btn") {
        const grid = e.target.closest("[data-pm-id]");
        const added = store.toggleWishlist(grid.dataset.pmId);
        e.target.textContent = added ? "Saved ♥" : "Save ♡";
        ui.toast(added ? "Saved to wishlist" : "Removed from wishlist");
        return;
      }

      // Checkout navigation buttons
      if (e.target.id === "checkout-back-btn") {
        ui.getCheckoutDraft().step = 1;
        ui.renderCheckoutStep();
        return;
      }
      if (e.target.id === "confirmed-track-btn") {
        openOrders();
        return;
      }
      if (e.target.id === "confirmed-continue-btn") {
        closeAllModals();
        scrollToCatalog();
        return;
      }
    });

    // Header auth & admin buttons
    document.getElementById("auth-btn").addEventListener("click", () => {
      if (store.getState().currentUser) openOrders();
      else openAuth("signin");
    });
    document.getElementById("admin-dashboard-btn").addEventListener("click", () => {
      window.location.href = "admin.html";
    });
    document.getElementById("admin-logout-btn").addEventListener("click", () => {
      store.logout();
      closeAllModals();
      ui.toast("Signed out from Admin Console");
    });

    // Mobile auth/admin buttons
    document.getElementById("mobile-open-auth").addEventListener("click", () => {
      if (store.getState().currentUser) openOrders();
      else openAuth("signin");
    });
    document.getElementById("mobile-open-admin").addEventListener("click", () => {
      window.location.href = "admin.html";
    });

    // Deals CTA
    document.getElementById("shop-deals-btn").addEventListener("click", () => {
      store.setFilter({ category: "all", onSale: true, onlyNew: false });
      scrollToCatalog();
    });

    // Filter controls
    document.getElementById("sort-select").addEventListener("change", (e) => {
      store.setFilter({ sort: e.target.value });
    });
    document.getElementById("price-range").addEventListener("input", (e) => {
      store.setFilter({ maxPrice: Number(e.target.value) });
    });
    document.getElementById("filter-sale").addEventListener("change", (e) => {
      store.setFilter({ onSale: e.target.checked });
    });
    document.getElementById("filter-top-rated").addEventListener("change", (e) => {
      store.setFilter({ topRated: e.target.checked });
    });
    const resetAll = () => {
      store.resetFilters();
      document.getElementById("search-input").value = "";
      const mobileSearch = document.getElementById("mobile-search-input");
      if (mobileSearch) mobileSearch.value = "";
      document.getElementById("sort-select").value = "featured";
      ui.renderSearchDropdown("");
    };
    document.getElementById("reset-filters-btn").addEventListener("click", resetAll);
    document.getElementById("empty-reset-btn").addEventListener("click", resetAll);

    // Search input (desktop + mobile)
    const searchInput = document.getElementById("search-input");
    const mobileSearchInput = document.getElementById("mobile-search-input");
    searchInput.addEventListener("input", (e) => {
      if (mobileSearchInput) mobileSearchInput.value = e.target.value;
      ui.renderSearchDropdown(e.target.value);
      store.setFilter({ search: e.target.value });
    });
    if (mobileSearchInput) {
      mobileSearchInput.addEventListener("input", (e) => {
        searchInput.value = e.target.value;
        store.setFilter({ search: e.target.value });
      });
      mobileSearchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          closeAllDrawers();
          scrollToCatalog();
        }
      });
    }
    document.getElementById("search-clear").addEventListener("click", () => {
      searchInput.value = "";
      if (mobileSearchInput) mobileSearchInput.value = "";
      ui.renderSearchDropdown("");
      store.setFilter({ search: "" });
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrap")) {
        document.getElementById("search-results").hidden = true;
      }
    });

    // Drawers open/close
    document.getElementById("open-cart-btn").addEventListener("click", () => openDrawer("cart-drawer", "cart-backdrop"));
    document.getElementById("close-cart-btn").addEventListener("click", closeAllDrawers);
    document.getElementById("cart-backdrop").addEventListener("click", closeAllDrawers);

    document.getElementById("open-wishlist-btn").addEventListener("click", () => openDrawer("wishlist-drawer", "wishlist-backdrop"));
    document.getElementById("footer-open-wishlist").addEventListener("click", () => openDrawer("wishlist-drawer", "wishlist-backdrop"));
    document.getElementById("mobile-open-wishlist").addEventListener("click", () => {
      closeAllDrawers();
      openDrawer("wishlist-drawer", "wishlist-backdrop");
    });
    document.getElementById("close-wishlist-btn").addEventListener("click", closeAllDrawers);
    document.getElementById("wishlist-backdrop").addEventListener("click", closeAllDrawers);

    document.getElementById("mobile-menu-btn").addEventListener("click", () => openDrawer("mobile-nav-drawer", "mobile-nav-backdrop"));
    document.getElementById("close-mobile-nav").addEventListener("click", closeAllDrawers);
    document.getElementById("mobile-nav-backdrop").addEventListener("click", closeAllDrawers);

    // Promo code form
    document.getElementById("promo-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("promo-input");
      const res = store.applyPromo(input.value);
      ui.toast(res.message, res.ok ? "success" : "error");
      if (res.ok) input.value = "";
    });
    document.getElementById("remove-promo-btn").addEventListener("click", () => {
      store.removePromo();
      ui.toast("Promo code removed");
    });

    // Checkout trigger
    document.getElementById("checkout-btn").addEventListener("click", () => {
      if (store.getState().cart.length === 0) return;
      ui.resetCheckoutDraft();
      ui.renderCheckoutStep();
      openModal("checkout-modal-backdrop");
    });

    // Orders modal triggers
    document.getElementById("open-track-order-top").addEventListener("click", openOrders);
    document.getElementById("footer-track-order").addEventListener("click", openOrders);
    document.getElementById("mobile-open-orders").addEventListener("click", openOrders);

    // Track order form
    document.getElementById("track-order-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.getElementById("track-order-input").value.trim();
      const found = store.findOrder(q);
      if (!found) {
        ui.renderOrdersModal(`<p style="color:var(--danger); font-size:0.88rem; margin-bottom:0.75rem;">No order found for "${q}". Try <strong>SE-2026-4812</strong> or place a demo order.</p>`);
      } else {
        ui.renderOrdersModal(ui.renderOrderCard(found));
      }
    });

    // Delegated form submissions
    document.addEventListener("submit", (e) => {
      if (e.target.id === "login-form") {
        e.preventDefault();
        const fd = new FormData(e.target);
        const res = store.login(fd.get("identifier"), fd.get("password"));
        if (!res.ok) {
          ui.renderAuthModal("signin", res.message);
          return;
        }
        closeAllModals();
        if (res.user.role === "admin") {
          ui.toast(`Welcome back, ${res.user.name}`);
          window.location.href = "admin.html";
        } else {
          ui.toast(`Welcome back, ${res.user.name} (${res.user.id})`);
        }
        return;
      }

      if (e.target.id === "register-form") {
        e.preventDefault();
        const fd = new FormData(e.target);
        const res = store.registerCustomer({
          name: fd.get("name"),
          email: fd.get("email"),
          phone: fd.get("phone"),
          city: fd.get("city"),
          password: fd.get("password")
        });
        if (!res.ok) {
          ui.renderAuthModal("register", res.message);
          return;
        }
        closeAllModals();
        ui.toast(`Account created! Your Customer ID is ${res.user.id}`);
        return;
      }

      if (e.target.id === "admin-add-product-form") {
        e.preventDefault();
        const fd = new FormData(e.target);
        const res = store.addProduct({
          name: fd.get("name"),
          category: fd.get("category"),
          price: fd.get("price"),
          compareAt: fd.get("compareAt"),
          stockCount: fd.get("stockCount"),
          image: fd.get("image"),
          summary: fd.get("summary")
        });
        ui.toast(res.ok ? `Added "${res.product.name}" to storefront!` : res.message, res.ok ? "success" : "error");
        return;
      }

      if (e.target.id === "pm-review-form") {
        e.preventDefault();
        const fd = new FormData(e.target);
        const productId = e.target.dataset.productId;
        store.addReview(productId, {
          author: fd.get("author"),
          rating: fd.get("rating"),
          text: fd.get("text")
        });
        ui.toast("Thanks! Your review has been posted.");
        ui.openProductModal(productId);
        return;
      }

      if (e.target.id === "checkout-step1-form") {
        e.preventDefault();
        const fd = new FormData(e.target);
        const draft = ui.getCheckoutDraft();
        draft.customer = {
          name: fd.get("name"),
          email: fd.get("email"),
          phone: fd.get("phone"),
          address: fd.get("address"),
          city: fd.get("city"),
          pincode: fd.get("pincode"),
          country: "India"
        };
        draft.shippingMethod = fd.get("shippingMethod") || "standard";
        draft.step = 2;
        ui.renderCheckoutStep();
        return;
      }

      if (e.target.id === "checkout-step2-form") {
        e.preventDefault();
        const fd = new FormData(e.target);
        const draft = ui.getCheckoutDraft();
        draft.paymentMethod = fd.get("paymentMethod") || "UPI";
        draft.placedOrder = store.placeOrder({
          customer: draft.customer,
          shippingMethod: draft.shippingMethod,
          paymentMethod: draft.paymentMethod
        });
        draft.step = 3;
        ui.renderCheckoutStep();
        ui.toast(`Order ${draft.placedOrder.id} confirmed!`);
        return;
      }
    });

    // Delegated change events (checkout shipping + admin order status)
    document.addEventListener("change", (e) => {
      if (e.target.name === "shippingMethod" && e.target.closest("#checkout-step1-form")) {
        ui.getCheckoutDraft().shippingMethod = e.target.value;
        ui.renderCheckoutStep();
        return;
      }
      if (e.target.dataset.adminOrderStatus) {
        const orderId = e.target.dataset.adminOrderStatus;
        const res = store.updateOrderStatus(orderId, Number(e.target.value));
        ui.toast(res.ok ? `Order ${orderId} updated to ${res.order.status}` : res.message, res.ok ? "success" : "error");
      }
    });

    // Close modals
    document.getElementById("close-product-modal").addEventListener("click", closeAllModals);
    document.getElementById("close-checkout-modal").addEventListener("click", closeAllModals);
    document.getElementById("close-orders-modal").addEventListener("click", closeAllModals);
    document.getElementById("close-auth-modal").addEventListener("click", closeAllModals);
    document.getElementById("close-admin-modal").addEventListener("click", closeAllModals);
    MODAL_IDS.forEach((id) => {
      document.getElementById(id).addEventListener("click", (e) => {
        if (e.target.id === id) closeAllModals();
      });
    });

    // Escape key closes modals & drawers
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllModals();
        closeAllDrawers();
      }
    });

    // Newsletter form
    document.getElementById("newsletter-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("newsletter-email").value.trim();
      const fb = document.getElementById("newsletter-feedback");
      fb.hidden = false;
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        fb.className = "newsletter-feedback error";
        fb.textContent = "Please enter a valid email address.";
        return;
      }
      fb.className = "newsletter-feedback";
      fb.innerHTML = `Welcome to ShopEasy! Use code <strong>WELCOME20</strong> at checkout for 20% off your first order.`;
      document.getElementById("newsletter-email").value = "";
      ui.toast("20% off code WELCOME20 unlocked!");
    });
  }

  // Subscribe to store updates
  store.subscribe(() => {
    ui.renderAll();
  });

  // Boot
  ui.renderAll();
  bindEvents();
  initCountdown();
})();
