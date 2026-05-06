// ===== AVIRU INDUSTRY - Main Website JavaScript =====

const API_URL = '';
let allProducts = [];
let currentFilter = 'All';
let currentUser = null;
let wishlist = [];
let cart = { items: [] };
let pagination = { page: 1, totalPages: 1, total: 0, hasNextPage: false, hasPrevPage: false };
let currentSort = 'date_desc';
let currentMinPrice = '';
let currentMaxPrice = '';
let currentSearch = '';

// ===== DOM Elements =====
const navbar = document.getElementById('navbar');
const mobileToggle = document.getElementById('mobileToggle');
const navLinks = document.getElementById('navLinks');
const productsGrid = document.getElementById('productsGrid');
const noProducts = document.getElementById('noProducts');
const searchInput = document.getElementById('searchInput');
const minPriceInput = document.getElementById('minPriceInput');
const maxPriceInput = document.getElementById('maxPriceInput');
const applyPriceFilter = document.getElementById('applyPriceFilter');
const clearPriceFilter = document.getElementById('clearPriceFilter');
const filterBtns = document.querySelectorAll('.filter-btn');
const categoryCards = document.querySelectorAll('.category-card');
const scrollTop = document.getElementById('scrollTop');
const productModal = document.getElementById('productModal');
const modalClose = document.getElementById('modalClose');
const modalBody = document.getElementById('modalBody');

// Pagination elements
const prevPage = document.getElementById('prevPage');
const nextPage = document.getElementById('nextPage');
const currentPageEl = document.getElementById('currentPage');
const totalPagesEl = document.getElementById('totalPages');

// Auth elements
const authModal = document.getElementById('authModal');
const authModalClose = document.getElementById('authModalClose');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authTabs = document.querySelectorAll('.auth-tab');
const loginLink = document.getElementById('loginLink');
const registerLink = document.getElementById('registerLink');
const logoutLink = document.getElementById('logoutLink');
const userBtn = document.getElementById('userBtn');
const userDropdown = document.getElementById('userDropdown');
const userDropdownHeader = document.getElementById('userDropdownHeader');
const userMenu = document.getElementById('userMenu');

// Cart elements
const cartBtn = document.getElementById('cartBtn');
const cartSidebar = document.getElementById('cartSidebar');
const cartClose = document.getElementById('cartClose');
const cartOverlay = document.getElementById('cartOverlay');
const cartBody = document.getElementById('cartBody');
const cartFooter = document.getElementById('cartFooter');
const cartTotal = document.getElementById('cartTotal');
const cartCount = document.getElementById('cartCount');

// Wishlist elements
const wishlistBtn = document.getElementById('wishlistBtn');
const wishlistSidebar = document.getElementById('wishlistSidebar');
const wishlistClose = document.getElementById('wishlistClose');
const wishlistBody = document.getElementById('wishlistBody');
const wishlistCount = document.getElementById('wishlistCount');

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
  loadUserFromStorage();
  loadProducts();
  setupEventListeners();
  setupScrollEffects();
  updateUserUI();
});

// ===== Event Listeners =====
function setupEventListeners() {
  // Mobile menu
  mobileToggle?.addEventListener('click', () => {
    navLinks.classList.toggle('active');
    mobileToggle.querySelector('i').classList.toggle('fa-bars');
    mobileToggle.querySelector('i').classList.toggle('fa-times');
  });

  // Filter buttons
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderProducts();
    });
  });

  // Category cards
  categoryCards.forEach(card => {
    card.addEventListener('click', () => {
      const category = card.dataset.category;
      document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
      filterBtns.forEach(b => b.classList.remove('active'));
      const targetBtn = document.querySelector(`.filter-btn[data-filter="${category}"]`);
      if (targetBtn) targetBtn.classList.add('active');
      currentFilter = category;
      renderProducts();
    });
  });

// Search
  searchInput?.addEventListener('input', debounce(() => {
    renderProducts();
  }, 300));

