const router = require('express').Router();
const crypto = require('crypto');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const { protect } = require('../middleware/auth');
router.use(protect);

const configured = () => process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && !process.env.RAZORPAY_KEY_ID.includes('xxxxx');
const client = () => new (require('razorpay'))({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

// Step 1: create a Razorpay order for an existing unpaid order. Amount comes from our DB.
router.post('/create', async (req, res, next) => { try {
  if (!configured()) return res.status(503).json({ message: 'Online payments are not set up yet. Add Razorpay test keys to .env or choose Cash on Delivery.' });
  const o = await Order.findOne({ orderId: req.body.orderId, user: req.user._id });
  if (!o) return res.status(404).json({ message: 'Order not found.' });
  if (o.paymentStatus !== 'Pending' || o.status === 'Cancelled') return res.status(400).json({ message: 'This order cannot be paid.' });
  const rp = await client().orders.create({ amount: o.total * 100, currency: 'INR', receipt: o.orderId });
  o.razorpayOrderId = rp.id; await o.save();
  res.json({ keyId: process.env.RAZORPAY_KEY_ID, razorpayOrderId: rp.id, amount: rp.amount, currency: rp.currency, orderId: o.orderId });
} catch (e) { next(e); } });

// Step 2: verify the signature server-side. Only a valid signature marks the order Paid.
router.post('/verify', async (req, res, next) => { try {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const o = await Order.findOne({ orderId, user: req.user._id });
  if (!o || !o.razorpayOrderId || o.razorpayOrderId !== razorpay_order_id) return res.status(400).json({ message: 'Payment details do not match this order.' });
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(razorpay_signature || ''));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    o.paymentStatus = 'Failed'; await o.save();
    return res.status(400).json({ message: 'Payment could not be verified. If money was deducted, it will be refunded.' });
  }
  o.paymentStatus = 'Paid'; o.razorpayPaymentId = razorpay_payment_id;
  if (o.status === 'Order Placed') { o.status = 'Confirmed'; o.timeline.push({ status: 'Confirmed' }); }
  await o.save(); await Cart.deleteOne({ user: req.user._id });
  res.json({ message: 'Payment verified.', order: o });
} catch (e) { next(e); } });
module.exports = router;
