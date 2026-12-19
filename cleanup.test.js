// Needs the same .env and database as the running server.
require('dotenv').config();
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const BASE = process.env.API_URL || 'http://localhost:5000/api';
const call = async (p, { method = 'GET', body, token } = {}) => { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) }); return r.json(); };
after(() => mongoose.disconnect());

test('unpaid online orders are cancelled after 30 minutes and stock is released; COD orders are untouched', async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const Order = require('../models/Order'), Product = require('../models/Product');
  const { cancelStaleUnpaid } = require('../utils/cleanup');
  const { token } = await call('/auth/register', { method: 'POST', body: { name: 'Clean', email: `clean.${Date.now()}@test.dev`, password: 'Passw0rdX' } });
  const p = (await call('/products?limit=48&inStock=true')).products.find(x => !x.sizes.length && !x.colors.length);
  const address = { name: 'T', phone: '9876543210', line1: 'x', city: 'y', state: 'z', pincode: '474001' };
  const before = (await Product.findById(p._id)).stock;
  const upi = await call('/orders', { method: 'POST', token, body: { items: [{ product: p._id, qty: 1 }], address, paymentMethod: 'UPI' } });
  const cod = await call('/orders', { method: 'POST', token, body: { items: [{ product: p._id, qty: 1 }], address, paymentMethod: 'Cash on Delivery' } });
  assert.equal((await Product.findById(p._id)).stock, before - 2);
  assert.equal(await cancelStaleUnpaid(), 0); // too recent
  await Order.collection.updateMany({ orderId: { $in: [upi.orderId, cod.orderId] } }, { $set: { createdAt: new Date(Date.now() - 45 * 60 * 1000) } });
  assert.equal(await cancelStaleUnpaid(), 1);
  assert.equal((await Order.findOne({ orderId: upi.orderId })).status, 'Cancelled');
  assert.equal((await Order.findOne({ orderId: cod.orderId })).status, 'Order Placed');
  assert.equal((await Product.findById(p._id)).stock, before - 1);
  assert.equal(await cancelStaleUnpaid(), 0); // idempotent
});
