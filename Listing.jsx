import { useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useFetch, Grid, Pagination, Spinner, ErrorNote, Empty } from '../components/ui';

const SORTS = [['', 'Newest arrivals'], ['popularity', 'Popularity'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['rating', 'Customer ratings']];

function Filters({ sp, setParam, facets, cats, clear, showCategory }) {
  const brands = sp.get('brand')?.split(',').filter(Boolean) || [];
  const [min, setMin] = useState(sp.get('minPrice') || ''); const [max, setMax] = useState(sp.get('maxPrice') || '');
  const toggleBrand = (b) => setParam('brand', (brands.includes(b) ? brands.filter(x => x !== b) : [...brands, b]).join(','));
  const group = 'border-b border-ink/10 py-4';
  return (<div className="text-sm">
    <button onClick={clear} className="mb-1 text-sm font-medium underline underline-offset-4">Clear all filters</button>
    {showCategory && <div className={group}><h3 className="mb-2 text-base">Category</h3>
      <select className="input" value={sp.get('category') || ''} onChange={e => setParam('category', e.target.value)} aria-label="Category"><option value="">All categories</option>{cats?.map(c => <option key={c._id}>{c.name}</option>)}</select></div>}
    <div className={group}><h3 className="mb-2 text-base">Price (₹)</h3>
      <div className="flex items-center gap-2"><input className="input" inputMode="numeric" placeholder="Min" value={min} onChange={e => setMin(e.target.value.replace(/\D/g, ''))} aria-label="Minimum price" /><span>–</span><input className="input" inputMode="numeric" placeholder="Max" value={max} onChange={e => setMax(e.target.value.replace(/\D/g, ''))} aria-label="Maximum price" /></div>
      <button className="btn-ghost mt-2 w-full" onClick={() => { setParam('minPrice', min, true); setParam('maxPrice', max); }}>Apply price</button></div>
    {facets?.brands?.length > 0 && <div className={group}><h3 className="mb-2 text-base">Brand</h3><div className="space-y-1.5">{facets.brands.map(b => <label key={b} className="flex items-center gap-2"><input type="checkbox" checked={brands.includes(b)} onChange={() => toggleBrand(b)} />{b}</label>)}</div></div>}
    <div className={group}><h3 className="mb-2 text-base">Rating</h3>{[['', 'Any'], ['4', '4 stars & up'], ['3', '3 stars & up']].map(([v, l]) => <label key={l} className="flex items-center gap-2 py-0.5"><input type="radio" name="rating" checked={(sp.get('rating') || '') === v} onChange={() => setParam('rating', v)} />{l}</label>)}</div>
    <div className={group}><h3 className="mb-2 text-base">Discount</h3>{[['', 'Any'], ['10', '10% or more'], ['25', '25% or more'], ['40', '40% or more']].map(([v, l]) => <label key={l} className="flex items-center gap-2 py-0.5"><input type="radio" name="discount" checked={(sp.get('discount') || '') === v} onChange={() => setParam('discount', v)} />{l}</label>)}</div>
    <div className="py-4"><h3 className="mb-2 text-base">Availability</h3><label className="flex items-center gap-2"><input type="checkbox" checked={sp.get('inStock') === 'true'} onChange={e => setParam('inStock', e.target.checked ? 'true' : '')} />In stock only</label></div>
  </div>);
}

export default function Listing({ mode }) {
  const { slug } = useParams(); const [sp, setSp] = useSearchParams(); const [drawer, setDrawer] = useState(false);
  const cats = useFetch('/categories');
  const catName = mode === 'search' ? sp.get('category') : cats.data?.find(c => c.slug === slug)?.name;
  const q = sp.get('q') || '', page = +sp.get('page') || 1;
  const badSlug = mode === 'category' && cats.data && !catName;
  const params = new URLSearchParams();
  ['brand', 'minPrice', 'maxPrice', 'rating', 'discount', 'inStock', 'sort'].forEach(k => sp.get(k) && params.set(k, sp.get(k)));
  if (q) params.set('q', q); if (catName) params.set('category', catName); params.set('page', page); params.set('limit', 12);
  const ready = mode === 'search' || (cats.data && catName);
  const res = useFetch(ready ? `/products?${params}` : null);
  const facets = useFetch(mode === 'search' && !catName ? '/products/facets' : catName ? `/products/facets?category=${encodeURIComponent(catName)}` : null).data;
  const setParam = (k, v, keepPage) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (!keepPage) n.delete('page'); setSp(n, { replace: true }); };
  const clear = () => setSp(q ? { q } : mode === 'search' && sp.get('category') ? { category: sp.get('category') } : {}, { replace: true });
  const title = mode === 'search' ? (q ? `Results for “${q}”` : catName || 'All products') : catName;
  if (badSlug) return <Empty title="Category not found" text="We couldn’t find that category." to="/" cta="Back to home" />;
  return (
    <div className="container-x py-6">
      <nav className="mb-2 text-sm text-ink/60" aria-label="Breadcrumb"><Link to="/" className="hover:underline">Home</Link> / <span>{title || '…'}</span></nav>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl sm:text-4xl">{title}</h1>{res.data && <p className="mt-1 text-sm text-ink/70">{res.data.total} products</p>}</div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost lg:hidden" onClick={() => setDrawer(true)}><SlidersHorizontal size={16} />Filters</button>
          <label className="flex items-center gap-2 text-sm"><span className="hidden sm:inline">Sort by</span>
            <select className="input w-auto" value={sp.get('sort') || ''} onChange={e => setParam('sort', e.target.value)}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters"><Filters key={sp.toString()} {...{ sp, setParam, facets, cats: cats.data, clear, showCategory: mode === 'search' }} /></aside>
        <div>
          {res.loading ? <Spinner /> : res.error ? <ErrorNote>{res.error}</ErrorNote>
            : !res.data.products.length ? <Empty title="No products match" text="Try removing a filter or searching for something else." />
            : <><Grid products={res.data.products} /><Pagination page={res.data.page} pages={res.data.pages} onChange={(n) => { setParam('page', String(n), true); window.scrollTo(0, 0); }} /></>}
        </div>
      </div>
      {drawer && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-ink/50" onClick={() => setDrawer(false)} />
        <aside className="absolute bottom-0 right-0 top-0 w-80 max-w-full overflow-y-auto bg-bone p-5" aria-label="Filters">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-xl">Filters</h2><button onClick={() => setDrawer(false)} aria-label="Close filters"><X /></button></div>
          <Filters key={sp.toString()} {...{ sp, setParam, facets, cats: cats.data, clear, showCategory: mode === 'search' }} />
          <button className="btn-primary sticky bottom-0 mt-2 w-full" onClick={() => setDrawer(false)}>Show {res.data?.total ?? ''} products</button></aside></div>}
    </div>);
}
