import { useState } from 'react';
import { api, money } from '../api';
import { useToast } from '../context';
import { useFetch, Spinner, ErrorNote, Pagination } from '../components/ui';
import { Modal, PageHead, Table } from './Layout';

const inp = 'input mt-1';
const L = ({ t, children, wide }) => <label className={`block text-sm ${wide ? 'sm:col-span-2' : ''}`}>{t}{children}</label>;

function ProductForm({ product, cats, onDone, onClose }) {
  const toast = useToast(); const p = product;
  const [f, setF] = useState({ name: p?.name || '', brand: p?.brand || '', category: p?.category || cats[0]?.name || '', description: p?.description || '', price: p?.price ?? '', discountPercent: p?.discountPercent ?? 0, stock: p?.stock ?? 0,
    images: (p?.images || []).join('\n'), sizes: (p?.sizes || []).join(', '), colors: (p?.colors || []).join(', '), specs: (p?.specs || []).map(s => `${s.key}: ${s.value}`).join('\n'), featured: !!p?.featured });
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false); const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const list = (s, sep) => s.split(sep).map(x => x.trim()).filter(Boolean);
  const submit = async (e) => {
    e.preventDefault(); const images = list(f.images, '\n');
    if (!f.name.trim()) return setErr('Enter a product name.'); if (!(+f.price > 0)) return setErr('Price must be more than 0.');
    if (+f.discountPercent < 0 || +f.discountPercent > 90) return setErr('Discount must be between 0 and 90.'); if (!images.length) return setErr('Add at least one image URL.');
    const body = { name: f.name.trim(), brand: f.brand.trim(), category: f.category, description: f.description, price: +f.price, discountPercent: +f.discountPercent, stock: Math.max(0, parseInt(f.stock, 10) || 0), images,
      sizes: list(f.sizes, ','), colors: list(f.colors, ','), specs: list(f.specs, '\n').map(l => { const [key, ...v] = l.split(':'); return { key: key.trim(), value: v.join(':').trim() }; }).filter(s => s.key && s.value), featured: f.featured };
    setBusy(true); try { await api(p ? `/products/${p._id}` : '/products', { method: p ? 'PUT' : 'POST', body }); toast(p ? 'Product updated' : 'Product added'); onDone(); } catch (er) { setErr(er.message); } finally { setBusy(false); }
  };
  return (<Modal title={p ? 'Edit product' : 'Add product'} onClose={onClose}><form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
    {err && <div className="sm:col-span-2"><ErrorNote>{err}</ErrorNote></div>}
    <L t="Name" wide><input className={inp} value={f.name} onChange={set('name')} autoFocus /></L><L t="Brand"><input className={inp} value={f.brand} onChange={set('brand')} /></L>
    <L t="Category"><select className={inp} value={f.category} onChange={set('category')}>{cats.map(c => <option key={c._id}>{c.name}</option>)}</select></L>
    <L t="Price (₹, before discount)"><input className={inp} type="number" min="1" value={f.price} onChange={set('price')} /></L><L t="Discount (%)"><input className={inp} type="number" min="0" max="90" value={f.discountPercent} onChange={set('discountPercent')} /></L>
    <L t="Stock"><input className={inp} type="number" min="0" value={f.stock} onChange={set('stock')} /></L><L t="Description" wide><textarea className={inp} rows="3" value={f.description} onChange={set('description')} /></L>
    <L t="Image URLs, one per line" wide><textarea className={inp} rows="3" value={f.images} onChange={set('images')} /></L>
    <L t="Sizes, comma separated"><input className={inp} placeholder="S, M, L" value={f.sizes} onChange={set('sizes')} /></L><L t="Colours, comma separated"><input className={inp} placeholder="Black, Navy" value={f.colors} onChange={set('colors')} /></L>
    <L t="Specifications, one per line as Key: Value" wide><textarea className={inp} rows="3" value={f.specs} onChange={set('specs')} /></L>
    <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={f.featured} onChange={set('featured')} />Feature on the homepage</label>
    <div className="flex gap-2 sm:col-span-2"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button></div></form></Modal>);
}

export function Products() {
  const toast = useToast(); const [q, setQ] = useState(''), [term, setTerm] = useState(''), [page, setPage] = useState(1), [bump, setBump] = useState(0), [edit, setEdit] = useState(null);
  const { data, loading, error } = useFetch(`/admin/products?q=${encodeURIComponent(term)}&page=${page}`, true, [bump]); const cats = useFetch('/categories').data || [];
  const del = async (p) => { if (!window.confirm(`Delete "${p.name}"? This can’t be undone.`)) return; try { await api(`/products/${p._id}`, { method: 'DELETE' }); toast('Product deleted'); setBump(bump + 1); } catch (e) { toast(e.message, 'error'); } };
  return (<div><PageHead title="Products"><form onSubmit={e => { e.preventDefault(); setPage(1); setTerm(q); }} className="flex gap-2"><input className="input" placeholder="Search products" aria-label="Search products" value={q} onChange={e => setQ(e.target.value)} /><button className="btn-ghost">Search</button></form><button className="btn-primary" onClick={() => setEdit({})}>Add product</button></PageHead>
    {error && <ErrorNote>{error}</ErrorNote>}{loading && !data ? <Spinner /> : data && <><Table head={['Product', 'Category', 'Price', 'Stock', 'Sold', '']}>{data.products.map(p => <tr key={p._id}>
      <td className="px-3 py-2"><div className="flex items-center gap-3"><img src={p.images[0]} alt="" className="h-10 w-10 rounded-sm object-cover" /><span>{p.name}<span className="block text-xs text-ink/60">{p.brand}</span></span></div></td>
      <td className="px-3 py-2">{p.category}</td><td className="px-3 py-2">{money(p.salePrice)}{p.discountPercent > 0 && <span className="block text-xs text-ink/60">{p.discountPercent}% off {money(p.price)}</span>}</td>
      <td className={`px-3 py-2 ${p.stock <= 5 ? 'font-medium text-brick' : ''}`}>{p.stock}</td><td className="px-3 py-2">{p.sold}</td>
      <td className="whitespace-nowrap px-3 py-2 text-right"><button className="mr-3 underline" onClick={() => setEdit(p)}>Edit</button><button className="text-brick underline" onClick={() => del(p)}>Delete</button></td></tr>)}</Table>
      <p className="mt-2 text-sm text-ink/60">{data.total} products</p><Pagination page={data.page} pages={data.pages} onChange={setPage} /></>}
    {edit && <ProductForm product={edit._id ? edit : null} cats={cats} onClose={() => setEdit(null)} onDone={() => { setEdit(null); setBump(bump + 1); }} />}</div>);
}