// Price Filter - use globally declared elements
  applyPriceFilter?.addEventListener('click', () => {
    const minVal = minPriceInput?.value.trim();
    const maxVal = maxPriceInput?.value.trim();
    
    currentMinPrice = minVal || '';
    currentMaxPrice = maxVal || '';
    
    if (currentMinPrice || currentMaxPrice) {
      clearPriceFilter.style.display = 'flex';
      showNotification('Price filter applied');
    }
    loadProducts();
  });

  clearPriceFilter?.addEventListener('click', () => {
    currentMinPrice = '';
    currentMaxPrice = '';
    minPriceInput.value = '';
    maxPriceInput.value = '';
    clearPriceFilter.style.display = 'none';
    showNotification('Price filter cleared');
    loadProducts();
  });

  // Enter key for price inputs
  minPriceInput?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') applyPriceFilter?.click();
  });
  maxPriceInput?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') applyPriceFilter?.click();
  });

  // Scroll to top
  scrollTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Modal close
  modalClose?.addEventListener('click', closeModal);
  productModal?.addEventListener('click', (e) => {
    if (e.target === productModal) closeModal();
  });

  // Auth modal
  authModalClose?.addEventListener('click', closeAuthModal);
  authModal?.addEventListener('click', (e) => {
    if (e.target === authModal) closeAuthModal();
  });

  // Auth tabs
  authTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      authTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const tabName = tab.dataset.tab;
      if (tabName === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
      } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
      }
    });
  });

  // Login link
  loginLink?.addEventListener('click', (e) => {
    e.preventDefault();
    openAuthModal('login');
  });

  // Register link
  registerLink?.addEventListener('click', (e) => {
    e.preventDefault();
    openAuthModal('register');
  });

  // Logout link
  logoutLink?.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  // User dropdown toggle
  userBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    userDropdown.classList.toggle('show');
  });

  document.addEventListener('click', (e) => {
    if (!userMenu.contains(e.target)) {
      userDropdown.classList.remove('show');
    }
  });

  // Login form
  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    await login(email, password);
  });

  // Register form
  registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const phone = document.getElementById('regPhone').value;
    const password = document.getElementById('regPassword').value;
    await register(name, email, phone, password);
  });

  // Cart
  cartBtn?.addEventListener('click', openCart);
  cartClose?.addEventListener('click', closeCart);
  cartOverlay?.addEventListener('click', closeCart);

  // Wishlist
  wishlistBtn?.addEventListener('click', openWishlist);
  wishlistClose?.addEventListener('click', closeWishlist);

  // Contact form
  document.getElementById('contactForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    showNotification('Message sent successfully! We will contact you soon.');
    e.target.reset();
  });

// Newsletter
  document.getElementById('newsletterForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    showNotification('Thank you for subscribing!');
    e.target.reset();
  });

  // Pagination
  prevPage?.addEventListener('click', () => {
    if (pagination.hasPrevPage) {
      pagination.page--;
      loadProducts();
      window.scrollTo({ top: document.getElementById('products').offsetTop - 100, behavior: 'smooth' });
    }
  });

  nextPage?.addEventListener('click', () => {
    if (pagination.hasNextPage) {
      pagination.page++;
      loadProducts();
      window.scrollTo({ top: document.getElementById('products').offsetTop - 100, behavior: 'smooth' });
    }
  });
}

// ===== Scroll Effects =====
function setupScrollEffects() {
  // Navbar background
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.style.boxShadow = '0 4px 20px rgba(0,0,0,0.1)';
    } else {
      navbar.style.boxShadow = 'none';
    }

    // Scroll to top button
    if (window.scrollY > 500) {
      scrollTop?.classList.add('show');
    } else {
      scrollTop?.classList.remove('show');
    }

    // Active nav link
    const sections = document.querySelectorAll('section[id]');
    const scrollPos = window.scrollY + 100;
    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');
      if (scrollPos >= top && scrollPos < top + height) {
        document.querySelectorAll('.nav-links a').forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
          }
        });
      }
    });
  });
}

// ===== Load Products =====
async function loadProducts() {
  try {
    const params = new URLSearchParams({
      page: pagination.page,
      limit: 12,
      sort: currentSort
    });
    
    if (currentFilter !== 'All') params.append('category', currentFilter);
    if (currentMinPrice) params.append('minPrice', currentMinPrice);
    if (currentMaxPrice) params.append('maxPrice', currentMaxPrice);
    if (currentSearch) params.append('search', currentSearch);
    
    const response = await fetch(`${API_URL}/api/products?${params}`);
    const data = await response.json();
    
    allProducts = data.products || [];
    pagination.total = data.total || 0;
    pagination.totalPages = data.totalPages || 1;
    pagination.hasNextPage = data.hasNextPage || false;
    pagination.hasPrevPage = data.hasPrevPage || false;
    
renderProducts();
    if (currentUser) {
      await loadWishlist();
      await loadCart();
    }
    updatePaginationUI();
  } catch (error) {
    console.error('Error loading products:', error);
    productsGrid.innerHTML = `
      <div class="no-products" style="display:block; grid-column: 1/-1;">
        <i class="fas fa-exclamation-circle"></i>
        <h3>Unable to load products</h3>
        <p>Please make sure the server is running.</p>
      </div>
    `;
  }
}

