import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api';

const ToastC = createContext(), AuthC = createContext(), CartC = createContext(), WishC = createContext();
export const useToast = () => useContext(ToastC);
export const useAuth = () => useContext(AuthC);
export const useCart = () => useContext(CartC);
export const useWishlist = () => useContext(WishC);

export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random();
    setList(l => [...l, { id, message, type }]);
    setTimeout(() => setList(l => l.filter(t => t.id !== id)), 3800);
  }, []);
  return (<ToastC.Provider value={push}>{children}
    <div className="fixed bottom-4 left-1/2 z-[100] flex -translate-x-1/2 flex-col gap-2" role="status" aria-live="polite">
      {list.map(t => <div key={t.id} className={`rounded px-4 py-3 text-sm shadow-lg ${t.type === 'error' ? 'bg-brick text-white' : t.type === 'info' ? 'bg-saffron text-ink' : 'bg-ink text-bone'}`}>{t.message}</div>)}
    </div></ToastC.Provider>);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('shp_token'));
  useEffect(() => {
    if (!localStorage.getItem('shp_token')) return;
    api('/auth/me').then(d => setUser(d.user)).catch(() => localStorage.removeItem('shp_token')).finally(() => setLoading(false));
  }, []);
  const finish = (d) => { localStorage.setItem('shp_token', d.token); setUser(d.user); return d.user; };
  const value = {
    user, loading,
    login: async (email, password) => finish(await api('/auth/login', { method: 'POST', body: { email, password }, auth: false })),
    register: async (name, email, password) => finish(await api('/auth/register', { method: 'POST', body: { name, email, password }, auth: false })),
    logout: () => { localStorage.removeItem('shp_token'); setUser(null); },
    setUser,
  };
  return <AuthC.Provider value={value}>{children}</AuthC.Provider>;
}

const GUEST = 'shp_cart';
const readGuest = () => { try { return JSON.parse(localStorage.getItem(GUEST) || '[]'); } catch { return []; } };
const norm = (items) => items.map(i => ({ id: i._id, product: i.product, qty: i.qty, size: i.size, color: i.color }));

export function CartProvider({ children }) {
  const { user, loading } = useAuth();
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);
  const loadServer = async () => setItems(norm((await api('/cart')).items));
  const reload = async () => { if (user) await loadServer(); else setItems(readGuest()); };
  useEffect(() => {
    if (loading) return;
    (async () => {
      try {
        if (user) {
          const g = readGuest();
          if (g.length) { await api('/cart/merge', { method: 'POST', body: { items: g.map(x => ({ product: x.product._id, qty: x.qty, size: x.size, color: x.color })) } }); localStorage.removeItem(GUEST); }
          await loadServer();
        } else setItems(readGuest());
      } catch { /* cart stays empty; next action will surface the error */ }
      setReady(true);
    })();
  }, [user, loading]);

  const saveGuest = (next) => { localStorage.setItem(GUEST, JSON.stringify(next)); setItems(next); };
  const add = async (p, { qty = 1, size, color } = {}) => {
    if (user) { setItems(norm((await api('/cart/items', { method: 'POST', body: { product: p._id, qty, size, color } })).items)); return; }
    if (p.stock < 1) throw new Error('This item is out of stock.');
    const snap = { _id: p._id, name: p.name, slug: p.slug, images: p.images, price: p.price, discountPercent: p.discountPercent, stock: p.stock, sizes: p.sizes, colors: p.colors };
    const cur = readGuest(), id = [p._id, size, color].join('|'), line = cur.find(i => i.id === id);
    saveGuest(line ? cur.map(i => i.id === id ? { ...i, qty: Math.min(10, p.stock, i.qty + qty) } : i) : [...cur, { id, product: snap, qty: Math.min(qty, p.stock, 10), size, color }]);
  };
  const setQty = async (item, qty) => {
    if (user) setItems(norm((await api(`/cart/items/${item.id}`, { method: 'PUT', body: { qty } })).items));
    else saveGuest(readGuest().map(i => i.id === item.id ? { ...i, qty: Math.max(1, Math.min(10, item.product.stock, qty)) } : i));
  };
  const remove = async (item) => {
    if (user) setItems(norm((await api(`/cart/items/${item.id}`, { method: 'DELETE' })).items));
    else saveGuest(readGuest().filter(i => i.id !== item.id));
  };
  const count = items.reduce((s, i) => s + i.qty, 0);
  return <CartC.Provider value={{ items, count, ready, add, setQty, remove, reload }}>{children}</CartC.Provider>;
}

export function WishlistProvider({ children }) {
  const { user } = useAuth(); const toast = useToast(); const nav = useNavigate();
  const [ids, setIds] = useState([]);
  useEffect(() => { if (user) api('/user/wishlist').then(l => setIds(l.map(p => p._id))).catch(() => {}); else setIds([]); }, [user]);
  const has = (id) => ids.includes(id);
  const toggle = async (p) => {
    if (!user) { toast('Log in to save items to your wishlist.', 'info'); nav('/login'); return; }
    try {
      if (has(p._id)) { await api(`/user/wishlist/${p._id}`, { method: 'DELETE' }); setIds(ids.filter(i => i !== p._id)); toast('Removed from wishlist'); }
      else { await api(`/user/wishlist/${p._id}`, { method: 'POST' }); setIds([...ids, p._id]); toast('Saved to wishlist'); }
    } catch (e) { toast(e.message, 'error'); }
  };
  return <WishC.Provider value={{ ids, has, toggle }}>{children}</WishC.Provider>;
}
