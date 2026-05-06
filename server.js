const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const sharp = require('sharp');

// Image compression settings
const COMPRESSION_SETTINGS = {
  maxWidth: 1200,
  quality: 80,
  format: 'webp'
};

// Helper: Compress image using sharp
async function compressImage(inputPath, outputPath) {
  try {
    await sharp(inputPath)
      .resize(COMPRESSION_SETTINGS.maxWidth, null, {
        withoutEnlargement: true,
        fit: 'inside'
      })
      .webp({ quality: COMPRESSION_SETTINGS.quality })
      .toFile(outputPath);
    return true;
  } catch (err) {
    console.error('Image compression error:', err.message);
    return false;
  }
}

// Helper: Check if file is an image
function isImageFile(mimetype) {
  return mimetype && mimetype.startsWith('image/');
}

const app = express();
const PORT = process.env.PORT || 3000;
const SALT_ROUNDS = 10;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Data directory for uploads only (JSON files removed, using Prisma)
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// Multer config for image uploads with compression
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Use .webp extension for compressed images
    const uniqueName = `${uuidv4()}.webp`;
    cb(null, uniqueName);
  }
});

// Custom file upload handler with compression
const imageUpload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed!'));
  }
});

// Middleware to handle image compression after multer processes the file
const compressImageMiddleware = async (req, res, next) => {
  if (!req.file) return next();
  
  const inputPath = req.file.path;
  const outputPath = inputPath; // Overwrite the original file
  
  // Compress the image
  const success = await compressImage(inputPath, outputPath);
  
  if (success) {
    // Get compressed file info
    const stats = fs.statSync(outputPath);
    const originalSize = req.file.size;
    const compressedSize = stats.size;
    const savings = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);
    console.log(`Image compressed: ${req.file.originalname} -> ${req.file.filename} (${savings}% smaller)`);
  }
  
  next();
};

// ===== PRISMA DATABASE CLIENT =====
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error']
});




// Prisma helper functions (replaces JSON)
const readProducts = async (params = {}) => await prisma.product.findMany(params);
const readUsers = async (params = {}) => await prisma.user.findMany(params);
const readOrders = async (params = {}) => await prisma.order.findMany(params);

const createProduct = async (data) => await prisma.product.create({ data });
const updateProduct = async (id, data) => await prisma.product.update({ where: { id }, data });
const deleteProduct = async (id) => await prisma.product.delete({ where: { id } });

const createUser = async (data) => await prisma.user.create({ data });
const findUserByEmail = async (email) => await prisma.user.findUnique({ where: { email } });

const createOrder = async (data) => await prisma.order.create({ data });
// FIXED: Enhanced updateOrderStatus with full order return, logging, proper error handling
const updateOrderStatus = async (orderId, status, note) => {
  console.log('updateOrderStatus called - Order ID:', orderId, 'Status:', status, 'Note:', note);
  
  try {
    // Update order status
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        statusHistory: {
          push: { 
            status, 
            timestamp: new Date().toISOString(), 
            note: note || `Status updated to ${status}`
          }
        }
      },
      // Return full order with relations for frontend
      include: {
        items: {
          include: { product: true }
        },
        user: true
      }
    });
    
    console.log('Order updated successfully:', updatedOrder.id);
    return updatedOrder;
  } catch (error) {
    console.error('updateOrderStatus error:', error.code, error.message);
    throw error; // Re-throw for route handling
  }
};

const createOrderItem = async (data) => await prisma.orderItem.create({ data });

// Wishlist/Cart stored as JSON in User for migration simplicity (future: separate models)
// Get wishlist: prisma.user.findUnique({ where: { id }, select: { wishlist: true } })
const updateUserWishlist = async (userId, wishlist) => await prisma.user.update({
  where: { id: userId },
  data: { wishlist: JSON.stringify(wishlist) }
});

const updateUserCart = async (userId, cart) => await prisma.user.update({
  where: { id: userId },
  data: { cart: JSON.stringify(cart) }
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

// Admin credentials (in production use hashed passwords)
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'admin123';

// Email transporter (mock fallback if no SMTP config)
let transporter = null;
try {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || ''
    }
  });
} catch (e) {
  console.log('Email not configured, using mock sender');
}