// ===== Render Products =====
function renderProducts() {
  const searchTerm = searchInput?.value.toLowerCase() || '';
  
  let filtered = allProducts.filter(p => p.available !== false);
  
  if (currentFilter !== 'All') {
    filtered = filtered.filter(p => p.category === currentFilter);
  }
  
  if (searchTerm) {
    filtered = filtered.filter(p => 
      p.name.toLowerCase().includes(searchTerm) ||
      p.category.toLowerCase().includes(searchTerm) ||
      (p.description && p.description.toLowerCase().includes(searchTerm))
    );
  }

  if (filtered.length === 0) {
    productsGrid.style.display = 'none';
    noProducts.style.display = 'block';
    return;
  }

  productsGrid.style.display = 'grid';
  noProducts.style.display = 'none';

  productsGrid.innerHTML = filtered.map(product => {
    const isWishlisted = wishlist.includes(product.id);
    const cartItem = cart.items.find(item => item.productId === product.id);
    const cartQuantity = cartItem ? cartItem.quantity : 0;
    
    return `
    <div class="product-card" data-id="${product.id}">
      <div class="product-image">
        ${product.image 
          ? `<img src="${product.image}" alt="${product.name}" loading="lazy">`
          : `<div class="no-img"><i class="fas fa-image"></i></div>`
        }
        <span class="product-badge ${product.available !== false ? 'badge-available' : 'badge-unavailable'}">
          ${product.available !== false ? 'In Stock' : 'Out of Stock'}
        </span>
        <button class="product-wishlist-btn ${isWishlisted ? 'active' : ''}" onclick="toggleWishlist('${product.id}', event)">
          <i class="${isWishlisted ? 'fas' : 'far'} fa-heart"></i>
        </button>
      </div>
      <div class="product-info">
        <span class="product-category">${product.category}</span>
        <h3 class="product-name">${product.name}</h3>
        <p class="product-desc">${product.description || 'Premium quality product from AVIRU INDUSTRY.'}</p>
        <div class="product-footer">
          <span class="product-price">₹${parseFloat(product.price).toLocaleString('en-IN')}</span>
          <div class="product-actions">
            ${cartQuantity > 0 
              ? `<div class="quantity-control">
                  <button onclick="updateCartQuantity('${product.id}', ${cartQuantity - 1}, event)">-</button>
                  <span>${cartQuantity}</span>
                  <button onclick="updateCartQuantity('${product.id}', ${cartQuantity + 1}, event)">+</button>
                </div>`
              : `<button class="btn-add-cart" onclick="addToCart('${product.id}', event)">
                  <i class="fas fa-cart-plus"></i>
                </button>`
            }
            <button class="btn-view" onclick="openProductModal('${product.id}')">View</button>
          </div>
        </div>
      </div>
    </div>
  `}).join('');
}

