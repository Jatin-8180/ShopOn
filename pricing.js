const Product = require('../models/Product');
const Coupon = require('../models/Coupon');

const FREE_DELIVERY_ABOVE = 999, DELIVERY_FEE = 49;
const httpError = (status, message) => Object.assign(new Error(message), { status });

// Prices always come from the database, never from the client.
async function priceItems(rawItems) {
  if (!Array.isArray(rawItems) || !rawItems.length) throw httpError(400, 'Your cart is empty.');
  const products = await Product.find({ _id: { $in: rawItems.map(i => i.product) } });
  const map = new Map(products.map(p => [String(p._id), p]));
  return rawItems.map(i => {
    const p = map.get(String(i.product));
    if (!p) throw httpError(400, 'An item in your cart is no longer available.');
    const qty = Math.min(10, Math.max(1, parseInt(i.qty, 10) || 1));
    if (p.stock < qty) throw httpError(409, p.stock ? `Only ${p.stock} left of "${p.name}".` : `"${p.name}" is out of stock.`);
    if (p.sizes.length && !p.sizes.includes(i.size)) throw httpError(400, `Choose a size for "${p.name}".`);
    if (p.colors.length && !p.colors.includes(i.color)) throw httpError(400, `Choose a colour for "${p.name}".`);
    return { product: p._id, name: p.name, image: p.images[0], category: p.category, price: p.salePrice, qty, size: i.size, color: i.color };
  });
}

async function applyCoupon(code, subtotal) {
  if (!code) return { discount: 0, coupon: null };
  const c = await Coupon.findOne({ code: String(code).trim().toUpperCase(), active: true });
  if (!c || (c.expiresAt && c.expiresAt < new Date())) throw httpError(400, 'This coupon is invalid or has expired.');
  if (subtotal < c.minOrder) throw httpError(400, `Add items worth ₹${c.minOrder - subtotal} more to use ${c.code}.`);
  let d = c.type === 'percent' ? Math.round(subtotal * c.value / 100) : c.value;
  if (c.maxDiscount) d = Math.min(d, c.maxDiscount);
  return { discount: Math.min(d, subtotal), coupon: c.code };
}

async function quote(rawItems, couponCode) {
  const items = await priceItems(rawItems);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const { discount, coupon } = await applyCoupon(couponCode, subtotal);
  const after = subtotal - discount;
  const delivery = after >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  return { items, subtotal, discount, coupon, delivery, total: after + delivery };
}
module.exports = { quote, httpError, FREE_DELIVERY_ABOVE, DELIVERY_FEE };
