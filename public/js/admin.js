// ===== AVIRU INDUSTRY - Admin Panel JavaScript =====

const API_URL = '';
const ADMIN_TOKEN_KEY = 'aviru_admin_token';

// ===== DOM Elements =====
const loginScreen = document.getElementById('loginScreen');



const selectAllOrders = document.getElementById('selectAllOrders');
const ordersSelectionCount = document.getElementById('ordersSelectionCount');
const ordersBulkBar = document.getElementById('ordersBulkBar');
const bulkOrderAction = document.getElementById('bulkOrderAction');
const applyBulkOrderAction = document.getElementById('applyBulkOrderAction');
const clearOrderSelection = document.getElementById('clearOrderSelection');

let selectedOrders = [];
const dashboard = document.getElementById('dashboard');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const btnLogout = document.getElementById('btnLogout');
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');
const navItems = document.querySelectorAll('.nav-item[data-section]');
const dashSections = document.querySelectorAll('.dash-section');
const sectionTitle = document.getElementById('sectionTitle');

// Products Section
const productsTableBody = document.getElementById('productsTableBody');
const productsTable = document.getElementById('productsTable');
const emptyState = document.getElementById('emptyState');
const adminSearch = document.getElementById('adminSearch');
const totalProducts = document.getElementById('totalProducts');
const availableProducts = document.getElementById('availableProducts');
const unavailableProducts = document.getElementById('unavailableProducts');

// Add Product
const addProductForm = document.getElementById('addProductForm');
const btnShowAdd = document.getElementById('btnShowAdd');
const btnCancelAdd = document.getElementById('btnCancelAdd');
const imageUpload = document.getElementById('imageUpload');
const pImage = document.getElementById('pImage');
const uploadPreview = document.getElementById('uploadPreview');

// Edit Product
const editProductForm = document.getElementById('editProductForm');
const btnCancelEdit = document.getElementById('btnCancelEdit');
const editImageUpload = document.getElementById('editImageUpload');
const eImage = document.getElementById('eImage');
const editUploadPreview = document.getElementById('editUploadPreview');

// Delete Modal
const confirmModal = document.getElementById('confirmModal');
const btnCancelDelete = document.getElementById('btnCancelDelete');
const btnConfirmDelete = document.getElementById('btnConfirmDelete');

// Toast
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');

let allProducts = [];
let deleteProductId = null;
let editProductData = null;

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  setupEventListeners();
});

// ===== Authentication =====
function checkAuth() {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token === 'aviru-admin-token-2024') {
    showDashboard();
    loadProducts();
  } else {
    showLogin();
  }
}

function showLogin() {
  loginScreen.style.display = 'flex';
  dashboard.style.display = 'none';
}

