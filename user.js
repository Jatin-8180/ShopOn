const router = require('express').Router();
const User = require('../models/User');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');
router.use(protect);
const card = 'name slug images price discountPercent rating numReviews stock brand';

router.get('/wishlist', async (req, res, next) => { try { res.json((await User.findById(req.user._id).populate('wishlist', card)).wishlist); } catch (e) { next(e); } });
router.post('/wishlist/:productId', async (req, res, next) => { try {
  if (!(await Product.exists({ _id: req.params.productId }))) return res.status(404).json({ message: 'Product not found.' });
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: req.params.productId } });
  res.status(201).json({ message: 'Added to wishlist.' });
} catch (e) { next(e); } });
router.delete('/wishlist/:productId', async (req, res, next) => { try {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.productId } }); res.json({ message: 'Removed from wishlist.' });
} catch (e) { next(e); } });

router.get('/recently-viewed', async (req, res, next) => { try { res.json((await User.findById(req.user._id).populate('recentlyViewed', card)).recentlyViewed); } catch (e) { next(e); } });
router.post('/recently-viewed/:productId', async (req, res, next) => { try {
  await User.updateOne({ _id: req.user._id }, { $pull: { recentlyViewed: req.params.productId } });
  await User.updateOne({ _id: req.user._id }, { $push: { recentlyViewed: { $each: [req.params.productId], $position: 0, $slice: 12 } } });
  res.json({ ok: true });
} catch (e) { next(e); } });

// Recommendations: same categories as wishlist/recently viewed, else best sellers
router.get('/recommendations', async (req, res, next) => { try {
  const u = await User.findById(req.user._id).populate('wishlist recentlyViewed', 'category');
  const cats = [...new Set([...u.wishlist, ...u.recentlyViewed].map(p => p.category))];
  const seen = [...u.wishlist, ...u.recentlyViewed].map(p => p._id);
  const f = { _id: { $nin: seen }, stock: { $gt: 0 }, ...(cats.length && { category: { $in: cats } }) };
  res.json(await Product.find(f).sort('-rating -sold').limit(8).select(card));
} catch (e) { next(e); } });
module.exports = router;
