const router = require('express').Router();
const Coupon = require('../models/Coupon');
const { protect, adminOnly } = require('../middleware/auth');
const { quote } = require('../utils/pricing');

// Preview totals with a coupon (used by cart and checkout)
router.post('/quote', async (req, res, next) => { try {
  const q = await quote(req.body.items, req.body.coupon);
  res.json({ subtotal: q.subtotal, discount: q.discount, coupon: q.coupon, delivery: q.delivery, total: q.total });
} catch (e) { next(e); } });

router.get('/', protect, adminOnly, async (req, res, next) => { try { res.json(await Coupon.find().sort('-createdAt')); } catch (e) { next(e); } });
router.post('/', protect, adminOnly, async (req, res, next) => { try { res.status(201).json(await Coupon.create(req.body)); } catch (e) { next(e); } });
router.put('/:id', protect, adminOnly, async (req, res, next) => { try {
  const c = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  c ? res.json(c) : res.status(404).json({ message: 'Coupon not found.' });
} catch (e) { next(e); } });
router.delete('/:id', protect, adminOnly, async (req, res, next) => { try { await Coupon.findByIdAndDelete(req.params.id); res.json({ message: 'Coupon deleted.' }); } catch (e) { next(e); } });
module.exports = router;