async function sendOrderConfirmationEmail(to, order) {
  const itemsList = order.items.map(item => 
    `<tr>
      <td style="padding:8px;border:1px solid #e2e8f0;">${item.name}</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:center;">${item.quantity}</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:right;">₹${item.price.toLocaleString('en-IN')}</td>
      <td style="padding:8px;border:1px solid #e2e8f0;text-align:right;">₹${(item.price * item.quantity).toLocaleString('en-IN')}</td>
    </tr>`
  ).join('');

  const html = `
    <div style="font-family:Poppins,sans-serif;max-width:600px;margin:0 auto;">
      <div style="background:#1e3a8a;color:#fff;padding:24px;text-align:center;">
        <h2 style="margin:0;">AVIRU INDUSTRY</h2>
        <p style="margin:4px 0 0;">Order Confirmation</p>
      </div>
      <div style="padding:24px;background:#f8fafc;">
        <h3 style="color:#1e293b;">Thank you for your order!</h3>
        <p style="color:#475569;">Hello ${order.customerName}, your order has been placed successfully.</p>
        <div style="background:#fff;border-radius:8px;padding:16px;margin:16px 0;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
          <p style="margin:4px 0;"><strong>Order ID:</strong> ${order.id}</p>
          <p style="margin:4px 0;"><strong>Date:</strong> ${new Date(order.createdAt).toLocaleString()}</p>
          <p style="margin:4px 0;"><strong>Payment:</strong> Cash on Delivery</p>
          <p style="margin:4px 0;"><strong>Status:</strong> ${order.status}</p>
        </div>
        <h4 style="color:#1e293b;">Delivery Address</h4>
        <div style="background:#fff;border-radius:8px;padding:16px;margin:16px 0;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
          <p style="margin:4px 0;">${order.deliveryAddress.fullName}</p>
          <p style="margin:4px 0;">${order.deliveryAddress.phone}</p>
          <p style="margin:4px 0;">${order.deliveryAddress.address}</p>
          <p style="margin:4px 0;">${order.deliveryAddress.city} - ${order.deliveryAddress.pincode}</p>
        </div>
        <h4 style="color:#1e293b;">Order Items</h4>
        <table style="width:100%;border-collapse:collapse;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
          <thead style="background:#e2e8f0;">
            <tr>
              <th style="padding:8px;text-align:left;">Product</th>
              <th style="padding:8px;text-align:center;">Qty</th>
              <th style="padding:8px;text-align:right;">Price</th>
              <th style="padding:8px;text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsList}
          </tbody>
          <tfoot style="background:#f1f5f9;">
            <tr>
              <td colspan="3" style="padding:8px;text-align:right;font-weight:bold;">Total Amount:</td>
              <td style="padding:8px;text-align:right;font-weight:bold;color:#1e3a8a;">₹${order.totalAmount.toLocaleString('en-IN')}</td>
            </tr>
          </tfoot>
        </table>
        <p style="color:#475569;margin-top:16px;font-size:0.9rem;">You can track your order status on our website. We will notify you when your order is shipped.</p>
      </div>
      <div style="background:#0f172a;color:#94a3b8;padding:16px;text-align:center;font-size:0.85rem;">
        <p style="margin:0;">AVIRU INDUSTRY | 123 Industrial Estate, Mumbai</p>
        <p style="margin:4px 0 0;">info@aviruindustry.com | +91 98765 43210</p>
      </div>
  `;

  const mailOptions = {
    from: '"AVIRU INDUSTRY" <orders@aviruindustry.com>',
    to,
    subject: `Order Confirmed - ${order.id}`,
    html
  };

  if (transporter && process.env.SMTP_USER) {
    try {
      await transporter.sendMail(mailOptions);
      console.log('Order confirmation email sent to', to);
    } catch (err) {
      console.error('Email send failed:', err.message);
    }
  } else {
    console.log('Mock email sent to', to, 'for order', order.id);
  }
}

// ─── API ROUTES ───

