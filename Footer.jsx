import { Link } from 'react-router-dom';
import { useFetch } from './ui';
export default function Footer() {
  const { data: cats } = useFetch('/categories');
  return (
    <footer className="mt-16 bg-ink text-bone/90">
      <div className="container-x grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div><p className="font-display text-2xl text-bone">Shopifya</p><p className="mt-3 max-w-xs text-sm">Everyday things, chosen well. Fair prices, clear delivery dates and easy returns.</p></div>
        <div><h3 className="mb-3 text-base text-bone">Shop</h3><ul className="space-y-1.5 text-sm">{cats?.slice(0, 6).map(c => <li key={c._id}><Link className="hover:underline" to={`/category/${c.slug}`}>{c.name}</Link></li>)}</ul></div>
        <div><h3 className="mb-3 text-base text-bone">Your account</h3><ul className="space-y-1.5 text-sm"><li><Link className="hover:underline" to="/orders">Track an order</Link></li><li><Link className="hover:underline" to="/wishlist">Wishlist</Link></li><li><Link className="hover:underline" to="/profile">Addresses</Link></li><li><Link className="hover:underline" to="/cart">Cart</Link></li></ul></div>
        <div><h3 className="mb-3 text-base text-bone">Delivery and returns</h3><ul className="space-y-1.5 text-sm"><li>Free delivery on orders of ₹999 and above</li><li>₹49 delivery below that</li><li>7-day easy returns</li><li>Cash on delivery available</li></ul></div>
      </div>
      <div className="border-t border-bone/15 py-4 text-center text-xs">© {new Date().getFullYear()} Shopifya. Demo store, no real products are sold.</div>
    </footer>);
}
