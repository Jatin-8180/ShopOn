const router = require('express').Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');
router.use(protect);

const populated = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate('items.product', 'name slug images price discountPercent stock sizes colors');
  const items = (cart?.items || []).filter(i => i.product).map(i => ({
    _id: i._id, product: i.product, qty: i.qty, size: i.size, color: i.color,
    unitPrice: Math.round(i.product.price * (1 - i.product.discountPercent / 100)),
  }));
  return { items, subtotal: items.reduce((s, i) => s + i.unitPrice * i.qty, 0) };
};

router.get('/', async (req, res, next) => { try { res.json(await populated(req.user._id)); } catch (e) { next(e); } });

// Add, or merge into an existing line with the same product/size/colour
router.post('/items', async (req, res, next) => { try {
  const { product, size, color } = req.body, qty = Math.min(10, Math.max(1, +req.body.qty || 1));
  const p = await Product.findById(product);
  if (!p) return res.status(404).json({ message: 'Product not found.' });
  if (p.stock < 1) return res.status(409).json({ message: 'This item is out of stock.' });
  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
  const line = cart.items.find(i => String(i.product) === String(p._id) && i.size === size && i.color === color);
  if (line) line.qty = Math.min(10, p.stock, line.qty + qty); else cart.items.push({ product: p._id, qty: Math.min(qty, p.stock), size, color });
  await cart.save();
  res.status(201).json(await populated(req.user._id));
} catch (e) { next(e); } });

router.put('/items/:lineId', async (req, res, next) => { try {
  const cart = await Cart.findOne({ user: req.user._id });
  const line = cart?.items.id(req.params.lineId);
  if (!line) return res.status(404).json({ message: 'Cart item not found.' });
  const p = await Product.findById(line.product);
  line.qty = Math.min(10, p?.stock || 1, Math.max(1, +req.body.qty || 1));
  await cart.save();
  res.json(await populated(req.user._id));
} catch (e) { next(e); } });

router.delete('/items/:lineId', async (req, res, next) => { try {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) { cart.items = cart.items.filter(i => String(i._id) !== req.params.lineId); await cart.save(); }
  res.json(await populated(req.user._id));
} catch (e) { next(e); } });

router.delete('/', async (req, res, next) => { try { await Cart.deleteOne({ user: req.user._id }); res.json({ items: [], subtotal: 0 }); } catch (e) { next(e); } });

// Merge a guest (localStorage) cart after login
router.post('/merge', async (req, res, next) => { try {
  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
  for (const g of (req.body.items || []).slice(0, 50)) {
    const p = await Product.findById(g.product);
    if (!p || p.stock < 1) continue;
    const line = cart.items.find(i => String(i.product) === String(p._id) && i.size === g.size && i.color === g.color);
    if (line) line.qty = Math.min(10, p.stock, line.qty + (+g.qty || 1)); else cart.items.push({ product: p._id, qty: Math.min(+g.qty || 1, p.stock), size: g.size, color: g.color });
  }
  await cart.save();
  res.json(await populated(req.user._id));
} catch (e) { next(e); } });
module.exports = router;
