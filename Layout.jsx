import { useEffect } from 'react';
import { NavLink, Navigate, Outlet, Link } from 'react-router-dom';
import { LayoutDashboard, Package, Tags, Boxes, ClipboardList, Users, Ticket, ArrowLeft, X } from 'lucide-react';
import { useAuth } from '../context';
import { Spinner } from '../components/ui';

const LINKS = [['/admin', 'Dashboard', LayoutDashboard, true], ['/admin/products', 'Products', Package], ['/admin/categories', 'Categories', Tags], ['/admin/inventory', 'Inventory', Boxes], ['/admin/orders', 'Orders', ClipboardList], ['/admin/customers', 'Customers', Users], ['/admin/coupons', 'Coupons', Ticket]];

export default function AdminLayout() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: '/admin' }} replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  const cls = ({ isActive }) => `flex items-center gap-2 whitespace-nowrap rounded px-3 py-2 text-sm ${isActive ? 'bg-ink text-bone' : 'hover:bg-glass/60'}`;
  return (<div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
    <aside className="border-b border-ink/10 bg-white md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-4 py-3"><span className="font-display text-xl">Shopifya admin</span><Link to="/" className="flex items-center gap-1 text-sm underline"><ArrowLeft size={14} />Store</Link></div>
      <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0" aria-label="Admin">{LINKS.map(([to, l, I, end]) => <NavLink key={to} to={to} end={end} className={cls}><I size={16} />{l}</NavLink>)}</nav>
    </aside>
    <div className="min-w-0 p-4 sm:p-6"><Outlet /></div>
  </div>);
}

export function Modal({ title, onClose, children }) {
  useEffect(() => { const h = (e) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h); }, [onClose]);
  return (<div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div role="dialog" aria-modal="true" aria-label={title} className="my-8 w-full max-w-2xl rounded-sm bg-bone p-5">
      <div className="mb-4 flex items-center justify-between"><h2 className="text-2xl">{title}</h2><button onClick={onClose} aria-label="Close"><X /></button></div>{children}</div></div>);
}
export const PageHead = ({ title, children }) => <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">{title}</h1><div className="flex gap-2">{children}</div></div>;
export const Table = ({ head, children }) => <div className="overflow-x-auto rounded-sm bg-white"><table className="w-full min-w-[640px] text-left text-sm"><thead className="border-b border-ink/10 text-ink/60"><tr>{head.map(h => <th key={h} className="px-3 py-3 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-ink/10">{children}</tbody></table></div>;
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
