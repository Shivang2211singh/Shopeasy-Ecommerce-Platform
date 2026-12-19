/* ShopEasy Separate Admin Portal Controller */
(function () {
  const store = window.ShopStore;
  const data = window.SHOPEASY_DATA;

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  let activeTab = "overview";
  let prodSearch = "";
  let orderStatusFilter = "all";

  function toast(message, type = "success") {
    const stack = document.getElementById("toast-stack");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function renderView() {
    const gate = document.getElementById("admin-gate");
    const portal = document.getElementById("admin-portal");

    if (!store.isAdmin()) {
      gate.hidden = false;
      portal.hidden = true;
      return;
    }

    gate.hidden = true;
    portal.hidden = false;

    const info = store.getCurrencyInfo();
    document.getElementById("portal-currency-btn").textContent = `${info.symbol} ${info.code}`;
    document.getElementById("portal-admin-id").textContent = store.getState().currentUser.id;

    document.querySelectorAll("[data-portal-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.portalTab === activeTab);
    });

    const meta = {
      overview: ["Overview", "Live snapshot of revenue, orders, inventory, and customers"],
      products: ["Products", "Add new items, update prices & stock, or remove products"],
      orders: ["Orders", "Track and update fulfillment status across all customer orders"],
      customers: ["Customers", "View registered customer accounts, IDs, and order activity"]
    };
    document.getElementById("portal-page-title").textContent = meta[activeTab][0];
    document.getElementById("portal-page-subtitle").textContent = meta[activeTab][1];

    renderTabContent();
  }

  function renderTabContent() {
    const content = document.getElementById("portal-content");
    const state = store.getState();
    const products = store.getAllProducts();
    const orders = state.orders;
    const customers = state.users.filter((u) => u.role === "customer");
    const revenue = orders.reduce((acc, o) => acc + (o.totalInr || 0), 0);
    const lowStock = products.filter((p) => Number(p.stockCount) <= 12);

    if (activeTab === "overview") {
      content.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><span>Total Revenue</span><strong>${store.formatMoney(revenue)}</strong></div>
          <div class="kpi-card"><span>Total Orders</span><strong>${orders.length}</strong></div>
          <div class="kpi-card"><span>Active Products</span><strong>${products.length}</strong></div>
          <div class="kpi-card"><span>Customers</span><strong>${customers.length}</strong></div>
        </div>

        <div class="admin-split-grid">
          <div class="admin-panel-card">
            <div class="admin-panel-head">
              <h3>Recent Orders</h3>
              <button type="button" class="link-btn" data-jump-tab="orders">Manage all →</button>
            </div>
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead><tr><th>Order ID</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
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
          </div>

          <div class="admin-panel-card">
            <div class="admin-panel-head">
              <h3>Low Stock Watch</h3>
              <button type="button" class="link-btn" data-jump-tab="products">Update stock →</button>
            </div>
            ${
              lowStock.length
                ? lowStock
                    .map(
                      (p) => `
                  <div class="low-stock-row">
                    <img src="${esc(p.image)}" alt="${esc(p.name)}" />
                    <div class="low-stock-info">
                      <strong>${esc(p.name)}</strong>
                      <span>${esc(p.sku)}</span>
                    </div>
                    <span class="low-stock-badge">${p.stockCount} left</span>
                  </div>
                `
                    )
                    .join("")
                : `<p style="color:var(--ink-muted); font-size:0.88rem;">All products are well stocked.</p>`
            }
          </div>
        </div>
      `;
    } else if (activeTab === "products") {
      const q = prodSearch.trim().toLowerCase();
      const filtered = q
        ? products.filter((p) => `${p.name} ${p.category} ${p.sku}`.toLowerCase().includes(q))
        : products;

      content.innerHTML = `
        <form class="admin-add-form" id="portal-add-product-form">
          <h3>Add New Product</h3>
          <div class="field">
            <label for="pap-name">Product Name</label>
            <input id="pap-name" name="name" required placeholder="e.g. Studio Desk Organizer" />
          </div>
          <div class="field">
            <label for="pap-cat">Category</label>
            <select id="pap-cat" name="category">
              ${data.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="pap-img">Product Image</label>
            <select id="pap-img" name="image">
              ${data.assetGallery.map((g) => `<option value="${esc(g.path)}">${esc(g.label)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="pap-price">Price (₹ INR)</label>
            <input id="pap-price" type="number" name="price" min="1" required placeholder="2999" />
          </div>
          <div class="field">
            <label for="pap-compare">Compare-At Price (optional)</label>
            <input id="pap-compare" type="number" name="compareAt" min="1" placeholder="3999" />
          </div>
          <div class="field">
            <label for="pap-stock">Stock Qty</label>
            <input id="pap-stock" type="number" name="stockCount" min="0" value="15" required />
          </div>
          <div class="field full">
            <label for="pap-summary">Short Description</label>
            <input id="pap-summary" name="summary" placeholder="Crafted everyday essential..." />
          </div>
          <div class="full">
            <button type="submit" class="btn btn-primary">+ Publish Product</button>
          </div>
        </form>

        <div class="admin-toolbar">
          <input type="search" id="portal-prod-search" placeholder="Search products by name, category, or SKU..." value="${esc(prodSearch)}" />
          <span>${filtered.length} products</span>
        </div>

        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr><th>Product</th><th>Category</th><th>Price (₹)</th><th>Stock</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${filtered
                .map(
                  (p) => `
                <tr>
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
                      <button type="button" class="btn btn-outline btn-sm" data-save-prod="${esc(p.id)}">Save</button>
                      <button type="button" class="btn-danger-ghost" data-del-prod="${esc(p.id)}">Delete</button>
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
    } else if (activeTab === "orders") {
      const filteredOrders =
        orderStatusFilter === "all"
          ? orders
          : orders.filter((o) => String(o.stepIndex) === orderStatusFilter);

      content.innerHTML = `
        <div class="admin-toolbar">
          <select id="portal-order-filter" class="admin-status-select" aria-label="Filter orders by status">
            <option value="all" ${orderStatusFilter === "all" ? "selected" : ""}>All Statuses</option>
            ${store.ORDER_STATUSES.map(
              (st, idx) => `<option value="${idx}" ${orderStatusFilter === String(idx) ? "selected" : ""}>${st}</option>`
            ).join("")}
          </select>
          <span>${filteredOrders.length} orders</span>
        </div>

        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr><th>Order ID</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${
                filteredOrders.length
                  ? filteredOrders
                      .map(
                        (o) => `
                    <tr>
                      <td><strong>${esc(o.id)}</strong></td>
                      <td>${esc(o.date)}</td>
                      <td>${esc(o.customer?.name || "Guest")}<div style="font-size:0.74rem; color:var(--ink-muted);">${esc(o.customer?.email || "")}</div></td>
                      <td>${o.items.map((i) => `${i.qty}× ${esc(i.name)}`).join("<br/>")}</td>
                      <td><strong>${store.formatMoney(o.totalInr)}</strong></td>
                      <td>
                        <select class="admin-status-select" data-order-status="${esc(o.id)}">
                          ${store.ORDER_STATUSES.map(
                            (st, idx) => `<option value="${idx}" ${idx === o.stepIndex ? "selected" : ""}>${st}</option>`
                          ).join("")}
                        </select>
                      </td>
                    </tr>
                  `
                      )
                      .join("")
                  : `<tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--ink-muted);">No orders match this status.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      `;
    } else if (activeTab === "customers") {
      content.innerHTML = `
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

  function bindEvents() {
    document.getElementById("ag-quick-fill").addEventListener("click", () => {
      document.getElementById("ag-id").value = "ADMIN-001";
      document.getElementById("ag-password").value = "admin123";
    });

    document.getElementById("admin-gate-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const errEl = document.getElementById("admin-gate-error");
      const res = store.login(fd.get("identifier"), fd.get("password"), "admin");
      if (!res.ok) {
        errEl.hidden = false;
        errEl.textContent = res.message;
        return;
      }
      errEl.hidden = true;
      toast(`Welcome back, ${res.user.name} (${res.user.id})`);
      renderView();
    });

    document.getElementById("portal-logout-btn").addEventListener("click", () => {
      store.logout();
      toast("Signed out from Admin Portal");
      renderView();
    });

    document.getElementById("portal-currency-btn").addEventListener("click", () => {
      store.toggleCurrency();
      renderView();
    });

    document.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-portal-tab]");
      if (tabBtn) {
        activeTab = tabBtn.dataset.portalTab;
        renderView();
        return;
      }

      const jumpBtn = e.target.closest("[data-jump-tab]");
      if (jumpBtn) {
        activeTab = jumpBtn.dataset.jumpTab;
        renderView();
        return;
      }

      const saveBtn = e.target.closest("[data-save-prod]");
      if (saveBtn) {
        const id = saveBtn.dataset.saveProd;
        const price = Number(document.querySelector(`[data-edit-price="${id}"]`)?.value);
        const stockCount = Number(document.querySelector(`[data-edit-stock="${id}"]`)?.value);
        if (!price || price < 1) {
          toast("Enter a valid price", "error");
          return;
        }
        const res = store.updateProduct(id, { price, stockCount: Math.max(0, stockCount || 0), inStock: stockCount > 0 });
        toast(res.ok ? "Product updated & synced to storefront!" : res.message, res.ok ? "success" : "error");
        renderView();
        return;
      }

      const delBtn = e.target.closest("[data-del-prod]");
      if (delBtn) {
        const res = store.deleteProduct(delBtn.dataset.delProd);
        toast(res.ok ? "Product deleted from storefront" : res.message, res.ok ? "success" : "error");
        renderView();
        return;
      }
    });

    document.addEventListener("submit", (e) => {
      if (e.target.id === "portal-add-product-form") {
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
        toast(res.ok ? `Published "${res.product.name}" to storefront!` : res.message, res.ok ? "success" : "error");
        renderView();
      }
    });

    document.addEventListener("input", (e) => {
      if (e.target.id === "portal-prod-search") {
        prodSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderTabContent();
        const nextInput = document.getElementById("portal-prod-search");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      }
    });

    document.addEventListener("change", (e) => {
      if (e.target.id === "portal-order-filter") {
        orderStatusFilter = e.target.value;
        renderTabContent();
        return;
      }
      if (e.target.dataset.orderStatus) {
        const orderId = e.target.dataset.orderStatus;
        const res = store.updateOrderStatus(orderId, Number(e.target.value));
        toast(res.ok ? `Order ${orderId} updated to ${res.order.status}` : res.message, res.ok ? "success" : "error");
        renderTabContent();
      }
    });
  }

  // Keep synced if user changes data in another tab (e.g. storefront)
  window.addEventListener("storage", () => {
    window.location.reload();
  });

  bindEvents();
  renderView();
})();
