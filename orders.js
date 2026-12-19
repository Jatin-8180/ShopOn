const router = require('express').Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const { protect } = require('../middleware/auth');
const { quote, httpError } = require('../utils/pricing');
router.use(protect);

const METHODS = ['UPI', 'Credit Card', 'Debit Card', 'Cash on Delivery', 'Net Banking'];

async function restoreStock(order) {
  await Promise.all(order.items.map(i => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty, sold: -i.qty } })));
}

router.post('/', async (req, res, next) => { try {
  const { items, address, paymentMethod, coupon } = req.body;
  if (!METHODS.includes(paymentMethod)) return res.status(400).json({ message: 'Choose a payment method.' });
  const a = address || {};
  if (!a.name || !/^\d{10}$/.test(a.phone || '') || !a.line1 || !a.city || !a.state || !/^\d{6}$/.test(a.pincode || ''))
    return res.status(400).json({ message: 'Complete the delivery address. Phone must be 10 digits and pincode 6 digits.' });

  const q = await quote(items, coupon);
  // Reserve stock atomically; roll back if any line fails (prevents overselling)
  const reserved = [];
  try {
    for (const i of q.items) {
      const r = await Product.updateOne({ _id: i.product, stock: { $gte: i.qty } }, { $inc: { stock: -i.qty, sold: i.qty } });
      if (!r.modifiedCount) throw httpError(409, `"${i.name}" just went out of stock.`);
      reserved.push(i);
    }
  } catch (e) {
    await Promise.all(reserved.map(i => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty, sold: -i.qty } })));
    throw e;
  }
  const cod = paymentMethod === 'Cash on Delivery';
  const order = await Order.create({
    user: req.user._id, items: q.items, address: { name: a.name, phone: a.phone, line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode },
    paymentMethod, paymentStatus: cod ? 'COD' : 'Pending', subtotal: q.subtotal, discount: q.discount, delivery: q.delivery, total: q.total, coupon: q.coupon,
    timeline: [{ status: 'Order Placed' }],
  });
  if (cod) await Cart.deleteOne({ user: req.user._id }); // online orders clear the cart only after payment is verified
  res.status(201).json(order);
} catch (e) { next(e); } });

router.get('/', async (req, res, next) => { try { res.json(await Order.find({ user: req.user._id }).sort('-createdAt')); } catch (e) { next(e); } });
router.get('/:orderId', async (req, res, next) => { try {
  const o = await Order.findOne({ orderId: req.params.orderId, user: req.user._id });
  o ? res.json(o) : res.status(404).json({ message: 'Order not found.' });
} catch (e) { next(e); } });

router.put('/:orderId/cancel', async (req, res, next) => { try {
  const o = await Order.findOne({ orderId: req.params.orderId, user: req.user._id });
  if (!o) return res.status(404).json({ message: 'Order not found.' });
  if (!['Order Placed', 'Confirmed'].includes(o.status)) return res.status(400).json({ message: `An order that is "${o.status}" can't be cancelled.` });
  o.status = 'Cancelled'; o.timeline.push({ status: 'Cancelled' });
  await o.save(); await restoreStock(o);
  res.json({ order: o, message: o.paymentStatus === 'Paid' ? 'Order cancelled. Our team will process your refund.' : 'Order cancelled.' });
} catch (e) { next(e); } });
module.exports = router;
module.exports.restoreStock = restoreStock;
