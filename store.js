/* ShopEasy State Store with localStorage persistence + Customer/Admin Auth */
(function () {
  const STORAGE_KEY = "shopeasy_state_v2";
  const ORDER_STATUSES = ["Order Placed", "Packed", "Shipped", "Delivered"];

  function seedUsers() {
    return (window.SHOPEASY_DATA.demoAccounts || []).map((a) => ({ ...a }));
  }

  const defaultState = {
    currency: "INR",
    cart: [], // { productId, qty, color, size }
    wishlist: [], // [productId]
    appliedPromo: null, // code string
    currentUser: null, // sanitized user object without password
    users: seedUsers(),
    productOverrides: {}, // { [productId]: { name?, price?, compareAt?, stockCount?, category?, summary? } }
    customProducts: [], // admin-created products
    deletedProductIds: [], // admin-removed default product IDs
    orders: [
      {
        id: "SE-2026-4812",
        date: "2026-12-12",
        status: "Shipped",
        stepIndex: 2,
        eta: "Expected Dec 21, 2026",
        totalInr: 6498,
        shippingMethod: "Standard",
        paymentMethod: "UPI",
        userId: "CUST-1001",
        items: [
          { productId: "p3", name: "Nomad Commuter Backpack", qty: 1, priceInr: 4999, color: "Charcoal / Cognac", size: "20L" },
          { productId: "p8", name: "Summit Insulated Bottle", qty: 1, priceInr: 1499, color: "Forest Green", size: "650ml" }
        ],
        customer: { name: "Aarav Mehta", email: "customer@shopeasy.com", city: "Bengaluru" }
      }
    ],
    customReviews: {}, // { [productId]: [{ author, rating, date, text }] }
    filters: {
      category: "all",
      search: "",
      maxPrice: 20000,
      onSale: false,
      topRated: false,
      onlyNew: false,
      sort: "featured"
    }
  };

  function sanitizeUser(u) {
    if (!u) return null;
    const { password, ...safe } = u;
    return safe;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      const mergedUsers = Array.isArray(parsed.users) && parsed.users.length ? parsed.users : seedUsers();
      // Ensure default demo accounts always exist
      for (const acc of seedUsers()) {
        if (!mergedUsers.some((u) => u.id === acc.id)) mergedUsers.unshift(acc);
      }
      return {
        ...structuredClone(defaultState),
        ...parsed,
        users: mergedUsers,
        filters: { ...defaultState.filters }
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();
  const listeners = new Set();

  function save() {
    try {
      const toPersist = {
        currency: state.currency,
        cart: state.cart,
        wishlist: state.wishlist,
        appliedPromo: state.appliedPromo,
        currentUser: state.currentUser,
        users: state.users,
        productOverrides: state.productOverrides,
        customProducts: state.customProducts,
        deletedProductIds: state.deletedProductIds,
        orders: state.orders,
        customReviews: state.customReviews
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
    } catch {
      // Ignore quota errors in restricted environments
    }
  }

  function notify() {
    listeners.forEach((fn) => fn(state));
  }

  function getCurrencyInfo() {
    return window.SHOPEASY_DATA.currencyRates[state.currency] || window.SHOPEASY_DATA.currencyRates.INR;
  }

  function formatMoney(amountInr) {
    const info = getCurrencyInfo();
    const converted = amountInr * info.rate;
    if (info.code === "INR") {
      return `${info.symbol}${Math.round(converted).toLocaleString("en-IN")}`;
    }
    return `${info.symbol}${converted.toFixed(2)}`;
  }

  function formatRawConverted(amountInDisplayCurrency) {
    const info = getCurrencyInfo();
    if (info.code === "INR") {
      return `${info.symbol}${Math.round(amountInDisplayCurrency).toLocaleString("en-IN")}`;
    }
    return `${info.symbol}${amountInDisplayCurrency.toFixed(2)}`;
  }

  function getAllProducts() {
    const base = window.SHOPEASY_DATA.products
      .filter((p) => !state.deletedProductIds.includes(p.id))
      .map((p) => {
        const override = state.productOverrides[p.id];
        return override ? { ...p, ...override } : p;
      });
    const custom = (state.customProducts || []).map((p) => {
      const override = state.productOverrides[p.id];
      return override ? { ...p, ...override } : p;
    });
    return [...custom, ...base];
  }

  function getProductById(id) {
    return getAllProducts().find((p) => p.id === id) || null;
  }

  function getProductReviews(productId) {
    const product = getProductById(productId);
    const base = product ? product.reviews || [] : [];
    const custom = state.customReviews[productId] || [];
    return [...custom, ...base];
  }

  function getProductRatingStats(product) {
    const custom = state.customReviews[product.id] || [];
    if (!custom.length) {
      return { rating: product.rating || 4.8, count: product.reviewCount || 0 };
    }
    const baseSum = (product.rating || 4.8) * (product.reviewCount || 0);
    const customSum = custom.reduce((acc, r) => acc + r.rating, 0);
    const count = (product.reviewCount || 0) + custom.length;
    return {
      rating: Number(((baseSum + customSum) / count).toFixed(1)),
      count
    };
  }

  function getCartTotals(shippingMethod = "standard") {
    const info = getCurrencyInfo();
    let subtotalInr = 0;
    let itemCount = 0;

    for (const item of state.cart) {
      const product = getProductById(item.productId);
      if (!product) continue;
      subtotalInr += product.price * item.qty;
      itemCount += item.qty;
    }

    let discountInr = 0;
    let promoFreeShip = false;
    const promo = state.appliedPromo ? window.SHOPEASY_DATA.promoCodes[state.appliedPromo] : null;
    if (promo && subtotalInr > 0) {
      if (promo.type === "percent") {
        discountInr = Math.round((subtotalInr * promo.value) / 100);
      } else if (promo.type === "shipping") {
        promoFreeShip = true;
      }
    }

    const afterDiscountInr = Math.max(0, subtotalInr - discountInr);
    const freeThresholdInr = info.code === "INR" ? info.freeShipThreshold : Math.round(info.freeShipThreshold / info.rate);
    const qualifiesFreeShip = afterDiscountInr >= freeThresholdInr || promoFreeShip;

    let shippingInr = 0;
    if (subtotalInr > 0) {
      if (shippingMethod === "express") {
        shippingInr = info.code === "INR" ? info.expressFee : Math.round(info.expressFee / info.rate);
      } else if (!qualifiesFreeShip) {
        shippingInr = info.code === "INR" ? info.standardFee : Math.round(info.standardFee / info.rate);
      }
    }

    const totalInr = afterDiscountInr + shippingInr;
    const remainingForFreeInr = Math.max(0, freeThresholdInr - afterDiscountInr);
    const progressPct = freeThresholdInr > 0 ? Math.min(100, (afterDiscountInr / freeThresholdInr) * 100) : 100;

    return {
      itemCount,
      subtotalInr,
      discountInr,
      shippingInr,
      totalInr,
      freeThresholdInr,
      remainingForFreeInr,
      progressPct,
      qualifiesFreeShip,
      promo
    };
  }

  function isAdmin() {
    return state.currentUser?.role === "admin";
  }

  function isCustomer() {
    return state.currentUser?.role === "customer";
  }

  window.ShopStore = {
    ORDER_STATUSES,
    getState: () => state,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    formatMoney,
    formatRawConverted,
    getCurrencyInfo,
    getAllProducts,
    getProductById,
    getProductReviews,
    getProductRatingStats,
    getCartTotals,
    isAdmin,
    isCustomer,

    /* Auth API */
    login(identifier, password, expectedRole = null) {
      const id = String(identifier || "").trim().toLowerCase();
      const pw = String(password || "");
      if (!id || !pw) {
        return { ok: false, message: "Please enter both your ID/email and password." };
      }
      const user = state.users.find(
        (u) => u.email.toLowerCase() === id || u.id.toLowerCase() === id
      );
      if (!user || user.password !== pw) {
        return { ok: false, message: "Invalid ID/email or password." };
      }
      if (expectedRole && user.role !== expectedRole) {
        const wrongLabel = expectedRole === "admin" ? "Admin" : "Customer";
        return {
          ok: false,
          message: `This account is not a ${wrongLabel} account. Switch to the ${user.role === "admin" ? "Admin" : "Customer"} tab to sign in.`
        };
      }
      state.currentUser = sanitizeUser(user);
      save();
      notify();
      return { ok: true, user: state.currentUser };
    },

    registerCustomer({ name, email, password, phone = "", city = "" }) {
      const cleanName = String(name || "").trim();
      const cleanEmail = String(email || "").trim().toLowerCase();
      const cleanPw = String(password || "");

      if (cleanName.length < 2) return { ok: false, message: "Please enter your full name." };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, message: "Please enter a valid email address." };
      }
      if (cleanPw.length < 4) return { ok: false, message: "Password must be at least 4 characters." };
      if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, message: "An account with this email already exists. Please sign in." };
      }

      const nextNum = 1001 + state.users.filter((u) => u.role === "customer").length;
      const newUser = {
        id: `CUST-${nextNum}`,
        email: cleanEmail,
        password: cleanPw,
        role: "customer",
        name: cleanName,
        phone: phone.trim(),
        address: "",
        city: city.trim(),
        pincode: ""
      };
      state.users.push(newUser);
      state.currentUser = sanitizeUser(newUser);
      save();
      notify();
      return { ok: true, user: state.currentUser };
    },

    logout() {
      state.currentUser = null;
      save();
      notify();
    },

    /* Admin Product Management */
    addProduct({ name, category, price, compareAt, stockCount, image, summary }) {
      if (!isAdmin()) return { ok: false, message: "Admin access required." };
      const cleanPrice = Math.max(1, Number(price) || 0);
      const cleanCompare = compareAt ? Number(compareAt) : null;
      const id = `cp-${Date.now().toString(36)}`;
      const sku = `SE-ADM-${Math.floor(100 + Math.random() * 899)}`;
      const newProd = {
        id,
        sku,
        name: String(name).trim(),
        category,
        price: cleanPrice,
        compareAt: cleanCompare && cleanCompare > cleanPrice ? cleanCompare : null,
        rating: 4.8,
        reviewCount: 0,
        badges: ["New"],
        isNew: true,
        inStock: Number(stockCount) > 0,
        stockCount: Math.max(0, Number(stockCount) || 10),
        image: image || "assets/prod-headphones.jpg",
        colors: [{ name: "Default", hex: "#151513" }],
        sizes: ["Standard"],
        summary: String(summary || "Added by ShopEasy Admin.").trim(),
        features: ["Curated by ShopEasy Admin", "2-year ShopEasy warranty", "30-day easy returns"],
        reviews: []
      };
      state.customProducts.unshift(newProd);
      save();
      notify();
      return { ok: true, product: newProd };
    },

    updateProduct(productId, patch) {
      if (!isAdmin()) return { ok: false, message: "Admin access required." };
      const existing = getProductById(productId);
      if (!existing) return { ok: false, message: "Product not found." };
      state.productOverrides[productId] = {
        ...(state.productOverrides[productId] || {}),
        ...patch
      };
      save();
      notify();
      return { ok: true };
    },

    deleteProduct(productId) {
      if (!isAdmin()) return { ok: false, message: "Admin access required." };
      const customIdx = state.customProducts.findIndex((p) => p.id === productId);
      if (customIdx !== -1) {
        state.customProducts.splice(customIdx, 1);
      } else if (!state.deletedProductIds.includes(productId)) {
        state.deletedProductIds.push(productId);
      }
      state.cart = state.cart.filter((i) => i.productId !== productId);
      state.wishlist = state.wishlist.filter((id) => id !== productId);
      save();
      notify();
      return { ok: true };
    },

    /* Admin Order Management */
    updateOrderStatus(orderId, stepIndex) {
      if (!isAdmin()) return { ok: false, message: "Admin access required." };
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, message: "Order not found." };
      const clamped = Math.max(0, Math.min(ORDER_STATUSES.length - 1, Number(stepIndex)));
      order.stepIndex = clamped;
      order.status = ORDER_STATUSES[clamped];
      save();
      notify();
      return { ok: true, order };
    },

    getOrdersForCurrentUser() {
      if (!state.currentUser) return state.orders;
      if (state.currentUser.role === "admin") return state.orders;
      return state.orders.filter(
        (o) =>
          o.userId === state.currentUser.id ||
          (o.customer?.email && o.customer.email.toLowerCase() === state.currentUser.email.toLowerCase())
      );
    },

    toggleCurrency() {
      state.currency = state.currency === "INR" ? "USD" : "INR";
      save();
      notify();
    },

    setFilter(patch) {
      state.filters = { ...state.filters, ...patch };
      notify();
    },

    resetFilters() {
      state.filters = { ...defaultState.filters };
      notify();
    },

    addToCart(productId, { qty = 1, color = null, size = null } = {}) {
      const product = getProductById(productId);
      if (!product) return null;
      const chosenColor = color || product.colors?.[0]?.name || "Standard";
      const chosenSize = size || product.sizes?.[0] || "Standard";
      const existing = state.cart.find(
        (i) => i.productId === productId && i.color === chosenColor && i.size === chosenSize
      );
      if (existing) {
        existing.qty = Math.min(20, existing.qty + qty);
      } else {
        state.cart.push({ productId, qty, color: chosenColor, size: chosenSize });
      }
      save();
      notify();
      return product;
    },

    updateCartQty(index, delta) {
      const item = state.cart[index];
      if (!item) return;
      item.qty += delta;
      if (item.qty <= 0) {
        state.cart.splice(index, 1);
      } else if (item.qty > 20) {
        item.qty = 20;
      }
      if (state.cart.length === 0) state.appliedPromo = null;
      save();
      notify();
    },

    removeCartItem(index) {
      state.cart.splice(index, 1);
      if (state.cart.length === 0) state.appliedPromo = null;
      save();
      notify();
    },

    toggleWishlist(productId) {
      const idx = state.wishlist.indexOf(productId);
      let added = false;
      if (idx === -1) {
        state.wishlist.push(productId);
        added = true;
      } else {
        state.wishlist.splice(idx, 1);
      }
      save();
      notify();
      return added;
    },

    applyPromo(code) {
      const normalized = String(code || "").trim().toUpperCase();
      if (!normalized || !window.SHOPEASY_DATA.promoCodes[normalized]) {
        return { ok: false, message: "Invalid code. Try EASY10, WELCOME20, or FREESHIP." };
      }
      state.appliedPromo = normalized;
      save();
      notify();
      return { ok: true, message: `Code ${normalized} applied!` };
    },

    removePromo() {
      state.appliedPromo = null;
      save();
      notify();
    },

    addReview(productId, { author, rating, text }) {
      if (!state.customReviews[productId]) state.customReviews[productId] = [];
      state.customReviews[productId].unshift({
        author: author.trim(),
        rating: Number(rating),
        text: text.trim(),
        date: new Date().toISOString().slice(0, 10)
      });
      save();
      notify();
    },

    placeOrder({ customer, shippingMethod, paymentMethod }) {
      const totals = getCartTotals(shippingMethod);
      const orderNum = Math.floor(1000 + Math.random() * 9000);
      const id = `SE-2026-${orderNum}`;
      const today = new Date();
      const etaDate = new Date(today.getTime() + (shippingMethod === "express" ? 2 : 5) * 86400000);
      const etaStr = etaDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

      const order = {
        id,
        date: today.toISOString().slice(0, 10),
        status: "Order Placed",
        stepIndex: 0,
        eta: `Expected ${etaStr}`,
        totalInr: totals.totalInr,
        shippingMethod: shippingMethod === "express" ? "Express" : "Standard",
        paymentMethod,
        userId: state.currentUser?.id || null,
        customer,
        items: state.cart.map((item) => {
          const p = getProductById(item.productId);
          return {
            productId: item.productId,
            name: p ? p.name : "Item",
            qty: item.qty,
            priceInr: p ? p.price : 0,
            color: item.color,
            size: item.size
          };
        })
      };

      state.orders.unshift(order);
      state.cart = [];
      state.appliedPromo = null;
      save();
      notify();
      return order;
    },

    findOrder(orderId) {
      const q = String(orderId || "").trim().toUpperCase();
      return state.orders.find((o) => o.id.toUpperCase() === q) || null;
    }
  };
})();