// ===== Product Modal =====
function openProductModal(productId) {
  const product = allProducts.find(p => p.id === productId);
  if (!product) return;

  const isWishlisted = wishlist.includes(product.id);
  const cartItem = cart.items.find(item => item.productId === product.id);
  const cartQuantity = cartItem ? cartItem.quantity : 0;

  modalBody.innerHTML = `
    <div class="modal-product">
      <div class="modal-image">
        ${product.image 
          ? `<img src="${product.image}" alt="${product.name}">`
          : `<div class="no-img"><i class="fas fa-image"></i></div>`
        }
      </div>
      <div class="modal-details">
        <span class="product-category">${product.category}</span>
        <h2>${product.name}</h2>
        <span class="product-price">₹${parseFloat(product.price).toLocaleString('en-IN')} <span>per unit</span>
        <p class="product-desc">${product.description || 'Premium quality product crafted with excellence by AVIRU INDUSTRY. Contact us for bulk orders and custom requirements.'}</p>
        <div style="margin-bottom: 20px;">
          <span class="status-badge ${product.available !== false ? 'status-available' : 'status-unavailable'}">
            <i class="fas fa-${product.available !== false ? 'check' : 'times'}-circle"></i>
            ${product.available !== false ? 'Available' : 'Out of Stock'}
          </span>
        </div>
        <div class="modal-actions">
          <button class="btn btn-wishlist ${isWishlisted ? 'active' : ''}" onclick="toggleWishlist('${product.id}'); updateModalWishlist(this);">
            <i class="${isWishlisted ? 'fas' : 'far'} fa-heart"></i> ${isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}
          </button>
          ${cartQuantity > 0 
            ? `<div class="quantity-control modal-quantity">
                <button onclick="updateCartQuantity('${product.id}', ${cartQuantity - 1}); refreshModal('${product.id}');">-</button>
                <span>${cartQuantity}</span>
                <button onclick="updateCartQuantity('${product.id}', ${cartQuantity + 1}); refreshModal('${product.id}');">+</button>
              </div>`
            : `<button class="btn btn-primary" onclick="addToCart('${product.id}'); refreshModal('${product.id}');">
                <i class="fas fa-cart-plus"></i> Add to Cart
              </button>`
          }
        </div>
        <a href="#contact" class="btn btn-outline" onclick="closeModal()" style="margin-top: 12px; width: 100%; justify-content: center;">
          <i class="fas fa-phone"></i> Enquire Now
        </a>
      </div>
    </div>
  `;

  productModal.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function refreshModal(productId) {
  openProductModal(productId);
}

function updateModalWishlist(btn) {
  const isActive = btn.classList.contains('active');
  btn.classList.toggle('active');
  btn.innerHTML = `<i class="${!isActive ? 'fas' : 'far'} fa-heart"></i> ${!isActive ? 'Wishlisted' : 'Add to Wishlist'}`;
}

function closeModal() {
  productModal.classList.remove('show');
  document.body.style.overflow = '';
}

// ===== AUTH FUNCTIONS =====

function loadUserFromStorage() {
  const stored = localStorage.getItem('aviru_user');
  if (stored) {
    currentUser = JSON.parse(stored);
  }
}

function saveUserToStorage() {
  if (currentUser) {
    localStorage.setItem('aviru_user', JSON.stringify(currentUser));
  } else {
    localStorage.removeItem('aviru_user');
  }
}

function openAuthModal(tab = 'login') {
  authTabs.forEach(t => t.classList.remove('active'));
  document.querySelector(`.auth-tab[data-tab="${tab}"]`)?.classList.add('active');
  
  if (tab === 'login') {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
  } else {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
  }
  
  authModal.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeAuthModal() {
  authModal.classList.remove('show');
  document.body.style.overflow = '';
  document.getElementById('loginError').textContent = '';
  document.getElementById('registerError').textContent = '';
}

async function login(email, password) {
  try {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      currentUser = data.user;
      saveUserToStorage();
      updateUserUI();
      await loadWishlist();
      await loadCart();
      renderProducts();
      closeAuthModal();
      showNotification(`Welcome back, ${currentUser.name}!`);
    } else {
      document.getElementById('loginError').textContent = data.error || 'Login failed';
    }
  } catch (error) {
    document.getElementById('loginError').textContent = 'Network error. Please try again.';
  }
}

async function register(name, email, phone, password) {
  try {
    const response = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      currentUser = data.user;
      saveUserToStorage();
      updateUserUI();
      await loadWishlist();
      await loadCart();
      renderProducts();
      closeAuthModal();
      showNotification(`Welcome, ${currentUser.name}! Your account has been created.`);
    } else {
      document.getElementById('registerError').textContent = data.error || 'Registration failed';
    }
  } catch (error) {
    document.getElementById('registerError').textContent = 'Network error. Please try again.';
  }
}

function logout() {
  currentUser = null;
  wishlist = [];
  cart = { items: [] };
  saveUserToStorage();
  updateUserUI();
  renderProducts();
  closeCart();
  closeWishlist();
  showNotification('You have been logged out.');
}

function updateUserUI() {
  if (currentUser) {
    userDropdownHeader.innerHTML = `<i class="fas fa-user-circle"></i><span>${currentUser.name}</span>`;
    loginLink.style.display = 'none';
    registerLink.style.display = 'none';
    logoutLink.style.display = 'flex';
    userBtn.innerHTML = `<i class="fas fa-user-check"></i>`;
  } else {
    userDropdownHeader.innerHTML = `<i class="fas fa-user-circle"></i><span>Guest</span>`;
    loginLink.style.display = 'flex';
    registerLink.style.display = 'flex';
    logoutLink.style.display = 'none';
    userBtn.innerHTML = `<i class="fas fa-user"></i>`;
  }
}

// ===== WISHLIST FUNCTIONS =====

async function loadWishlist() {
  if (!currentUser) return;
  try {
    const response = await fetch(`${API_URL}/api/wishlist/${currentUser.id}`);
    if (response.ok) {
      wishlist = await response.json();
      updateWishlistCount();
    }
  } catch (error) {
    console.error('Error loading wishlist:', error);
  }
}

async function toggleWishlist(productId, event) {
  if (event) event.stopPropagation();
  
  if (!currentUser) {
    openAuthModal('login');
    showNotification('Please login to add items to your wishlist');
    return;
  }
  
  const isWishlisted = wishlist.includes(productId);
  
  try {
    if (isWishlisted) {
      const response = await fetch(`${API_URL}/api/wishlist/${currentUser.id}/${productId}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        wishlist = wishlist.filter(id => id !== productId);
        showNotification('Removed from wishlist');
      }
    } else {
      const response = await fetch(`${API_URL}/api/wishlist/${currentUser.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId })
      });
      if (response.ok) {
        wishlist.push(productId);
        showNotification('Added to wishlist');
      }
    }
    updateWishlistCount();
    renderProducts();
  } catch (error) {
    console.error('Error toggling wishlist:', error);
    showNotification('Error updating wishlist');
  }
}

