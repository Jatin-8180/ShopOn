import { useEffect } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { ProtectedRoute, Empty } from './components/ui';
import Home from './pages/Home'; import Listing from './pages/Listing'; import Product from './pages/Product';
import Cart from './pages/Cart'; import Checkout from './pages/Checkout'; import OrderDetail from './pages/OrderDetail';
import Orders from './pages/Orders'; import Profile from './pages/Profile'; import Wishlist from './pages/Wishlist';
import AdminLayout from './admin/Layout'; import Dashboard from './admin/Dashboard';
import { Products, Categories, Inventory } from './admin/Catalog'; import { Orders as AdminOrders, Customers, Coupons } from './admin/Sales';
import { Login, Register, Forgot, Reset } from './pages/Auth';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);
  const isAdmin = pathname.startsWith('/admin');
  const P = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>;
  return (<>
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">Skip to content</a>
    {!isAdmin && <Navbar />}
    <main id="main" className="min-h-[60vh]">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/category/:slug" element={<Listing mode="category" />} />
        <Route path="/search" element={<Listing mode="search" />} />
        <Route path="/product/:slug" element={<Product />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<P><Checkout /></P>} />
        <Route path="/order/:orderId" element={<P><OrderDetail /></P>} />
        <Route path="/orders" element={<P><Orders /></P>} />
        <Route path="/profile" element={<P><Profile /></P>} />
        <Route path="/wishlist" element={<P><Wishlist /></P>} />
        <Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<Forgot />} /><Route path="/reset-password/:token" element={<Reset />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} /><Route path="products" element={<Products />} /><Route path="categories" element={<Categories />} />
          <Route path="inventory" element={<Inventory />} /><Route path="orders" element={<AdminOrders />} /><Route path="customers" element={<Customers />} /><Route path="coupons" element={<Coupons />} />
        </Route>
        <Route path="*" element={<Empty title="Page not found" text="That page doesn’t exist or has moved." to="/" cta="Back to home" />} />
      </Routes>
    </main>
    {!isAdmin && <Footer />}
  </>);
}
