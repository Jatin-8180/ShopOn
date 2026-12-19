import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, payOnline } from '../api';
import { useAuth, useToast } from '../context';
import { useFetch, Spinner, ErrorNote, Empty } from '../components/ui';

const STEPS = ['Order Placed', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];
export function Tracker({ o }) {
  if (o.status === 'Cancelled') return <p className="rounded bg-brick/10 px-3 py-2 text-sm font-medium text-brick">Cancelled on {new Date(o.timeline.at(-1).at).toLocaleDateString('en-IN')}</p>;
  const cur = STEPS.indexOf(o.status);
  return (<ol className="grid grid-cols-5 gap-1 text-center text-xs" aria-label="Order progress">{STEPS.map((s, i) => {
    const at = o.timeline.find(t => t.status === s)?.at;
    return <li key={s} aria-current={i === cur ? 'step' : undefined}><div className={`mb-1.5 h-1.5 rounded-full ${i <= cur ? 'bg-ink' : 'bg-ink/15'}`} /><span className={i <= cur ? 'font-medium' : 'text-ink/50'}>{s}</span>{at && <span className="block text-ink/50">{new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}</li>;
  })}</ol>);
}

export default function Orders() {
  const { user } = useAuth(); const toast = useToast(); const [bump, setBump] = useState(0);
  const { data, loading, error } = useFetch('/orders', true, [bump]);
  const cancel = async (o) => { if (!window.confirm(`Cancel order ${o.orderId}?`)) return; try { const d = await api(`/orders/${o.orderId}/cancel`, { method: 'PUT' }); toast(d.message); setBump(bump + 1); } catch (e) { toast(e.message, 'error'); } };
  const pay = async (o) => { try { const ok = await payOnline(o.orderId, user); toast(ok ? 'Payment received' : 'Payment not completed', ok ? 'success' : 'info'); setBump(bump + 1); } catch (e) { toast(e.message, 'error'); } };
  if (loading) return <Spinner />; if (error) return <div className="container-x py-10"><ErrorNote>{error}</ErrorNote></div>;
  if (!data.length) return <Empty title="No orders yet" text="When you place an order you can track it here." to="/" cta="Start shopping" />;
  return (<div className="container-x max-w-4xl py-8"><h1 className="mb-6 text-3xl sm:text-4xl">My orders</h1>
    <ul className="space-y-4">{data.map(o => (
      <li key={o._id} className="rounded-sm bg-white p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm"><div><Link to={`/order/${o.orderId}`} className="font-mono font-medium underline">{o.orderId}</Link><p className="text-ink/60">{new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} · {money(o.total)}</p></div>
        <div className="flex gap-2">{o.paymentStatus === 'Pending' && o.status !== 'Cancelled' && <button className="btn-accent" onClick={() => pay(o)}>Pay now</button>}{['Order Placed', 'Confirmed'].includes(o.status) && <button className="btn-ghost" onClick={() => cancel(o)}>Cancel order</button>}</div></div>
        <Tracker o={o} />
        <div className="mt-4 flex gap-2 overflow-x-auto">{o.items.map((i, k) => <img key={k} src={i.image} alt={i.name} title={i.name} className="h-14 w-14 rounded-sm object-cover" />)}</div></li>))}</ul></div>);
}
