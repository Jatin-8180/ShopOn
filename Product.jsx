import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Truck, RotateCcw, Heart, Minus, Plus } from 'lucide-react';
import { api } from '../api';
import { trackViewed } from '../api';
import { useAuth, useCart, useWishlist, useToast } from '../context';
import { useFetch, Stars, Price, Availability, Spinner, ErrorNote, Rail, ViewedRail, Empty } from '../components/ui';

const eta = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

function Reviews({ p, onAdded }) {
  const { user } = useAuth(); const toast = useToast();
  const [rating, setRating] = useState(5); const [comment, setComment] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setBusy(true); try { await api(`/products/${p._id}/reviews`, { method: 'POST', body: { rating, comment } }); toast('Thanks for your review'); setComment(''); onAdded(); } catch (er) { toast(er.message, 'error'); } finally { setBusy(false); } };
  return (<section className="mt-12" aria-labelledby="rev"><h2 id="rev" className="mb-4 text-2xl">Customer reviews</h2>
    <div className="grid gap-8 md:grid-cols-[1fr_320px]">
      <div className="space-y-4">{p.reviews.length === 0 && <p className="text-sm text-ink/70">No written reviews yet.</p>}
        {[...p.reviews].reverse().map(r => <div key={r._id} className="border-b border-ink/10 pb-4"><div className="flex items-center gap-2"><Stars value={r.rating} /><span className="text-sm font-medium">{r.name}</span></div>{r.comment && <p className="mt-1 text-sm">{r.comment}</p>}</div>)}</div>
      <div className="rounded-sm bg-white p-4">{user ? <form onSubmit={submit} className="space-y-3"><h3 className="text-lg">Write a review</h3>
        <label className="block text-sm">Rating<select className="input mt-1" value={rating} onChange={e => setRating(+e.target.value)}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} star{n > 1 && 's'}</option>)}</select></label>
        <label className="block text-sm">Your review<textarea className="input mt-1" rows="3" maxLength="1000" value={comment} onChange={e => setComment(e.target.value)} /></label>
        <button className="btn-primary w-full" disabled={busy}>Submit review</button></form>
        : <p className="text-sm"><Link to="/login" className="font-medium underline">Log in</Link> to write a review.</p>}</div></div></section>);
}