function updateWishlistCount() {
  wishlistCount.textContent = wishlist.length;
  wishlistCount.style.display = wishlist.length > 0 ? 'flex' : 'none';
}

function openWishlist() {
  renderWishlist();
  wishlistSidebar.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeWishlist() {
  wishlistSidebar.classList.remove('show');
  document.body.style.overflow = '';
}

function renderWishlist() {
  if (wishlist.length === 0) {
    wishlistBody.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-heart-broken"></i>
        <p>Your wishlist is empty</p>
        <span>Save products you love</span>
      </div>
    `;
    return;
  }
  
  const wishlistProducts = allProducts.filter(p => wishlist.includes(p.id));
  
  wishlistBody.innerHTML = wishlistProducts.map(product => `
    <div class="cart-item">
      <div class="cart-item-image">
        ${product.image 
          ? `<img src="${product.image}" alt="${product.name}">`
          : `<div class="no-img"><i class="fas fa-image"></i></div>`
        }
      </div>
      <div class="cart-item-details">
        <h4>${product.name}</h4>
        <span class="cart-item-price">₹${parseFloat(product.price).toLocaleString('en-IN')}</span>
      </div>
      <div class="cart-item-actions">
        <button class="btn-add-cart-sm" onclick="addToCart('${product.id}'); showNotification('Added to cart');" title="Add to Cart">
          <i class="fas fa-cart-plus"></i>
        </button>
        <button class="btn-remove" onclick="toggleWishlist('${product.id}'); renderWishlist();" title="Remove">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    </div>
  `).join('');
}

// ===== CART FUNCTIONS =====

async function loadCart() {
  if (!currentUser) return;
  try {
    const response = await fetch(`${API_URL}/api/cart/${currentUser.id}`);
    if (response.ok) {
      cart = await response.json();
      updateCartCount();
    }
  } catch (error) {
    console.error('Error loading cart:', error);
  }
}

async function addToCart(productId, event) {
  if (event) event.stopPropagation();
  
  if (!currentUser) {
    openAuthModal('login');
    showNotification('Please login to add items to your cart');
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/api/cart/${currentUser.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 1 })
    });
    
    if (response.ok) {
      cart = await response.json();
      updateCartCount();
      renderProducts();
      showNotification('Added to cart');
    }
  } catch (error) {
    console.error('Error adding to cart:', error);
    showNotification('Error adding to cart');
  }
}

async function updateCartQuantity(productId, quantity, event) {
  if (event) event.stopPropagation();
  
  if (!currentUser) return;
  
  try {
    const response = await fetch(`${API_URL}/api/cart/${currentUser.id}/${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity })
    });
    
    if (response.ok) {
      cart = await response.json();
      updateCartCount();
      renderProducts();
      if (cartSidebar.classList.contains('show')) {
        renderCart();
      }
    }
  } catch (error) {
    console.error('Error updating cart:', error);
    showNotification('Error updating cart');
  }
}

async function removeFromCart(productId) {
  if (!currentUser) return;
  
  try {
    const response = await fetch(`${API_URL}/api/cart/${currentUser.id}/${productId}`, {
      method: 'DELETE'
    });
    
    if (response.ok) {
      cart = await response.json();
      updateCartCount();
      renderProducts();
      renderCart();
    }
  } catch (error) {
    console.error('Error removing from cart:', error);
  }
}

function updateCartCount() {
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  cartCount.textContent = count;
  cartCount.style.display = count > 0 ? 'flex' : 'none';
}

function openCart() {
  renderCart();
  cartSidebar.classList.add('show');
  cartOverlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  cartSidebar.classList.remove('show');
  cartOverlay.classList.remove('show');
  document.body.style.overflow = '';
}

