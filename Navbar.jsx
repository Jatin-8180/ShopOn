import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, Heart, ShoppingBag, User, Menu, X, LogOut, Package } from 'lucide-react';
import { api } from '../api';
import { useAuth, useCart, useWishlist } from '../context';
import { useFetch } from './ui';

function SearchBox({ onDone }) {
  const nav = useNavigate(); const [q, setQ] = useState(''); const [sugg, setSugg] = useState([]); const [open, setOpen] = useState(false); const box = useRef();
  useEffect(() => {
    if (q.trim().length < 2) { setSugg([]); return; }
    const t = setTimeout(() => api(`/products/suggest?q=${encodeURIComponent(q.trim())}`, { auth: false }).then(setSugg).catch(() => setSugg([])), 250);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => { const h = (e) => { if (!box.current?.contains(e.target)) setOpen(false); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  const submit = (e) => { e.preventDefault(); if (!q.trim()) return; setOpen(false); nav(`/search?q=${encodeURIComponent(q.trim())}`); onDone?.(); };
  return (
    <form onSubmit={submit} ref={box} className="relative w-full" role="search">
      <input value={q} onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} className="input pr-11" placeholder="Search products and brands" aria-label="Search products" />
      <button className="absolute right-1 top-1 rounded p-2 hover:bg-glass/60" aria-label="Search"><Search size={18} /></button>
      {open && sugg.length > 0 && <ul className="absolute z-50 mt-1 w-full rounded border border-ink/15 bg-white shadow-lg">
        {sugg.map(s => <li key={s._id}><Link onClick={() => { setOpen(false); setQ(''); onDone?.(); }} to={`/product/${s.slug}`} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-bone">
          <img src={s.images?.[0]} alt="" className="h-9 w-9 rounded-sm object-cover" /><span className="flex-1 truncate">{s.name}</span><span className="text-xs text-ink/50">{s.category}</span></Link></li>)}
      </ul>}
    </form>);
}

export default function Navbar() {
  const { user, logout } = useAuth(); const { count } = useCart(); const { ids } = useWishlist(); const nav = useNavigate();
  const { data: cats } = useFetch('/categories'); const [drawer, setDrawer] = useState(false); const [menu, setMenu] = useState(false);
  const iconBtn = 'relative rounded p-2 hover:bg-glass/60';
  const badge = (n) => n > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-saffron px-1 text-center text-[11px] font-semibold leading-[18px]">{n}</span>;
  const out = () => { logout(); setMenu(false); setDrawer(false); nav('/'); };
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-bone/95 backdrop-blur">
      <div className="container-x flex items-center gap-3 py-3">
        <button className={`${iconBtn} lg:hidden`} onClick={() => setDrawer(true)} aria-label="Open menu"><Menu /></button>
        <Link to="/" className="font-display text-2xl font-semibold tracking-tight">Shopifya</Link>
        <div className="mx-4 hidden max-w-xl flex-1 lg:block"><SearchBox /></div>
        <nav className="ml-auto flex items-center gap-1" aria-label="Account">
          <Link to="/wishlist" className={iconBtn} aria-label="Wishlist"><Heart />{badge(ids.length)}</Link>
          <Link to="/cart" className={iconBtn} aria-label={`Cart, ${count} items`}><ShoppingBag />{badge(count)}</Link>
          {user ? (
            <div className="relative">
              <button className={`${iconBtn} flex items-center gap-1`} onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Account menu"><User /><span className="hidden text-sm sm:inline">{user.name.split(' ')[0]}</span></button>
              {menu && <div className="absolute right-0 mt-1 w-48 rounded border border-ink/15 bg-white py-1 shadow-lg" onClick={() => setMenu(false)}>
                {user.role === 'admin' && <Link to="/admin" className="block px-4 py-2 text-sm font-medium hover:bg-bone">Admin dashboard</Link>}
                <Link to="/profile" className="block px-4 py-2 text-sm hover:bg-bone">My profile</Link>
                <Link to="/orders" className="block px-4 py-2 text-sm hover:bg-bone">My orders</Link>
                <Link to="/wishlist" className="block px-4 py-2 text-sm hover:bg-bone">Wishlist</Link>
                <button onClick={out} className="block w-full px-4 py-2 text-left text-sm hover:bg-bone">Log out</button></div>}
            </div>) : (<><Link to="/login" className="btn-ghost ml-1 hidden sm:inline-flex">Log in</Link><Link to="/register" className="btn-primary ml-1 hidden sm:inline-flex">Sign up</Link><Link to="/login" className={`${iconBtn} sm:hidden`} aria-label="Log in"><User /></Link></>)}
        </nav>
      </div>
      <div className="container-x pb-3 lg:hidden"><SearchBox /></div>
      <nav className="container-x no-scrollbar hidden gap-6 overflow-x-auto pb-2 text-sm lg:flex" aria-label="Categories">
        {cats?.map(c => <NavLink key={c._id} to={`/category/${c.slug}`} className={({ isActive }) => `whitespace-nowrap border-b-2 py-1 ${isActive ? 'border-saffron font-medium' : 'border-transparent hover:border-ink/30'}`}>{c.name}</NavLink>)}
      </nav>
      {drawer && <div className="fixed inset-0 z-50 lg:hidden">
        <div className="absolute inset-0 bg-ink/50" onClick={() => setDrawer(false)} />
        <aside className="absolute left-0 top-0 h-full w-72 overflow-y-auto bg-bone p-5" aria-label="Menu">
          <div className="mb-4 flex items-center justify-between"><span className="font-display text-xl">Shopifya</span><button onClick={() => setDrawer(false)} aria-label="Close menu"><X /></button></div>
          <p className="mb-2 text-sm font-medium text-ink/60">Shop by category</p>
          <ul className="mb-6 space-y-1">{cats?.map(c => <li key={c._id}><Link onClick={() => setDrawer(false)} to={`/category/${c.slug}`} className="block rounded px-2 py-2 hover:bg-glass/60">{c.name}</Link></li>)}</ul>
          <div className="space-y-1 border-t border-ink/15 pt-4" onClick={() => setDrawer(false)}>
            {user ? <><Link to="/profile" className="flex items-center gap-2 px-2 py-2"><User size={16} />My profile</Link><Link to="/orders" className="flex items-center gap-2 px-2 py-2"><Package size={16} />My orders</Link>
              <button onClick={out} className="flex items-center gap-2 px-2 py-2"><LogOut size={16} />Log out</button></>
              : <><Link to="/login" className="btn-ghost w-full">Log in</Link><Link to="/register" className="btn-primary mt-2 w-full">Sign up</Link></>}
          </div>
        </aside></div>}
    </header>);
}