function Inner({ slug }) {
  const [bump, setBump] = useState(0);
  const { data, loading, error } = useFetch(`/products/${slug}`, false, [bump]);
  const nav = useNavigate(); const toast = useToast(); const { add } = useCart(); const { has, toggle } = useWishlist();
  const [img, setImg] = useState(0), [size, setSize] = useState(''), [color, setColor] = useState(''), [qty, setQty] = useState(1);
  useEffect(() => { if (data?.product) trackViewed(data.product); }, [data?.product?._id]);
  if (loading && !data) return <Spinner />;
  if (error) return error.includes('not found') ? <Empty title="Product not found" text="It may have been removed." to="/" cta="Back to home" /> : <div className="container-x py-10"><ErrorNote>{error}</ErrorNote></div>;
  const { product: p, related } = data; const out = p.stock === 0;
  const validate = () => { if (p.sizes.length && !size) { toast('Choose a size first', 'error'); return false; } if (p.colors.length && !color) { toast('Choose a colour first', 'error'); return false; } return true; };
  const addToCart = async (buy) => { if (!validate()) return; try { await add(p, { qty, size, color }); if (buy) nav('/checkout'); else toast('Added to cart'); } catch (e) { toast(e.message, 'error'); } };
  const opt = (active) => `btn min-w-11 border ${active ? 'border-ink bg-ink text-bone' : 'border-ink/25 bg-white hover:border-ink'}`;
  return (<div className="container-x py-6">
    <nav className="mb-4 text-sm text-ink/60" aria-label="Breadcrumb"><Link to="/" className="hover:underline">Home</Link> / <Link to={`/search?category=${encodeURIComponent(p.category)}`} className="hover:underline">{p.category}</Link></nav>
    <div className="grid gap-8 md:grid-cols-2">
      <div><div className="aspect-square overflow-hidden rounded-sm bg-glass/40"><img src={p.images[img]} alt={p.name} className="h-full w-full object-cover" /></div>
        <div className="mt-3 flex gap-2">{p.images.map((s, i) => <button key={i} onClick={() => setImg(i)} aria-label={`Show image ${i + 1}`} aria-current={i === img} className={`h-16 w-16 overflow-hidden rounded-sm border-2 ${i === img ? 'border-ink' : 'border-transparent'}`}><img src={s} alt="" className="h-full w-full object-cover" /></button>)}</div></div>
      <div>
        <p className="text-sm text-ink/60">{p.brand}</p><h1 className="text-3xl sm:text-4xl">{p.name}</h1>
        <div className="mt-2 flex items-center gap-2 text-sm"><Stars value={p.rating} size={16} /><span>{p.rating} ({p.numReviews} ratings)</span></div>
        <div className="mt-4"><Price p={p} big /><p className="mt-1 text-xs text-ink/60">Inclusive of all taxes</p></div>
        <div className="mt-2"><Availability stock={p.stock} /></div>
        {p.colors.length > 0 && <fieldset className="mt-5"><legend className="mb-2 text-sm font-medium">Colour{color && `: ${color}`}</legend><div className="flex flex-wrap gap-2">{p.colors.map(c => <button key={c} onClick={() => setColor(c)} aria-pressed={color === c} className={opt(color === c)}>{c}</button>)}</div></fieldset>}
        {p.sizes.length > 0 && <fieldset className="mt-5"><legend className="mb-2 text-sm font-medium">Size{size && `: ${size}`}</legend><div className="flex flex-wrap gap-2">{p.sizes.map(s => <button key={s} onClick={() => setSize(s)} aria-pressed={size === s} className={opt(size === s)}>{s}</button>)}</div></fieldset>}
        <div className="mt-5 flex items-center gap-3"><span className="text-sm font-medium">Quantity</span>
          <div className="flex items-center rounded border border-ink/25 bg-white"><button className="p-2.5" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity" disabled={qty <= 1}><Minus size={14} /></button><span className="w-8 text-center text-sm" aria-live="polite">{qty}</span><button className="p-2.5" onClick={() => setQty(Math.min(10, p.stock, qty + 1))} aria-label="Increase quantity" disabled={qty >= Math.min(10, p.stock)}><Plus size={14} /></button></div></div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn-accent flex-1 py-3" disabled={out} onClick={() => addToCart(false)}>Add to cart</button>
          <button className="btn-primary flex-1 py-3" disabled={out} onClick={() => addToCart(true)}>Buy now</button>
          <button className="btn-ghost py-3" onClick={() => toggle(p)} aria-pressed={has(p._id)} aria-label={has(p._id) ? 'Remove from wishlist' : 'Add to wishlist'}><Heart size={18} className={has(p._id) ? 'fill-brick text-brick' : ''} /></button></div>
        <ul className="mt-6 space-y-3 rounded-sm bg-white p-4 text-sm">
          <li className="flex gap-3"><Truck size={18} className="shrink-0" /><span>Delivery by <b>{eta(4)} to {eta(6)}</b>. Free above ₹999, otherwise ₹49.</span></li>
          <li className="flex gap-3"><RotateCcw size={18} className="shrink-0" /><span>7-day easy returns. Cash on delivery available.</span></li></ul>
      </div></div>
    <section className="mt-10 grid gap-8 md:grid-cols-2"><div><h2 className="mb-2 text-2xl">Description</h2><p className="max-w-prose text-sm leading-relaxed">{p.description}</p></div>
      <div><h2 className="mb-2 text-2xl">Specifications</h2><dl className="divide-y divide-ink/10 text-sm">{[{ key: 'Category', value: p.category }, ...p.specs].map(s => <div key={s.key} className="flex py-2"><dt className="w-1/3 text-ink/60">{s.key}</dt><dd>{s.value}</dd></div>)}</dl></div></section>
    <Reviews p={p} onAdded={() => setBump(bump + 1)} />
    <div className="-mx-4 sm:mx-0"><Rail title="Related products" products={related} /><ViewedRail exclude={p._id} /></div>
  </div>);
}
export default function Product() { const { slug } = useParams(); return <Inner key={slug} slug={slug} />; }
