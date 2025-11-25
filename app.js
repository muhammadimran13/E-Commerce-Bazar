let products = [];

async function loadProducts() {
  try {
    const response = await fetch('products.json');
    const data = await response.json();
    products = data.products;
    updateCartCount();
    router();
  } catch (error) {
    console.error('Error loading products:', error);
    selectors.root.innerHTML = '<div class="card empty-state"><p>Error loading products. Please refresh the page.</p></div>';
  }
}

const selectors = {
  root: document.getElementById('app-root'),
  cartCount: document.getElementById('cart-count'),
};

const state = {
  filters: {
    category: '',
    minPrice: 0,
    maxPrice: 10000,
    rating: 0,
    search: '',
    pricePreset: '',
  },
  cart: loadFromStorage('ecom-cart') ?? [],
  orders: loadFromStorage('ecom-orders') ?? [],
};

function loadFromStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function saveToStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function navigateTo(hash) {
  window.location.hash = hash;
}

function setCart(cart) {
  state.cart = cart;
  saveToStorage('ecom-cart', cart);
  updateCartCount();
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('show');
  }, 10);
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

function addToCart(productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) {
    return;
  }
  const existing = state.cart.find((item) => item.productId === productId);
  let nextCart;
  if (existing) {
    nextCart = state.cart.map((item) =>
      item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item
    );
  } else {
    nextCart = [
      ...state.cart,
      {
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        image: product.image,
      },
    ];
  }
  setCart(nextCart);
  showToast(`✓ ${product.name} added to cart!`);
}

function updateCartCount() {
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  selectors.cartCount.textContent = count;
}

function filterProducts(list, filters) {
  return list
    .filter((p) => (!filters.category ? true : p.category === filters.category))
    .filter((p) => p.price >= filters.minPrice && p.price <= filters.maxPrice)
    .filter((p) => (filters.rating ? p.rating >= filters.rating : true))
    .filter((p) => {
      if (!filters.search) return true;
      const q = filters.search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
}

function renderHome() {
  const filtered = filterProducts(products, state.filters);
  const categories = [...new Set(products.map((p) => p.category))];
  selectors.root.innerHTML = `
    <section class="product-layout">
      <aside class="card filters">
        <div class="filter-group">
          <label for="search">Search</label>
          <input id="search" type="search" value="${state.filters.search}" placeholder="Search products..." />
        </div>
        <div class="filter-group">
          <label>Category</label>
          <div class="chips">
            <button class="chip ${state.filters.category === '' ? 'active' : ''}" data-category="">All</button>
            ${categories
              .map(
                (cat) =>
                  `<button class="chip ${
                    state.filters.category === cat ? 'active' : ''
                  }" data-category="${cat}">${cat}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="filter-group">
          <label>Price Range (₹)</label>
          <div class="form-grid">
            <input id="min-price" type="number" min="0" value="${state.filters.minPrice}" />
            <input id="max-price" type="number" min="0" value="${state.filters.maxPrice}" />
          </div>
          <div class="chips" style="margin-top:0.75rem;">
            ${[
              { label: 'Under 1000', preset: 'under-1000', min: 0, max: 999 },
              { label: '1000 – 3000', preset: '1000-3000', min: 1000, max: 3000 },
              { label: '3000+', preset: '3000plus', min: 3000, max: 10000 },
            ]
              .map(
                (preset) => `
                <button class="chip ${state.filters.pricePreset === preset.preset ? 'active' : ''}" 
                  data-preset="${preset.preset}" data-min="${preset.min}" data-max="${preset.max}">
                  ${preset.label}
                </button>`
              )
              .join('')}
          </div>
        </div>
        <div class="filter-group">
          <label for="rating">Rating</label>
          <select id="rating">
            <option value="0">All ratings</option>
            <option value="4" ${state.filters.rating === 4 ? 'selected' : ''}>4★ & above</option>
            <option value="3" ${state.filters.rating === 3 ? 'selected' : ''}>3★ & above</option>
          </select>
        </div>
        <button class="btn btn-secondary" id="clear-filters">Clear filters</button>
      </aside>
      <section>
        <div class="section-heading" style="margin-bottom:1.5rem;">
          <h1>Explore top picks</h1>
          <p>${filtered.length} products found</p>
        </div>
        <div class="product-grid">
          ${filtered
            .map(
              (product) => `
              <article class="product-card" data-product-id="${product.id}">
                <img src="${product.image}" alt="${product.name}" />
                <h3>${product.name}</h3>
                <p class="price">₹${product.price.toLocaleString()}</p>
                <p class="rating">⭐ ${product.rating}</p>
                <button class="btn btn-primary" data-add="${product.id}">Add to Cart</button>
              </article>`
            )
            .join('')}
        </div>
      </section>
    </section>
  `;

  document.querySelectorAll('[data-category]').forEach((chip) =>
    chip.addEventListener('click', () => {
      state.filters.category = chip.dataset.category;
      renderHome();
    })
  );

  document.querySelectorAll('[data-preset]').forEach((chip) =>
    chip.addEventListener('click', () => {
      state.filters.pricePreset = chip.dataset.preset;
      state.filters.minPrice = Number(chip.dataset.min);
      state.filters.maxPrice = Number(chip.dataset.max);
      renderHome();
    })
  );

  document.getElementById('search').addEventListener('input', (e) => {
    state.filters.search = e.target.value;
    renderHome();
  });

  document.getElementById('min-price').addEventListener('change', (e) => {
    state.filters.pricePreset = '';
    state.filters.minPrice = Number(e.target.value) || 0;
    renderHome();
  });

  document.getElementById('max-price').addEventListener('change', (e) => {
    state.filters.pricePreset = '';
    state.filters.maxPrice = Number(e.target.value) || 10000;
    renderHome();
  });

  document.getElementById('rating').addEventListener('change', (e) => {
    state.filters.rating = Number(e.target.value);
    renderHome();
  });

  document.getElementById('clear-filters').addEventListener('click', () => {
    state.filters = {
      category: '',
      minPrice: 0,
      maxPrice: 10000,
      rating: 0,
      search: '',
      pricePreset: '',
    };
    renderHome();
  });

  document.querySelectorAll('[data-add]').forEach((btn) =>
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(Number(btn.dataset.add));
    })
  );

  document.querySelectorAll('.product-card').forEach((card) =>
    card.addEventListener('click', (e) => {
      if (e.target.matches('[data-add]')) return;
      const productId = Number(card.dataset.productId);
      navigateTo(`#/product/${productId}`);
    })
  );
}

