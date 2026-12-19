/* ShopEasy UI Rendering Module */
window.ShopUI = (function () {
  const store = window.ShopStore;
  const data = window.SHOPEASY_DATA;

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function toast(message, type = "success") {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "all 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function discountPct(product) {
    if (!product.compareAt || product.compareAt <= product.price) return 0;
    return Math.round(((product.compareAt - product.price) / product.compareAt) * 100);
  }

  function renderAnnouncementAndHeader() {
    const state = store.getState();
    const info = store.getCurrencyInfo();
    const totals = store.getCartTotals();
    const user = state.currentUser;

    document.getElementById("currency-label").textContent = `${info.symbol} ${info.code}`;
    document.getElementById("announcement-threshold").textContent = store.formatRawConverted(info.freeShipThreshold);

    const heroFeatured = store.getProductById("p1") || store.getAllProducts()[0];
    if (heroFeatured) {
      document.getElementById("hero-featured-price").textContent = store.formatMoney(heroFeatured.price);
    }

    const cartBadge = document.getElementById("cart-badge");
    cartBadge.textContent = totals.itemCount;

    const wishBadge = document.getElementById("wishlist-badge");
    wishBadge.textContent = state.wishlist.length;
    wishBadge.hidden = state.wishlist.length === 0;

    // Auth & Admin Header State
    const authBtn = document.getElementById("auth-btn");
    const authLabel = document.getElementById("auth-btn-label");
    const adminBtn = document.getElementById("admin-dashboard-btn");
    const mobileAuthBtn = document.getElementById("mobile-open-auth");
    const mobileAdminBtn = document.getElementById("mobile-open-admin");

    if (user) {
      const firstName = user.name.split(" ")[0];
      authLabel.textContent = firstName;
      authBtn.classList.add("signed-in");
      authBtn.title = `${user.name} (${user.id})`;
      const isAdm = user.role === "admin";
      adminBtn.hidden = !isAdm;
      if (mobileAdminBtn) mobileAdminBtn.hidden = !isAdm;
      if (mobileAuthBtn) mobileAuthBtn.textContent = `Account: ${firstName} (${user.id})`;
    } else {
      authLabel.textContent = "Sign In";
      authBtn.classList.remove("signed-in");
      authBtn.title = "Sign in with your ID";
      adminBtn.hidden = true;
      if (mobileAdminBtn) mobileAdminBtn.hidden = true;
      if (mobileAuthBtn) mobileAuthBtn.textContent = "Sign In";
    }
  }

  function renderCategories() {
    const grid = document.getElementById("category-grid");
    const products = store.getAllProducts();
    grid.innerHTML = data.categories
      .map((cat) => {
        const count = products.filter((p) => p.category === cat.id).length;
        return `
          <button type="button" class="category-card" data-select-category="${esc(cat.id)}">
            <div class="category-card-img">
              <img src="${esc(cat.image)}" alt="${esc(cat.name)}" loading="lazy" />
            </div>
            <div class="category-card-body">
              <strong>${esc(cat.name)}</strong>
              <span>${esc(cat.desc)} · ${count} items</span>
            </div>
          </button>
        `;
      })
      .join("");
  }

  function renderDeals() {
    const wrap = document.getElementById("deals-cards");
    const deals = store
      .getAllProducts()
      .filter((p) => p.compareAt && p.compareAt > p.price)
      .sort((a, b) => discountPct(b) - discountPct(a))
      .slice(0, 3);

    wrap.innerHTML = deals
      .map((p) => {
        const pct = discountPct(p);
        return `
          <article class="deal-mini-card">
            <div class="deal-mini-img">
              <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" data-quick-view="${esc(p.id)}" />
              <span class="deal-pct">-${pct}%</span>
            </div>
            <div class="deal-mini-body">
              <h3>${esc(p.name)}</h3>
              <div class="deal-mini-prices">
                <strong>${store.formatMoney(p.price)}</strong>
                <s>${store.formatMoney(p.compareAt)}</s>
              </div>
              <button type="button" class="btn btn-dark btn-sm" data-add-cart="${esc(p.id)}">Add to Bag</button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function getFilteredProducts() {
    const { category, search, maxPrice, onSale, topRated, onlyNew, sort } = store.getState().filters;
    const q = search.trim().toLowerCase();

    const products = store.getAllProducts();
    const dynamicMax = Math.max(20000, ...products.map((p) => Number(p.price) || 0));
    const effectiveMax = maxPrice >= 20000 ? dynamicMax : maxPrice;

    let list = products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (onlyNew && !p.isNew) return false;
      if (onSale && !(p.compareAt && p.compareAt > p.price)) return false;
      const stats = store.getProductRatingStats(p);
      if (topRated && stats.rating < 4.7) return false;
      if (p.price > effectiveMax) return false;
      if (q) {
        const hay = `${p.name} ${p.category} ${p.summary} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (sort) {
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        list.sort((a, b) => store.getProductRatingStats(b).rating - store.getProductRatingStats(a).rating);
        break;
      case "newest":
        list.sort((a, b) => Number(b.isNew) - Number(a.isNew));
        break;
      default:
        break;
    }

    return list;
  }

  function renderFilterChips() {
    const { category, maxPrice, onSale, topRated, onlyNew, search } = store.getState().filters;
    const chipsWrap = document.getElementById("filter-chips");
    const allChips = [{ id: "all", name: "All" }, ...data.categories.map((c) => ({ id: c.id, name: c.name }))];

    chipsWrap.innerHTML = allChips
      .map(
        (c) => `
        <button type="button" class="filter-chip ${category === c.id && !onlyNew ? "active" : ""}" data-filter-cat="${esc(c.id)}">
          ${esc(c.name)}
        </button>
      `
      )
      .join("");

    const rangeEl = document.getElementById("price-range");
    const dynamicMax = Math.max(20000, ...store.getAllProducts().map((p) => Number(p.price) || 0));
    rangeEl.max = String(Math.ceil(dynamicMax / 500) * 500);
    const effectiveMax = maxPrice >= 20000 && maxPrice < Number(rangeEl.max) ? Number(rangeEl.max) : maxPrice;
    document.getElementById("price-filter-label").textContent = store.formatMoney(effectiveMax);
    rangeEl.value = String(effectiveMax);
    document.getElementById("filter-sale").checked = onSale;
    document.getElementById("filter-top-rated").checked = topRated;

    const hasFilters = category !== "all" || effectiveMax < Number(rangeEl.max) || onSale || topRated || onlyNew || Boolean(search.trim());
    document.getElementById("reset-filters-btn").hidden = !hasFilters;

    const headingMap = {
      all: onlyNew ? "New Arrivals" : onSale ? "Flash Deals" : "All Essentials",
      electronics: "Electronics",
      home: "Home & Living",
      accessories: "Carry & Travel",
      wellness: "Wellness"
    };
    document.getElementById("catalog-heading").textContent = headingMap[category] || "Catalog";
  }

  function renderCatalog() {
    renderFilterChips();
    const list = getFilteredProducts();
    const grid = document.getElementById("product-grid");
    const empty = document.getElementById("catalog-empty");
    const wishlist = store.getState().wishlist;

    document.getElementById("result-count").textContent = `${list.length} ${list.length === 1 ? "product" : "products"}`;

    if (list.length === 0) {
      grid.innerHTML = "";
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    grid.innerHTML = list
      .map((p) => {
        const wished = wishlist.includes(p.id);
        const pct = discountPct(p);
        const stats = store.getProductRatingStats(p);
        const tags = [];
        if (pct > 0) tags.push(`<span class="tag tag-deal">-${pct}%</span>`);
        if (p.isNew) tags.push(`<span class="tag tag-new">New</span>`);
        else if ((p.badges || []).includes("Bestseller")) tags.push(`<span class="tag tag-bestseller">Bestseller</span>`);

        const swatches = (p.colors || [{ name: "Default", hex: "#151513" }])
          .map(
            (c, i) => `
            <button type="button" class="swatch ${i === 0 ? "active" : ""}" style="background:${esc(c.hex)}"
              title="${esc(c.name)}" aria-label="${esc(c.name)}" data-swatch-product="${esc(p.id)}" data-swatch-color="${esc(c.name)}"></button>
          `
          )
          .join("");

        return `
          <article class="product-card" data-product-card="${esc(p.id)}" data-selected-color="${esc(p.colors?.[0]?.name || "Standard")}">
            <div class="product-media">
              <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" data-quick-view="${esc(p.id)}" />
              <div class="product-badges">${tags.join("")}</div>
              <button type="button" class="wish-btn ${wished ? "active" : ""}" data-toggle-wish="${esc(p.id)}"
                aria-label="${wished ? "Remove from wishlist" : "Save to wishlist"}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>
              </button>
              <button type="button" class="quick-view-overlay" data-quick-view="${esc(p.id)}">Quick View</button>
            </div>
            <div class="product-body">
              <div class="product-meta">
                <span class="product-cat">${esc(p.category)}</span>
                <span class="product-rating"><span class="star">★</span>${stats.rating} (${stats.count})</span>
              </div>
              <h3 class="product-title" data-quick-view="${esc(p.id)}">${esc(p.name)}</h3>
              <div class="swatches">${swatches}</div>
              <div class="product-footer">
                <div class="price-group">
                  <span class="price-now">${store.formatMoney(p.price)}</span>
                  ${p.compareAt ? `<span class="price-was">${store.formatMoney(p.compareAt)}</span>` : ""}
                </div>
                <button type="button" class="btn btn-primary btn-sm" data-add-cart="${esc(p.id)}">Add +</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderCartDrawer() {
    const state = store.getState();
    const totals = store.getCartTotals();
    const listEl = document.getElementById("cart-items-list");
    const footerEl = document.getElementById("cart-footer");
    const progressEl = document.getElementById("shipping-progress");

    document.getElementById("cart-drawer-count").textContent = `(${totals.itemCount})`;

    if (state.cart.length === 0) {
      progressEl.hidden = true;
      footerEl.hidden = true;
      listEl.innerHTML = `
        <div class="drawer-empty">
          <h4>Your bag is empty</h4>
          <p>Explore our curated essentials and add your favorites to get started.</p>
          <button type="button" class="btn btn-primary" data-close-drawer-shop="true">Start Shopping</button>
        </div>
      `;
      return;
    }

    progressEl.hidden = false;
    footerEl.hidden = false;

    document.getElementById("shipping-progress-fill").style.width = `${totals.progressPct}%`;
    document.getElementById("shipping-progress-text").innerHTML = totals.qualifiesFreeShip
      ? `You unlocked <strong>FREE shipping</strong>!`
      : `Add <strong>${store.formatMoney(totals.remainingForFreeInr)}</strong> more for <strong>FREE shipping</strong>`;

    listEl.innerHTML = state.cart
      .map((item, idx) => {
        const p = store.getProductById(item.productId);
        if (!p) return "";
        return `
          <div class="cart-item">
            <img class="cart-item-img" src="${esc(p.image)}" alt="${esc(p.name)}" />
            <div class="cart-item-info">
              <div class="cart-item-top">
                <strong class="cart-item-title">${esc(p.name)}</strong>
                <button type="button" class="cart-remove" data-cart-remove="${idx}" aria-label="Remove item">&times;</button>
              </div>
              <span class="cart-item-variant">${esc(item.color)} · ${esc(item.size)}</span>
              <div class="cart-item-bottom">
                <div class="qty-stepper">
                  <button type="button" data-cart-qty="${idx}" data-delta="-1" aria-label="Decrease quantity">−</button>
                  <span>${item.qty}</span>
                  <button type="button" data-cart-qty="${idx}" data-delta="1" aria-label="Increase quantity">+</button>
                </div>
                <strong>${store.formatMoney(p.price * item.qty)}</strong>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    const appliedEl = document.getElementById("applied-promo");
    if (state.appliedPromo && totals.promo) {
      appliedEl.hidden = false;
      document.getElementById("applied-promo-text").textContent = `${state.appliedPromo} — ${totals.promo.label}`;
    } else {
      appliedEl.hidden = true;
    }

    document.getElementById("cart-subtotal").textContent = store.formatMoney(totals.subtotalInr);
    const discRow = document.getElementById("cart-discount-row");
    discRow.hidden = totals.discountInr <= 0;
    document.getElementById("cart-discount").textContent = `-${store.formatMoney(totals.discountInr)}`;
    document.getElementById("cart-shipping").textContent = totals.shippingInr === 0 ? "Free" : store.formatMoney(totals.shippingInr);
    document.getElementById("cart-total").textContent = store.formatMoney(totals.totalInr);
  }

  function renderWishlistDrawer() {
    const wishlist = store.getState().wishlist;
    const listEl = document.getElementById("wishlist-items-list");
    document.getElementById("wishlist-drawer-count").textContent = `(${wishlist.length})`;

    if (wishlist.length === 0) {
      listEl.innerHTML = `
        <div class="drawer-empty">
          <h4>No saved items yet</h4>
          <p>Tap the heart icon on any product to keep track of items you love.</p>
          <button type="button" class="btn btn-primary" data-close-drawer-shop="true">Browse Products</button>
        </div>
      `;
      return;
    }

    listEl.innerHTML = wishlist
      .map((id) => {
        const p = store.getProductById(id);
        if (!p) return "";
        return `
          <div class="cart-item">
            <img class="cart-item-img" src="${esc(p.image)}" alt="${esc(p.name)}" />
            <div class="cart-item-info">
              <div class="cart-item-top">
                <strong class="cart-item-title">${esc(p.name)}</strong>
                <button type="button" class="cart-remove" data-toggle-wish="${esc(p.id)}" aria-label="Remove saved item">&times;</button>
              </div>
              <span class="cart-item-variant">${esc(p.category)} · ★ ${p.rating}</span>
              <div class="cart-item-bottom">
                <strong>${store.formatMoney(p.price)}</strong>
                <button type="button" class="btn btn-primary btn-sm" data-move-to-cart="${esc(p.id)}">Move to Bag</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderSearchDropdown(query) {
    const box = document.getElementById("search-results");
    const q = query.trim().toLowerCase();
    document.getElementById("search-clear").hidden = q.length === 0;

    if (!q) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }

    const matches = store
      .getAllProducts()
      .filter((p) => `${p.name} ${p.category} ${p.summary}`.toLowerCase().includes(q))
      .slice(0, 6);

    box.hidden = false;
    if (matches.length === 0) {
      box.innerHTML = `<div class="search-empty">No products match "<strong>${esc(query)}</strong>"</div>`;
      return;
    }

    box.innerHTML = matches
      .map(
        (p) => `
        <button type="button" class="search-result-item" data-search-pick="${esc(p.id)}">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" />
          <div class="search-result-info">
            <strong>${esc(p.name)}</strong>
            <span>${esc(p.category)} · ★ ${p.rating}</span>
          </div>
          <span class="search-result-price">${store.formatMoney(p.price)}</span>
        </button>
      `
      )
      .join("");
  }

  function openProductModal(productId) {
    const p = store.getProductById(productId);
    if (!p) return;

    const stats = store.getProductRatingStats(p);
    const reviews = store.getProductReviews(p.id);
    const wished = store.getState().wishlist.includes(p.id);
    const pct = discountPct(p);

    const content = document.getElementById("product-modal-content");
    content.innerHTML = `
      <div class="pm-grid" data-pm-id="${esc(p.id)}" data-pm-color="${esc(p.colors?.[0]?.name || "Standard")}" data-pm-size="${esc(p.sizes?.[0] || "Standard")}">
        <div class="pm-image-box">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" />
        </div>
        <div class="pm-details">
          <div class="pm-kicker">
            <span>${esc(p.category)}</span>
            <span>·</span>
            <span>SKU: ${esc(p.sku)}</span>
          </div>
          <h2 id="pm-title">${esc(p.name)}</h2>
          <div class="product-rating"><span class="star">★</span><strong>${stats.rating}</strong> (${stats.count} reviews)</div>
          <div class="pm-price-row">
            <strong>${store.formatMoney(p.price)}</strong>
            ${p.compareAt ? `<s>${store.formatMoney(p.compareAt)}</s><span class="pm-save">Save ${pct}%</span>` : ""}
          </div>
          <p class="pm-summary">${esc(p.summary)}</p>
          <div>
            <span class="pm-option-label">Color: <strong id="pm-color-label">${esc(p.colors?.[0]?.name || "Standard")}</strong></span>
            <div class="swatches">
              ${(p.colors || [{ name: "Default", hex: "#151513" }])
                .map(
                  (c, idx) => `<button type="button" class="swatch ${idx === 0 ? "active" : ""}" style="background:${esc(c.hex)}; width:24px; height:24px;" data-pm-pick-color="${esc(c.name)}" aria-label="${esc(c.name)}"></button>`
                )
                .join("")}
            </div>
          </div>
          <div>
            <span class="pm-option-label">Size / Variant</span>
            <div class="pm-size-grid">
              ${(p.sizes || ["Standard"])
                .map((s, idx) => `<button type="button" class="size-pill ${idx === 0 ? "active" : ""}" data-pm-pick-size="${esc(s)}">${esc(s)}</button>`)
                .join("")}
            </div>
          </div>
          <p class="stock-note">✓ In stock (${p.stockCount} available) — Ships today</p>
          <div class="pm-actions">
            <div class="qty-stepper">
              <button type="button" data-pm-qty="-1" aria-label="Decrease quantity">−</button>
              <span id="pm-qty-val">1</span>
              <button type="button" data-pm-qty="1" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="btn btn-primary btn-lg" id="pm-add-cart-btn">Add to Bag</button>
            <button type="button" class="btn btn-outline btn-lg" id="pm-wish-btn">${wished ? "Saved ♥" : "Save ♡"}</button>
          </div>
          <ul class="pm-features">
            ${(p.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}
          </ul>
        </div>
      </div>
      <div class="pm-reviews">
        <h3>Customer Reviews (${reviews.length} shown)</h3>
        <div class="reviews-list">
          ${
            reviews.length
              ? reviews
                  .map(
                    (r) => `
                  <div class="review-item">
                    <div class="review-top">
                      <strong>${esc(r.author)}</strong>
                      <span class="review-stars">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>
                    </div>
                    <p>${esc(r.text)}</p>
                    <span class="review-date">${esc(r.date)}</span>
                  </div>
                `
                  )
                  .join("")
              : `<p style="font-size:0.86rem; color:var(--ink-muted);">No reviews yet — be the first to review this item!</p>`
          }
        </div>
        <form class="review-form" id="pm-review-form" data-product-id="${esc(p.id)}">
          <input type="text" name="author" placeholder="Your name" value="${esc(store.getState().currentUser?.name || "")}" required />
          <select name="rating" aria-label="Rating">
            <option value="5">5 Stars — Loved it</option>
            <option value="4">4 Stars — Great</option>
            <option value="3">3 Stars — Good</option>
            <option value="2">2 Stars — Fair</option>
            <option value="1">1 Star — Poor</option>
          </select>
          <textarea name="text" placeholder="Share your experience with this product..." required></textarea>
          <button type="submit" class="btn btn-dark btn-sm">Submit Review</button>
        </form>
      </div>
    `;

    document.getElementById("product-modal-backdrop").hidden = false;
    document.body.classList.add("no-scroll");
  }

  /* Auth Modal — unified ID login (no Admin button/hint) */
  let authTab = "signin"; // 'signin' | 'register'

  function renderAuthModal(tab = authTab, errorMsg = "") {
    authTab = tab === "register" ? "register" : "signin";
    document.querySelectorAll(".auth-tab").forEach((el) => {
      el.classList.toggle("active", el.dataset.authTab === authTab);
    });

    const body = document.getElementById("auth-body");
    const errHtml = errorMsg ? `<div class="auth-error">${esc(errorMsg)}</div>` : "";

    if (authTab === "register") {
      body.innerHTML = `
        <form class="auth-form" id="register-form">
          ${errHtml}
          <div class="field">
            <label for="reg-name">Full Name</label>
            <input id="reg-name" name="name" required placeholder="e.g. Riya Patel" />
          </div>
          <div class="field">
            <label for="reg-email">Email Address</label>
            <input id="reg-email" type="email" name="email" required placeholder="you@example.com" />
          </div>
          <div class="form-grid">
            <div class="field">
              <label for="reg-phone">Phone (optional)</label>
              <input id="reg-phone" name="phone" placeholder="+91 98765 00000" />
            </div>
            <div class="field">
              <label for="reg-city">City (optional)</label>
              <input id="reg-city" name="city" placeholder="Mumbai" />
            </div>
          </div>
          <div class="field">
            <label for="reg-password">Create Password</label>
            <input id="reg-password" type="password" name="password" required minlength="4" placeholder="At least 4 characters" />
          </div>
          <button type="submit" class="btn btn-primary btn-block btn-lg">Create Account</button>
        </form>
        <p class="auth-disclaimer">New accounts receive a unique ID automatically (e.g. <code>CUST-1002</code>).</p>
      `;
      return;
    }

    body.innerHTML = `
      <form class="auth-form" id="login-form">
        ${errHtml}
        <div class="field">
          <label for="login-id">User ID or Email</label>
          <input id="login-id" name="identifier" required placeholder="Enter your ID or email" autocomplete="username" />
        </div>
        <div class="field">
          <label for="login-password">Password</label>
          <input id="login-password" type="password" name="password" required placeholder="Enter password" autocomplete="current-password" />
        </div>
        <button type="submit" class="btn btn-primary btn-block btn-lg">Sign In</button>
      </form>
    `;
  }

  /* Orders / Customer Account Modal */
  function renderOrderCard(order) {
    const steps = ["Placed", "Packed", "Shipped", "Delivered"];
    const itemsText = order.items.map((i) => `${i.qty}× ${i.name}`).join(", ");
    return `
      <div class="order-card">
        <div class="order-card-head">
          <strong>${esc(order.id)}</strong>
          <span class="order-status">${esc(order.status)}</span>
        </div>
        <p class="order-meta">${esc(order.date)} · ${esc(order.eta)} · ${store.formatMoney(order.totalInr)}</p>
        <p style="font-size:0.84rem; color:var(--ink-secondary);">${esc(itemsText)}</p>
        <div class="order-timeline">
          ${steps
            .map((label, idx) => `<div class="timeline-step ${idx <= order.stepIndex ? "active" : ""}">${label}</div>`)
            .join("")}
        </div>
      </div>
    `;
  }

  function renderOrdersModal(trackResultHtml = "") {
    const user = store.getState().currentUser;
    const banner = document.getElementById("account-banner");
    if (user) {
      banner.hidden = false;
      banner.innerHTML = `
        <div class="account-banner-info">
          <strong>${esc(user.name)} <span class="role-chip ${esc(user.role)}">${esc(user.role)}</span></strong>
          <span>ID: ${esc(user.id)} · ${esc(user.email)}</span>
        </div>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          ${user.role === "admin" ? `<button type="button" class="btn btn-dark btn-sm" id="account-open-admin-btn">Admin Panel</button>` : ""}
          <button type="button" class="btn btn-outline btn-sm" id="account-logout-btn">Sign Out</button>
        </div>
      `;
    } else {
      banner.hidden = true;
    }

    const orders = store.getOrdersForCurrentUser();
    document.getElementById("orders-history-heading").textContent = user?.role === "admin" ? "All Store Orders" : "Your Orders";
    document.getElementById("track-order-result").innerHTML = trackResultHtml;
    const listEl = document.getElementById("orders-history-list");
    listEl.innerHTML = orders.length
      ? orders.map(renderOrderCard).join("")
      : `<p style="color:var(--ink-muted); font-size:0.9rem;">No orders found for this account yet.</p>`;
  }

  /* Admin Dashboard Modal */
  let adminTab = "overview";

  function renderAdminDashboard(tab = adminTab) {
    if (!store.isAdmin()) return;
    adminTab = tab;

    document.getElementById("admin-id-chip").textContent = store.getState().currentUser.id;
    document.querySelectorAll(".admin-tab").forEach((el) => {
      el.classList.toggle("active", el.dataset.adminTab === adminTab);
    });

    const body = document.getElementById("admin-body");
    const state = store.getState();
    const products = store.getAllProducts();
    const orders = state.orders;
    const customers = state.users.filter((u) => u.role === "customer");
    const totalRevenueInr = orders.reduce((acc, o) => acc + (o.totalInr || 0), 0);

    if (adminTab === "overview") {
      body.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><span>Total Revenue</span><strong>${store.formatMoney(totalRevenueInr)}</strong></div>
          <div class="kpi-card"><span>Total Orders</span><strong>${orders.length}</strong></div>
          <div class="kpi-card"><span>Active Products</span><strong>${products.length}</strong></div>
          <div class="kpi-card"><span>Customers</span><strong>${customers.length}</strong></div>
        </div>
        <h3 style="margin-bottom:0.75rem; font-size:1rem;">Recent Store Activity</h3>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr><th>Order ID</th><th>Customer</th><th>Total</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${orders
                .slice(0, 6)
                .map(
                  (o) => `
                <tr>
                  <td><strong>${esc(o.id)}</strong></td>
                  <td>${esc(o.customer?.name || "Guest")}</td>
                  <td>${store.formatMoney(o.totalInr)}</td>
                  <td><span class="order-status">${esc(o.status)}</span></td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (adminTab === "products") {
      body.innerHTML = `
        <form class="admin-add-form" id="admin-add-product-form">
          <h3>Add New Product</h3>
          <div class="field">
            <label for="ap-name">Product Name</label>
            <input id="ap-name" name="name" required placeholder="e.g. Studio Desk Organizer" />
          </div>
          <div class="field">
            <label for="ap-cat">Category</label>
            <select id="ap-cat" name="category">
              ${data.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="ap-img">Product Image</label>
            <select id="ap-img" name="image">
              ${data.assetGallery.map((g) => `<option value="${esc(g.path)}">${esc(g.label)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="ap-price">Price (₹ INR)</label>
            <input id="ap-price" type="number" name="price" min="1" required placeholder="2999" />
          </div>
          <div class="field">
            <label for="ap-compare">Compare-At Price (optional)</label>
            <input id="ap-compare" type="number" name="compareAt" min="1" placeholder="3999" />
          </div>
          <div class="field">
            <label for="ap-stock">Stock Qty</label>
            <input id="ap-stock" type="number" name="stockCount" min="0" value="15" required />
          </div>
          <div class="field full">
            <label for="ap-summary">Short Description</label>
            <input id="ap-summary" name="summary" placeholder="Crafted everyday essential..." />
          </div>
          <div class="full">
            <button type="submit" class="btn btn-primary btn-sm">+ Add Product to Store</button>
          </div>
        </form>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr><th>Product</th><th>Category</th><th>Price (₹)</th><th>Stock</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${products
                .map(
                  (p) => `
                <tr data-admin-prod-row="${esc(p.id)}">
                  <td>
                    <div class="admin-prod-cell">
                      <img src="${esc(p.image)}" alt="${esc(p.name)}" />
                      <div><strong>${esc(p.name)}</strong><div style="font-size:0.74rem; color:var(--ink-muted);">${esc(p.sku)}</div></div>
                    </div>
                  </td>
                  <td style="text-transform:capitalize;">${esc(p.category)}</td>
                  <td><input type="number" class="admin-inline-input" data-edit-price="${esc(p.id)}" value="${p.price}" min="1" /></td>
                  <td><input type="number" class="admin-inline-input" data-edit-stock="${esc(p.id)}" value="${p.stockCount}" min="0" /></td>
                  <td>
                    <div class="admin-actions-cell">
                      <button type="button" class="btn btn-outline btn-sm" data-admin-save-prod="${esc(p.id)}">Save</button>
                      <button type="button" class="btn-danger-ghost" data-admin-del-prod="${esc(p.id)}">Delete</button>
                    </div>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (adminTab === "orders") {
      body.innerHTML = `
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr><th>Order ID</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${orders
                .map(
                  (o) => `
                <tr>
                  <td><strong>${esc(o.id)}</strong></td>
                  <td>${esc(o.date)}</td>
                  <td>${esc(o.customer?.name || "Guest")}<div style="font-size:0.74rem; color:var(--ink-muted);">${esc(o.customer?.city || "")}</div></td>
                  <td>${o.items.map((i) => `${i.qty}× ${esc(i.name)}`).join("<br/>")}</td>
                  <td><strong>${store.formatMoney(o.totalInr)}</strong></td>
                  <td>
                    <select class="admin-status-select" data-admin-order-status="${esc(o.id)}" aria-label="Order status for ${esc(o.id)}">
                      ${store.ORDER_STATUSES.map(
                        (st, idx) => `<option value="${idx}" ${idx === o.stepIndex ? "selected" : ""}>${st}</option>`
                      ).join("")}
                    </select>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (adminTab === "customers") {
      body.innerHTML = `
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr><th>User ID</th><th>Name</th><th>Email</th><th>Role</th><th>City</th><th>Orders</th></tr>
            </thead>
            <tbody>
              ${state.users
                .map((u) => {
                  const ordCount = state.orders.filter(
                    (o) => o.userId === u.id || (o.customer?.email && o.customer.email.toLowerCase() === u.email.toLowerCase())
                  ).length;
                  return `
                    <tr>
                      <td><code>${esc(u.id)}</code></td>
                      <td><strong>${esc(u.name)}</strong></td>
                      <td>${esc(u.email)}</td>
                      <td><span class="role-chip ${esc(u.role)}">${esc(u.role)}</span></td>
                      <td>${esc(u.city || "—")}</td>
                      <td>${ordCount}</td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  /* Checkout Draft */
  let checkoutDraft = {
    step: 1,
    customer: { name: "", email: "", phone: "", address: "", city: "", pincode: "", country: "India" },
    shippingMethod: "standard",
    paymentMethod: "UPI",
    placedOrder: null
  };

  function resetCheckoutDraft() {
    const u = store.getState().currentUser;
    checkoutDraft = {
      step: 1,
      customer: {
        name: u?.name || "",
        email: u?.email || "",
        phone: u?.phone || "",
        address: u?.address || "",
        city: u?.city || "",
        pincode: u?.pincode || "",
        country: "India"
      },
      shippingMethod: "standard",
      paymentMethod: "UPI",
      placedOrder: null
    };
  }

  function renderCheckoutStep() {
    const body = document.getElementById("checkout-body");
    const stepEls = document.querySelectorAll("#checkout-steps .step");
    stepEls.forEach((el) => {
      const s = Number(el.dataset.step);
      el.classList.toggle("active", s === checkoutDraft.step);
      el.classList.toggle("done", s < checkoutDraft.step);
    });

    const totals = store.getCartTotals(checkoutDraft.shippingMethod);
    const info = store.getCurrencyInfo();
    const expressCostInr = info.code === "INR" ? info.expressFee : Math.round(info.expressFee / info.rate);

    const summaryHtml = `
      <aside class="checkout-summary">
        <h3>Order Summary</h3>
        <div class="checkout-mini-items">
          ${store
            .getState()
            .cart.map((item) => {
              const p = store.getProductById(item.productId);
              if (!p) return "";
              return `<div class="checkout-mini-item"><span>${item.qty}× ${esc(p.name)}</span><strong>${store.formatMoney(p.price * item.qty)}</strong></div>`;
            })
            .join("")}
        </div>
        <div class="summary-rows">
          <div class="summary-row"><span>Subtotal</span><span>${store.formatMoney(totals.subtotalInr)}</span></div>
          ${totals.discountInr > 0 ? `<div class="summary-row discount-row"><span>Discount</span><span>-${store.formatMoney(totals.discountInr)}</span></div>` : ""}
          <div class="summary-row"><span>Shipping</span><span>${totals.shippingInr === 0 ? "Free" : store.formatMoney(totals.shippingInr)}</span></div>
          <div class="summary-row total-row"><span>Total</span><strong>${store.formatMoney(totals.totalInr)}</strong></div>
        </div>
      </aside>
    `;

    if (checkoutDraft.step === 1) {
      const c = checkoutDraft.customer;
      body.innerHTML = `
        <div class="checkout-grid">
          <form id="checkout-step1-form">
            <h3 style="margin-bottom:0.85rem;">Shipping Address</h3>
            <div class="form-grid">
              <div class="field full">
                <label for="co-name">Full Name</label>
                <input id="co-name" name="name" required value="${esc(c.name)}" placeholder="e.g. Mihir Prakash" />
              </div>
              <div class="field">
                <label for="co-email">Email Address</label>
                <input id="co-email" type="email" name="email" required value="${esc(c.email)}" placeholder="you@example.com" />
              </div>
              <div class="field">
                <label for="co-phone">Phone Number</label>
                <input id="co-phone" type="tel" name="phone" required value="${esc(c.phone)}" placeholder="+91 98765 43210" />
              </div>
              <div class="field full">
                <label for="co-address">Street Address</label>
                <input id="co-address" name="address" required value="${esc(c.address)}" placeholder="House / Flat, Street, Landmark" />
              </div>
              <div class="field">
                <label for="co-city">City</label>
                <input id="co-city" name="city" required value="${esc(c.city)}" placeholder="Bengaluru" />
              </div>
              <div class="field">
                <label for="co-pincode">Postal Code</label>
                <input id="co-pincode" name="pincode" required value="${esc(c.pincode)}" placeholder="560001" />
              </div>
            </div>
            <h3 style="margin:1.25rem 0 0.25rem;">Delivery Speed</h3>
            <div class="choice-cards">
              <label class="choice-card">
                <span class="choice-card-left">
                  <input type="radio" name="shippingMethod" value="standard" ${checkoutDraft.shippingMethod === "standard" ? "checked" : ""} />
                  <span><strong>Standard Delivery</strong><small>3–5 business days</small></span>
                </span>
                <strong>${store.getCartTotals("standard").shippingInr === 0 ? "Free" : store.formatMoney(store.getCartTotals("standard").shippingInr)}</strong>
              </label>
              <label class="choice-card">
                <span class="choice-card-left">
                  <input type="radio" name="shippingMethod" value="express" ${checkoutDraft.shippingMethod === "express" ? "checked" : ""} />
                  <span><strong>Express Priority</strong><small>1–2 business days with live tracking</small></span>
                </span>
                <strong>${store.formatMoney(expressCostInr)}</strong>
              </label>
            </div>
            <div class="checkout-actions">
              <span></span>
              <button type="submit" class="btn btn-primary btn-lg">Continue to Payment →</button>
            </div>
          </form>
          ${summaryHtml}
        </div>
      `;
    } else if (checkoutDraft.step === 2) {
      body.innerHTML = `
        <div class="checkout-grid">
          <form id="checkout-step2-form">
            <h3 style="margin-bottom:0.25rem;">Select Payment Method</h3>
            <p style="font-size:0.84rem; color:var(--ink-muted); margin-bottom:0.75rem;">Demo checkout — no real card or UPI details are charged.</p>
            <div class="choice-cards">
              <label class="choice-card">
                <span class="choice-card-left">
                  <input type="radio" name="paymentMethod" value="UPI" ${checkoutDraft.paymentMethod === "UPI" ? "checked" : ""} />
                  <span><strong>UPI (Instant)</strong><small>GPay, PhonePe, Paytm demo option</small></span>
                </span>
              </label>
              <label class="choice-card">
                <span class="choice-card-left">
                  <input type="radio" name="paymentMethod" value="Card" ${checkoutDraft.paymentMethod === "Card" ? "checked" : ""} />
                  <span><strong>Credit / Debit Card</strong><small>Visa, Mastercard, RuPay demo option</small></span>
                </span>
              </label>
              <label class="choice-card">
                <span class="choice-card-left">
                  <input type="radio" name="paymentMethod" value="Cash on Delivery" ${checkoutDraft.paymentMethod === "Cash on Delivery" ? "checked" : ""} />
                  <span><strong>Cash on Delivery</strong><small>Pay when your order arrives</small></span>
                </span>
              </label>
            </div>
            <div class="checkout-actions">
              <button type="button" class="btn btn-outline" id="checkout-back-btn">← Back</button>
              <button type="submit" class="btn btn-primary btn-lg">Place Order · ${store.formatMoney(totals.totalInr)}</button>
            </div>
          </form>
          ${summaryHtml}
        </div>
      `;
    } else if (checkoutDraft.step === 3 && checkoutDraft.placedOrder) {
      const o = checkoutDraft.placedOrder;
      body.innerHTML = `
        <div class="order-confirmed">
          <div class="confirmed-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h3>Thank you for your order!</h3>
          <p style="color:var(--ink-secondary); max-width:44ch; margin:0 auto;">
            Your order has been placed and saved to your Order History. ${esc(o.eta)} to <strong>${esc(o.customer.city)}</strong>.
          </p>
          <div class="order-id-pill">Order ID: ${esc(o.id)}</div>
          <div class="confirmed-actions">
            <button type="button" class="btn btn-primary" id="confirmed-track-btn">Track Order</button>
            <button type="button" class="btn btn-outline" id="confirmed-continue-btn">Continue Shopping</button>
          </div>
        </div>
      `;
    }
  }

  function renderAll() {
    renderAnnouncementAndHeader();
    renderCategories();
    renderDeals();
    renderCatalog();
    renderCartDrawer();
    renderWishlistDrawer();
    if (!document.getElementById("admin-modal-backdrop").hidden && store.isAdmin()) {
      renderAdminDashboard();
    }
    if (!document.getElementById("orders-modal-backdrop").hidden) {
      renderOrdersModal();
    }
  }

  return {
    toast,
    renderAll,
    renderCatalog,
    renderCartDrawer,
    renderWishlistDrawer,
    renderSearchDropdown,
    openProductModal,
    renderAuthModal,
    renderOrdersModal,
    renderOrderCard,
    renderAdminDashboard,
    getCheckoutDraft: () => checkoutDraft,
    resetCheckoutDraft,
    renderCheckoutStep
  };
})();