function showDashboard() {
  loginScreen.style.display = 'none';
  dashboard.style.display = 'flex';
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  try {
    const response = await fetch(`${API_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await response.json();

    if (data.success) {
      localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      loginError.textContent = '';
      showDashboard();
      loadProducts();
      showToast('Welcome back, Administrator!');
    } else {
      loginError.textContent = 'Invalid username or password';
    }
  } catch (error) {
    loginError.textContent = 'Server error. Please try again.';
  }
}

function handleLogout() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  showLogin();
  document.getElementById('username').value = '';
  document.getElementById('password').value = '';
}

// ===== Event Listeners =====
function setupEventListeners() {
  // Login
  loginForm?.addEventListener('submit', handleLogin);

  if (selectAllOrders) {
    selectAllOrders.addEventListener('change', (e) => toggleSelectAllOrders(e.target.checked));
  }

window.loadProducts = loadProducts;
  window.showToast = showToast;
}

  btnLogout?.addEventListener('click', handleLogout);

  // Mobile menu
  menuToggle?.addEventListener('click', () => {
    sidebar.classList.toggle('show');
  });

  // Navigation
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const section = item.dataset.section;
      switchSection(section);
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      sidebar.classList.remove('show');
    });
  });

  // Add product
  btnShowAdd?.addEventListener('click', () => switchSection('add'));
  btnCancelAdd?.addEventListener('click', () => switchSection('products'));
  addProductForm?.addEventListener('submit', handleAddProduct);

  // Image upload - Add
  imageUpload?.addEventListener('click', () => pImage.click());
  pImage?.addEventListener('change', (e) => handleImagePreview(e, uploadPreview));

  // Edit product
  btnCancelEdit?.addEventListener('click', () => switchSection('products'));
  editProductForm?.addEventListener('submit', handleEditProduct);

  // Image upload - Edit
  editImageUpload?.addEventListener('click', () => eImage.click());
  eImage?.addEventListener('change', (e) => handleImagePreview(e, editUploadPreview));

  // Search
  adminSearch?.addEventListener('input', debounce(() => {
    renderProductsTable();
  }, 300));

  // Delete modal
  btnCancelDelete?.addEventListener('click', () => confirmModal.classList.remove('show'));
  btnConfirmDelete?.addEventListener('click', confirmDelete);


// ===== Section Switching =====
function switchSection(sectionName) {
  dashSections.forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`${sectionName}Section`);
  if (target) target.classList.add('active');

  const titles = {
    products: 'Products Management',
    add: 'Add New Product',
    edit: 'Edit Product'
  };
  sectionTitle.textContent = titles[sectionName] || 'Dashboard';

  // Update nav
  navItems.forEach(n => {
    n.classList.toggle('active', n.dataset.section === sectionName);
  });
}

// ===== Load Products =====
async function loadProducts() {
  try {
    const response = await fetch(`${API_URL}/api/products`);
    const data = await response.json();
    // Handle both array response and object response with products property
    allProducts = Array.isArray(data) ? data : (data.products || []);
    renderProductsTable();
    updateStats();
  } catch (error) {
    showToast('Error loading products', 'error');
  }
}

// ===== Render Products Table =====
function renderProductsTable() {
  const searchTerm = adminSearch?.value.toLowerCase() || '';
  
  let filtered = allProducts;
  if (searchTerm) {
    filtered = allProducts.filter(p => 
      p.name.toLowerCase().includes(searchTerm) ||
      p.category.toLowerCase().includes(searchTerm)
    );
  }

  if (filtered.length === 0) {
    productsTable.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  productsTable.style.display = 'table';
  emptyState.style.display = 'none';

  productsTableBody.innerHTML = filtered.map(product => `
    <tr data-product-id="${product.id}">
      <td>
        ${product.image 
          ? `<img src="${product.image}" alt="${product.name}">`
          : `<div class="no-img-cell"><i class="fas fa-image"></i></div>`
        }
      </td>
      <td><strong>${product.name}</strong></td>
      <td>${product.category}</td>
      <td>₹${parseFloat(product.price).toLocaleString('en-IN')}</td>
      <td>
        <span class="status-badge ${product.available !== false ? 'status-available' : 'status-unavailable'}">
          <i class="fas fa-${product.available !== false ? 'check' : 'times'}-circle"></i>
          ${product.available !== false ? 'Available' : 'Out of Stock'}
        </span>
      </td>
      <td>
        <div class="action-btns">
          <button class="btn-edit" onclick="openEditModal('${product.id}')" title="Edit">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn-delete" onclick="openDeleteModal('${product.id}')" title="Delete">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
  

}

// ===== Update Stats =====
function updateStats() {
  totalProducts.textContent = allProducts.length;
  availableProducts.textContent = allProducts.filter(p => p.available !== false).length;
  unavailableProducts.textContent = allProducts.filter(p => p.available === false).length;
}

// ===== Add Product =====
async function handleAddProduct(e) {
  e.preventDefault();
  
  const formData = new FormData();
  formData.append('name', document.getElementById('pName').value);
  formData.append('category', document.getElementById('pCategory').value);
  formData.append('price', document.getElementById('pPrice').value);
  formData.append('description', document.getElementById('pDescription').value);
  formData.append('available', document.getElementById('pAvailable').value);
  
  const imageFile = document.getElementById('pImage').files[0];
  if (imageFile) formData.append('image', imageFile);

  try {
    const response = await fetch(`${API_URL}/api/products`, {
      method: 'POST',
      body: formData
    });
    
    if (response.ok) {
      showToast('Product added successfully!');
      addProductForm.reset();
      resetImagePreview(uploadPreview);
      await loadProducts();
      switchSection('products');
    } else {
      showToast('Error adding product', 'error');
    }
  } catch (error) {
    showToast('Server error. Please try again.', 'error');
  }
}

// ===== Edit Product =====
function openEditModal(productId) {
  const product = allProducts.find(p => p.id === productId);
  if (!product) return;

  editProductData = product;
  
  document.getElementById('eId').value = product.id;
  document.getElementById('eName').value = product.name;
  document.getElementById('eCategory').value = product.category;
  document.getElementById('ePrice').value = product.price;
  document.getElementById('eDescription').value = product.description || '';
  document.getElementById('eAvailable').value = product.available !== false ? 'true' : 'false';

  // Show current image preview
  if (product.image) {
    editUploadPreview.innerHTML = `
      <img src="${product.image}" alt="Current image">
      <p>Click to change image</p>
      <span>Leave empty to keep current image</span>
    `;
    editImageUpload.classList.add('has-image');
  } else {
    resetImagePreview(editUploadPreview);
  }

  switchSection('edit');
}

async function handleEditProduct(e) {
  e.preventDefault();
  
  const productId = document.getElementById('eId').value;
  const formData = new FormData();
  formData.append('name', document.getElementById('eName').value);
  formData.append('category', document.getElementById('eCategory').value);
  formData.append('price', document.getElementById('ePrice').value);
  formData.append('description', document.getElementById('eDescription').value);
  formData.append('available', document.getElementById('eAvailable').value);
  
  const imageFile = document.getElementById('eImage').files[0];
  if (imageFile) formData.append('image', imageFile);

  try {
    const response = await fetch(`${API_URL}/api/products/${productId}`, {
      method: 'PUT',
      body: formData
    });
    
    if (response.ok) {
      showToast('Product updated successfully!');
      editProductForm.reset();
      resetImagePreview(editUploadPreview);
      await loadProducts();
      switchSection('products');
    } else {
      showToast('Error updating product', 'error');
    }
  } catch (error) {
    showToast('Server error. Please try again.', 'error');
  }
}

// ===== Delete Product =====
function openDeleteModal(productId) {
  deleteProductId = productId;
  confirmModal.classList.add('show');
}

async function confirmDelete() {
  if (!deleteProductId) return;
  
  try {
    const response = await fetch(`${API_URL}/api/products/${deleteProductId}`, {
      method: 'DELETE'
    });
    
    if (response.ok) {
      showToast('Product deleted successfully!');
      await loadProducts();
    } else {
      showToast('Error deleting product', 'error');
    }
  } catch (error) {
    showToast('Server error. Please try again.', 'error');
  }
  
  confirmModal.classList.remove('show');
  deleteProductId = null;
}

// ===== Image Preview =====
function handleImagePreview(e, previewElement) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    previewElement.innerHTML = `
      <img src="${event.target.result}" alt="Preview">
      <p>${file.name}</p>
      <span>Click to change</span>
    `;
    previewElement.closest('.image-upload').classList.add('has-image');
  };
  reader.readAsDataURL(file);
}