function renderCart() {
  if (cart.items.length === 0) {
    cartBody.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-shopping-basket"></i>
        <p>Your cart is empty</p>
        <span>Add some products to get started</span>
      </div>
    `;
    cartFooter.style.display = 'none';
    return;
  }
  
  let total = 0;
  
  cartBody.innerHTML = cart.items.map(item => {
    const product = allProducts.find(p => p.id === item.productId);
    if (!product) return '';
    const itemTotal = product.price * item.quantity;
    total += itemTotal;
    
    return `
    <div class="cart-item">
      <div class="cart-item-image">
        ${product.image 
          ? `<img src="${product.image}" alt="${product.name}">`
          : `<div class="no-img"><i class="fas fa-image"></i></div>`
        }
      </div>
      <div class="cart-item-details">
        <h4>${product.name}</h4>
        <span class="cart-item-price">₹${parseFloat(product.price).toLocaleString('en-IN')} x ${item.quantity}</span>
      </div>
      <div class="cart-item-actions">
        <div class="quantity-control-sm">
          <button onclick="updateCartQuantity('${product.id}', ${item.quantity - 1})">-</button>
          <span>${item.quantity}</span>
          <button onclick="updateCartQuantity('${product.id}', ${item.quantity + 1})">+</button>
        </div>
        <button class="btn-remove" onclick="removeFromCart('${product.id}')" title="Remove">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    </div>
  `}).join('');
  
  cartTotal.textContent = `₹${total.toLocaleString('en-IN')}`;
  cartFooter.style.display = 'block';
}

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

function showNotification(message) {
  const toast = document.createElement('div');
  toast.style.cssText = `
    position: fixed; bottom: 30px; right: 30px; z-index: 3000;
    background: #0f172a; color: #fff; padding: 14px 24px;
    border-radius: 8px; display: flex; align-items: center; gap: 10px;
    box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
    animation: fadeIn 0.3s ease;
  `;
  toast.innerHTML = `<i class="fas fa-check-circle" style="color: #10b981;"></i><span>${message}</span>`;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ===== Pagination UI =====
function updatePaginationUI() {
  if (!pagination) return;
  const paginationContainer = document.getElementById('pagination');
  if (!paginationContainer) return;
  
  if (pagination.totalPages <= 1) {
    paginationContainer.style.display = 'none';
    return;
  }
  
  paginationContainer.style.display = 'flex';
  currentPageEl.textContent = pagination.page;
  totalPagesEl.textContent = pagination.totalPages;
  prevPage.disabled = !pagination.hasPrevPage;
  nextPage.disabled = !pagination.hasNextPage;
  prevPage.style.opacity = pagination.hasPrevPage ? '1' : '0.5';
  nextPage.style.opacity = pagination.hasNextPage ? '1' : '0.5';
}

// ===== CHECKOUT FUNCTIONS =====

const checkoutModal = document.getElementById('checkoutModal');
const checkoutModalClose = document.getElementById('checkoutModalClose');
const checkoutForm = document.getElementById('checkoutForm');
const checkoutBtn = document.getElementById('checkoutBtn');
const ordersLink = document.getElementById('ordersLink');
const ordersModal = document.getElementById('ordersModal');
const ordersModalClose = document.getElementById('ordersModalClose');
const orderSuccessModal = document.getElementById('orderSuccessModal');
const trackingModal = document.getElementById('trackingModal');
const trackingModalClose = document.getElementById('trackingModalClose');

// Checkout event listeners
if (checkoutBtn) {
  checkoutBtn.addEventListener('click', () => {
    if (!currentUser) {
      openAuthModal('login');
      showNotification('Please login to proceed to checkout');
      return;
    }
    if (cart.items.length === 0) {
      showNotification('Your cart is empty');
      return;
    }
    openCheckout();
  });
}

if (checkoutModalClose) {
  checkoutModalClose.addEventListener('click', closeCheckout);
}

if (checkoutModal) {
  checkoutModal.addEventListener('click', (e) => {
    if (e.target === checkoutModal) closeCheckout();
  });
}

if (checkoutForm) {
  checkoutForm.addEventListener('submit', handlePlaceOrder);
}

if (ordersLink) {
  ordersLink.addEventListener('click', (e) => {
    e.preventDefault();
    openOrdersModal();
  });
}

if (ordersModalClose) {
  ordersModalClose.addEventListener('click', closeOrdersModal);
}

if (ordersModal) {
  ordersModal.addEventListener('click', (e) => {
    if (e.target === ordersModal) closeOrdersModal();
  });
}

if (trackingModalClose) {
  trackingModalClose.addEventListener('click', closeTrackingModal);
}

if (trackingModal) {
  trackingModal.addEventListener('click', (e) => {
    if (e.target === trackingModal) closeTrackingModal();
  });
}

function openCheckout() {
  renderCheckoutSummary();
  checkoutModal.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeCheckout() {
  checkoutModal.classList.remove('show');
  document.body.style.overflow = '';
  document.getElementById('checkoutError').textContent = '';
}

function renderCheckoutSummary() {
  const summaryEl = document.getElementById('checkoutCartSummary');
  let total = 0;
  
  const itemsHtml = cart.items.map(item => {
    const product = allProducts.find(p => p.id === item.productId);
    if (!product) return '';
    const itemTotal = product.price * item.quantity;
    total += itemTotal;
    return `
      <div class="checkout-summary-item">
        <span>${product.name} x ${item.quantity}</span>
        <span>₹${itemTotal.toLocaleString('en-IN')}</span>
      </div>
    `;
  }).join('');
  
  summaryEl.innerHTML = `
    <h4>Order Summary</h4>
    <div class="checkout-summary-items">${itemsHtml}</div>
    <div class="checkout-summary-total">
      <span>Total:</span>
      <span>₹${total.toLocaleString('en-IN')}</span>
    </div>
  `;
  
  document.getElementById('checkoutTotal').textContent = `₹${total.toLocaleString('en-IN')}`;
}

async function handlePlaceOrder(e) {
  e.preventDefault();
  
  if (!currentUser) {
    document.getElementById('checkoutError').textContent = 'Please login to place an order';
    return;
  }
  
  const deliveryAddress = {
    fullName: document.getElementById('coName').value.trim(),
    phone: document.getElementById('coPhone').value.trim(),
    address: document.getElementById('coAddress').value.trim(),
    city: document.getElementById('coCity').value.trim(),
    pincode: document.getElementById('coPincode').value.trim()
  };
  
  if (!deliveryAddress.fullName || !deliveryAddress.phone || !deliveryAddress.address || !deliveryAddress.city || !deliveryAddress.pincode) {
    document.getElementById('checkoutError').textContent = 'Please fill all required fields';
    return;
  }
  
  const placeOrderBtn = document.getElementById('placeOrderBtn');
  placeOrderBtn.disabled = true;
  placeOrderBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Placing Order...';
  
  try {
    const response = await fetch(`${API_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id, deliveryAddress })
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      cart = { items: [] };
      updateCartCount();
      closeCheckout();
      showOrderSuccess(data.order);
      showNotification('Order placed successfully!');
    } else {
      document.getElementById('checkoutError').textContent = data.error || 'Failed to place order';
    }
  } catch (error) {
    document.getElementById('checkoutError').textContent = 'Network error. Please try again.';
  } finally {
    placeOrderBtn.disabled = false;
    placeOrderBtn.innerHTML = '<i class="fas fa-check"></i> Place Order';
  }
}

