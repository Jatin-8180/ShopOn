import { Link } from 'react-router-dom';
import { IndianRupee, ShoppingBag, Users, TrendingUp } from 'lucide-react';
import { money } from '../api';
import { useFetch, Spinner, ErrorNote } from '../components/ui';
import { PageHead } from './Layout';

const Stat = ({ icon: I, label, value }) => <div className="rounded-sm bg-white p-4"><div className="flex items-center gap-2 text-sm text-ink/60"><I size={16} />{label}</div><p className="mt-2 font-display text-3xl">{value}</p></div>;

function Revenue({ data }) {
  const max = Math.max(1, ...data.map(d => d.revenue)), w = 600, h = 170, bw = w / data.length;
  const total = data.reduce((s, d) => s + d.revenue, 0);
  return (<svg viewBox={`0 0 ${w} ${h + 22}`} className="w-full" role="img" aria-label={`Revenue per day for the last 30 days, ${money(total)} in total`}>
    {[0.5, 1].map(f => <line key={f} x1="0" x2={w} y1={h - h * f} y2={h - h * f} className="stroke-ink/10" />)}
    {data.map((d, i) => { const bh = (d.revenue / max) * h; return <rect key={d._id} x={i * bw + 2} y={h - bh} width={bw - 4} height={d.revenue ? Math.max(bh, 2) : 0} className="fill-ink hover:fill-saffron"><title>{`${d._id}: ${money(d.revenue)}, ${d.orders} orders`}</title></rect>; })}
    <text x="0" y={h + 16} className="fill-ink/60 text-[11px]">{data[0]._id}</text><text x={w} y={h + 16} textAnchor="end" className="fill-ink/60 text-[11px]">{data.at(-1)._id}</text>
    <text x={w} y="12" textAnchor="end" className="fill-ink/60 text-[11px]">{money(max)}</text></svg>);
}
const BarList = ({ rows, fmt = (v) => v }) => { const max = Math.max(1, ...rows.map(r => r.v)); return <ul className="space-y-2.5 text-sm">{rows.map(r => <li key={r.k}><div className="mb-1 flex justify-between"><span>{r.k}</span><span className="font-medium">{fmt(r.v)}</span></div><div className="h-2 rounded-full bg-ink/10"><div className="h-2 rounded-full bg-ink" style={{ width: `${(r.v / max) * 100}%` }} /></div></li>)}</ul>; };

export default function Dashboard() {
  const { data: s, loading, error } = useFetch('/admin/stats', true);
  if (loading) return <Spinner />; if (error) return <ErrorNote>{error}</ErrorNote>;
  const cancelled = s.ordersByStatus.find(x => x._id === 'Cancelled')?.n || 0, valid = s.totalOrders - cancelled;
  const status = ['Order Placed', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'].map(k => ({ k, v: s.ordersByStatus.find(x => x._id === k)?.n || 0 }));
  const card = 'rounded-sm bg-white p-5';
  return (<div><PageHead title="Dashboard" />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat icon={IndianRupee} label="Total sales" value={money(s.totalSales)} /><Stat icon={ShoppingBag} label="Orders" value={s.totalOrders} /><Stat icon={Users} label="Customers" value={s.customers} /><Stat icon={TrendingUp} label="Average order" value={money(valid ? Math.round(s.totalSales / valid) : 0)} /></div>
    <p className="mt-1 text-xs text-ink/60">Sales exclude cancelled orders.</p>
    <div className="mt-6 grid gap-4 lg:grid-cols-3">
      <section className={`${card} lg:col-span-2`}><h2 className="mb-3 text-xl">Revenue, last 30 days</h2><Revenue data={s.daily} /></section>
      <section className={card}><h2 className="mb-3 text-xl">Orders by status</h2><BarList rows={status} /></section>
      <section className={card}><h2 className="mb-3 text-xl">Revenue by category</h2>{s.byCategory.length ? <BarList rows={s.byCategory.map(c => ({ k: c._id, v: c.revenue }))} fmt={money} /> : <p className="text-sm text-ink/60">No sales yet.</p>}</section>
      <section className={card}><h2 className="mb-3 text-xl">Top sellers</h2><ol className="space-y-2 text-sm">{s.topProducts.map(p => <li key={p._id} className="flex items-center gap-3"><img src={p.images[0]} alt="" className="h-9 w-9 rounded-sm object-cover" /><span className="flex-1 truncate">{p.name}</span><span className="text-ink/60">{p.sold} sold</span></li>)}</ol></section>
      <section className={card}><div className="mb-3 flex items-center justify-between"><h2 className="text-xl">Low stock</h2><Link to="/admin/inventory" className="text-sm underline">Manage</Link></div>
        {s.lowStock.length ? <ul className="space-y-2 text-sm">{s.lowStock.map(p => <li key={p._id} className="flex justify-between gap-2"><span className="truncate">{p.name}</span><span className={p.stock === 0 ? 'font-medium text-brick' : ''}>{p.stock === 0 ? 'Out' : `${p.stock} left`}</span></li>)}</ul> : <p className="text-sm text-ink/60">Everything is well stocked.</p>}</section>
    </div></div>);
}