function resetImagePreview(previewElement) {
  previewElement.innerHTML = `
    <i class="fas fa-cloud-upload-alt"></i>
    <p>Click or drag image here</p>
    <span>Max 5MB (JPG, PNG)</span>
  `;
  previewElement.closest('.image-upload').classList.remove('has-image');
}

// ===== Toast Notification =====
function showToast(message, type = 'success') {
  toastMessage.textContent = message;
  toast.querySelector('i').className = type === 'error' ? 'fas fa-exclamation-circle' : 'fas fa-check-circle';
  toast.querySelector('i').style.color = type === 'error' ? '#ef4444' : '#10b981';
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== ORDERS SECTION =====

const ordersTableBody = document.getElementById('ordersTableBody');
const ordersTable = document.getElementById('ordersTable');
const ordersEmptyState = document.getElementById('ordersEmptyState');
const ordersSearch = document.getElementById('ordersSearch');
const totalOrders = document.getElementById('totalOrders');
const pendingOrders = document.getElementById('pendingOrders');
const deliveredOrders = document.getElementById('deliveredOrders');
const orderDetailModal = document.getElementById('orderDetailModal');
const orderDetailBody = document.getElementById('orderDetailBody');
const btnCloseDetail = document.getElementById('btnCloseDetail');

let allOrders = [];

// Orders search
ordersSearch?.addEventListener('input', debounce(() => {
  renderOrdersTable();
}, 300));

// Order detail close
btnCloseDetail?.addEventListener('click', () => {
  orderDetailModal.classList.remove('show');
});

orderDetailModal?.addEventListener('click', (e) => {
  if (e.target === orderDetailModal) orderDetailModal.classList.remove('show');
});

async function loadOrders() {
  try {
    const response = await fetch(`${API_URL}/api/orders`);
    allOrders = await response.json();
    renderOrdersTable();
    updateOrderStats();
  } catch (error) {
    showToast('Error loading orders', 'error');
  }
}

function updateOrderStats() {
  totalOrders.textContent = allOrders.length;
  pendingOrders.textContent = allOrders.filter(o => o.status === 'Pending').length;
  deliveredOrders.textContent = allOrders.filter(o => o.status === 'Delivered').length;
}

function renderOrdersTable() {
  const searchTerm = ordersSearch?.value.toLowerCase() || '';
  
  let filtered = allOrders;
  if (searchTerm) {
    filtered = allOrders.filter(o => 
      o.id.toLowerCase().includes(searchTerm) ||
      o.customerName.toLowerCase().includes(searchTerm) ||
      o.customerEmail.toLowerCase().includes(searchTerm)
    );
  }

  if (filtered.length === 0) {
    ordersTable.style.display = 'none';
    ordersEmptyState.style.display = 'block';
    return;
  }

  ordersTable.style.display = 'table';
  ordersEmptyState.style.display = 'none';

  ordersTableBody.innerHTML = filtered.map(order => {
    const statusClass = getOrderStatusClass(order.status);
    const date = new Date(order.createdAt).toLocaleDateString('en-IN');
    return `
      <tr>
        <td><strong>${order.id}</strong></td>
        <td>
          <div class="customer-info">
            <span class="customer-name">${order.customerName}</span>
            <span class="customer-email">${order.customerEmail}</span>
          </div>
        </td>
        <td>${order.items.length} items</td>
        <td>₹${order.totalAmount.toLocaleString('en-IN')}</td>
        <td>${date}</td>
        <td>
          <span class="status-badge ${statusClass}">
            ${order.status}
          </span>
        </td>
        <td>
          <div class="action-btns">
            <button class="btn-view-order" onclick="openOrderDetail('${order.id}')" title="View Details">
              <i class="fas fa-eye"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function getOrderStatusClass(status) {
  const map = {
    'Pending': 'status-pending',
    'Processing': 'status-processing',
    'Shipped': 'status-shipped',
    'Out for Delivery': 'status-out',
    'Delivered': 'status-delivered',
    'Cancelled': 'status-cancelled'
  };
  return map[status] || 'status-pending';
}

async function openOrderDetail(orderId) {
  const order = allOrders.find(o => o.id === orderId);
  if (!order) return;

  const statusOptions = ['Pending', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];
  const statusSelect = statusOptions.map(s => 
    `<option value="${s}" ${s === order.status ? 'selected' : ''}>${s}</option>`
  ).join('');

  const itemsHtml = order.items.map(item => `
    <div class="detail-item">
      ${item.image ? `<img src="${item.image}" alt="${item.name}">` : '<div class="no-img"><i class="fas fa-image"></i></div>'}
      <div class="detail-item-info">
        <span class="detail-item-name">${item.name}</span>
        <span class="detail-item-qty">Qty: ${item.quantity}</span>
      </div>
      <span class="detail-item-price">₹${(item.price * item.quantity).toLocaleString('en-IN')}</span>
    </div>
  `).join('');

  const historyHtml = (order.statusHistory || []).map(h => `
    <div class="detail-history-item">
      <span class="detail-history-status">${h.status}</span>
      <span class="detail-history-note">${h.note}</span>
      <span class="detail-history-time">${new Date(h.timestamp).toLocaleString()}</span>
    </div>
  `).join('');

  orderDetailBody.innerHTML = `
    <div class="detail-section">
      <h4>Customer Information</h4>
      <p><strong>Name:</strong> ${order.customerName}</p>
      <p><strong>Email:</strong> ${order.customerEmail}</p>
      <p><strong>Phone:</strong> ${order.customerPhone || 'N/A'}</p>
    </div>
    <div class="detail-section">
      <h4>Delivery Address</h4>
      <p>${order.deliveryAddress.fullName}</p>
      <p>${order.deliveryAddress.phone}</p>
      <p>${order.deliveryAddress.address}</p>
      <p>${order.deliveryAddress.city} - ${order.deliveryAddress.pincode}</p>
    </div>
    <div class="detail-section">
      <h4>Order Items</h4>
      <div class="detail-items">${itemsHtml}</div>
      <div class="detail-total">
        <span>Total Amount:</span>
        <strong>₹${order.totalAmount.toLocaleString('en-IN')}</strong>
      </div>
    </div>
    <div class="detail-section">
      <h4>Update Status</h4>
      <div class="status-update-row">
        <select id="statusSelect" class="status-select">${statusSelect}</select>
        <button class="btn btn-primary" onclick="updateOrderStatus('${order.id}')">
          <i class="fas fa-sync-alt"></i> Update
        </button>
      </div>
    </div>
    <div class="detail-section">
      <h4>Status History</h4>
      <div class="detail-history">${historyHtml || '<p>No history available</p>'}</div>
    </div>
  `;

  orderDetailModal.classList.add('show');
}

async function updateOrderStatus(orderId) {
  const newStatus = document.getElementById('statusSelect').value;
  
  try {
    const response = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    
    const data = await response.json();
    
    if (data.success) {
      showToast('Order status updated successfully');
      await loadOrders();
      openOrderDetail(orderId);
    } else {
      showToast(data.error || 'Failed to update status', 'error');
    }
  } catch (error) {
    showToast('Server error. Please try again.', 'error');
  }
}

// ===== DASHBOARD SECTION =====
async function loadDashboard() {
  try {
    // Load products count
    const productsRes = await fetch(`${API_URL}/api/products`);
    const productsData = await productsRes.json();
    const products = Array.isArray(productsData) ? productsData : (productsData.products || []);
    
    // Load orders
    const ordersRes = await fetch(`${API_URL}/api/orders`);
    const orders = await ordersRes.json();
    
    // Calculate stats
    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const pendingOrdersCount = orders.filter(o => o.status === 'Pending').length;
    
    // Update dashboard stats
    document.getElementById('dashTotalProducts').textContent = products.length;
    document.getElementById('dashTotalOrders').textContent = orders.length;
    document.getElementById('dashTotalRevenue').textContent = '₹' + totalRevenue.toLocaleString('en-IN');
    document.getElementById('dashPendingOrders').textContent = pendingOrdersCount;
    
    // Render recent orders (last 5)
    const recentOrdersList = document.getElementById('recentOrdersList');
    if (orders.length === 0) {
      recentOrdersList.innerHTML = '<p class="text-center">No orders yet</p>';
    } else {
      const recentOrders = orders.slice(0, 5);
      recentOrdersList.innerHTML = recentOrders.map(order => `
        <div class="recent-order-item">
          <div class="recent-order-info">
            <strong>${order.id}</strong>
            <span>${order.customerName}</span>
          </div>
          <div class="recent-order-meta">
            <span class="order-amount">₹${order.totalAmount.toLocaleString('en-IN')}</span>
            <span class="status-badge status-${order.status.toLowerCase().replace(' ', '-')}">${order.status}</span>
          </div>
        </div>
      `).join('');
    }
    
    // Render top products (by order frequency)
    const productCounts = {};
    orders.forEach(order => {
      order.items.forEach(item => {
        productCounts[item.productId] = (productCounts[item.productId] || 0) + item.quantity;
      });
    });
    
    const topProductsList = document.getElementById('topProductsList');
    const sortedProducts = Object.entries(productCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    
    if (sortedProducts.length === 0) {
      topProductsList.innerHTML = '<p class="text-center">No sales data yet</p>';
    } else {
      topProductsList.innerHTML = sortedProducts.map(([productId, count]) => {
        const product = products.find(p => p.id === productId);
        return product ? `
          <div class="top-product-item">
            <span class="product-name">${product.name}</span>
            <span class="product-sales">${count} sold</span>
          </div>
        ` : '';
      }).join('');
    }
  } catch (error) {
    console.error('Error loading dashboard:', error);
  }
}

// ===== ANALYTICS SECTION =====
let revenueChart, statusChart, categoryChart, topProductsChart;

async function loadAnalytics() {
  try {
    const ordersRes = await fetch(`${API_URL}/api/orders`);
    const orders = await ordersRes.json();
    
    const productsRes = await fetch(`${API_URL}/api/products`);
    const productsData = await productsRes.json();
    const products = Array.isArray(productsData) ? productsData : (productsData.products || []);
    
    // Calculate analytics
    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const totalItems = orders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0);
    const avgOrder = orders.length > 0 ? totalRevenue / orders.length : 0;
    
    // Update analytics stats
    document.getElementById('analyticsTotalRevenue').textContent = '₹' + totalRevenue.toLocaleString('en-IN');
    document.getElementById('analyticsAvgOrder').textContent = '₹' + avgOrder.toLocaleString('en-IN');
    document.getElementById('analyticsTotalItems').textContent = totalItems;
    document.getElementById('analyticsConversion').textContent = orders.length + ' orders';
    
    // Destroy existing charts
    if (revenueChart) revenueChart.destroy();
    if (statusChart) statusChart.destroy();
    if (categoryChart) categoryChart.destroy();
    if (topProductsChart) topProductsChart.destroy();
    
    // Revenue Chart (Line)
    const ctxRevenue = document.getElementById('revenueChart').getContext('2d');
    revenueChart = new Chart(ctxRevenue, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
          label: 'Revenue',
          data: orders.map(o => o.totalAmount),
          borderColor: '#1e3a8a',
          backgroundColor: 'rgba(30, 58, 138, 0.1)',
          fill: true,
          tension: 0.4
        }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
    
    // Status Chart (Doughnut)
    const statusCounts = {};
    orders.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });
    const ctxStatus = document.getElementById('statusChart').getContext('2d');
    statusChart = new Chart(ctxStatus, {
      type: 'doughnut',
      data: {
        labels: Object.keys(statusCounts),
        datasets: [{
          data: Object.values(statusCounts),
          backgroundColor: ['#f59e0b', '#3b82f6', '#10b981', '#ef4444']
        }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
    
    // Category Sales Chart (Bar)
    const categorySales = {};
    orders.forEach(order => {
      order.items.forEach(item => {
        const product = products.find(p => p.id === item.productId);
        if (product) {
          categorySales[product.category] = (categorySales[product.category] || 0) + item.quantity;
        }
      });
    });
    const ctxCategory = document.getElementById('categoryChart').getContext('2d');
    categoryChart = new Chart(ctxCategory, {
      type: 'bar',
      data: {
        labels: Object.keys(categorySales),
        datasets: [{
          label: 'Items Sold',
          data: Object.values(categorySales),
          backgroundColor: '#8b5cf6'
        }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
    
    // Top Products Chart (Horizontal Bar)
    const productSales = {};
    orders.forEach(order => {
      order.items.forEach(item => {
        productSales[item.name] = (productSales[item.name] || 0) + item.quantity;
      });
    });
    const sortedProducts = Object.entries(productSales)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const ctxTopProducts = document.getElementById('topProductsChart').getContext('2d');
    topProductsChart = new Chart(ctxTopProducts, {
      type: 'bar',
      data: {
        labels: sortedProducts.map(([name]) => name.substring(0, 15)),
        datasets: [{
          label: 'Units Sold',
          data: sortedProducts.map(([, count]) => count),
          backgroundColor: '#10b981'
        }]
      },
      options: { 
        responsive: true, 
        maintainAspectRatio: false,
        indexAxis: 'y'
      }
    });
    
    // Update revenue table
    const revenueTableBody = document.getElementById('revenueTableBody');
    revenueTableBody.innerHTML = orders.slice(0, 10).map(order => `
      <tr>
        <td>${new Date(order.createdAt).toLocaleDateString()}</td>
        <td>1</td>
        <td>₹${order.totalAmount.toLocaleString('en-IN')}</td>
        <td>${order.items.reduce((s, i) => s + i.quantity, 0)}</td>
        <td>₹${order.totalAmount.toLocaleString('en-IN')}</td>
      </tr>
    `).join('') || '<tr><td colspan="5" class="text-center">No data</td></tr>';
    
  } catch (error) {
    console.error('Error loading analytics:', error);
  }
}

// Override switchSection to load orders when navigating to orders
const originalSwitchSection = switchSection;
switchSection = function(sectionName) {
  dashSections.forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`${sectionName}Section`);
  if (target) target.classList.add('active');

  const titles = {
    dashboard: 'Dashboard',
    products: 'Products Management',
    add: 'Add New Product',
    edit: 'Edit Product',
    orders: 'Orders Management',
    analytics: 'Analytics'
  };
  sectionTitle.textContent = titles[sectionName] || 'Dashboard';

  navItems.forEach(n => {
    n.classList.toggle('active', n.dataset.section === sectionName);
  });

  if (sectionName === 'orders') {
    loadOrders();
  } else if (sectionName === 'dashboard') {
    loadDashboard();
  } else if (sectionName === 'analytics') {
    loadAnalytics();
  }
};

// ===== Utilities =====
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