function showOrderSuccess(order) {
  const detailsEl = document.getElementById('successOrderDetails');
  detailsEl.innerHTML = `
    <div class="success-detail-row">
      <span>Order ID:</span>
      <strong>${order.id}</strong>
    </div>
    <div class="success-detail-row">
      <span>Total Amount:</span>
      <strong>₹${order.totalAmount.toLocaleString('en-IN')}</strong>
    </div>
    <div class="success-detail-row">
      <span>Payment:</span>
      <strong>${order.paymentMethod}</strong>
    </div>
  `;
  orderSuccessModal.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeOrderSuccess() {
  orderSuccessModal.classList.remove('show');
  document.body.style.overflow = '';
}

// ===== ORDERS FUNCTIONS =====

async function openOrdersModal() {
  if (!currentUser) {
    openAuthModal('login');
    showNotification('Please login to view your orders');
    return;
  }
  
  ordersModal.classList.add('show');
  document.body.style.overflow = 'hidden';
  await renderOrders();
}

function closeOrdersModal() {
  ordersModal.classList.remove('show');
  document.body.style.overflow = '';
}

async function renderOrders() {
  const listEl = document.getElementById('ordersList');
  listEl.innerHTML = '<div class="orders-loading"><i class="fas fa-spinner fa-spin"></i> Loading orders...</div>';
  
  try {
    const response = await fetch(`${API_URL}/api/orders/user/${currentUser.id}`);
    const orders = await response.json();
    
    if (orders.length === 0) {
      listEl.innerHTML = `
        <div class="orders-empty">
          <i class="fas fa-box-open"></i>
          <p>No orders yet</p>
          <span>Your order history will appear here</span>
        </div>
      `;
      return;
    }
    
    listEl.innerHTML = orders.map(order => {
      const statusClass = getStatusClass(order.status);
      const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      return `
        <div class="order-card">
          <div class="order-card-header">
            <div>
              <span class="order-id">${order.id}</span>
              <span class="order-date">${date}</span>
            </div>
            <span class="order-status ${statusClass}">${order.status}</span>
          </div>
          <div class="order-card-items">
            ${order.items.map(item => `
              <div class="order-item-row">
                ${item.image ? `<img src="${item.image}" alt="${item.name}">` : '<div class="no-img"><i class="fas fa-image"></i></div>'}
                <div class="order-item-info">
                  <span class="order-item-name">${item.name}</span>
                  <span class="order-item-qty">Qty: ${item.quantity}</span>
                </div>
                <span class="order-item-price">₹${(item.price * item.quantity).toLocaleString('en-IN')}</span>
              </div>
            `).join('')}
          </div>
          <div class="order-card-footer">
            <span>Total: <strong>₹${order.totalAmount.toLocaleString('en-IN')}</strong></span>
            <button class="btn-track" onclick="openTrackingModal('${order.id}')">
              <i class="fas fa-map-marker-alt"></i> Track Order
            </button>
          </div>
        </div>
      `;
    }).join('');
  } catch (error) {
    listEl.innerHTML = `
      <div class="orders-empty">
        <i class="fas fa-exclamation-circle"></i>
        <p>Error loading orders</p>
        <span>Please try again later</span>
      </div>
    `;
  }
}

function getStatusClass(status) {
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

// ===== TRACKING FUNCTIONS =====

async function openTrackingModal(orderId) {
  trackingModal.classList.add('show');
  document.body.style.overflow = 'hidden';
  
  const bodyEl = document.getElementById('trackingBody');
  bodyEl.innerHTML = '<div class="tracking-loading"><i class="fas fa-spinner fa-spin"></i> Loading tracking info...</div>';
  
  try {
    const response = await fetch(`${API_URL}/api/orders/${orderId}`);
    const order = await response.json();
    
    if (!response.ok) {
      bodyEl.innerHTML = '<div class="tracking-error">Order not found</div>';
      return;
    }
    
    renderTracking(order);
  } catch (error) {
    bodyEl.innerHTML = '<div class="tracking-error">Error loading tracking info</div>';
  }
}

function closeTrackingModal() {
  trackingModal.classList.remove('show');
  document.body.style.overflow = '';
}

function renderTracking(order) {
  const bodyEl = document.getElementById('trackingBody');
  const statusSteps = ['Pending', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
  const currentIndex = statusSteps.indexOf(order.status);
  
  const stepsHtml = statusSteps.map((step, index) => {
    const isActive = index <= currentIndex;
    const isCurrent = index === currentIndex;
    const stepClass = isCurrent ? 'active' : (isActive ? 'completed' : '');
    const icon = step === 'Pending' ? 'fa-clipboard-list' :
                 step === 'Processing' ? 'fa-cogs' :
                 step === 'Shipped' ? 'fa-shipping-fast' :
                 step === 'Out for Delivery' ? 'fa-truck' : 'fa-check-circle';
    
    return `
      <div class="tracking-step ${stepClass}">
        <div class="tracking-step-icon">
          <i class="fas ${icon}"></i>
        </div>
        <div class="tracking-step-info">
          <span class="tracking-step-title">${step}</span>
          ${isCurrent ? '<span class="tracking-step-current">Current Status</span>' : ''}
        </div>
        ${index < statusSteps.length - 1 ? '<div class="tracking-step-line"></div>' : ''}
      </div>
    `;
  }).join('');
  
  const historyHtml = (order.statusHistory || []).map(h => `
    <div class="tracking-history-item">
      <div class="tracking-history-dot"></div>
      <div class="tracking-history-info">
        <span class="tracking-history-status">${h.status}</span>
        <span class="tracking-history-note">${h.note}</span>
        <span class="tracking-history-time">${new Date(h.timestamp).toLocaleString()}</span>
      </div>
    </div>
  `).join('');
  
  bodyEl.innerHTML = `
    <h3><i class="fas fa-map-marker-alt"></i> Track Order</h3>
    <div class="tracking-order-info">
      <p><strong>Order ID:</strong> ${order.id}</p>
      <p><strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString()}</p>
      <p><strong>Total:</strong> ₹${order.totalAmount.toLocaleString('en-IN')}</p>
    </div>
    <div class="tracking-timeline">
      ${stepsHtml}
    </div>
    <div class="tracking-history">
      <h4>Status History</h4>
      ${historyHtml || '<p>No history available</p>'}
    </div>
  `;
}

// Override updateUserUI to include orders link
const originalUpdateUserUI = updateUserUI;
updateUserUI = function() {
  if (currentUser) {
    userDropdownHeader.innerHTML = `<i class="fas fa-user-circle"></i><span>${currentUser.name}</span>`;
    loginLink.style.display = 'none';
    registerLink.style.display = 'none';
    ordersLink.style.display = 'flex';
    logoutLink.style.display = 'flex';
    userBtn.innerHTML = `<i class="fas fa-user-check"></i>`;
  } else {
    userDropdownHeader.innerHTML = `<i class="fas fa-user-circle"></i><span>Guest</span>`;
    loginLink.style.display = 'flex';
    registerLink.style.display = 'flex';
    ordersLink.style.display = 'none';
    logoutLink.style.display = 'none';
    userBtn.innerHTML = `<i class="fas fa-user"></i>`;
  }
};
