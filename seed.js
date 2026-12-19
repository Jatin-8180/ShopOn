require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User'), Product = require('../models/Product'), Coupon = require('../models/Coupon'), Category = require('../models/Category');
const Order = require('../models/Order'), Cart = require('../models/Cart');

// Image URLs are placeholders (picsum seeds). Swap for your own CDN/product photos before launch.
const img = (seed) => [1, 2, 3].map(i => `https://picsum.photos/seed/${seed}-${i}/800/800`);
const CATS = {
  'Electronics': [['Aura ANC Wireless Headphones', 'Aura', 7999, 35], ['Pulse Smartwatch S2', 'Pulse', 5999, 40], ['Volt 20000mAh Power Bank', 'Volt', 2199, 25], ['Lumen 4K Action Camera', 'Lumen', 9999, 30]],
  'Fashion & Clothing': [['Linen Blend Shirt', 'Loom', 1999, 45], ['Everyday Cotton Tee 3-Pack', 'Loom', 1499, 30], ['Quilted Winter Jacket', 'Norde', 4499, 50], ['Relaxed Fit Chinos', 'Norde', 2299, 35]],
  "Men's Collection": [['Classic Oxford Shirt', 'Harlow', 2499, 40], ['Slim Fit Denim', 'Harlow', 2999, 35], ['Merino Crew Sweater', 'Norde', 3499, 20], ['Tailored Blazer', 'Harlow', 7999, 45]],
  "Women's Collection": [['Floral Wrap Dress', 'Saanvi', 3299, 40], ['High-Rise Palazzo Pants', 'Saanvi', 1899, 30], ['Handloom Cotton Kurta', 'Saanvi', 2199, 25], ['Satin Slip Skirt', 'Loom', 1799, 35]],
  'Shoes & Footwear': [['Cloudstride Running Shoes', 'Stride', 5499, 30], ['Leather Derby Shoes', 'Harlow', 4999, 25], ['Canvas Low Sneakers', 'Stride', 2499, 40], ['Cushion Slide Sandals', 'Stride', 1299, 20]],
  'Beauty & Personal Care': [['Vitamin C Face Serum', 'Dewy', 999, 20], ['Mineral Sunscreen SPF 50', 'Dewy', 699, 15], ['Argan Hair Oil', 'Rooted', 549, 10], ['Beard Grooming Kit', 'Rooted', 1499, 30]],
  'Home & Kitchen': [['Cast Iron Skillet 26cm', 'Hearth', 2799, 30], ['Ceramic Dinner Set (16 pc)', 'Hearth', 4999, 40], ['Cotton Bedsheet King Size', 'Nest', 1999, 45], ['Air Fryer 4.5L', 'Hearth', 6999, 35]],
  'Accessories': [['Full-Grain Leather Wallet', 'Harlow', 1499, 25], ['Polarised Aviator Sunglasses', 'Lumen', 2499, 40], ['Canvas Weekender Bag', 'Norde', 3299, 30], ['Minimal Steel Watch', 'Pulse', 4499, 35]],
  'Sports & Fitness': [['Non-Slip Yoga Mat 6mm', 'Stride', 1299, 30], ['Adjustable Dumbbell Pair', 'Ironwood', 5999, 25], ['Resistance Band Set', 'Ironwood', 799, 20], ['Insulated Sports Bottle 1L', 'Stride', 899, 15]],
  'Books & Stationery': [['Dot-Grid Notebook A5', 'Paperly', 399, 10], ['Gel Pen Set (12 colours)', 'Paperly', 349, 15], ['Desk Planner 2027', 'Paperly', 599, 20], ['Mechanical Pencil Set', 'Paperly', 799, 25]],
};
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Coupon.deleteMany({}), Category.deleteMany({}), Order.deleteMany({}), Cart.deleteMany({})]);
  const adminPw = process.env.ADMIN_PASSWORD || 'Admin@12345';
  await User.create({ name: 'Store Admin', email: 'admin@shopifya.test', password: adminPw, role: 'admin' });
  let n = 0;
  const docs = [];
  for (const [category, items] of Object.entries(CATS))
    for (const [name, brand, price, discountPercent] of items) {
      n++;
      const clothing = /Fashion|Men|Women/.test(category), shoes = /Shoes/.test(category);
      docs.push({
        name, brand, category, price, discountPercent, images: img(name.split(' ')[0].toLowerCase() + n),
        description: `${name} by ${brand}. Thoughtfully made, tested for everyday use and backed by a 7-day easy return.`,
        stock: n % 9 === 0 ? 0 : 10 + (n * 7) % 90, featured: n % 3 === 0, sold: (n * 37) % 500,
        rating: +(3.6 + ((n * 7) % 14) / 10).toFixed(1), numReviews: 12 + (n * 13) % 300,
        sizes: shoes ? ['6', '7', '8', '9', '10'] : clothing ? ['S', 'M', 'L', 'XL'] : [],
        colors: clothing || shoes ? ['Black', 'Navy', 'Sand'] : [],
        specs: [{ key: 'Brand', value: brand }, { key: 'Warranty', value: '6 months' }],
      });
    }
  await Category.create(Object.keys(CATS).map(name => ({ name, image: `https://picsum.photos/seed/cat-${name.length}${name[0]}/600/600` })));
  await Product.create(docs); // create (not insertMany) so slug hooks run
  await Coupon.create([
    { code: 'WELCOME10', type: 'percent', value: 10, minOrder: 999, maxDiscount: 300 },
    { code: 'FLAT200', type: 'flat', value: 200, minOrder: 1999 },
  ]);
  console.log(`Seeded ${docs.length} products, 2 coupons, admin: admin@shopifya.test / ${adminPw}`);
  if (process.argv.includes('--demo')) {
    // 8 demo customers and 80 orders spread over the last 30 days so the admin charts have data
    const prods = await Product.find(), users = [];
    for (let i = 1; i <= 8; i++) users.push(await User.create({ name: `Demo Customer ${i}`, email: `customer${i}@demo.test`, password: 'Demo@12345' }));
    const mix = ['Delivered', 'Delivered', 'Delivered', 'Delivered', 'Shipped', 'Confirmed', 'Order Placed', 'Cancelled'];
    for (let k = 0; k < 80; k++) {
      const when = new Date(Date.now() - Math.random() * 30 * 864e5);
      const items = Array.from({ length: 1 + (k % 3) }, (_, j) => { const p = prods[(k * 7 + j * 13) % prods.length]; return { product: p._id, name: p.name, image: p.images[0], category: p.category, price: p.salePrice, qty: 1 + (k % 2) }; });
      const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0), delivery = subtotal >= 999 ? 0 : 49, status = mix[k % mix.length], cod = k % 3 === 0;
      await Order.create({ user: users[k % 8]._id, items, address: { name: users[k % 8].name, phone: '9876543210', line1: '12 Demo Street', city: 'Gwalior', state: 'Madhya Pradesh', pincode: '474001' },
        paymentMethod: cod ? 'Cash on Delivery' : 'UPI', paymentStatus: status === 'Delivered' ? 'Paid' : cod ? 'COD' : 'Paid', subtotal, discount: 0, delivery, total: subtotal + delivery, status, timeline: [{ status: 'Order Placed', at: when }], createdAt: when });
    }
    console.log('Added 8 demo customers (customerN@demo.test / Demo@12345) and 80 demo orders');
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
