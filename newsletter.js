const router = require('express').Router();
const Subscriber = require('../models/Subscriber');
router.post('/', async (req, res, next) => { try {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
  await Subscriber.updateOne({ email }, { email }, { upsert: true });
  res.status(201).json({ message: 'You’re subscribed.' });
} catch (e) { next(e); } });
module.exports = router;
