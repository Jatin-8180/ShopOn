// End-to-end API test. Needs the server running on a freshly seeded database:
//   npm run seed && npm run dev   (then, in another terminal)   npm test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const BASE = process.env.API_URL || 'http://localhost:5000/api';

const call = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => ({})) };
};
const S = {}; // shared state across ordered tests
const email = (n) => `${n}.${Date.now()}@test.dev`;
const PW = 'Passw0rdX';
const addr = { name: 'Test User', phone: '9876543210', line1: '12 Test Street', city: 'Gwalior', state: 'Madhya Pradesh', pincode: '474001' };

test('health check', async () => assert.equal((await call('/health')).status, 200));

test('registration rejects a weak password and accepts a strong one', async () => {
  assert.equal((await call('/auth/register', { method: 'POST', body: { name: 'A', email: email('weak'), password: 'abc' } })).status, 400);
  const r = await call('/auth/register', { method: 'POST', body: { name: 'Buyer', email: S.email = email('buyer'), password: PW } });
  assert.equal(r.status, 201); S.token = r.data.token; assert.equal(r.data.user.role, 'customer');
});
test('a client cannot self-assign the admin role', async () => {
  const r = await call('/auth/register', { method: 'POST', body: { name: 'Sneaky', email: email('sneaky'), password: PW, role: 'admin' } });
  assert.equal(r.data.user.role, 'customer');
});
test('duplicate email and wrong password are rejected', async () => {
  assert.equal((await call('/auth/register', { method: 'POST', body: { name: 'B', email: S.email, password: PW } })).status, 409);
  assert.equal((await call('/auth/login', { method: 'POST', body: { email: S.email, password: 'Wrong123x' } })).status, 401);
  assert.equal((await call('/auth/login', { method: 'POST', body: { email: S.email, password: PW } })).status, 200);
});
test('protected routes require a token', async () => {
  assert.equal((await call('/cart')).status, 401);
  assert.equal((await call('/orders')).status, 401);
});
test('product listing: filters, sorting, pagination', async () => {
  const all = await call('/products?limit=48'); assert.equal(all.data.total, 40);
  const cat = await call('/products?category=Electronics'); assert.equal(cat.data.total, 4);
  const asc = (await call('/products?sort=price-asc&limit=48')).data.products.map(p => p.salePrice);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  const pg = await call('/products?limit=12&page=2'); assert.equal(pg.data.products.length, 12); assert.equal(pg.data.pages, 4);
  const price = await call('/products?minPrice=1000&maxPrice=2000&limit=48'); assert.ok(price.data.products.every(p => p.salePrice >= 1000 && p.salePrice <= 2000));
  const stock = await call('/products?inStock=true&limit=48'); assert.ok(stock.data.products.every(p => p.stock > 0));
  assert.ok((await call('/products/suggest?q=wire')).data.length >= 1);
});
test('product detail and related items', async () => {
  const list = (await call('/products?category=Electronics&inStock=true')).data.products; S.product = list[0];
  const d = await call(`/products/${S.product.slug}`); assert.equal(d.status, 200); assert.ok(d.data.related.length > 0);
  assert.equal((await call('/products/no-such-slug')).status, 404);
});
test('cart: add, merge duplicate lines, change quantity, remove', async () => {
  const add = () => call('/cart/items', { method: 'POST', token: S.token, body: { product: S.product._id, qty: 1 } });
  await add(); const r = await add(); assert.equal(r.data.items.length, 1); assert.equal(r.data.items[0].qty, 2);
  const line = r.data.items[0]._id;
  assert.equal((await call(`/cart/items/${line}`, { method: 'PUT', token: S.token, body: { qty: 3 } })).data.items[0].qty, 3);
  assert.equal((await call(`/cart/items/${line}`, { method: 'DELETE', token: S.token })).data.items.length, 0);
});
test('coupon quote: valid, below minimum, unknown; server ignores client prices', async () => {
  const items = [{ product: S.product._id, qty: 1 }];
  const base = (await call('/coupons/quote', { method: 'POST', body: { items } })).data;
  assert.equal(base.subtotal, S.product.salePrice);
  const ok = await call('/coupons/quote', { method: 'POST', body: { items, coupon: 'welcome10' } });
  assert.equal(ok.status, 200); assert.ok(ok.data.discount > 0 && ok.data.discount <= 300);
  assert.equal((await call('/coupons/quote', { method: 'POST', body: { items: [{ product: S.product._id, qty: 1, price: 1 }], coupon: 'NOPE' } })).status, 400);
  const cheap = (await call('/products?sort=price-asc&inStock=true&limit=5')).data.products.find(p => !p.sizes.length && p.salePrice < 900);
  assert.equal((await call('/coupons/quote', { method: 'POST', body: { items: [{ product: cheap._id, qty: 1 }], coupon: 'FLAT200' } })).status, 400);
});
test('COD order: totals, stock reserved, unique ID, appears in history', async () => {
  const before = (await call(`/products/${S.product.slug}`)).data.product.stock;
  const items = [{ product: S.product._id, qty: 2 }];
  const bad = await call('/orders', { method: 'POST', token: S.token, body: { items, address: { ...addr, pincode: '12' }, paymentMethod: 'Cash on Delivery' } });
  assert.equal(bad.status, 400);
  const r = await call('/orders', { method: 'POST', token: S.token, body: { items, address: addr, paymentMethod: 'Cash on Delivery', coupon: 'WELCOME10' } });
  assert.equal(r.status, 201); S.order = r.data;
  assert.match(S.order.orderId, /^SHP/); assert.equal(S.order.paymentStatus, 'COD'); assert.equal(S.order.status, 'Order Placed');
  assert.equal(S.order.total, S.order.subtotal - S.order.discount + S.order.delivery);
  assert.equal((await call(`/products/${S.product.slug}`)).data.product.stock, before - 2);
  assert.equal((await call('/orders', { token: S.token })).data.length, 1);
});
test('overselling is blocked, even when split across lines', async () => {
  // Two lines of 10 each (20 total) against a product with fewer than 20 in stock, no size/colour options
  const p = (await call('/products?limit=48&inStock=true')).data.products.find(x => x.stock >= 11 && x.stock < 20 && !x.sizes.length && !x.colors.length);
  assert.ok(p, 'seed should contain a product with 11 to 19 in stock');
  const r = await call('/orders', { method: 'POST', token: S.token, body: { items: [{ product: p._id, qty: 10 }, { product: p._id, qty: 10 }], address: addr, paymentMethod: 'Cash on Delivery' } });
  assert.equal(r.status, 409);
  assert.equal((await call(`/products/${p.slug}`)).data.product.stock, p.stock); // nothing was left reserved
});
test('another customer cannot read or cancel this order', async () => {
  const other = (await call('/auth/register', { method: 'POST', body: { name: 'Other', email: email('other'), password: PW } })).data.token;
  assert.equal((await call(`/orders/${S.order.orderId}`, { token: other })).status, 404);
  assert.equal((await call(`/orders/${S.order.orderId}/cancel`, { method: 'PUT', token: other })).status, 404);
});
test('online payment is refused clearly when Razorpay is not configured', async () => {
  const items = [{ product: S.product._id, qty: 1 }];
  const o = await call('/orders', { method: 'POST', token: S.token, body: { items, address: addr, paymentMethod: 'UPI' } });
  assert.equal(o.data.paymentStatus, 'Pending'); S.upi = o.data;
  const p = await call('/payments/create', { method: 'POST', token: S.token, body: { orderId: o.data.orderId } });
  assert.equal(p.status, 503);
  const v = await call('/payments/verify', { method: 'POST', token: S.token, body: { orderId: o.data.orderId, razorpay_order_id: 'x', razorpay_payment_id: 'y', razorpay_signature: 'z' } });
  assert.equal(v.status, 400); // can never be marked paid without a valid signature
});
test('cancelling restores stock', async () => {
  const mid = (await call(`/products/${S.product.slug}`)).data.product.stock;
  const c = await call(`/orders/${S.upi.orderId}/cancel`, { method: 'PUT', token: S.token });
  assert.equal(c.status, 200); assert.equal(c.data.order.status, 'Cancelled');
  assert.equal((await call(`/products/${S.product.slug}`)).data.product.stock, mid + 1);
  assert.equal((await call(`/orders/${S.upi.orderId}/cancel`, { method: 'PUT', token: S.token })).status, 400);
});
test('wishlist and recently viewed', async () => {
  assert.equal((await call(`/user/wishlist/${S.product._id}`, { method: 'POST', token: S.token })).status, 201);
  assert.equal((await call('/user/wishlist', { token: S.token })).data.length, 1);
  await call(`/user/recently-viewed/${S.product._id}`, { method: 'POST', token: S.token });
  assert.equal((await call('/user/recently-viewed', { token: S.token })).data.length, 1);
  assert.equal((await call('/user/recommendations', { token: S.token })).status, 200);
});
test('wishlist removal and address add/delete', async () => {
  assert.equal((await call(`/user/wishlist/${S.product._id}`, { method: 'DELETE', token: S.token })).status, 200);
  assert.equal((await call('/user/wishlist', { token: S.token })).data.length, 0);
  assert.equal((await call('/auth/addresses', { method: 'POST', token: S.token, body: { ...addr, pincode: 'abc' } })).status, 400);
  const a = await call('/auth/addresses', { method: 'POST', token: S.token, body: addr }); assert.equal(a.data.length, 1);
  assert.equal((await call(`/auth/addresses/${a.data[0]._id}`, { method: 'DELETE', token: S.token })).data.length, 0);
});
test('reviews update the rating and block duplicates', async () => {
  const body = { rating: 4, comment: 'Good' };
  assert.equal((await call(`/products/${S.product._id}/reviews`, { method: 'POST', token: S.token, body })).status, 201);
  assert.equal((await call(`/products/${S.product._id}/reviews`, { method: 'POST', token: S.token, body })).status, 409);
  assert.equal((await call(`/products/${S.product._id}/reviews`, { method: 'POST', token: S.token, body: { rating: 9 } })).status, 400);
});
test('customers cannot reach admin APIs', async () => {
  for (const p of ['/admin/stats', '/admin/orders', '/admin/customers', '/admin/inventory', '/coupons'])
    assert.equal((await call(p, { token: S.token })).status, 403, p);
  assert.equal((await call('/products', { method: 'POST', token: S.token, body: { name: 'x', price: 1, category: 'x' } })).status, 403);
});
test('admin: stats, product CRUD, status flow, coupons, categories', async () => {
  const a = await call('/auth/login', { method: 'POST', body: { email: 'admin@shopifya.test', password: process.env.ADMIN_PASSWORD || 'Admin@12345' } });
  assert.equal(a.status, 200); const t = a.data.token;
  const st = await call('/admin/stats', { token: t }); assert.equal(st.status, 200); assert.ok(st.data.totalOrders >= 2); assert.ok(st.data.totalSales > 0);
  const np = await call('/products', { method: 'POST', token: t, body: { name: 'Test Lamp', brand: 'Test', category: 'Home & Kitchen', price: 1000, discountPercent: 10, stock: 5, images: ['x'], rating: 5, sold: 999 } });
  assert.equal(np.status, 201); assert.equal(np.data.salePrice, 900); assert.equal(np.data.sold, 0); assert.equal(np.data.rating, 0); // protected fields ignored
  assert.equal((await call(`/products/${np.data._id}`, { method: 'PUT', token: t, body: { price: 1200 } })).data.price, 1200);
  assert.equal((await call(`/admin/inventory/${np.data._id}`, { method: 'PUT', token: t, body: { stock: 9 } })).data.stock, 9);
  assert.equal((await call(`/products/${np.data._id}`, { method: 'DELETE', token: t })).status, 200);
  const id = S.order.orderId, put = (status) => call(`/admin/orders/${id}/status`, { method: 'PUT', token: t, body: { status } });
  assert.equal((await put('Shipped')).status, 200);
  assert.equal((await put('Confirmed')).status, 400);          // cannot go backwards
  assert.equal((await put('Nonsense')).status, 400);
  assert.equal((await put('Out for Delivery')).status, 200);
  const d = await put('Delivered'); assert.equal(d.data.paymentStatus, 'Paid'); // COD is paid on delivery
  assert.equal((await put('Cancelled')).status, 400);          // delivered orders are final
  const cp = await call('/coupons', { method: 'POST', token: t, body: { code: 'T' + Date.now().toString(36), type: 'flat', value: 50 } }); assert.equal(cp.status, 201);
  assert.equal((await call(`/coupons/${cp.data._id}`, { method: 'DELETE', token: t })).status, 200);
  const cat = await call('/categories', { method: 'POST', token: t, body: { name: 'Temp Cat ' + Date.now() } }); assert.equal(cat.status, 201);
  assert.equal((await call(`/categories/${cat.data._id}`, { method: 'DELETE', token: t })).status, 200);
});
