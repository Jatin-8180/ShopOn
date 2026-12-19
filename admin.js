const router = require('express').Router();
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');
const { restoreStock } = require('./orders');
router.use(protect, adminOnly);

const FLOW = ['Order Placed', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];
const live = { status: { $ne: 'Cancelled' } };

router.get('/stats', async (req, res, next) => { try {
  const since = new Date(Date.now() - 30 * 864e5);
  const [sales, orders, customers, byStatus, recent, liveOrders, top, lowStock] = await Promise.all([
    Order.aggregate([{ $match: live }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.countDocuments(), User.countDocuments({ role: 'customer' }),
    Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Order.find({ ...live, createdAt: { $gte: since } }).select('createdAt total').lean(),
    Order.find(live).select('items.category items.price items.qty').lean(),
    Product.find().sort('-sold').limit(5).select('name sold images'),
    Product.find({ stock: { $lte: 5 } }).sort('stock').limit(10).select('name stock category'),
  ]);
  // Daily buckets in India time, with zero-filled gaps so charts have a continuous axis
  const day = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const buckets = {};
  for (let i = 29; i >= 0; i--) buckets[day(Date.now() - i * 864e5)] = { _id: day(Date.now() - i * 864e5), revenue: 0, orders: 0 };
  for (const o of recent) { const b = buckets[day(o.createdAt)]; if (b) { b.revenue += o.total; b.orders++; } }
  const daily = Object.values(buckets);
  const rev = {};
  for (const o of liveOrders) for (const i of o.items) if (i.category) rev[i.category] = (rev[i.category] || 0) + i.price * i.qty;
  const byCategory = Object.entries(rev).map(([_id, revenue]) => ({ _id, revenue })).sort((a, b) => b.revenue - a.revenue);
  res.json({ totalSales: sales[0]?.total || 0, totalOrders: orders, customers, ordersByStatus: byStatus, daily, byCategory, topProducts: top, lowStock });
} catch (e) { next(e); } });

router.get('/orders', async (req, res, next) => { try {
  const page = Math.max(1, +req.query.page || 1), limit = 20, f = req.query.status ? { status: req.query.status } : {};
  const [orders, total] = await Promise.all([Order.find(f).populate('user', 'name email').sort('-createdAt').skip((page - 1) * limit).limit(limit), Order.countDocuments(f)]);
  res.json({ orders, page, pages: Math.ceil(total / limit), total });
} catch (e) { next(e); } });

router.put('/orders/:orderId/status', async (req, res, next) => { try {
  const o = await Order.findOne({ orderId: req.params.orderId });
  if (!o) return res.status(404).json({ message: 'Order not found.' });
  const next_ = req.body.status;
  if (['Delivered', 'Cancelled'].includes(o.status)) return res.status(400).json({ message: `${o.status} orders can't be changed.` });
  if (next_ !== 'Cancelled' && FLOW.indexOf(next_) < 0) return res.status(400).json({ message: 'Unknown status.' });
  if (next_ !== 'Cancelled' && FLOW.indexOf(next_) <= FLOW.indexOf(o.status)) return res.status(400).json({ message: 'Status can only move forward.' });
  if (next_ === 'Cancelled') await restoreStock(o);
  o.status = next_; o.timeline.push({ status: next_ });
  if (next_ === 'Delivered' && o.paymentStatus === 'COD') o.paymentStatus = 'Paid';
  await o.save(); res.json(o);
} catch (e) { next(e); } });

router.get('/customers', async (req, res, next) => { try {
  const users = await User.find({ role: 'customer' }).sort('-createdAt').select('name email phone createdAt').lean();
  const spend = await Order.aggregate([{ $match: live }, { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: '$total' } } }]);
  const m = Object.fromEntries(spend.map(s => [String(s._id), s]));
  res.json(users.map(u => ({ ...u, orders: m[u._id]?.orders || 0, spent: m[u._id]?.spent || 0 })));
} catch (e) { next(e); } });

router.get('/products', async (req, res, next) => { try {
  const page = Math.max(1, +req.query.page || 1), limit = 15;
  const f = req.query.q ? { name: { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {};
  const [products, total] = await Promise.all([Product.find(f).sort('-createdAt').select('-reviews').skip((page - 1) * limit).limit(limit).lean({ virtuals: true }), Product.countDocuments(f)]);
  res.json({ products, page, pages: Math.ceil(total / limit), total });
} catch (e) { next(e); } });

router.get('/inventory', async (req, res, next) => { try { res.json(await Product.find().sort('stock').select('name category brand stock sold price discountPercent')); } catch (e) { next(e); } });
router.put('/inventory/:id', async (req, res, next) => { try {
  const stock = parseInt(req.body.stock, 10);
  if (!(stock >= 0)) return res.status(400).json({ message: 'Stock must be 0 or more.' });
  const p = await Product.findByIdAndUpdate(req.params.id, { stock }, { new: true });
  p ? res.json({ _id: p._id, stock: p.stock }) : res.status(404).json({ message: 'Product not found.' });
} catch (e) { next(e); } });
module.exports = router;
