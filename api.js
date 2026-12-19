export const getToken = () => localStorage.getItem('shp_token');
export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  const t = getToken(); if (t && auth) headers.Authorization = `Bearer ${t}`;
  let res;
  try { res = await fetch('/api' + path, { method, headers, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw new Error('Can’t reach the server. Check that it is running.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.message || 'Something went wrong.'); e.status = res.status; throw e; }
  return data;
}
export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
export const salePrice = (p) => p.salePrice ?? Math.round(p.price * (1 - (p.discountPercent || 0) / 100));

// Recently viewed (stored in the browser; also sent to the server when logged in)
export const getViewed = () => { try { return JSON.parse(localStorage.getItem('shp_recent') || '[]'); } catch { return []; } };
export function trackViewed(p) {
  const snap = { _id: p._id, name: p.name, slug: p.slug, images: p.images, price: p.price, discountPercent: p.discountPercent, salePrice: salePrice(p), rating: p.rating, numReviews: p.numReviews, stock: p.stock, brand: p.brand, sizes: p.sizes, colors: p.colors };
  localStorage.setItem('shp_recent', JSON.stringify([snap, ...getViewed().filter(x => x._id !== p._id)].slice(0, 10)));
  if (getToken()) api(`/user/recently-viewed/${p._id}`, { method: 'POST' }).catch(() => {});
}

// Razorpay Checkout. Resolves true on verified payment, false if the person closed the window.
const loadRazorpay = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = resolve; s.onerror = () => reject(new Error('Couldn’t load the payment window. Check your connection.'));
  document.body.appendChild(s);
});
export async function payOnline(orderId, user) {
  const d = await api('/payments/create', { method: 'POST', body: { orderId } });
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    const rz = new window.Razorpay({
      key: d.keyId, amount: d.amount, currency: d.currency, order_id: d.razorpayOrderId, name: 'Shopifya',
      prefill: { name: user.name, email: user.email }, theme: { color: '#12343B' },
      handler: async (r) => { try { await api('/payments/verify', { method: 'POST', body: { orderId, ...r } }); resolve(true); } catch (e) { reject(e); } },
      modal: { ondismiss: () => resolve(false) },
    });
    rz.on('payment.failed', () => reject(new Error('Payment failed. You can try again from My orders.')));
    rz.open();
  });
}