// Get all products with pagination, search, filter, and sort (Prisma)
app.get('/api/products', async (req, res) => {
  try {
    let where = {};
    
    // Filter by availability
    const available = req.query.available;
    if (available === 'true') where.available = { not: false };
    if (available === 'false') where.available = false;
    
    // Search
    const search = req.query.search;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }
    
    // Filter by category
    const category = req.query.category;
    if (category && category !== 'All') where.category = category;
    
    // Price range
    const minPrice = parseFloat(req.query.minPrice);
    const maxPrice = parseFloat(req.query.maxPrice);
    if (!isNaN(minPrice)) where.price = { ...where.price, gte: minPrice };
    if (!isNaN(maxPrice)) where.price = { ...where.price, lte: maxPrice };
    
    const products = await prisma.product.findMany({
      where,
      orderBy: req.query.sort === 'price_asc' ? { price: 'asc' } :
               req.query.sort === 'price_desc' ? { price: 'desc' } :
               req.query.sort === 'name_asc' ? { name: 'asc' } :
               req.query.sort === 'name_desc' ? { name: 'desc' } :
               req.query.sort === 'date_desc' ? { createdAt: 'desc' } :
               req.query.sort === 'date_asc' ? { createdAt: 'asc' } : { createdAt: 'desc' }
    });
    
    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const startIndex = (page - 1) * limit;
    const paginatedProducts = products.slice(startIndex, startIndex + limit);
    
    res.json({
      products: paginatedProducts,
      pagination: {
        total: products.length,
        page,
        limit,
        totalPages: Math.ceil(products.length / limit),
        hasNextPage: startIndex + limit < products.length,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    console.error('GET /api/products error:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// Get single product (Prisma)
app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id }
    });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (error) {
    console.error('GET /api/products/:id error:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// Add product (with optional image - compressed, Prisma)
app.post('/api/products', imageUpload.single('image'), compressImageMiddleware, async (req, res) => {
  try {
    const { name, category, description, price, available } = req.body;
    
    if (!name || !category || !price) {
      return res.status(400).json({ error: 'Name, category, and price are required' });
    }
    
    const productData = {
      name,
      category,
      description: description || '',
      price: parseFloat(price),
      available: available === 'false' ? false : true,
      image: req.file ? `/uploads/${req.file.filename}` : null
    };
    
    const newProduct = await createProduct(productData);
    res.status(201).json(newProduct);
  } catch (error) {
    console.error('POST /api/products error:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// Update product (with optional image - compressed, Prisma)
app.put('/api/products/:id', imageUpload.single('image'), compressImageMiddleware, async (req, res) => {
  try {
    const productId = req.params.id;
    const { name, category, description, price, available } = req.body;
    
    // Fetch current product to check for old image
    const currentProduct = await prisma.product.findUnique({ where: { id: productId } });
    if (!currentProduct) return res.status(404).json({ error: 'Product not found' });
    
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (category !== undefined) updateData.category = category;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = parseFloat(price);
    if (available !== undefined) updateData.available = available === 'false' ? false : true;
    
    if (req.file) {
      // Delete old image if exists
      if (currentProduct.image) {
        const oldPath = path.join(__dirname, currentProduct.image);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      updateData.image = `/uploads/${req.file.filename}`;
    }
    
    const updatedProduct = await updateProduct(productId, updateData);
    res.json(updatedProduct);
  } catch (error) {
    console.error('PUT /api/products/:id error:', error);
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Product not found' });
    } else {
      res.status(500).json({ error: 'Failed to update product' });
    }
  }
});

// Delete product (Prisma)
app.delete('/api/products/:id', async (req, res) => {
  try {
    const product = await deleteProduct(req.params.id);
    
    // Clean up image file
    if (product.image) {
      const imgPath = path.join(__dirname, product.image);
      if (fs.existsSync(imgPath)) {
        fs.unlinkSync(imgPath);
      }
    }
    
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/products/:id error:', error);
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Product not found' });
    } else {
      res.status(500).json({ error: 'Failed to delete product' });
    }
  }
});

// ─── USER AUTHENTICATION ROUTES ───

// Register (Prisma)
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    
    const newUser = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        phone: phone || null
      }
    });
    
    // Return user without password
    const { password: _, ...userWithoutPassword } = newUser;
    res.status(201).json({ success: true, user: userWithoutPassword });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// Login (Prisma)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    res.json({ success: true, user: userWithoutPassword });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ─── WISHLIST ROUTES (Prisma) ───

// Get wishlist - return array of product IDs
app.get('/api/wishlist/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    
    // Verify user exists
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const wishlistItems = await prisma.wishlistItem.findMany({
      where: { userId },
      select: { productId: true }
    });
    
    const wishlist = wishlistItems.map(item => item.productId);
    res.json(wishlist);
  } catch (error) {
    console.error('GET wishlist error:', error);
    res.status(500).json({ error: 'Failed to fetch wishlist' });
  }
});

// Add to wishlist
app.post('/api/wishlist/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const { productId } = req.body;
    
    if (!productId) return res.status(400).json({ error: 'productId required' });
    
    // Verify user and product exist
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!user || !product) return res.status(404).json({ error: 'User or product not found' });
    
    // Check if already exists
    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId, productId } }
    });
    if (existing) return res.status(409).json({ error: 'Product already in wishlist' });
    
    await prisma.wishlistItem.create({
      data: { userId, productId }
    });
    
    const wishlistItems = await prisma.wishlistItem.findMany({
      where: { userId },
      select: { productId: true }
    });
    const wishlist = wishlistItems.map(item => item.productId);
    
    res.status(201).json({ success: true, wishlist });
  } catch (error) {
    console.error('POST wishlist error:', error);
    res.status(500).json({ error: 'Failed to add to wishlist' });
  }
});

