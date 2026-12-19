import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Star, Heart, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, money, salePrice, getViewed } from '../api';
import { useAuth, useCart, useWishlist, useToast } from '../context';

export const Stars = ({ value = 0, size = 14 }) => (
  <span className="inline-flex" role="img" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map(n => <Star key={n} size={size} className={n <= Math.round(value) ? 'fill-saffron text-saffron' : 'text-ink/25'} />)}
  </span>);
export const Spinner = () => <div className="flex justify-center py-16"><Loader2 className="animate-spin" /></div>;
export const ErrorNote = ({ children }) => <p className="rounded border border-brick/40 bg-brick/10 px-4 py-3 text-sm text-brick" role="alert">{children}</p>;
export const Empty = ({ title, text, to, cta }) => (
  <div className="mx-auto max-w-sm py-20 text-center">
    <svg viewBox="0 0 120 100" className="mx-auto mb-6 h-24 text-ink/30" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M20 30h80l-8 40H30z"/><path d="M10 15h12l8 55"/><circle cx="42" cy="85" r="6"/><circle cx="84" cy="85" r="6"/></svg>
    <h2 className="text-2xl">{title}</h2><p className="mt-2 text-sm text-ink/70">{text}</p>
    {to && <Link to={to} className="btn-primary mt-6">{cta}</Link>}
  </div>);

// path === null means "don't fetch yet"
export function useFetch(path, auth = false, deps = []) {
  const [s, set] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    if (!path) { set({ data: null, loading: true, error: null }); return; }
    let on = true; set(x => ({ ...x, loading: true, error: null }));
    api(path, { auth }).then(d => on && set({ data: d, loading: false, error: null })).catch(e => on && set({ data: null, loading: false, error: e.message }));
    return () => { on = false; };
  }, [path, ...deps]);
  return s;
}

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth(); const loc = useLocation();
  if (loading) return <Spinner />;
  return user ? children : <Navigate to="/login" state={{ from: loc.pathname }} replace />;
}

export function Price({ p, big }) {
  const sp = salePrice(p);
  return (<span className="flex flex-wrap items-baseline gap-x-2">
    <span className={`font-semibold ${big ? 'text-2xl' : ''}`}>{money(sp)}</span>
    {p.discountPercent > 0 && <><span className="text-sm text-ink/50 line-through">{money(p.price)}</span><span className="text-sm font-medium text-brick">{p.discountPercent}% off</span></>}
  </span>);
}
export const Availability = ({ stock }) =>
  stock === 0 ? <span className="text-sm font-medium text-brick">Out of stock</span>
  : stock <= 5 ? <span className="text-sm font-medium text-brick">Only {stock} left</span>
  : <span className="text-sm font-medium text-emerald-700">In stock</span>;

export function ProductCard({ p }) {
  const { add } = useCart(); const { has, toggle } = useWishlist(); const toast = useToast();
  const needsOptions = p.sizes?.length || p.colors?.length;
  const quickAdd = async () => { try { await add(p, { qty: 1 }); toast('Added to cart'); } catch (e) { toast(e.message, 'error'); } };
  return (
    <article className="group flex h-full flex-col rounded-sm bg-white">
      <div className="relative aspect-square overflow-hidden bg-glass/40">
        <Link to={`/product/${p.slug}`} aria-label={p.name}><img src={p.images?.[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover" /></Link>
        {p.discountPercent > 0 && <span className="absolute left-2 top-2 rounded-sm bg-brick px-2 py-0.5 text-xs font-medium text-white">{p.discountPercent}% off</span>}
        <button onClick={() => toggle(p)} aria-label={has(p._id) ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={has(p._id)}
          className="absolute right-2 top-2 rounded-full bg-white/90 p-2 hover:bg-white"><Heart size={18} className={has(p._id) ? 'fill-brick text-brick' : ''} /></button>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-xs text-ink/60">{p.brand}</p>
        <Link to={`/product/${p.slug}`} className="line-clamp-2 text-sm font-medium hover:underline">{p.name}</Link>
        <div className="flex items-center gap-1.5 text-xs text-ink/70"><Stars value={p.rating} size={12} /><span>{p.rating} ({p.numReviews})</span></div>
        <Price p={p} /><Availability stock={p.stock} />
        <div className="mt-auto pt-2">
          {needsOptions ? <Link to={`/product/${p.slug}`} className="btn-ghost w-full">Choose options</Link>
            : <button className="btn-primary w-full" disabled={p.stock === 0} onClick={quickAdd}>{p.stock === 0 ? 'Out of stock' : 'Add to cart'}</button>}
        </div>
      </div>
    </article>);
}
export const Grid = ({ products }) => <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">{products.map(p => <ProductCard key={p._id} p={p} />)}</div>;

export function Rail({ title, products, loading, to }) {
  if (!loading && !products?.length) return null;
  return (
    <section className="container-x py-8">
      <div className="mb-4 flex items-end justify-between"><h2 className="text-2xl sm:text-3xl">{title}</h2>{to && <Link to={to} className="text-sm font-medium underline underline-offset-4">View all</Link>}</div>
      {loading ? <Spinner /> : <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {products.map(p => <div key={p._id} className="w-44 shrink-0 snap-start sm:w-56"><ProductCard p={p} /></div>)}</div>}
    </section>);
}
export function QueryRail({ title, qs, to, path }) {
  const { data, loading } = useFetch(path || `/products?${qs}&limit=8`);
  return <Rail title={title} loading={loading} products={path ? data : data?.products} to={to} />;
}
export const ViewedRail = ({ exclude }) => {
  const [list, setList] = useState([]); useEffect(() => setList(getViewed().filter(p => p._id !== exclude).slice(0, 8)), [exclude]);
  return <Rail title="Recently viewed" products={list} />;
};

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  const nums = [...new Set([1, page - 1, page, page + 1, pages])].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (<nav className="mt-8 flex items-center justify-center gap-1" aria-label="Pagination">
    <button className="btn-ghost px-2" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
    {nums.map((n, i) => <span key={n} className="flex items-center">{i > 0 && n - nums[i - 1] > 1 && <span className="px-1">…</span>}
      <button onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined} className={`btn min-w-9 px-2 ${n === page ? 'bg-ink text-bone' : 'hover:bg-white'}`}>{n}</button></span>)}
    <button className="btn-ghost px-2" disabled={page === pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
  </nav>);
}
