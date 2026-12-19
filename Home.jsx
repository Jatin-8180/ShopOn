import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, salePrice } from '../api';
import { useAuth, useToast } from '../context';
import { useFetch, QueryRail, ViewedRail, Stars, Rail } from '../components/ui';

// Sample testimonials for the demo store. Replace with real reviews once you have them.
const REVIEWS = [
  { name: 'Aarav M.', rating: 5, text: 'Delivery date was accurate and the shirt fits exactly like the size chart said.' },
  { name: 'Priya S.', rating: 4, text: 'Easy to find things with the filters. Return pickup was sorted in two days.' },
  { name: 'Rohan K.', rating: 5, text: 'Cash on delivery and a clear order tracker. No surprises at the door.' },
];
// Matches the seeded coupons. If you change coupons in the admin panel, update this list.
const OFFERS = [{ code: 'WELCOME10', text: '10% off orders above ₹999, up to ₹300' }, { code: 'FLAT200', text: '₹200 off orders above ₹1,999' }];

function Newsletter() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(null); const toast = useToast();
  const submit = async (e) => { e.preventDefault(); try { const d = await api('/newsletter', { method: 'POST', body: { email }, auth: false }); toast(d.message); setEmail(''); setMsg(null); } catch (er) { setMsg(er.message); } };
  return (
    <section className="container-x py-10"><div className="grid items-center gap-6 rounded-sm bg-glass px-6 py-10 sm:px-10 md:grid-cols-2">
      <div><h2 className="text-3xl">New arrivals, once a week</h2><p className="mt-2 text-sm text-ink/80">One short email with what’s new and any offers. Unsubscribe whenever you like.</p></div>
      <form onSubmit={submit} noValidate><label htmlFor="nl" className="sr-only">Email address</label>
        <div className="flex gap-2"><input id="nl" type="email" required value={email} onChange={e => setEmail(e.target.value)} className="input" placeholder="you@example.com" /><button className="btn-primary shrink-0">Subscribe</button></div>
        {msg && <p className="mt-2 text-sm text-brick" role="alert">{msg}</p>}</form>
    </div></section>);
}

export default function Home() {
  const { user } = useAuth();
  const { data: feat } = useFetch('/products?featured=true&limit=3&inStock=true');
  const { data: cats } = useFetch('/categories');
  return (<>
    <section className="container-x grid items-center gap-8 py-10 lg:grid-cols-2 lg:py-16">
      <div>
        <h1 className="text-4xl leading-tight sm:text-5xl lg:text-6xl">Everyday things, chosen well.</h1>
        <p className="mt-4 max-w-md text-lg text-ink/80">Electronics, clothing, home and more at honest prices, with a delivery date you can plan around.</p>
        <div className="mt-6 flex flex-wrap gap-3"><Link to="/search?sort=newest" className="btn-primary">Shop new arrivals</Link><Link to="/search?discount=40&sort=popularity" className="btn-ghost">Deals of 40% off or more</Link></div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {(feat?.products || [null, null, null]).map((p, i) => p ? (
          <Link key={p._id} to={`/product/${p.slug}`} className={`group relative block overflow-hidden rounded-sm bg-glass ${i === 1 ? 'mt-8' : ''}`}>
            <img src={p.images[0]} alt={p.name} className="aspect-[3/4] w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 bg-ink/85 px-2 py-2 text-xs text-bone"><span className="block truncate">{p.name}</span><span className="font-semibold">{money(salePrice(p))}</span></span>
          </Link>) : <div key={i} className="aspect-[3/4] rounded-sm bg-glass/60" />)}
      </div>
    </section>

    <section className="container-x py-6" aria-label="Categories">
      <div className="no-scrollbar flex gap-3 overflow-x-auto">
        {cats?.map(c => <Link key={c._id} to={`/category/${c.slug}`} className="w-28 shrink-0 text-center text-sm sm:w-32">
          <img src={c.image} alt="" className="aspect-square w-full rounded-full bg-glass object-cover" /><span className="mt-2 block">{c.name}</span></Link>)}
      </div>
    </section>

    <QueryRail title="Trending now" qs="sort=popularity&inStock=true" to="/search?sort=popularity" />
    <QueryRail title="Best sellers" qs="sort=popularity&rating=4&inStock=true" to="/search?rating=4&sort=popularity" />
    <QueryRail title="New arrivals" qs="sort=newest&inStock=true" to="/search?sort=newest" />

    <section className="container-x py-8"><h2 className="mb-4 text-2xl sm:text-3xl">Offers</h2>
      <div className="grid gap-3 sm:grid-cols-2">{OFFERS.map(o => <div key={o.code} className="flex items-center justify-between rounded-sm border border-dashed border-ink/40 bg-white p-5">
        <p className="text-sm">{o.text}</p><button className="btn-ghost font-mono" onClick={() => navigator.clipboard?.writeText(o.code)} title="Copy code">{o.code}</button></div>)}</div></section>
    <QueryRail title="Big discounts" qs="discount=40&inStock=true" to="/search?discount=40" />
    {user ? <QueryRail title="Recommended for you" path="/user/recommendations" /> : <QueryRail title="Editor’s picks" qs="featured=true&inStock=true" />}
    <ViewedRail />

    <section className="container-x py-10"><h2 className="mb-4 text-2xl sm:text-3xl">What customers say</h2>
      <div className="grid gap-4 md:grid-cols-3">{REVIEWS.map(r => <figure key={r.name} className="rounded-sm bg-white p-5"><Stars value={r.rating} /><blockquote className="mt-3 text-sm">{r.text}</blockquote><figcaption className="mt-3 text-sm font-medium">{r.name}</figcaption></figure>)}</div></section>
    <Newsletter />
  </>);
}