// Remove from wishlist
app.delete('/api/wishlist/:userId/:productId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const productId = req.params.productId;
    
    // Verify exists before delete
    const wishlistItem = await prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId, productId } }
    });
    if (!wishlistItem) return res.status(404).json({ error: 'Item not in wishlist' });
    
    await prisma.wishlistItem.delete({
      where: { userId_productId: { userId, productId } }
    });
    
    const wishlistItems = await prisma.wishlistItem.findMany({
      where: { userId },
      select: { productId: true }
    });
    const wishlist = wishlistItems.map(item => item.productId);
    
    res.json({ success: true, wishlist });
  } catch (error) {
    console.error('DELETE wishlist error:', error);
    res.status(500).json({ error: 'Failed to remove from wishlist' });
  }
});

// ─── CART ROUTES (Prisma) ───

// Get cart - return { items: [{productId, quantity}] }
app.get('/api/cart/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    
    // Verify user exists
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      select: { productId: true, quantity: true }
    });
    
    const cart = { items: cartItems };
    res.json(cart);
  } catch (error) {
    console.error('GET cart error:', error);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// Add to cart / update quantity
app.post('/api/cart/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const { productId, quantity = 1 } = req.body;
    
    if (!productId || quantity < 1) {
      return res.status(400).json({ error: 'productId and valid quantity required' });
    }
    
    // Verify user and product exist
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!user || !product) return res.status(404).json({ error: 'User or product not found' });
    
    // Check if item exists
    const existingItem = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId, productId } }
    });
    
    let cartItems;
    if (existingItem) {
      // Update quantity
      await prisma.cartItem.update({
        where: { userId_productId: { userId, productId } },
        data: { quantity: existingItem.quantity + parseInt(quantity) }
      });
    } else {
      // Create new item
      await prisma.cartItem.create({
        data: { userId, productId, quantity: parseInt(quantity) }
      });
    }
    
    // Return updated cart
    cartItems = await prisma.cartItem.findMany({
      where: { userId },
      select: { productId: true, quantity: true }
    });
    
    res.status(201).json({ items: cartItems });
  } catch (error) {
    console.error('POST cart error:', error);
    res.status(500).json({ error: 'Failed to add to cart' });
  }
});

