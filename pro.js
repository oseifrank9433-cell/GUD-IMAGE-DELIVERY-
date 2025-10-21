document.addEventListener("DOMContentLoaded", () => {
  const LS_PRODUCTS = "gud_products";
  const LS_CART = "gud_cart";
  const LS_ORDERS = "gud_orders";

  const productList = document.getElementById("productList");
  const ordersSection = document.getElementById("ordersSection");
  const ordersList = document.getElementById("ordersList");
  const checkoutModal = document.getElementById("checkoutModal");
  const checkoutForm = document.getElementById("checkoutForm");
  const closeModal = document.getElementById("closeModal");
  const cartSidebar = document.getElementById("cartSidebar");
  const cartList = document.getElementById("cartList");
  const cartBtn = document.getElementById("cartBtn");
  const closeCart = document.getElementById("closeCart");
  const clearCart = document.getElementById("clearCart");
  const checkoutBtn = document.getElementById("checkoutBtn");
  const cartTotal = document.getElementById("cartTotal");
  const cartCount = document.getElementById("cartCount");
  const toast = document.getElementById("toast");
  const viewOrders = document.getElementById("viewOrders");
  const homeLink = document.getElementById("homeLink");
  const productsLink = document.getElementById("productsLink");
  const searchInput = document.getElementById("searchInput");
  const categoryTabs = document.querySelectorAll(".tab");

  let products = [];
  let cart = [];
  let activeCategory = "All";
  let searchTerm = "";

  // Load Products
  function loadProducts() {
    const stored = JSON.parse(localStorage.getItem(LS_PRODUCTS) || "[]");
    if (stored.length > 0) products = stored;
    else {
      products = [
        { id: "p1", name: "Gari Mix", price: 25, category: "Food", img: "https://images.unsplash.com/photo-1604909052621-79f6f3b0b5db?q=80&w=800&auto=format&fit=crop" },
        { id: "p2", name: "Rice 5kg", price: 60, category: "Food", img: "https://images.unsplash.com/photo-1586201375761-83865001e17e?q=80&w=800&auto=format&fit=crop" },
        { id: "p3", name: "Detergent", price: 30, category: "Cleaning", img: "https://images.unsplash.com/photo-1617137968427-85924c8009ba?q=80&w=800&auto=format&fit=crop" },
        { id: "p4", name: "Shower Gel", price: 18, category: "Personal Care", img: "https://images.unsplash.com/photo-1619944799967-0a7bdfaa1a5d?q=80&w=800&auto=format&fit=crop" },
        { id: "p5", name: "Air Freshener", price: 15, category: "Home", img: "https://images.unsplash.com/photo-1616627455116-8b9e1e45b9e1?q=80&w=800&auto=format&fit=crop" },
        { id: "p6", name: "Toothpaste", price: 12, category: "Personal Care", img: "https://images.unsplash.com/photo-1588776814546-887e869e3e70?q=80&w=800&auto=format&fit=crop" },
      ];
      localStorage.setItem(LS_PRODUCTS, JSON.stringify(products));
    }
  }

  // Render Products
  function renderProducts() {
    productList.innerHTML = "";
    const filtered = products.filter(p => {
      const catMatch = activeCategory === "All" || p.category === activeCategory;
      const searchMatch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
      return catMatch && searchMatch;
    });
    if (filtered.length === 0) {
      productList.innerHTML = "<p>No products found.</p>";
      return;
    }

    filtered.forEach(p => {
      const card = document.createElement("div");
      card.className = "product-card";
      card.innerHTML = `
        <img src="${p.img}" alt="${p.name}">
        <h3>${p.name}</h3>
        <p class="category">${p.category}</p>
        <p class="price">₵${p.price.toFixed(2)}</p>
        <button class="btn primary" data-id="${p.id}">Add to Cart</button>
      `;
      card.querySelector("button").addEventListener("click", () => addToCart(p.id));
      productList.appendChild(card);
    });
  }

  // Cart Functions
  function loadCart() {
    cart = JSON.parse(localStorage.getItem(LS_CART) || "[]");
    renderCart();
  }

  function saveCart() {
    localStorage.setItem(LS_CART, JSON.stringify(cart));
    renderCart();
  }

  function addToCart(id) {
    const item = cart.find(i => i.id === id);
    if (item) item.qty++;
    else {
      const product = products.find(p => p.id === id);
      if (!product) return;
      cart.push({ ...product, qty: 1 });
    }
    saveCart();
    showToast("Item added to cart");
  }

  function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
    saveCart();
  }

  function renderCart() {
    cartList.innerHTML = "";
    if (cart.length === 0) {
      cartList.innerHTML = "<p>Your cart is empty.</p>";
      cartTotal.textContent = "₵0.00";
      cartCount.textContent = "0";
      return;
    }
    cart.forEach(item => {
      const div = document.createElement("div");
      div.className = "cart-item";
      div.innerHTML = `
        <div class="cart-info">
          <img src="${item.img}" alt="">
          <div>
            <h4>${item.name}</h4>
            <p>₵${item.price.toFixed(2)}</p>
          </div>
        </div>
        <div class="cart-actions">
          <button class="qty-btn" onclick="changeQty('${item.id}', -1)">-</button>
          <span>${item.qty}</span>
          <button class="qty-btn" onclick="changeQty('${item.id}', 1)">+</button>
        </div>
      `;
      cartList.appendChild(div);
    });
    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    cartTotal.textContent = `₵${total.toFixed(2)}`;
    cartCount.textContent = cart.length;
  }

  // Checkout & Orders
  checkoutForm.addEventListener("submit", e => {
    e.preventDefault();
    if (cart.length === 0) return showToast("Cart is empty!");
    const name = document.getElementById("fullName").value;
    const phone = document.getElementById("phone").value;
    const address = document.getElementById("address").value;

    const orders = JSON.parse(localStorage.getItem(LS_ORDERS) || "[]");
    const newOrder = {
      id: "ORD-" + Math.floor(Math.random() * 10000),
      date: new Date().toLocaleString(),
      items: cart,
      total: cart.reduce((s, i) => s + i.price * i.qty, 0),
      customer: { name, phone, address },
      status: "Pending",
    };
    orders.push(newOrder);
    localStorage.setItem(LS_ORDERS, JSON.stringify(orders));

    cart = [];
    saveCart();
    renderOrders();
    checkoutModal.setAttribute("aria-hidden", "true");
    showToast("Order placed successfully!");

    // Demo status update simulation
    simulateStatus(newOrder.id);
  });

  function simulateStatus(orderId) {
    setTimeout(() => updateStatus(orderId, "Processing"), 4000);
    setTimeout(() => updateStatus(orderId, "Out for Delivery"), 8000);
    setTimeout(() => updateStatus(orderId, "Delivered"), 12000);
  }

  function updateStatus(orderId, status) {
    const orders = JSON.parse(localStorage.getItem(LS_ORDERS) || "[]");
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    order.status = status;
    localStorage.setItem(LS_ORDERS, JSON.stringify(orders));
    renderOrders();
  }

  function renderOrders() {
    ordersList.innerHTML = "";
    const orders = JSON.parse(localStorage.getItem(LS_ORDERS) || "[]");
    if (orders.length === 0) {
      ordersList.innerHTML = "<p>No orders yet.</p>";
      return;
    }
    orders.slice().reverse().forEach(order => {
      const div = document.createElement("div");
      div.className = "order-card";
      div.innerHTML = `
        <h4>${order.id}</h4>
        <small>${order.date}</small>
        <div class="order-status ${order.status.toLowerCase()}">Status: ${order.status}</div>
        <div class="order-items">
          ${order.items.map(i => `• ${i.name} × ${i.qty}`).join("<br>")}
        </div>
        <div class="order-total">Total: ₵${order.total.toFixed(2)}</div>
      `;
      ordersList.appendChild(div);
    });
  }

  // UI Controls
  cartBtn.addEventListener("click", () => cartSidebar.setAttribute("aria-hidden", "false"));
  closeCart.addEventListener("click", () => cartSidebar.setAttribute("aria-hidden", "true"));
  clearCart.addEventListener("click", () => { cart = []; saveCart(); });
  checkoutBtn.addEventListener("click", () => checkoutModal.setAttribute("aria-hidden", "false"));
  closeModal.addEventListener("click", () => checkoutModal.setAttribute("aria-hidden", "true"));

  viewOrders.addEventListener("click", () => {
    document.querySelector(".content-area").style.display = "none";
    ordersSection.style.display = "block";
    renderOrders();
  });
  homeLink.addEventListener("click", () => {
    ordersSection.style.display = "none";
    document.querySelector(".content-area").style.display = "block";
  });
  productsLink.addEventListener("click", () => {
    ordersSection.style.display = "none";
    document.querySelector(".content-area").style.display = "block";
  });

  // Search + Filter
  searchInput.addEventListener("input", e => {
    searchTerm = e.target.value;
    renderProducts();
  });
  categoryTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      categoryTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      activeCategory = tab.dataset.category;
      renderProducts();
    });
  });

  // Toast
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2500);
  }

  // Init
  loadProducts();
  loadCart();
  renderProducts();
  renderOrders();
});
