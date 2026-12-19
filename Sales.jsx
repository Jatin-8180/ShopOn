import { Fragment, useState } from 'react';
import { api, money } from '../api';
import { useToast } from '../context';
import { useFetch, Spinner, ErrorNote, Pagination } from '../components/ui';
import { Modal, PageHead, Table, fmtDate } from './Layout';

const FLOW = ['Order Placed', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];
const badge = (s) => `rounded-full px-2 py-0.5 text-xs font-medium ${s === 'Cancelled' ? 'bg-brick/15 text-brick' : s === 'Delivered' ? 'bg-emerald-100 text-emerald-800' : 'bg-saffron/25'}`;

export function Orders() {
  const toast = useToast(); const [status, setStatus] = useState(''), [page, setPage] = useState(1), [bump, setBump] = useState(0), [open, setOpen] = useState(null);
  const { data, loading, error } = useFetch(`/admin/orders?page=${page}${status ? `&status=${encodeURIComponent(status)}` : ''}`, true, [bump]);
  const move = async (o, to) => {
    if (!to) return; if (to === 'Cancelled' && !window.confirm(`Cancel ${o.orderId}? Stock will be restored.${o.paymentStatus === 'Paid' ? ' This order is paid, so remember to refund it in Razorpay.' : ''}`)) return;
    try { await api(`/admin/orders/${o.orderId}/status`, { method: 'PUT', body: { status: to } }); toast(`${o.orderId} is now ${to}`); setBump(bump + 1); } catch (e) { toast(e.message, 'error'); }
  };
  return (<div><PageHead title="Orders"><select className="input w-auto" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status"><option value="">All statuses</option>{[...FLOW, 'Cancelled'].map(s => <option key={s}>{s}</option>)}</select></PageHead>
    {error && <ErrorNote>{error}</ErrorNote>}{loading && !data ? <Spinner /> : data && (!data.orders.length ? <p className="rounded-sm bg-white p-6 text-sm">No orders with this status.</p> : <>
      <Table head={['Order', 'Customer', 'Date', 'Total', 'Payment', 'Status', 'Update status']}>{data.orders.map(o => {
        const next = ['Delivered', 'Cancelled'].includes(o.status) ? [] : [...FLOW.slice(FLOW.indexOf(o.status) + 1), 'Cancelled'];
        return <Fragment key={o._id}><tr>
          <td className="px-3 py-2"><button className="font-mono underline" onClick={() => setOpen(open === o._id ? null : o._id)} aria-expanded={open === o._id}>{o.orderId}</button></td>
          <td className="px-3 py-2">{o.user?.name || 'Deleted user'}<span className="block text-xs text-ink/60">{o.user?.email}</span></td><td className="px-3 py-2">{fmtDate(o.createdAt)}</td><td className="px-3 py-2">{money(o.total)}</td>
          <td className="px-3 py-2">{o.paymentMethod}<span className="block text-xs text-ink/60">{o.paymentStatus}</span></td><td className="px-3 py-2"><span className={badge(o.status)}>{o.status}</span></td>
          <td className="px-3 py-2">{next.length ? <select className="input py-1.5" value="" onChange={e => move(o, e.target.value)} aria-label={`Update status of ${o.orderId}`}><option value="">Change…</option>{next.map(s => <option key={s}>{s}</option>)}</select> : <span className="text-ink/50">Final</span>}</td></tr>
          {open === o._id && <tr className="bg-bone/60"><td colSpan="7" className="px-3 py-3"><div className="grid gap-4 text-sm md:grid-cols-2"><ul className="space-y-1">{o.items.map((i, k) => <li key={k}>{i.qty} × {i.name} {[i.size, i.color].filter(Boolean).join(' · ')} <span className="text-ink/60">({money(i.price)} each)</span></li>)}<li className="pt-1 text-ink/70">Subtotal {money(o.subtotal)}{o.discount > 0 && ` · Coupon ${o.coupon} −${money(o.discount)}`} · Delivery {o.delivery ? money(o.delivery) : 'free'}</li></ul>
            <p>{o.address.name}, {o.address.phone}<br />{[o.address.line1, o.address.line2, o.address.city, o.address.state].filter(Boolean).join(', ')} {o.address.pincode}{o.razorpayPaymentId && <><br />Razorpay payment <span className="font-mono">{o.razorpayPaymentId}</span></>}</p></div></td></tr>}</Fragment>; })}</Table>
      <Pagination page={data.page} pages={data.pages} onChange={setPage} /></>)}</div>);
}

