import { useWishlist } from '../context';
import { useFetch, Grid, Spinner, Empty, ErrorNote } from '../components/ui';
export default function Wishlist() {
  const { ids } = useWishlist(); const { data, loading, error } = useFetch('/user/wishlist', true, [ids.length]);
  if (loading && !data) return <Spinner />; if (error) return <div className="container-x py-10"><ErrorNote>{error}</ErrorNote></div>;
  return <div className="container-x py-8"><h1 className="mb-6 text-3xl sm:text-4xl">Wishlist</h1>
    {data.length ? <Grid products={data.map(p => ({ ...p, sizes: p.sizes || [], colors: p.colors || [] }))} /> : <Empty title="Nothing saved yet" text="Tap the heart on any product to keep it here." to="/" cta="Browse products" />}</div>;
}
