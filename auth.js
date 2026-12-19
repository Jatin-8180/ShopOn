const router = require('express').Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '7d' });
const out = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, phone: u.phone });
const pw = body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
  .matches(/[A-Z]/).withMessage('Password needs an uppercase letter.')
  .matches(/[a-z]/).withMessage('Password needs a lowercase letter.')
  .matches(/\d/).withMessage('Password needs a number.');

router.post('/register',
  [body('name').trim().notEmpty().withMessage('Name is required.'),
   body('email').isEmail().withMessage('Enter a valid email.').normalizeEmail(), pw], validate,
  async (req, res, next) => { try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) return res.status(409).json({ message: 'An account with this email already exists.' });
    const user = await User.create({ name, email, password }); // role is never taken from the client
    res.status(201).json({ token: sign(user._id), user: out(user) });
  } catch (e) { next(e); } });

router.post('/login',
  [body('email').isEmail().withMessage('Enter a valid email.').normalizeEmail(),
   body('password').notEmpty().withMessage('Password is required.')], validate,
  async (req, res, next) => { try {
    const user = await User.findOne({ email: req.body.email }).select('+password');
    if (!user || !(await user.matchPassword(req.body.password)))
      return res.status(401).json({ message: 'Incorrect email or password.' });
    res.json({ token: sign(user._id), user: out(user) });
  } catch (e) { next(e); } });

router.post('/forgot-password', [body('email').isEmail().normalizeEmail()], validate,
  async (req, res, next) => { try {
    const user = await User.findOne({ email: req.body.email });
    const reply = { message: 'If that email is registered, a reset link has been sent.' };
    if (user) {
      const raw = crypto.randomBytes(32).toString('hex');
      user.resetToken = crypto.createHash('sha256').update(raw).digest('hex');
      user.resetExpires = Date.now() + 30 * 60 * 1000;
      await user.save({ validateBeforeSave: false });
      // TODO: send via email provider. In development the link is logged, never returned to the client.
      console.log(`[dev] Reset link: ${process.env.CLIENT_URL}/reset-password/${raw}`);
    }
    res.json(reply);
  } catch (e) { next(e); } });

router.post('/reset-password/:token', [pw], validate, async (req, res, next) => { try {
  const hash = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ resetToken: hash, resetExpires: { $gt: Date.now() } }).select('+resetToken +resetExpires');
  if (!user) return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
  user.password = req.body.password; user.resetToken = undefined; user.resetExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can log in now.' });
} catch (e) { next(e); } });

router.get('/me', protect, (req, res) => res.json({ user: out(req.user) }));

router.put('/profile', protect, async (req, res, next) => { try {
  const { name, phone } = req.body;
  if (name) req.user.name = String(name).trim();
  if (phone !== undefined) req.user.phone = String(phone).trim();
  await req.user.save();
  res.json({ user: out(req.user) });
} catch (e) { next(e); } });

router.get('/addresses', protect, (req, res) => res.json(req.user.addresses));
router.post('/addresses', protect, async (req, res, next) => { try {
  const { label, name, phone, line1, line2, city, state, pincode } = req.body;
  if (!name || !phone || !line1 || !city || !state || !/^\d{6}$/.test(pincode || ''))
    return res.status(400).json({ message: 'Fill all required fields. Pincode must be 6 digits.' });
  req.user.addresses.push({ label, name, phone, line1, line2, city, state, pincode, isDefault: !req.user.addresses.length });
  await req.user.save();
  res.status(201).json(req.user.addresses);
} catch (e) { next(e); } });
router.delete('/addresses/:id', protect, async (req, res, next) => { try {
  req.user.addresses = req.user.addresses.filter(a => String(a._id) !== req.params.id); await req.user.save(); res.json(req.user.addresses);
} catch (e) { next(e); } });

module.exports = router;
