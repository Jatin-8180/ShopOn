import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { api, money, salePrice } from '../api';
import { useAuth, useCart, useToast } from '../context';
import { Empty, Spinner } from '../components/ui';

export default function Cart() {
  const { items, ready, setQty, remove } = useCart(); const { user } = useAuth(); const nav = useNavigate(); const toast = useToast();
  const [code, setCode] = useState(''); const [applied, setApplied] = useState(''); const [q, setQ] = useState(null); const [err, setErr] = useState('');
  const payload = items.map(i => ({ product: i.product._id, qty: i.qty, size: i.size, color: i.color }));
  const sig = JSON.stringify(payload) + applied;
  useEffect(() => {
    if (!items.length) { setQ(null); return; }
    api('/coupons/quote', { method: 'POST', body: { items: payload, coupon: applied }, auth: false })
      .then(d => { setQ(d); setErr(''); }).catch(e => { setErr(e.message); if (applied) setApplied(''); });
  }, [sig]);
  const act = (fn) => fn().catch(e => toast(e.message, 'error'));
  if (!ready) return <Spinner />;
  if (!items.length) return <Empty title="Your cart is empty" text="Add something you like and it will show up here." to="/" cta="Start shopping" />;
  const sub = items.reduce((s, i) => s + salePrice(i.product) * i.qty, 0);
  return (<div className="container-x py-8"><h1 className="mb-6 text-3xl sm:text-4xl">Your cart</h1>
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <ul className="divide-y divide-ink/10 rounded-sm bg-white">{items.map(i => (
        <li key={i.id} className="flex gap-4 p-4">
          <Link to={`/product/${i.product.slug}`}><img src={i.product.images[0]} alt="" className="h-24 w-24 rounded-sm object-cover" /></Link>
          <div className="flex flex-1 flex-col">
            <Link to={`/product/${i.product.slug}`} className="font-medium hover:underline">{i.product.name}</Link>
            <p className="text-sm text-ink/60">{[i.size && `Size ${i.size}`, i.color].filter(Boolean).join(' · ')}</p>
            <p className="mt-1 text-sm font-semibold">{money(salePrice(i.product))}</p>
            <div className="mt-auto flex items-center justify-between pt-2">
              <div className="flex items-center rounded border border-ink/25"><button className="p-2" disabled={i.qty <= 1} onClick={() => act(() => setQty(i, i.qty - 1))} aria-label="Decrease quantity"><Minus size={14} /></button><span className="w-8 text-center text-sm">{i.qty}</span><button className="p-2" disabled={i.qty >= Math.min(10, i.product.stock)} onClick={() => act(() => setQty(i, i.qty + 1))} aria-label="Increase quantity"><Plus size={14} /></button></div>
              <button className="flex items-center gap-1 text-sm text-brick" onClick={() => act(() => remove(i))}><Trash2 size={14} />Remove</button></div></div>
          <p className="hidden font-semibold sm:block">{money(salePrice(i.product) * i.qty)}</p></li>))}</ul>
      <aside className="h-fit space-y-4 rounded-sm bg-white p-5" aria-label="Order summary"><h2 className="text-xl">Order summary</h2>
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); setApplied(code.trim().toUpperCase()); }}><label className="sr-only" htmlFor="cp">Coupon code</label><input id="cp" className="input uppercase" placeholder="Coupon code" value={code} onChange={e => setCode(e.target.value)} /><button className="btn-ghost">Apply</button></form>
        {err && <p className="text-sm text-brick" role="alert">{err}</p>}
        <dl className="space-y-2 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(q?.subtotal ?? sub)}</dd></div>
          {q?.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Coupon {q.coupon}</dt><dd>−{money(q.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Delivery</dt><dd>{q ? (q.delivery ? money(q.delivery) : 'Free') : '…'}</dd></div>
          <div className="flex justify-between border-t border-ink/15 pt-3 text-base font-semibold"><dt>Total</dt><dd>{q ? money(q.total) : '…'}</dd></div></dl>
        <button className="btn-accent w-full py-3" disabled={!q} onClick={() => user ? nav('/checkout', { state: { coupon: applied } }) : nav('/login', { state: { from: '/checkout' } })}>{user ? 'Proceed to checkout' : 'Log in to check out'}</button>
        <p className="text-xs text-ink/60">Free delivery on ₹999 and above.</p></aside></div></div>);
}