export function Customers() {
  const { data, loading, error } = useFetch('/admin/customers', true);
  if (loading) return <Spinner />; if (error) return <ErrorNote>{error}</ErrorNote>;
  return (<div><PageHead title={`Customers (${data.length})`} />{!data.length ? <p className="rounded-sm bg-white p-6 text-sm">No customers yet.</p> :
    <Table head={['Name', 'Email', 'Phone', 'Orders', 'Spent', 'Joined']}>{data.map(c => <tr key={c._id}><td className="px-3 py-2">{c.name}</td><td className="px-3 py-2">{c.email}</td><td className="px-3 py-2">{c.phone || '–'}</td><td className="px-3 py-2">{c.orders}</td><td className="px-3 py-2">{money(c.spent)}</td><td className="px-3 py-2">{fmtDate(c.createdAt)}</td></tr>)}</Table>}</div>);
}

const blank = { code: '', type: 'percent', value: '', minOrder: 0, maxDiscount: '', expiresAt: '', active: true };
export function Coupons() {
  const toast = useToast(); const [bump, setBump] = useState(0), [f, setF] = useState(null), [err, setErr] = useState('');
  const { data, loading, error } = useFetch('/coupons', true, [bump]); const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const edit = (c) => { setErr(''); setF(c ? { ...c, maxDiscount: c.maxDiscount ?? '', expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '' } : blank); };
  const save = async (e) => {
    e.preventDefault(); if (!f.code.trim()) return setErr('Enter a coupon code.'); if (!(+f.value > 0)) return setErr('Value must be more than 0.'); if (f.type === 'percent' && +f.value > 100) return setErr('A percentage can’t exceed 100.');
    const body = { code: f.code.trim().toUpperCase(), type: f.type, value: +f.value, minOrder: +f.minOrder || 0, maxDiscount: f.maxDiscount === '' ? null : +f.maxDiscount, expiresAt: f.expiresAt ? new Date(f.expiresAt + 'T23:59:59') : null, active: f.active };
    try { await api(f._id ? `/coupons/${f._id}` : '/coupons', { method: f._id ? 'PUT' : 'POST', body }); toast('Coupon saved'); setF(null); setBump(bump + 1); } catch (er) { setErr(er.message); }
  };
  const del = async (c) => { if (!window.confirm(`Delete ${c.code}?`)) return; await api(`/coupons/${c._id}`, { method: 'DELETE' }); toast('Coupon deleted'); setBump(bump + 1); };
  if (loading && !data) return <Spinner />;
  return (<div><PageHead title="Coupons"><button className="btn-primary" onClick={() => edit(null)}>Add coupon</button></PageHead>{error && <ErrorNote>{error}</ErrorNote>}
    {data && <Table head={['Code', 'Discount', 'Minimum order', 'Expires', 'Status', '']}>{data.map(c => { const expired = c.expiresAt && new Date(c.expiresAt) < new Date(); return <tr key={c._id}>
      <td className="px-3 py-2 font-mono">{c.code}</td><td className="px-3 py-2">{c.type === 'percent' ? `${c.value}%${c.maxDiscount ? ` up to ${money(c.maxDiscount)}` : ''}` : money(c.value)}</td><td className="px-3 py-2">{money(c.minOrder)}</td><td className="px-3 py-2">{c.expiresAt ? fmtDate(c.expiresAt) : 'Never'}</td>
      <td className="px-3 py-2">{expired ? 'Expired' : c.active ? 'Active' : 'Off'}</td><td className="px-3 py-2 text-right"><button className="mr-3 underline" onClick={() => edit(c)}>Edit</button><button className="text-brick underline" onClick={() => del(c)}>Delete</button></td></tr>; })}</Table>}
    {f && <Modal title={f._id ? 'Edit coupon' : 'Add coupon'} onClose={() => setF(null)}><form onSubmit={save} className="grid gap-3 sm:grid-cols-2">{err && <div className="sm:col-span-2"><ErrorNote>{err}</ErrorNote></div>}
      <label className="block text-sm">Code<input className={`${inp} uppercase`} value={f.code} onChange={set('code')} autoFocus /></label>
      <label className="block text-sm">Type<select className={inp} value={f.type} onChange={set('type')}><option value="percent">Percentage off</option><option value="flat">Flat amount off (₹)</option></select></label>
      <label className="block text-sm">Value<input className={inp} type="number" min="1" value={f.value} onChange={set('value')} /></label><label className="block text-sm">Minimum order (₹)<input className={inp} type="number" min="0" value={f.minOrder} onChange={set('minOrder')} /></label>
      <label className="block text-sm">Maximum discount (₹, optional)<input className={inp} type="number" min="0" value={f.maxDiscount} onChange={set('maxDiscount')} /></label><label className="block text-sm">Expires on (optional)<input className={inp} type="date" value={f.expiresAt} onChange={set('expiresAt')} /></label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={f.active} onChange={set('active')} />Active</label><div className="sm:col-span-2"><button className="btn-primary">Save coupon</button></div></form></Modal>}</div>);
}
const inp = 'input mt-1';
