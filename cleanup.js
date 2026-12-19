const Order = require('../models/Order');
const { restoreStock } = require('../routes/orders');
const HOLD_MINUTES = 30;

// Online orders that were never paid hold stock. Cancel them after 30 minutes and release it.
// The conditional update means two overlapping runs can never restore the same stock twice.
async function cancelStaleUnpaid(now = Date.now()) {
  const stale = await Order.find({
    paymentStatus: { $in: ['Pending', 'Failed'] }, paymentMethod: { $ne: 'Cash on Delivery' },
    status: 'Order Placed', createdAt: { $lt: new Date(now - HOLD_MINUTES * 60 * 1000) },
  }).limit(100);
  let cancelled = 0;
  for (const o of stale) {
    const r = await Order.updateOne({ _id: o._id, status: 'Order Placed' }, { status: 'Cancelled', $push: { timeline: { status: 'Cancelled' } } });
    if (r.modifiedCount) { await restoreStock(o); cancelled++; }
  }
  return cancelled;
}
module.exports = { cancelStaleUnpaid };