function renderProductDetails(productId) {
  const product = products.find((p) => p.id === Number(productId));
  if (!product) {
    selectors.root.innerHTML = `<div class="card empty-state">
      <p>Product not found.</p>
      <button class="btn btn-primary" onclick="navigateTo('#/')">Back to shop</button>
    </div>`;
    return;
  }

  selectors.root.innerHTML = `
    <section class="card details-layout">
      <img src="${product.image}" alt="${product.name}" />
      <div>
        <button class="btn btn-secondary" onclick="navigateTo('#/')">← Back</button>
        <h1>${product.name}</h1>
        <p class="rating">⭐ ${product.rating} rating</p>
        <p class="price">₹${product.price.toLocaleString()}</p>
        <p>${product.description}</p>
        <p><strong>Category:</strong> ${product.category}</p>
        <button class="btn btn-primary" id="add-detail-cart">Add to Cart</button>
      </div>
    </section>
  `;

  document.getElementById('add-detail-cart').addEventListener('click', () => {
    addToCart(product.id);
  });
}

function renderCartPage() {
  if (state.cart.length === 0) {
    selectors.root.innerHTML = `
      <section class="card empty-state">
        <p>Your cart is empty.</p>
        <button class="btn btn-primary" onclick="navigateTo('#/')">Start shopping</button>
      </section>`;
    return;
  }

  const rows = state.cart
    .map(
      (item) => `
        <tr data-item="${item.productId}">
          <td style="display:flex;align-items:center;gap:0.75rem;">
            <img src="${item.image}" alt="${item.name}" style="width:64px;height:64px;border-radius:0.5rem;object-fit:cover;" />
            <div>
              <p style="margin:0;font-weight:600;">${item.name}</p>
              <button class="btn btn-secondary" data-remove="${item.productId}">Remove</button>
            </div>
          </td>
          <td>₹${item.price.toLocaleString()}</td>
          <td>
            <div class="qty-controls">
              <button data-qty="${item.productId}" data-direction="-1">−</button>
              <span style="padding:0 0.75rem;font-weight:600;">${item.quantity}</span>
              <button data-qty="${item.productId}" data-direction="1">+</button>
            </div>
          </td>
          <td>₹${(item.price * item.quantity).toLocaleString()}</td>
        </tr>`
    )
    .join('');

  const subtotal = calculateSubtotal();
  const shipping = subtotal > 0 ? 99 : 0;
  const total = subtotal + shipping;

  selectors.root.innerHTML = `
    <section class="card" style="margin-bottom:2rem;">
      <h1>Shopping Cart</h1>
      <div style="overflow-x:auto;">
        <table class="cart-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
    <section class="card summary-card">
      <h2>Order Summary</h2>
      <div class="summary-row"><span>Subtotal</span><span>₹${subtotal.toLocaleString()}</span></div>
      <div class="summary-row"><span>Shipping</span><span>₹${shipping}</span></div>
      <div class="summary-row total"><span>Total</span><span>₹${total.toLocaleString()}</span></div>
      <button class="btn btn-primary" onclick="navigateTo('#/checkout')">Proceed to Checkout</button>
    </section>
  `;

  document.querySelectorAll('[data-qty]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const productId = Number(btn.dataset.qty);
      const direction = Number(btn.dataset.direction);
      const nextCart = state.cart
        .map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + direction } : item
        )
        .filter((item) => item.quantity > 0);
      setCart(nextCart);
      renderCartPage();
    })
  );

  document.querySelectorAll('[data-remove]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const productId = Number(btn.dataset.remove);
      const nextCart = state.cart.filter((item) => item.productId !== productId);
      setCart(nextCart);
      renderCartPage();
    })
  );
}