// Update cart quantity
app.put('/api/cart/:userId/:productId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const productId = req.params.productId;
    const { quantity } = req.body;
    
    if (quantity === undefined || quantity < 0) {
      return res.status(400).json({ error: 'Valid quantity required' });
    }
    
    // Find item
    const cartItem = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId, productId } }
    });
    
    if (!cartItem) {
      return res.status(404).json({ error: 'Item not found in cart' });
    }
    
    if (quantity === 0) {
      // Remove item
      await prisma.cartItem.delete({
        where: { userId_productId: { userId, productId } }
      });
    } else {
      // Update quantity
      await prisma.cartItem.update({
        where: { userId_productId: { userId, productId } },
        data: { quantity: parseInt(quantity) }
      });
    }
    
    // Return updated cart
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      select: { productId: true, quantity: true }
    });
    
    res.json({ items: cartItems });
  } catch (error) {
    console.error('PUT cart error:', error);
    res.status(500).json({ error: 'Failed to update cart' });
  }
});

// Remove from cart
app.delete('/api/cart/:userId/:productId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const productId = req.params.productId;
    
    const cartItem = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId, productId } }
    });
    
    if (!cartItem) {
      return res.status(404).json({ error: 'Item not in cart' });
    }
    
    await prisma.cartItem.delete({
      where: { userId_productId: { userId, productId } }
    });
    
    // Return updated cart
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      select: { productId: true, quantity: true }
    });
    
    res.json({ items: cartItems });
  } catch (error) {
    console.error('DELETE cart error:', error);
    res.status(500).json({ error: 'Failed to remove from cart' });
  }
});

// ─── ORDER ROUTES ───