export function Categories() {
  const toast = useToast(); const [bump, setBump] = useState(0), [edit, setEdit] = useState(null), [name, setName] = useState(''), [image, setImage] = useState(''), [err, setErr] = useState('');
  const { data, loading } = useFetch('/categories', false, [bump]);
  const open = (c) => { setEdit(c); setName(c.name || ''); setImage(c.image || ''); setErr(''); };
  const save = async (e) => { e.preventDefault(); if (!name.trim()) return setErr('Enter a category name.'); try { await api(edit._id ? `/categories/${edit._id}` : '/categories', { method: edit._id ? 'PUT' : 'POST', body: { name: name.trim(), image } }); toast('Category saved'); setEdit(null); setBump(bump + 1); } catch (er) { setErr(er.message); } };
  const del = async (c) => { if (!window.confirm(`Delete "${c.name}"?`)) return; try { await api(`/categories/${c._id}`, { method: 'DELETE' }); toast('Category deleted'); setBump(bump + 1); } catch (er) { toast(er.message, 'error'); } };
  return (<div><PageHead title="Categories"><button className="btn-primary" onClick={() => open({})}>Add category</button></PageHead>
    {loading ? <Spinner /> : <Table head={['Category', 'Products', '']}>{data.map(c => <tr key={c._id}><td className="px-3 py-2"><div className="flex items-center gap-3"><img src={c.image} alt="" className="h-10 w-10 rounded-full object-cover" />{c.name}</div></td><td className="px-3 py-2">{c.productCount}</td>
      <td className="px-3 py-2 text-right"><button className="mr-3 underline" onClick={() => open(c)}>Rename</button><button className="text-brick underline disabled:opacity-40" disabled={c.productCount > 0} title={c.productCount ? 'Move or delete its products first' : ''} onClick={() => del(c)}>Delete</button></td></tr>)}</Table>}
    {edit && <Modal title={edit._id ? 'Edit category' : 'Add category'} onClose={() => setEdit(null)}><form onSubmit={save} className="space-y-3">{err && <ErrorNote>{err}</ErrorNote>}<L t="Name"><input className={inp} value={name} onChange={e => setName(e.target.value)} autoFocus /></L><L t="Image URL"><input className={inp} value={image} onChange={e => setImage(e.target.value)} /></L><button className="btn-primary">Save category</button></form></Modal>}</div>);
}

function StockRow({ p, onSaved }) {
  const toast = useToast(); const [v, setV] = useState(p.stock); const dirty = +v !== p.stock;
  const save = async () => { try { await api(`/admin/inventory/${p._id}`, { method: 'PUT', body: { stock: v } }); toast('Stock updated'); onSaved(); } catch (e) { toast(e.message, 'error'); } };
  return <tr><td className="px-3 py-2">{p.name}<span className="block text-xs text-ink/60">{p.category}</span></td><td className="px-3 py-2">{p.sold}</td>
    <td className="px-3 py-2"><div className="flex items-center gap-2"><input className="input w-24" type="number" min="0" value={v} onChange={e => setV(e.target.value)} aria-label={`Stock for ${p.name}`} /><button className="btn-ghost px-3 py-1.5" disabled={!dirty || !(+v >= 0)} onClick={save}>Save</button></div></td>
    <td className="px-3 py-2">{p.stock === 0 ? <span className="font-medium text-brick">Out of stock</span> : p.stock <= 5 ? <span className="font-medium text-brick">Low</span> : <span className="text-emerald-700">OK</span>}</td></tr>;
}
export function Inventory() {
  const [bump, setBump] = useState(0), [low, setLow] = useState(false); const { data, loading, error } = useFetch('/admin/inventory', true, [bump]);
  return (<div><PageHead title="Inventory"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={low} onChange={e => setLow(e.target.checked)} />Low stock only</label></PageHead>
    {error && <ErrorNote>{error}</ErrorNote>}{loading && !data ? <Spinner /> : data && <Table head={['Product', 'Sold', 'Stock', 'Status']}>{data.filter(p => !low || p.stock <= 5).map(p => <StockRow key={p._id + p.stock} p={p} onSaved={() => setBump(bump + 1)} />)}</Table>}</div>);
}
