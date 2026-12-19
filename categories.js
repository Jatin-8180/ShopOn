const router = require('express').Router();
const Category = require('../models/Category');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', async (req, res, next) => { try {
  const [cats, counts] = await Promise.all([Category.find().sort('name').lean(), Product.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }])]);
  const m = Object.fromEntries(counts.map(c => [c._id, c.n]));
  res.json(cats.map(c => ({ ...c, productCount: m[c.name] || 0 })));
} catch (e) { next(e); } });
router.post('/', protect, adminOnly, async (req, res, next) => { try { res.status(201).json(await Category.create({ name: req.body.name, image: req.body.image })); } catch (e) { next(e); } });
router.put('/:id', protect, adminOnly, async (req, res, next) => { try {
  const c = await Category.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Category not found.' });
  const old = c.name; c.name = req.body.name || c.name; c.image = req.body.image ?? c.image; await c.save();
  if (old !== c.name) await Product.updateMany({ category: old }, { category: c.name }); // keep products attached
  res.json(c);
} catch (e) { next(e); } });
router.delete('/:id', protect, adminOnly, async (req, res, next) => { try {
  const c = await Category.findById(req.params.id);
  if (!c) return res.status(404).json({ message: 'Category not found.' });
  if (await Product.exists({ category: c.name })) return res.status(400).json({ message: 'Move or delete this category\'s products first.' });
  await c.deleteOne(); res.json({ message: 'Category deleted.' });
} catch (e) { next(e); } });
module.exports = router;
