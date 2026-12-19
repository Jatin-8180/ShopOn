import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { api } from '../api';
import { useAuth, useToast } from '../context';
import { useFetch, Spinner } from '../components/ui';
import { AddressForm, checkAddress } from './Checkout';

export default function Profile() {
  const { user, setUser } = useAuth(); const toast = useToast(); const [bump, setBump] = useState(0);
  const [name, setName] = useState(user.name), [phone, setPhone] = useState(user.phone || ''), [form, setForm] = useState({}), [err, setErr] = useState('');
  const { data: addrs, loading } = useFetch('/auth/addresses', true, [bump]);
  const save = async (e) => { e.preventDefault(); try { const d = await api('/auth/profile', { method: 'PUT', body: { name, phone } }); setUser(d.user); toast('Profile updated'); } catch (er) { toast(er.message, 'error'); } };
  const addAddr = async (e) => { e.preventDefault(); const m = checkAddress(form); if (m) return setErr(m); setErr(''); try { await api('/auth/addresses', { method: 'POST', body: form }); setForm({}); setBump(bump + 1); toast('Address saved'); } catch (er) { setErr(er.message); } };
  const del = async (id) => { await api(`/auth/addresses/${id}`, { method: 'DELETE' }); setBump(bump + 1); toast('Address removed'); };
  return (<div className="container-x max-w-3xl space-y-8 py-8"><h1 className="text-3xl sm:text-4xl">My profile</h1>
    <form onSubmit={save} className="grid gap-3 rounded-sm bg-white p-5 sm:grid-cols-2"><label className="text-sm">Name<input className="input mt-1" value={name} onChange={e => setName(e.target.value)} required /></label><label className="text-sm">Mobile<input className="input mt-1" value={phone} onChange={e => setPhone(e.target.value)} inputMode="numeric" maxLength="10" /></label>
      <label className="text-sm sm:col-span-2">Email<input className="input mt-1 bg-bone" value={user.email} disabled /></label><div className="sm:col-span-2"><button className="btn-primary">Save changes</button></div></form>
    <section className="rounded-sm bg-white p-5"><h2 className="mb-3 text-xl">Saved addresses</h2>{loading ? <Spinner /> : !addrs.length ? <p className="text-sm text-ink/70">No saved addresses yet.</p> :
      <ul className="space-y-2">{addrs.map(a => <li key={a._id} className="flex items-start justify-between gap-3 rounded border border-ink/15 p-3 text-sm"><span><b>{a.name}</b> · {a.phone}<br />{[a.line1, a.line2, a.city, a.state].filter(Boolean).join(', ')} {a.pincode}</span><button onClick={() => del(a._id)} aria-label="Delete address" className="text-brick"><Trash2 size={16} /></button></li>)}</ul>}
      <form onSubmit={addAddr} className="mt-5 space-y-3"><h3 className="text-lg">Add an address</h3><AddressForm form={form} setForm={setForm} />{err && <p className="text-sm text-brick" role="alert">{err}</p>}<button className="btn-ghost">Save address</button></form></section></div>);
}
