const mongoose = require('mongoose');
const STATUSES = ['Order Placed', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];
const orderSchema = new mongoose.Schema({
  orderId: { type: String, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String, image: String, category: String, price: Number, qty: Number, size: String, color: String,
  }],
  address: { name: String, phone: String, line1: String, line2: String, city: String, state: String, pincode: String },
  paymentMethod: { type: String, enum: ['UPI', 'Credit Card', 'Debit Card', 'Cash on Delivery', 'Net Banking'], required: true },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed', 'COD'], default: 'Pending' },
  razorpayOrderId: String, razorpayPaymentId: String,
  subtotal: Number, discount: Number, delivery: Number, total: Number, coupon: String,
  status: { type: String, enum: STATUSES, default: 'Order Placed' },
  timeline: [{ status: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true });
orderSchema.pre('validate', function (next) {
  if (!this.orderId) this.orderId = 'SHP' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  next();
});
module.exports = mongoose.model('Order', orderSchema);
module.exports.STATUSES = STATUSES;
