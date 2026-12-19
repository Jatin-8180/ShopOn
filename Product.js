const mongoose = require('mongoose');
const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String, rating: { type: Number, min: 1, max: 5, required: true }, comment: String,
}, { timestamps: true });
const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, index: 'text' },
  slug: { type: String, unique: true },
  brand: { type: String, index: true },
  category: { type: String, required: true, index: true },
  description: String,
  images: [String],
  price: { type: Number, required: true, min: 0 },        // original (MRP)
  discountPercent: { type: Number, default: 0, min: 0, max: 90 },
  stock: { type: Number, default: 0, min: 0 },
  sizes: [String], colors: [String],
  specs: [{ key: String, value: String }],
  reviews: [reviewSchema],
  rating: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },
  sold: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
}, { timestamps: true, toJSON: { virtuals: true } });
productSchema.virtual('salePrice').get(function () {
  return Math.round(this.price * (1 - this.discountPercent / 100));
});
productSchema.pre('validate', function (next) {
  if (!this.slug) this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
  next();
});
module.exports = mongoose.model('Product', productSchema);
