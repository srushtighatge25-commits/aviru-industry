const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function migrate() {
  console.log('🚀 Starting JSON → MongoDB Migration...');

  const DATA_DIR = path.join(__dirname, 'data');

  // 1. Migrate Products
  console.log('📦 Migrating Products...');
  const productsData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'products.json'), 'utf8'));
  for (const product of productsData) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: product,
      create: product
    });
  }
  console.log(`✅ ${productsData.length} Products migrated`);

  // 2. Migrate Users  
  console.log('👥 Migrating Users...');
  const usersData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'users.json'), 'utf8'));
  for (const user of usersData) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: user,
      create: user
    });
  }
  console.log(`✅ ${usersData.length} Users migrated`);

  // 3. Migrate Orders (complex - flatten items)
  console.log('📋 Migrating Orders...');
  const ordersData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'orders.json'), 'utf8'));
  for (const order of ordersData) {
    // Create main order
    await prisma.order.upsert({
      where: { id: order.id },
      update: {
        ...order,
        items: undefined, // Handled separately
        statusHistory: undefined
      },
      create: {
        ...order,
        items: undefined,
        statusHistory: order.statusHistory || []
      }
    });

    // Create order items
    for (const item of order.items || []) {
      await prisma.orderItem.create({
        data: {
          orderId: order.id,
          productId: item.productId,
          name: item.name,
          image: item.image,
          price: item.price,
          quantity: item.quantity
        }
      });
    }
  }
  console.log(`✅ ${ordersData.length} Orders + items migrated`);

  // Wishlists/Carts as JSON fields for simplicity (future migration)
  console.log('⭐ Migrating Wishlists/Carts...');
  const wishlists = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'wishlists.json'), 'utf8'));
  const carts = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'carts.json'), 'utf8'));
  
  // Store as JSON in User (or separate models later)
  for (const userId of Object.keys(wishlists)) {
    await prisma.user.update({
      where: { id: userId },
      data: { wishlist: JSON.stringify(wishlists[userId]) }
    });
  }

  console.log('🎉 Migration COMPLETE!');
  console.log('🔄 Run: npx prisma generate && npx prisma db push');
  
  await prisma.$disconnect();
}

migrate().catch(e => {
  console.error('Migration failed:', e);
  process.exit(1);
});

// Usage: node migrate-data.js