function calculateSubtotal() {
  return state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function renderCheckoutPage() {
  if (state.cart.length === 0) {
    selectors.root.innerHTML = `
      <section class="card empty-state">
        <p>Add items to cart before checking out.</p>
        <button class="btn btn-primary" onclick="navigateTo('#/')">Browse products</button>
      </section>`;
    return;
  }

  const subtotal = calculateSubtotal();
  const shipping = 99;
  const total = subtotal + shipping;

  const summaryHtml = state.cart
    .map(
      (item) => `<div class="summary-row">
          <span>${item.name} × ${item.quantity}</span>
          <span>₹${(item.price * item.quantity).toLocaleString()}</span>
        </div>`
    )
    .join('');

  selectors.root.innerHTML = `
    <section class="card">
      <h1>Checkout</h1>
      <form id="checkout-form">
        <div class="form-grid">
          <div>
            <label>Full Name</label>
            <input name="name" required />
          </div>
          <div>
            <label>Email</label>
            <input name="email" type="email" required />
          </div>
          <div>
            <label>Phone</label>
            <input name="phone" type="tel" required />
          </div>
        </div>
        <div>
          <label>Address Line</label>
          <input name="address" required />
        </div>
        <div class="form-grid">
          <div>
            <label>City</label>
            <input name="city" required />
          </div>
          <div>
            <label>Postal Code</label>
            <input name="postalCode" required />
          </div>
          <div>
            <label>Country</label>
            <input name="country" required />
          </div>
        </div>
        <div>
          <label>Payment Method</label>
          <div style="display:flex;gap:1rem;flex-wrap:wrap;">
            <label><input type="radio" name="payment" value="Cash on Delivery" required /> Cash on Delivery</label>
            <label><input type="radio" name="payment" value="Card" /> Card (dummy)</label>
          </div>
        </div>

        <div class="card summary-card" style="margin-top:1rem;">
          <h2>Order Summary</h2>
          ${summaryHtml}
          <div class="summary-row"><span>Shipping</span><span>₹${shipping}</span></div>
          <div class="summary-row total"><span>Total</span><span>₹${total.toLocaleString()}</span></div>
        </div>

        <button class="btn btn-primary" type="submit">Place Order</button>
      </form>
    </section>
  `;

  document.getElementById('checkout-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const order = {
      id: Date.now(),
      items: state.cart,
      customer: {
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
      },
      address: {
        line1: formData.get('address'),
        city: formData.get('city'),
        postalCode: formData.get('postalCode'),
        country: formData.get('country'),
      },
      paymentMethod: formData.get('payment'),
      totalAmount: total,
      status: 'Pending',
      placedAt: new Date().toISOString(),
    };
    const updatedOrders = [...state.orders, order];
    state.orders = updatedOrders;
    saveToStorage('ecom-orders', updatedOrders);
    setCart([]);
    navigateTo(`#/order-success/${order.id}`);
  });
}

function renderOrderSuccess(orderId) {
  const order = state.orders.find((o) => o.id === Number(orderId));
  if (!order) {
    selectors.root.innerHTML = `
      <section class="card empty-state">
        <p>Order not found.</p>
        <button class="btn btn-primary" onclick="navigateTo('#/')">Return Home</button>
      </section>`;
    return;
  }

  selectors.root.innerHTML = `
    <section class="card order-success">
      <h1>✅ Your order has been placed!</h1>
      <p>Order ID: <strong>${order.id}</strong></p>
      <p>Total Amount: <strong>₹${order.totalAmount.toLocaleString()}</strong></p>
      <p>Payment Method: <strong>${order.paymentMethod}</strong></p>
      <p>Shipping to: ${order.address.line1}, ${order.address.city}</p>
      <button class="btn btn-primary" onclick="navigateTo('#/')">Continue Shopping</button>
    </section>
  `;
}

function router() {
  const hash = window.location.hash || '#/';
  const [, route, param] = hash.split('/');
  switch (route) {
    case '':
      renderHome();
      break;
    case 'product':
      renderProductDetails(param);
      break;
    case 'cart':
      renderCartPage();
      break;
    case 'checkout':
      renderCheckoutPage();
      break;
    case 'order-success':
      renderOrderSuccess(param);
      break;
    default:
      renderHome();
  }
}

window.addEventListener('hashchange', router);

window.navigateTo = navigateTo;

loadProducts();