// Create order (checkout, Prisma)
app.post('/api/orders', async (req, res) => {
  try {
    const { userId, deliveryAddress } = req.body;

    if (!userId || !deliveryAddress) {
      return res.status(400).json({ error: 'User ID and delivery address are required' });
    }

    // Get user's cart items from Prisma
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      include: { product: true }
    });

    if (cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Get user details
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Build order items
    let totalAmount = 0;
    const orderItemsData = cartItems.map(item => {
      totalAmount += item.product.price * item.quantity;
      return {
        orderId: '', // Will be set after order creation
        productId: item.productId,
        name: item.product.name,
        image: item.product.image,
        price: item.product.price,
        quantity: item.quantity
      };
    });

    // Create main order
    const orderId = 'ORD-' + Date.now().toString(36).toUpperCase();
    const order = await prisma.order.create({
      data: {
        orderId,
        userId,
        customerName: user.name,
        customerEmail: user.email,
        customerPhone: user.phone || deliveryAddress.phone,
        totalAmount,
        deliveryAddress,
        paymentMethod: 'Cash on Delivery',
        status: 'Pending',
        statusHistory: [
          { status: 'Pending', timestamp: new Date().toISOString(), note: 'Order placed' }
        ]
      }
    });

    // Create order items
    const orderItems = await prisma.$transaction(
      orderItemsData.map(itemData => 
        prisma.orderItem.create({
          data: { ...itemData, orderId: order.id }
        })
      )
    );

    // Clear user's cart
    await prisma.cartItem.deleteMany({ where: { userId } });

    // Send confirmation email
    await sendOrderConfirmationEmail(user.email, {
      ...order,
      items: orderItemsData.map((item, index) => ({
        ...item,
        id: orderItems[index].id
      }))
    });

    res.status(201).json({ success: true, order: { ...order, items: orderItemsData } });
  } catch (error) {
    console.error('POST /api/orders error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Get orders for a user (Prisma)
app.get('/api/orders/user/:userId', async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.params.userId },
      include: {
        items: {
          include: { product: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(orders);
  } catch (error) {
    console.error('GET /api/orders/user/:userId error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Get single order (Prisma)
app.get('/api/orders/:orderId', async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.orderId },
      include: {
        items: {
          include: { product: true }
        }
      }
    });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (error) {
    console.error('GET /api/orders/:orderId error:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// Get all orders (admin) - FIXED: Now uses proper async Prisma query with relations
// Frontend expects: array of {id, customerName/email/phone, items[], totalAmount, status, createdAt, deliveryAddress, statusHistory}
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await readOrders({
      include: {
        items: {
          include: { product: true }
        },
        user: true
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(orders);
  } catch (error) {
    console.error('Error fetching admin orders:', error);
    res.status(500).json({ error: 'Error loading orders' });
  }
});

// Update order status - FIXED: Proper error handling + emitOrdersUpdated() stub
// Logs orderId, handles P2025 specifically, returns full order
function emitOrdersUpdated() {
  console.log('📡 Orders updated event emitted (placeholder)');
  // TODO: Socket.io real-time update in future
}

// Update order status (updated with Prisma & socket emit)
app.put('/api/orders/:orderId/status', async (req, res) => {
  try {
    const orderId = req.params.orderId;
    const { status, note } = req.body;
    
    console.log(`PUT /api/orders/${orderId}/status - Status: ${status}`);
    
    const validStatuses = ['Pending', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const order = await updateOrderStatus(orderId, status, note || `Status updated to ${status}`);
    emitOrdersUpdated();
    res.json({ success: true, order });
  } catch (error) {
    console.error('PUT /api/orders/:orderId/status ERROR:', error.code || error.message);
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Order not found' });
    } else {
      res.status(500).json({ error: 'Failed to update order status', details: error.message });
    }
  }
});

// Admin login (unchanged)
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    res.json({ success: true, token: 'aviru-admin-token-2024' });
  } else {
    res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
});

// ===== NEW BULK OPERATIONS & EXPORTS =====

// 1. BULK DELETE PRODUCTS - Prisma deleteMany
app.delete('/api/products/bulk', async (req, res) => {
  try {
    const { ids } = req.body;
    console.log('Bulk delete received IDs:', ids);
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'Product IDs array required' });
    }

    const result = await prisma.product.deleteMany({
      where: { id: { in: ids } }
    });
    console.log('Bulk delete affected:', result.count);

    // Clean up images for deleted products
    const products = await prisma.product.findMany({ 
      where: { id: { in: ids } },
      select: { image: true }
    });
    for (const product of products) {
      if (product.image) {
        const imgPath = path.join(__dirname, product.image);
        if (fs.existsSync(imgPath)) {
          fs.unlinkSync(imgPath);
          console.log('Deleted image:', product.image);
        }
      }
    }

    res.json({ 
      success: true, 
      deletedCount: result.count,
      ids: ids 
    });
  } catch (error) {
    console.error('Bulk delete error:', error);
    res.status(500).json({ error: 'Failed to delete products', details: error.message });
  }
});

// 2. BULK UPDATE STATUS - Prisma updateMany
app.put('/api/products/bulk-status', async (req, res) => {
  try {
    const { ids, status } = req.body;
    console.log('Bulk status update - IDs:', ids, 'Status:', status);
    
    if (!Array.isArray(ids) || ids.length === 0 || status === undefined) {
      return res.status(400).json({ error: 'IDs array and status (true/false) required' });
    }

    const available = status === 'available' || status === true;
    
    const result = await prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { available }
    });
    
    console.log('Bulk status update affected:', result.count, 'New status:', available ? 'Available' : 'Not Available');
    
    res.json({ 
      success: true, 
      updatedCount: result.count,
      status: available ? 'Available' : 'Not Available',
      ids 
    });
  } catch (error) {
    console.error('Bulk status error:', error);
    res.status(500).json({ error: 'Failed to update product status', details: error.message });
  }
});

// 3. BULK UPDATE ORDERS STATUS
app.post('/api/orders/bulk-status', async (req, res) => {
  try {
    const { ids, status, note } = req.body;
    if (!Array.isArray(ids) || ids.length === 0 || !status) {
      return res.status(400).json({ error: 'Order IDs and status required' });
    }

    const validStatuses = ['Pending', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const results = await prisma.$transaction(
      ids.map(id => 
        prisma.order.updateMany({
          where: { id },
          data: {
            status,
            statusHistory: {
              push: { status, timestamp: new Date().toISOString(), note: note || `Bulk updated to ${status}` }
            }
          }
        }).catch(() => null)
      )
    );

    res.json({ success: true, updatedCount: results.length });
  } catch (error) {
    console.error('Bulk status update error:', error);
    res.status(500).json({ error: 'Failed to update orders' });
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`AVIRU INDUSTRY server running at http://localhost:${PORT}`);
  console.log(`Admin Panel: http://localhost:${PORT}/admin.html`);
});
