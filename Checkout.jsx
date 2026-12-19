import { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { api, money, salePrice, payOnline } from '../api';
import { useAuth, useCart, useToast } from '../context';
import { Empty, Spinner, ErrorNote } from '../components/ui';

const METHODS = [['UPI', 'UPI'], ['Credit Card', 'Credit card'], ['Debit Card', 'Debit card'], ['Net Banking', 'Net banking'], ['Cash on Delivery', 'Cash on delivery']];
const blank = { name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', save: true };

export function AddressForm({ form, setForm, extra }) {
  const f = (k, label, props = {}) => <label className="block text-sm">{label}<input className="input mt-1" value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })} {...props} /></label>;
  return (<div className="grid gap-3 sm:grid-cols-2">{f('name', 'Full name', { autoComplete: 'name' })}{f('phone', 'Mobile number', { inputMode: 'numeric', maxLength: 10, autoComplete: 'tel-national' })}
    <div className="sm:col-span-2">{f('line1', 'Address line 1', { autoComplete: 'address-line1' })}</div><div className="sm:col-span-2">{f('line2', 'Address line 2 (optional)')}</div>
    {f('city', 'City', { autoComplete: 'address-level2' })}{f('state', 'State', { autoComplete: 'address-level1' })}{f('pincode', 'Pincode', { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })}{extra}</div>);
}
export const checkAddress = (a) => !a.name?.trim() ? 'Enter the recipient’s name.' : !/^\d{10}$/.test(a.phone || '') ? 'Mobile number must be 10 digits.' : !a.line1?.trim() ? 'Enter the address.' : !a.city?.trim() || !a.state?.trim() ? 'Enter city and state.' : !/^\d{6}$/.test(a.pincode || '') ? 'Pincode must be 6 digits.' : '';

export default function Checkout() {
  const { user } = useAuth(); const { items, ready, reload } = useCart(); const nav = useNavigate(); const loc = useLocation(); const toast = useToast();
  const [addrs, setAddrs] = useState(null), [sel, setSel] = useState('new'), [form, setForm] = useState(blank), [method, setMethod] = useState('UPI');
  const [code, setCode] = useState(loc.state?.coupon || ''), [applied, setApplied] = useState(loc.state?.coupon || ''), [q, setQ] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const payload = items.map(i => ({ product: i.product._id, qty: i.qty, size: i.size, color: i.color }));
  useEffect(() => { api('/auth/addresses').then(a => { setAddrs(a); setSel(a.find(x => x.isDefault)?._id || a[0]?._id || 'new'); }).catch(() => setAddrs([])); }, []);
  useEffect(() => {
    if (!items.length) return;
    api('/coupons/quote', { method: 'POST', body: { items: payload, coupon: applied } }).then(d => { setQ(d); setErr(''); }).catch(e => { setErr(e.message); if (applied) setApplied(''); });
  }, [JSON.stringify(payload), applied]);
  if (!ready || !addrs) return <Spinner />;
  if (!items.length) return <Empty title="Nothing to check out" text="Your cart is empty." to="/" cta="Continue shopping" />;

  const place = async () => {
    setErr(''); let address;
    if (sel === 'new') { const m = checkAddress(form); if (m) return setErr(m); address = form; } else address = addrs.find(a => a._id === sel);
    setBusy(true);
    try {
      const order = await api('/orders', { method: 'POST', body: { items: payload, address, paymentMethod: method, coupon: applied } });
      if (sel === 'new' && form.save) api('/auth/addresses', { method: 'POST', body: form }).catch(() => {});
      if (method !== 'Cash on Delivery') {
        try { const ok = await payOnline(order.orderId, user); if (!ok) toast('Payment not completed. You can pay from My orders.', 'info'); }
        catch (e) { toast(e.message, 'error'); }
      }
      await reload(); nav(`/order/${order.orderId}`);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const card = 'rounded-sm bg-white p-5';
  return (<div className="container-x py-8"><h1 className="mb-6 text-3xl sm:text-4xl">Checkout</h1>
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]"><div className="space-y-6">
      <section className={card}><h2 className="mb-3 text-xl">Delivery address</h2>
        <div className="space-y-2">{addrs.map(a => <label key={a._id} className="flex cursor-pointer gap-3 rounded border border-ink/20 p-3 text-sm has-[:checked]:border-ink"><input type="radio" name="addr" checked={sel === a._id} onChange={() => setSel(a._id)} /><span><b>{a.name}</b> · {a.phone}<br />{[a.line1, a.line2, a.city, a.state].filter(Boolean).join(', ')} {a.pincode}</span></label>)}
          <label className="flex cursor-pointer gap-3 rounded border border-ink/20 p-3 text-sm has-[:checked]:border-ink"><input type="radio" name="addr" checked={sel === 'new'} onChange={() => setSel('new')} />Use a new address</label></div>
        {sel === 'new' && <div className="mt-4"><AddressForm form={form} setForm={setForm} extra={<label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.save} onChange={e => setForm({ ...form, save: e.target.checked })} />Save this address for next time</label>} /></div>}</section>
      <section className={card}><h2 className="mb-3 text-xl">Payment method</h2>
        <div className="space-y-2">{METHODS.map(([v, l]) => <label key={v} className="flex cursor-pointer gap-3 rounded border border-ink/20 p-3 text-sm has-[:checked]:border-ink"><input type="radio" name="pm" checked={method === v} onChange={() => setMethod(v)} />{l}</label>)}</div>
        <p className="mt-3 text-xs text-ink/60">{method === 'Cash on Delivery' ? 'Pay in cash when your order arrives.' : 'You’ll complete payment in a secure Razorpay window. Your order is confirmed only after the payment is verified.'}</p></section>
      <section className={card}><h2 className="mb-3 text-xl">Items ({items.length})</h2><ul className="divide-y divide-ink/10 text-sm">{items.map(i => <li key={i.id} className="flex items-center gap-3 py-2"><img src={i.product.images[0]} alt="" className="h-12 w-12 rounded-sm object-cover" /><span className="flex-1">{i.product.name}<br /><span className="text-ink/60">{[i.size, i.color].filter(Boolean).join(' · ')} · Qty {i.qty}</span></span><span>{money(salePrice(i.product) * i.qty)}</span></li>)}</ul>
        <Link to="/cart" className="mt-2 inline-block text-sm underline">Edit cart</Link></section></div>
      <aside className="h-fit space-y-4 rounded-sm bg-white p-5" aria-label="Order summary"><h2 className="text-xl">Order summary</h2>
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); setApplied(code.trim().toUpperCase()); }}><label htmlFor="cc" className="sr-only">Coupon code</label><input id="cc" className="input uppercase" placeholder="Coupon code" value={code} onChange={e => setCode(e.target.value)} /><button className="btn-ghost">Apply</button></form>
        {err && <ErrorNote>{err}</ErrorNote>}
        {q && <dl className="space-y-2 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(q.subtotal)}</dd></div>{q.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Coupon {q.coupon}</dt><dd>−{money(q.discount)}</dd></div>}<div className="flex justify-between"><dt>Delivery</dt><dd>{q.delivery ? money(q.delivery) : 'Free'}</dd></div><div className="flex justify-between border-t border-ink/15 pt-3 text-base font-semibold"><dt>Total payable</dt><dd>{money(q.total)}</dd></div></dl>}
        <button className="btn-accent w-full py-3" disabled={busy || !q} onClick={place}>{busy ? 'Placing order…' : method === 'Cash on Delivery' ? 'Place order' : `Pay ${q ? money(q.total) : ''}`}</button></aside></div></div>);
}
