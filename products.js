const router = require('express').Router();
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

const SORTS = {
  'price-asc': { price: 1 }, 'price-desc': { price: -1 },
  popularity: { sold: -1 }, newest: { createdAt: -1 }, rating: { rating: -1, numReviews: -1 },
};

// GET /api/products?category=&brand=a,b&minPrice=&maxPrice=&rating=&discount=&inStock=&q=&sort=&page=&limit=
router.get('/', async (req, res, next) => { try {
  const { category, brand, minPrice, maxPrice, rating, discount, inStock, q, sort, featured } = req.query;
  const page = Math.max(1, +req.query.page || 1), limit = Math.min(48, +req.query.limit || 12);
  const f = {};
  if (category) f.category = category;
  if (brand) f.brand = { $in: String(brand).split(',') };
  if (rating) f.rating = { $gte: +rating };
  if (discount) f.discountPercent = { $gte: +discount };
  if (inStock === 'true') f.stock = { $gt: 0 };
  if (featured === 'true') f.featured = true;
  if (q) f.name = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const products = await Product.find(f).sort(SORTS[sort] || { createdAt: -1 }).select('-reviews').lean({ virtuals: true });
  // price filter uses the discounted price, so it is applied after the virtual is computed
  const sp = (p) => Math.round(p.price * (1 - p.discountPercent / 100));
  const filtered = products.filter(p => (!minPrice || sp(p) >= +minPrice) && (!maxPrice || sp(p) <= +maxPrice))
    .map(p => ({ ...p, salePrice: sp(p) }));
  if (sort === 'price-asc') filtered.sort((a, b) => a.salePrice - b.salePrice);
  if (sort === 'price-desc') filtered.sort((a, b) => b.salePrice - a.salePrice);
  const total = filtered.length;
  res.json({ products: filtered.slice((page - 1) * limit, page * limit), page, pages: Math.ceil(total / limit), total });
} catch (e) { next(e); } });

router.get('/suggest', async (req, res, next) => { try {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json([]);
  const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  res.json(await Product.find({ name: { $regex: safe, $options: 'i' } }).limit(6).select('name slug images category').lean());
} catch (e) { next(e); } });

router.get('/facets', async (req, res, next) => { try {
  const match = req.query.category ? { category: req.query.category } : {};
  res.json({ brands: await Product.distinct('brand', match), categories: await Product.distinct('category') });
} catch (e) { next(e); } });

router.get('/:slug', async (req, res, next) => { try {
  const p = await Product.findOne({ slug: req.params.slug });
  if (!p) return res.status(404).json({ message: 'Product not found.' });
  const related = await Product.find({ category: p.category, _id: { $ne: p._id } }).limit(8).select('-reviews');
  res.json({ product: p, related });
} catch (e) { next(e); } });

router.post('/:id/reviews', protect, async (req, res, next) => { try {
  const rating = +req.body.rating;
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: 'Rating must be 1 to 5.' });
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Product not found.' });
  if (p.reviews.some(r => String(r.user) === String(req.user._id)))
    return res.status(409).json({ message: 'You already reviewed this product.' });
  p.reviews.push({ user: req.user._id, name: req.user.name, rating, comment: String(req.body.comment || '').slice(0, 1000) });
  p.numReviews = p.reviews.length;
  p.rating = +(p.reviews.reduce((s, r) => s + r.rating, 0) / p.numReviews).toFixed(1);
  await p.save();
  res.status(201).json({ message: 'Review added.' });
} catch (e) { next(e); } });

// Admin CRUD
router.post('/', protect, adminOnly, async (req, res, next) => { try {
  const { reviews, rating, numReviews, sold, slug, ...safe } = req.body;
  res.status(201).json(await Product.create(safe));
} catch (e) { next(e); } });
router.put('/:id', protect, adminOnly, async (req, res, next) => { try {
  const { reviews, rating, numReviews, sold, ...safe } = req.body;
  const p = await Product.findByIdAndUpdate(req.params.id, safe, { new: true, runValidators: true });
  p ? res.json(p) : res.status(404).json({ message: 'Product not found.' });
} catch (e) { next(e); } });
router.delete('/:id', protect, adminOnly, async (req, res, next) => { try {
  const p = await Product.findByIdAndDelete(req.params.id);
  p ? res.json({ message: 'Product deleted.' }) : res.status(404).json({ message: 'Product not found.' });
} catch (e) { next(e); } });

module.exports = router;
