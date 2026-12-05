(() => {
  'use strict';

  const config = window.HASTINGS_EGO_CONFIG || {};
  const apiBase = String(config.apiBaseUrl || '').replace(/\/$/, '');
  const stateKey = 'hastings-ego-store';
  const catalogKey = 'hastings-ego-catalog';
  const readState = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(stateKey) || '{}');
      return {
        cart: Array.isArray(saved.cart) ? saved.cart : [],
        cartId: saved.cartId || null,
        orders: Array.isArray(saved.orders) ? saved.orders : []
      };
    } catch (error) {
      console.error('Could not read the saved shopping bag.', error);
      return { cart: [], cartId: null, orders: [] };
    }
  };
  const state = readState();
  const readCatalog = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(catalogKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      console.error('Could not read the cached product catalog.', error);
      return [];
    }
  };
  const cacheCatalog = catalog => {
    try {
      localStorage.setItem(catalogKey, JSON.stringify(catalog));
    } catch (error) {
      console.warn('Product catalog could not be cached for offline browsing.', error);
    }
  };
  let products = readCatalog();
  let currentProduct = null;
  const money = value => new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
  const setText = (selector, value, root = document) => {
    const element = root.querySelector(selector);
    if (element) element.textContent = value == null ? '' : String(value);
    return element;
  };
  const unwrap = value => value && (value.data ?? value.products ?? value);
  const listOf = value => {
    const data = unwrap(value);
    if (Array.isArray(data)) return data;
    return data && (data.items || data.data || data.orders) || [];
  };
  const decodeList = value => {
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string') return [];
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn('Store returned invalid list data.', error);
      return [];
    }
  };
  const productFromApi = (raw, index) => {
    const gallery = decodeList(raw.gallery_json || raw.gallery);
    const image = raw.image_url || raw.image || raw.thumbnail ||
      (typeof gallery[0] === 'string' ? gallery[0] : gallery[0] && gallery[0].url) ||
      (raw.media && raw.media[0] && raw.media[0].url) || '';
    const variants = decodeList(raw.variants_json || raw.variants);
    const sizes = raw.sizes || variants.map(item => item.size || item.name).filter(Boolean);
    return {
      id: String(raw.id ?? raw.product_id ?? `product-${index}`),
      name: raw.name || raw.title || 'Hastings Ego product',
      category: raw.category_name || (raw.category && raw.category.name) || raw.category || raw.collection || 'Collection',
      categoryId: String(raw.category_id || (raw.category && raw.category.id) || ''),
      price: Number(raw.price ?? raw.amount ?? raw.sale_price ?? 0),
      description: raw.description || raw.short_description || '',
      image,
      sizes: Array.isArray(sizes) && sizes.length ? sizes : ['One Size']
    };
  };
  const apiUrl = (action, params = {}) => {
    if (!apiBase || !config.storeId) throw new Error('The store API has not been configured.');
    const query = new URLSearchParams({ state: action, ...params });
    return `${apiBase}/store-access/${encodeURIComponent(config.storeId)}/?${query}`;
  };
  const apiRequest = async (action, options = {}, params = {}) => {
    if (!config.apiKey) {
      throw new Error('Store authentication is not configured. Add only a browser-safe public storefront token in assets/store-config.js; private credentials belong on a server.');
    }
    const headers = { Accept: 'application/json' };
    if (config.apiKey) {
      headers['X-API-Key'] = config.apiKey;
      headers.Authorization = `Bearer ${config.apiKey}`;
    }
    const response = await fetch(apiUrl(action, params), {
      ...options,
      headers: { ...headers, ...(options.headers || {}) }
    });
    if (!response.ok) throw new Error(`Store request failed (${response.status}).`);
    const payload = await response.json();
    return unwrap(payload);
  };
  const apiWrite = (action, body) => apiRequest(action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const save = () => localStorage.setItem(stateKey, JSON.stringify(state));
  const count = () => state.cart.reduce((total, item) => total + item.qty, 0);
  const getProduct = item => products.find(entry => entry.id === item.id) || {
    id: item.id,
    name: item.name || `Product ${item.id}`,
    image: item.image || '',
    price: Number(item.price) || 0
  };
  const subtotal = () => state.cart.reduce((total, item) => {
    const product = getProduct(item);
    return total + product.price * item.qty;
  }, 0);
  const updateCartCount = () => {
    document.querySelectorAll('[data-cart-count]').forEach(element => { element.textContent = String(count()); });
    const button = document.querySelector('[data-open-cart]');
    if (button) button.setAttribute('aria-label', `Open shopping bag, ${count()} ${count() === 1 ? 'item' : 'items'}`);
    setText('[data-drawer-count]', `(${count()})`);
  };
  const status = (message, isError = false) => {
    document.querySelectorAll('[data-store-status]').forEach(element => {
      element.textContent = message;
      element.dataset.mode = isError ? 'error' : 'ready';
    });
  };
  const showError = message => {
    const box = document.querySelector('[data-page-error]');
    if (box) {
      box.hidden = false;
      box.textContent = message;
    } else {
      status(message, true);
    }
  };
  const message = text => {
    document.querySelectorAll('[data-action-message]').forEach(element => { element.textContent = text; });
    setText('[data-drawer-message]', text);
  };
  const productUrl = product => `product.html?id=${encodeURIComponent(product.id)}`;

  function renderSideCart() {
    const container = document.querySelector('[data-drawer-items]');
    const summary = document.querySelector('[data-drawer-summary]');
    if (!container) return;
    container.replaceChildren();
    updateCartCount();
    if (!state.cart.length) {
      const empty = document.createElement('div');
      empty.className = 'drawer-empty';
      const copy = document.createElement('p');
      copy.textContent = 'Your bag is empty.';
      const link = document.createElement('a');
      link.href = 'shop.html';
      link.textContent = 'Discover the collection';
      empty.append(copy, link);
      container.append(empty);
      if (summary) summary.hidden = true;
      return;
    }

    if (summary) summary.hidden = false;
    state.cart.forEach((item, index) => {
      const product = getProduct(item);
      const row = document.createElement('article');
      row.className = 'drawer-item';
      const image = document.createElement('img');
      if (product.image) image.src = product.image;
      image.alt = product.name;
      const details = document.createElement('div');
      const titleLink = document.createElement('a');
      titleLink.href = productUrl(product);
      const title = document.createElement('h3');
      title.textContent = product.name;
      titleLink.append(title);
      const size = document.createElement('p');
      size.textContent = `Size: ${item.size || 'One Size'}`;
      const quantity = document.createElement('div');
      quantity.className = 'drawer-quantity';
      const decrement = document.createElement('button');
      decrement.type = 'button';
      decrement.textContent = '−';
      decrement.setAttribute('aria-label', `Decrease quantity of ${product.name}`);
      decrement.addEventListener('click', () => updateQuantity(index, -1));
      const quantityValue = document.createElement('span');
      quantityValue.textContent = String(item.qty);
      const increment = document.createElement('button');
      increment.type = 'button';
      increment.textContent = '+';
      increment.setAttribute('aria-label', `Increase quantity of ${product.name}`);
      increment.addEventListener('click', () => updateQuantity(index, 1));
      quantity.append(decrement, quantityValue, increment);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'drawer-remove';
      remove.textContent = 'Remove';
      remove.addEventListener('click', () => removeItem(index));
      details.append(titleLink, size, quantity, remove);
      const price = document.createElement('strong');
      price.className = 'drawer-item-price';
      price.textContent = money(product.price * item.qty);
      row.append(image, details, price);
      container.append(row);
    });

    const total = subtotal();
    setText('[data-drawer-subtotal]', money(total));
    setText('[data-drawer-shipping]', total >= 1500 ? 'You qualify for free delivery.' : 'Delivery calculated at checkout.');
  }

  function renderProducts(list) {
    const container = document.querySelector('[data-product-list]');
    if (!container) return;
    container.replaceChildren();
    const template = document.querySelector('[data-product-template] .product-card');
    const limit = Number(container.dataset.limit) || list.length;
    list.slice(0, limit).forEach(product => {
      const card = template.cloneNode(true);
      card.querySelectorAll('[data-product-link]').forEach(link => { link.href = productUrl(product); });
      const image = card.querySelector('[data-product-image]');
      image.src = product.image;
      image.alt = product.name;
      setText('[data-product-category]', product.category, card);
      setText('[data-product-name]', product.name, card);
      setText('[data-product-price]', money(product.price), card);
      container.append(card);
    });
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'No products are available right now.';
      container.append(empty);
    }
  }

  function renderProductPage(product) {
    currentProduct = product;
    const detail = document.querySelector('[data-product-detail]');
    if (!detail) return;
    document.title = `${product.name} | Hastings Ego`;
    setText('[data-detail-category]', product.category, detail);
    setText('[data-detail-name]', product.name, detail);
    setText('[data-detail-price]', money(product.price), detail);
    setText('[data-detail-description]', product.description, detail);
    const image = detail.querySelector('[data-detail-image]');
    image.src = product.image;
    image.alt = product.name;
    const sizes = detail.querySelector('[data-product-size]');
    sizes.replaceChildren();
    product.sizes.forEach(size => {
      const option = document.createElement('option');
      option.value = size;
      option.textContent = size;
      sizes.append(option);
    });
  }

  async function ensureRemoteCart() {
    if (state.cartId) return state.cartId;
    const result = await apiWrite('cart_create', {});
    state.cartId = result && (result.cart_id || result.id);
    if (!state.cartId) throw new Error('The store did not create a shopping bag.');
    save();
    return state.cartId;
  }

  async function addToBag(product, size) {
    const existing = state.cart.find(item => item.id === product.id && item.size === size);
    if (existing) {
      existing.qty += 1;
      Object.assign(existing, { name: product.name, image: product.image, price: product.price });
    } else {
      state.cart.push({
        id: product.id,
        size,
        qty: 1,
        name: product.name,
        image: product.image,
        price: product.price
      });
    }
    save();
    renderSideCart();
    message('Added to your bag.');
    if (window.HastingsLayout) window.HastingsLayout.openCart();
    try {
      const cartId = await ensureRemoteCart();
      await apiWrite('cart_add', { cart_id: cartId, product_id: Number(product.id), quantity: 1, size });
    } catch (error) {
      message(`Saved in your bag, but could not sync with the store: ${error.message}`);
    }
  }

  function renderCart() {
    renderSideCart();
    const container = document.querySelector('[data-cart-items]');
    if (!container) return;
    container.replaceChildren();
    const summary = document.querySelector('.cart-summary');
    if (!state.cart.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'Your bag is empty. Browse the collection to find something you love.';
      container.append(empty);
      if (summary) summary.hidden = true;
      return;
    }
    if (summary) summary.hidden = false;
    state.cart.forEach((item, index) => {
      const product = getProduct(item);
      const row = document.createElement('article');
      row.className = 'cart-line';
      const image = document.createElement('img');
      image.src = product.image;
      image.alt = product.name;
      const copy = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = product.name;
      const size = document.createElement('p');
      size.textContent = `Size: ${item.size}`;
      const controls = document.createElement('div');
      controls.className = 'quantity-controls';
      const decrease = document.createElement('button');
      decrease.type = 'button';
      decrease.textContent = '−';
      decrease.setAttribute('aria-label', `Decrease quantity of ${product.name}`);
      decrease.addEventListener('click', () => updateQuantity(index, -1));
      const quantity = document.createElement('span');
      quantity.textContent = String(item.qty);
      const increase = document.createElement('button');
      increase.type = 'button';
      increase.textContent = '+';
      increase.setAttribute('aria-label', `Increase quantity of ${product.name}`);
      increase.addEventListener('click', () => updateQuantity(index, 1));
      controls.append(decrease, quantity, increase);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-item';
      remove.textContent = 'Remove';
      remove.addEventListener('click', () => removeItem(index));
      copy.append(title, size, controls, remove);
      const price = document.createElement('strong');
      price.textContent = money(product.price * item.qty);
      row.append(image, copy, price);
      container.append(row);
    });
    updateSummary();
  }

  function updateSummary() {
    const total = subtotal();
    setText('[data-subtotal]', money(total));
    setText('[data-delivery]', total >= 1500 ? 'Free' : 'Calculated at checkout');
    setText('[data-total]', money(total));
    const target = document.querySelector('[data-checkout-items]');
    if (target) {
      target.replaceChildren();
      state.cart.forEach(item => {
        const product = getProduct(item);
        const row = document.createElement('p');
        row.className = 'summary-item';
        const name = document.createElement('span');
        name.textContent = `${product.name} × ${item.qty}`;
        const price = document.createElement('strong');
        price.textContent = money(product.price * item.qty);
        row.append(name, price);
        target.append(row);
      });
    }
  }

  async function updateQuantity(index, delta) {
    const item = state.cart[index];
    if (!item) return;
    item.qty += delta;
    if (item.qty < 1) state.cart.splice(index, 1);
    save();
    renderCart();
    if (state.cartId) {
      try {
        await apiWrite(item.qty > 0 ? 'cart_update' : 'cart_remove', {
          cart_id: state.cartId,
          product_id: Number(item.id),
          quantity: Math.max(0, item.qty)
        });
      } catch (error) {
        message(`Your bag is saved locally, but the store could not sync the change: ${error.message}`);
      }
    }
  }

  async function removeItem(index) {
    const [item] = state.cart.splice(index, 1);
    if (!item) return;
    save();
    renderCart();
    if (state.cartId) {
      try {
        await apiWrite('cart_remove', { cart_id: state.cartId, product_id: Number(item.id) });
      } catch (error) {
        message(`Your bag is saved locally, but the store could not sync the change: ${error.message}`);
      }
    }
  }

  async function submitCheckout(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity() || !state.cart.length) return;
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    message('Connecting to secure checkout…');
    const data = new FormData(form);
    const customer = {
      name: `${data.get('first_name')} ${data.get('last_name')}`.trim(),
      email: data.get('email'),
      phone: data.get('phone') || '',
      address: `${data.get('street')}, ${data.get('city')}, ${data.get('postal_code')}`
    };
    try {
      const cartId = await ensureRemoteCart();
      const checkout = await apiWrite('checkout_create', { cart_id: cartId, return_url: new URL('order.html', location.href).href });
      const sessionId = checkout && (checkout.session_id || checkout.checkout_session_id || checkout.id);
      if (checkout && checkout.checkout_url) {
        location.assign(checkout.checkout_url);
        return;
      }
      if (!sessionId) throw new Error('Secure checkout is not enabled for this store. Please contact us before placing an order.');
      const result = await apiWrite('checkout_complete', {
        session_id: sessionId,
        customer_name: customer.name,
        customer_email: customer.email,
        customer_phone: customer.phone,
        customer_address: customer.address
      });
      const orderId = result && (result.id || result.order_id);
      if (!orderId) throw new Error('The payment provider did not confirm an order. Your bag has been kept.');
      state.orders.unshift({ id: String(orderId), total: Number(result.total || subtotal()), status: result.status || 'Order placed' });
      state.cart = [];
      state.cartId = null;
      save();
      location.assign(`order.html?id=${encodeURIComponent(orderId)}`);
    } catch (error) {
      message(error.message);
      submit.disabled = false;
    }
  }

  function renderOrder() {
    const orderId = new URLSearchParams(location.search).get('id');
    const order = state.orders.find(item => item.id === orderId);
    setText('[data-order-message]', order
      ? `Order #${order.id} · ${order.status} · ${money(order.total)}`
      : 'Order details are not stored in this browser. Check your confirmation email or contact the store with your order number.');
  }

  async function trackOrder(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const output = form.querySelector('[data-track-message]');
    const data = new FormData(form);
    const orderId = String(data.get('order_id') || '').trim();
    const email = String(data.get('email') || '').trim();
    output.textContent = 'Looking up your order…';
    try {
      const orders = listOf(await apiRequest('orders', {}, { email }));
      const order = orders.find(item => String(item.id || item.order_id || item.order_number || '').toLowerCase() === orderId.toLowerCase());
      output.textContent = order
        ? `Order #${orderId}: ${order.status || 'Status update unavailable'}${order.tracking_code ? ` · Tracking ${order.tracking_code}` : ''}`
        : 'No matching order was found. Check the order number and email, or contact us for help.';
    } catch (error) {
      output.textContent = `We could not look up this order: ${error.message}`;
    }
  }

  function setupInteractions() {
    const sort = document.querySelector('[data-sort-products]');
    if (sort) sort.addEventListener('change', () => {
      const ordered = [...products];
      if (sort.value === 'price-low') ordered.sort((a, b) => a.price - b.price);
      if (sort.value === 'price-high') ordered.sort((a, b) => b.price - a.price);
      renderProducts(filterProducts(ordered));
    });
    const search = document.querySelector('[data-shop-search]');
    if (search) {
      search.value = new URLSearchParams(location.search).get('q') || '';
      search.addEventListener('input', () => renderProducts(filterProducts(products)));
    }
    const addButton = document.querySelector('[data-add-to-bag]');
    if (addButton) addButton.addEventListener('click', () => {
      if (!currentProduct) return;
      addToBag(currentProduct, document.querySelector('[data-product-size]').value);
    });
    const checkoutForm = document.querySelector('[data-checkout-form]');
    if (checkoutForm) checkoutForm.addEventListener('submit', submitCheckout);
    const trackForm = document.querySelector('[data-track-order]');
    if (trackForm) trackForm.addEventListener('submit', trackOrder);
  }

  function filterProducts(list) {
    if (document.body.dataset.page !== 'shop') return list;
    const params = new URLSearchParams(location.search);
    const category = params.get('category') || '';
    const searchInput = document.querySelector('[data-shop-search]');
    const query = searchInput ? searchInput.value : params.get('q') || '';
    setText('[data-shop-title]', category || (query ? 'Search results' : 'Shop all'));
    const categoryTerm = category.toLowerCase();
    const searchTerm = query.trim().toLowerCase();
    return list.filter(product => {
      const inCategory = !categoryTerm || String(product.category).toLowerCase().includes(categoryTerm);
      const text = `${product.name} ${product.category} ${product.description}`.toLowerCase();
      return inCategory && (!searchTerm || text.includes(searchTerm));
    });
  }

  async function initialize() {
    document.querySelectorAll('[data-year]').forEach(element => { element.textContent = String(new Date().getFullYear()); });
    updateCartCount();
    renderSideCart();
    setupInteractions();
    const page = document.body.dataset.page;
    if (!['home', 'shop', 'product', 'bag', 'checkout'].includes(page)) {
      status('Hastings Ego');
      if (page === 'order') renderOrder();
      return;
    }
    let liveCatalog = false;
    try {
      const [response, categoryResponse] = await Promise.all([
        apiRequest('products'),
        config.apiKey ? apiRequest('categories').catch(error => {
          console.warn('Product categories could not be loaded.', error);
          return [];
        }) : Promise.resolve([])
      ]);
      const categoryNames = new Map(listOf(categoryResponse).map(category => [String(category.id), category.name]));
      products = listOf(response).map(productFromApi);
      products.forEach(product => {
        if (product.categoryId && categoryNames.has(product.categoryId)) {
          product.category = categoryNames.get(product.categoryId);
        }
      });
      if (!products.length) throw new Error('The store has no products available.');
      cacheCatalog(products);
      liveCatalog = true;
      status(`Hastings Ego · ${products.length} products`);
    } catch (error) {
      console.error('Storefront could not load.', error);
      if (products.length) status(`Offline · showing ${products.length} saved products`, true);
      else showError(`We could not load the store: ${error.message} Check your connection or contact us for help.`);
    }

    if (page === 'home' || page === 'shop') renderProducts(filterProducts(products));
    if (page === 'product') {
      const id = new URLSearchParams(location.search).get('id');
      let product = products.find(item => item.id === id);
      if (!product && id && liveCatalog) {
        try {
          product = productFromApi(await apiRequest('product', {}, { id }), products.length);
          products.push(product);
        } catch (error) {
          showError(`This product could not be loaded: ${error.message}`);
        }
      }
      if (product) renderProductPage(product);
      else if (!document.querySelector('[data-page-error]:not([hidden])')) showError('This product is not available in the saved catalog.');
    }
    if (page === 'bag' || page === 'checkout') {
      if (page === 'checkout' && !state.cart.length) {
        location.replace('bag.html');
        return;
      }
      renderCart();
    }
    if (page === 'order') renderOrder();
  }

  initialize();
})();
