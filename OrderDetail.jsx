import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import { money } from '../api';
import { useFetch, Spinner, ErrorNote } from '../components/ui';
import { Tracker } from './Orders';

export default function OrderDetail() {
  const { orderId } = useParams(); const { data: o, loading, error } = useFetch(`/orders/${orderId}`, true);
  if (loading) return <Spinner />; if (error) return <div className="container-x py-10"><ErrorNote>{error}</ErrorNote></div>;
  const pending = o.paymentStatus === 'Pending' || o.paymentStatus === 'Failed';
  return (<div className="container-x max-w-3xl py-10">
    <div className="mb-6 flex items-start gap-3">{pending ? <Clock className="mt-1 text-saffron" /> : <CheckCircle2 className="mt-1 text-emerald-700" />}
      <div><h1 className="text-3xl">{o.status === 'Cancelled' ? 'Order cancelled' : pending ? 'Payment pending' : 'Order placed'}</h1>
        <p className="text-sm text-ink/70">Order ID <b className="font-mono">{o.orderId}</b>{pending && o.status !== 'Cancelled' && <> · Pay from <Link to="/orders" className="underline">My orders</Link> to confirm it.</>}</p></div></div>
    <div className="space-y-6 rounded-sm bg-white p-5"><Tracker o={o} />
      <ul className="divide-y divide-ink/10 text-sm">{o.items.map((i, k) => <li key={k} className="flex items-center gap-3 py-2"><img src={i.image} alt="" className="h-12 w-12 rounded-sm object-cover" /><span className="flex-1">{i.name}<br /><span className="text-ink/60">{[i.size, i.color].filter(Boolean).join(' · ')} Qty {i.qty}</span></span><span>{money(i.price * i.qty)}</span></li>)}</ul>
      <dl className="space-y-1 border-t border-ink/10 pt-3 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>{o.discount > 0 && <div className="flex justify-between"><dt>Coupon {o.coupon}</dt><dd>−{money(o.discount)}</dd></div>}<div className="flex justify-between"><dt>Delivery</dt><dd>{o.delivery ? money(o.delivery) : 'Free'}</dd></div><div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{money(o.total)}</dd></div></dl>
      <div className="grid gap-4 text-sm sm:grid-cols-2"><div><h2 className="mb-1 text-base">Delivering to</h2><p>{o.address.name}, {o.address.phone}<br />{[o.address.line1, o.address.line2, o.address.city, o.address.state].filter(Boolean).join(', ')} {o.address.pincode}</p></div><div><h2 className="mb-1 text-base">Payment</h2><p>{o.paymentMethod}<br />{o.paymentStatus === 'COD' ? 'Pay on delivery' : o.paymentStatus}</p></div></div></div>
    <div className="mt-6 flex gap-3"><Link to="/orders" className="btn-primary">View all orders</Link><Link to="/" className="btn-ghost">Continue shopping</Link></div></div>);
}
