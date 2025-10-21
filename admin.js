(function(){
  const PASSWORD = 'admin123';
  const LS_PRODUCTS = 'gud_products';
  const LS_ORDERS = 'gud_orders';
  const LOGIN_FLAG = 'gud_admin_logged_in';

  const loginScreen = document.getElementById('loginScreen');
  const dashboard = document.getElementById('dashboard');
  const loginBtn = document.getElementById('loginBtn');
  const adminPassword = document.getElementById('adminPassword');
  const logoutBtn = document.getElementById('logoutBtn');
  const navBtns = document.querySelectorAll('.nav-btn');
  const viewTitle = document.getElementById('viewTitle');
  const yearAdmin = document.getElementById('yearAdmin');

  const viewSummary = document.getElementById('viewSummary');
  const viewProducts = document.getElementById('viewProducts');
  const viewOrders = document.getElementById('viewOrders');

  const totalProductsEl = document.getElementById('totalProducts');
  const totalOrdersEl = document.getElementById('totalOrders');
  const totalRevenueEl = document.getElementById('totalRevenue');
  const recentOrdersList = document.getElementById('recentOrdersList');

  const productsTable = document.getElementById('productsTable');
  const addProductBtn = document.getElementById('addProductBtn');
  const productModal = document.getElementById('productModal');
  const prodName = document.getElementById('prodName');
  const prodPrice = document.getElementById('prodPrice');
  const prodImage = document.getElementById('prodImage');
  const prodCategory = document.getElementById('prodCategory');
  const saveProductBtn = document.getElementById('saveProductBtn');
  const cancelProductBtn = document.getElementById('cancelProductBtn');
  const productModalTitle = document.getElementById('productModalTitle');

  const ordersTable = document.getElementById('ordersTable');
  const clearOrdersBtn = document.getElementById('clearOrdersBtn');
  const confirmModal = document.getElementById('confirmModal');
  const confirmText = document.getElementById('confirmText');
  const confirmYes = document.getElementById('confirmYes');
  const confirmNo = document.getElementById('confirmNo');

  yearAdmin.textContent = new Date().getFullYear();

  // State
  let products = [];
  let orders = [];
  let editingProductId = null;
  let pendingConfirm = null;

  // Utilities
  function lsGet(key, fallback){
    try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; }
    catch(e){ return fallback; }
  }
  function lsSet(key, value){ localStorage.setItem(key, JSON.stringify(value)); }

  function formatMoney(v){ return '₵' + Number(v).toFixed(2); }
  function genId(prefix='p'){ return prefix + Math.random().toString(36).slice(2,9); }

  // Initial seed: if no products stored, create default set (so admin sees something)
  function seedProductsIfNeeded(){
    const existing = lsGet(LS_PRODUCTS, null);
    if(!existing || existing.length === 0){
      const sample = [
        { id: 'p1', name: 'Gari Mix', price: 25.00, img: 'https://images.unsplash.com/photo-1604909052621-79f6f3b0b5db?q=80&w=800&auto=format&fit=crop', category: 'Food' },
        { id: 'p2', name: 'Shower Gel', price: 18.00, img: 'https://images.unsplash.com/photo-1619944799967-0a7bdfaa1a5d?q=80&w=800&auto=format&fit=crop', category: 'Personal Care' },
        { id: 'p3', name: 'Hand Wash', price: 12.00, img: 'https://images.unsplash.com/photo-1590642912557-efb5f88e9a8d?q=80&w=800&auto=format&fit=crop', category: 'Personal Care' },
        { id: 'p4', name: 'Dettol', price: 30.00, img: 'https://images.unsplash.com/photo-1583947582886-9a4f97b38898?q=80&w=800&auto=format&fit=crop', category: 'Cleaning' },
      ];
      lsSet(LS_PRODUCTS, sample);
    }
  }

  function loadState(){
    products = lsGet(LS_PRODUCTS, []);
    orders = lsGet(LS_ORDERS, []);
  }

  function saveProducts(){
    lsSet(LS_PRODUCTS, products);
    // notify other windows (some browsers won't fire storage in same tab)
    window.dispatchEvent(new Event('storage'));
  }

  function saveOrders(){
    lsSet(LS_ORDERS, orders);
  }

  // Renders
  function renderSummary(){
    totalProductsEl.textContent = products.length;
    totalOrdersEl.textContent = orders.length;
    const revenue = orders.reduce((s,o)=> s + Number(o.total || 0), 0);
    totalRevenueEl.textContent = formatMoney(revenue);

    recentOrdersList.innerHTML = '';
    const recent = orders.slice().reverse().slice(0,5);
    if(recent.length === 0){
      recentOrdersList.innerHTML = '<div class="muted">No orders yet</div>';
      return;
    }
    recent.forEach(o=>{
      const d = document.createElement('div');
      d.className = 'row';
      d.innerHTML = `<div class="meta"><div class="name">${o.order_id} — ${o.customer?.name || 'Customer'}</div><div class="sub">${o.time}</div></div><div><strong>${formatMoney(o.total)}</strong></div>`;
      recentOrdersList.appendChild(d);
    });
  }

  function renderProducts(){
    productsTable.innerHTML = '';
    if(products.length === 0){ productsTable.innerHTML = '<div class="muted">No products created yet.</div>'; return; }
    products.forEach(p=>{
      const r = document.createElement('div'); r.className = 'row';
      r.innerHTML = `<div class="thumb"><img src="${p.img || ''}" alt="${p.name}" onerror="this.style.opacity=0.4"/></div>
        <div class="meta"><div class="name">${p.name}</div><div class="sub">${p.category || ''} · ${formatMoney(p.price)}</div></div>
        <div class="actions">
          <button class="btn secondary small edit" data-id="${p.id}">Edit</button>
          <button class="btn secondary small del" data-id="${p.id}">Delete</button>
        </div>`;
      productsTable.appendChild(r);
    });

    // attach buttons
    document.querySelectorAll('.edit').forEach(b=>{
      b.addEventListener('click',()=>{ openEditProduct(b.dataset.id); });
    });
    document.querySelectorAll('.del').forEach(b=>{
      b.addEventListener('click',()=>{ confirmAction(`Delete product?`, ()=>{ deleteProduct(b.dataset.id); }); });
    });
  }

  function renderOrders(){
    ordersTable.innerHTML = '';
    if(orders.length === 0){ ordersTable.innerHTML = '<div class="muted">No orders yet.</div>'; return; }
    orders.slice().reverse().forEach(o=>{
      const r = document.createElement('div'); r.className = 'row';
      r.innerHTML = `<div class="meta"><div class="name">${o.order_id} — ${o.customer?.name || 'Customer'}</div><div class="sub">${o.time} · ${o.customer?.phone || ''}</div>
        <div class="sub" style="margin-top:6px">${o.items.map(i=>`${i.qty}× ${i.name}`).join(' · ')}</div></div>
        <div><div style="text-align:right"><strong>${formatMoney(o.total)}</strong></div>
        <div class="actions" style="margin-top:8px">
          <button class="btn secondary small del-order" data-id="${o.id}">Delete</button>
        </div></div>`;
      ordersTable.appendChild(r);
    });

    document.querySelectorAll('.del-order').forEach(b=>{
      b.addEventListener('click',()=>{ confirmAction('Delete this order?', ()=>{ deleteOrderById(b.dataset.id); }); });
    });
  }

  // CRUD
  function addProduct(data){
    const p = { id: genId('p'), name: data.name, price: Number(data.price), img: data.img, category: data.category };
    products.push(p); saveProducts(); renderProducts(); renderSummary();
  }

  function openEditProduct(id){
    const p = products.find(x=>x.id===id);
    if(!p) return;
    editingProductId = id;
    productModalTitle.textContent = 'Edit Product';
    prodName.value = p.name;
    prodPrice.value = p.price;
    prodImage.value = p.img;
    prodCategory.value = p.category || '';
    productModal.classList.remove('hidden');
  }

  function saveEditedProduct(){
    const p = products.find(x=>x.id===editingProductId);
    if(!p) return;
    p.name = prodName.value.trim() || p.name;
    p.price = Number(prodPrice.value) || p.price;
    p.img = prodImage.value.trim() || p.img;
    p.category = prodCategory.value.trim();
    editingProductId = null;
    productModal.classList.add('hidden');
    saveProducts(); renderProducts(); renderSummary();
  }

  function deleteProduct(id){
    products = products.filter(p=>p.id !== id);
    saveProducts(); renderProducts(); renderSummary();
  }

  function deleteOrderById(id){
    orders = orders.filter(o=>String(o.id) !== String(id));
    saveOrders(); renderOrders(); renderSummary();
  }

  // Confirm modal helper
  function confirmAction(message, cb){
    pendingConfirm = cb;
    confirmText.textContent = message;
    confirmModal.classList.remove('hidden');
  }
  confirmYes.addEventListener('click', ()=>{ if(pendingConfirm) pendingConfirm(); pendingConfirm=null; confirmModal.classList.add('hidden'); });
  confirmNo.addEventListener('click', ()=>{ pendingConfirm=null; confirmModal.classList.add('hidden'); });

  // Orders clear
  clearOrdersBtn.addEventListener('click', ()=>{ confirmAction('Clear ALL orders?', ()=>{ orders=[]; saveOrders(); renderOrders(); renderSummary(); }); });

  // Product modal handlers
  addProductBtn.addEventListener('click', ()=>{ editingProductId = null; productModalTitle.textContent = 'Add Product'; prodName.value=''; prodPrice.value=''; prodImage.value=''; prodCategory.value=''; productModal.classList.remove('hidden'); });
  cancelProductBtn.addEventListener('click', ()=>{ productModal.classList.add('hidden'); editingProductId = null; });
  saveProductBtn.addEventListener('click', ()=>{
    const data = { name: prodName.value.trim(), price: prodPrice.value, img: prodImage.value.trim(), category: prodCategory.value.trim() };
    if(!data.name || !data.price){ alert('Please provide at least name and price'); return; }
    if(editingProductId) saveEditedProduct(); else addProduct(data);
    productModal.classList.add('hidden');
  });

  // Login
  function showDashboard(){
    loginScreen.classList.add('hidden');
    dashboard.classList.remove('hidden');
    renderAll();
  }

  function hideDashboard(){
    loginScreen.classList.remove('hidden');
    dashboard.classList.add('hidden');
  }

  loginBtn.addEventListener('click', ()=>{
    const val = adminPassword.value.trim();
    if(val === PASSWORD){
      localStorage.setItem(LOGIN_FLAG, '1');
      showDashboard();
    } else {
      alert('Incorrect password');
    }
  });

  logoutBtn.addEventListener('click', ()=>{
    localStorage.removeItem(LOGIN_FLAG);
    hideDashboard();
  });

  // Navigation
  navBtns.forEach(b=>{
    b.addEventListener('click', ()=>{
      navBtns.forEach(n=>n.classList.remove('active'));
      b.classList.add('active');
      const view = b.dataset.view;
      viewTitle.textContent = b.textContent;
      [viewSummary, viewProducts, viewOrders].forEach(v=>v.classList.add('hidden'));
      if(view === 'summary') viewSummary.classList.remove('hidden');
      if(view === 'products') viewProducts.classList.remove('hidden');
      if(view === 'orders') viewOrders.classList.remove('hidden');
    });
  });

  // Render everything
  function renderAll(){
    seedProductsIfNeeded();
    loadState();
    renderProducts();
    renderOrders();
    renderSummary();
  }

  // Auto-check login state
  if(localStorage.getItem(LOGIN_FLAG)){
    showDashboard();
  } else {
    hideDashboard();
  }

  // expose storage sync: when other page modifies storage, re-load state
  window.addEventListener('storage', ()=>{
    loadState(); renderAll();
  });

  // Initialize
  renderAll();

})();
